import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileAudio,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  Palette,
  Radio,
  RotateCcw,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import { audioService } from '../audio/audioService';
import {
  CHARACTER_REGISTRY,
  TRANSMEDIA_CHARACTER_IDS,
} from '../data/characterRegistry';
import {
  CharacterId,
  NarrativeStyleType,
  PosterGraphicStyleType,
  PosterLayoutStyle,
  PosterTypographyStyle,
  StereotypeType,
  StoryStation,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from '../types/story';
import {
  buildRadioScriptText,
  dataUrlToBlob,
  downloadMasterPromptTxt,
  generatePosterPdfBlob,
  generateRadioScriptPdfBlob,
  getVisitorSessionId,
  prepareServerDownloadFallback,
  triggerVerifiedDownload,
} from '../utils/fileExport';
import { renderBannerToPngDataUrl, renderPosterToPngDataUrl } from '../utils/posterRenderer';
import {
  postJsonWithRetry,
  validatePosterArtifactResponse,
  validateRadioArtifactResponse,
  validateTitlesResponse,
} from '../utils/safeApiClient';
import {
  countRadioScriptWords,
  sanitizeProductFilenamePrefix,
} from '../utils/storyLogic';

interface Station4TransmediaSlideDeckProps {
  station: StoryStation;
  radioArtifact: TransmediaRadioArtifact | null;
  posterArtifact: TransmediaPosterArtifact | null;
  onUpdateRadioArtifact: (artifact: TransmediaRadioArtifact | null) => void;
  onUpdatePosterArtifact: (artifact: TransmediaPosterArtifact | null) => void;
}

type ActivityViewMode = 'hub' | 'radio' | 'banner';
type ArtifactStatus = 'idle' | 'generated' | 'downloaded' | 'error';

interface PreparedLinkInfo {
  label: string;
  url: string;
  fileName: string;
}

const STEREOTYPE_OPTIONS: Array<{ id: StereotypeType; label: string; desc: string }> = [
  {
    id: 'belleza',
    label: 'Belleza',
    desc: 'Cuestiona ideales físicos impuestos y la idea de que lo valioso depende de la apariencia.',
  },
  {
    id: 'raza',
    label: 'Racialización y alteridad',
    desc: 'Desafía prejuicios por especie, rasgos culturales, origen o por ser considerado distinto.',
  },
  {
    id: 'clase_social',
    label: 'Clase social',
    desc: 'Cuestiona los juicios por dinero, estatus, títulos reales o lugar de procedencia.',
  },
  {
    id: 'genero',
    label: 'Género',
    desc: 'Transforma los roles rígidos y expectativas tradicionales sobre cómo deben actuar hombres y mujeres.',
  },
];

const NARRATIVE_STYLE_OPTIONS: Array<{ id: NarrativeStyleType; label: string }> = [
  { id: 'humor_critico', label: 'Humor crítico' },
  { id: 'narrativo_emotivo', label: 'Relato emotivo' },
  { id: 'entrevista_radial', label: 'Entrevista radial' },
  { id: 'debate_dinamico', label: 'Debate dinámico' },
];

const POSTER_GRAPHIC_STYLES: Array<{ id: PosterGraphicStyleType; label: string }> = [
  { id: 'ilustracion_cuento', label: 'Ilustración de cuento' },
  { id: 'editorial_critico', label: 'Editorial crítico' },
  { id: 'campana_juvenil', label: 'Campaña juvenil' },
  { id: 'grabado_satirico', label: 'Grabado satírico' },
];

const POSTER_LAYOUTS: Array<{ id: PosterLayoutStyle; label: string }> = [
  { id: 'hero_top', label: 'Cartel clásico jerárquico' },
  { id: 'split_columns', label: 'Texto + Escena lateral' },
  { id: 'editorial_badge', label: 'Marco destacado contrastado' },
];

const POSTER_TYPOGRAPHIES: Array<{ id: PosterTypographyStyle; label: string }> = [
  { id: 'classic_serif', label: 'Clásica serif' },
  { id: 'bold_display', label: 'Impacto publicitario' },
  { id: 'editorial_clean', label: 'Moderna limpia' },
];

const POSTER_MOTIFS: Array<{
  id: TransmediaPosterArtifact['motif'];
  label: string;
}> = [
  { id: 'mirror', label: 'Espejo' },
  { id: 'crown', label: 'Corona' },
  { id: 'swamp', label: 'Pantano' },
  { id: 'lantern', label: 'Farol' },
  { id: 'scroll', label: 'Pergamino' },
];

const PALETTE_PRESETS: Array<{
  id: string;
  label: string;
  palette: TransmediaPosterArtifact['palette'];
}> = [
  {
    id: 'pantano_dorado',
    label: 'Pantano Dorado',
    palette: {
      bgTop: '#1f422b',
      bgBottom: '#112217',
      accent: '#e8b944',
      ink: '#faf3e1',
      badgeBg: '#7a4f1b',
    },
  },
  {
    id: 'reino_carmesi',
    label: 'Reino Carmesí',
    palette: {
      bgTop: '#4e1622',
      bgBottom: '#23090f',
      accent: '#f5cb5c',
      ink: '#fff7e8',
      badgeBg: '#8c2d19',
    },
  },
  {
    id: 'noche_bosque',
    label: 'Noche Mágica',
    palette: {
      bgTop: '#1e2b58',
      bgBottom: '#111630',
      accent: '#7dd3fc',
      ink: '#f8fafc',
      badgeBg: '#6b21a8',
    },
  },
  {
    id: 'pergamino_tierra',
    label: 'Pergamino Real',
    palette: {
      bgTop: '#4a3219',
      bgBottom: '#26180a',
      accent: '#fbbf24',
      ink: '#fef3c7',
      badgeBg: '#2e5d3a',
    },
  },
];

const STATUS_BADGE_INFO: Record<
  ArtifactStatus,
  { label: string; classes: string }
> = {
  idle: {
    label: 'Listo para diseñar',
    classes: 'bg-black/10 dark:bg-white/10 text-[#5a3b18] dark:text-amber-200/80',
  },
  generated: {
    label: 'Generado',
    classes: 'bg-emerald-700/15 text-emerald-900 dark:text-emerald-200 border border-emerald-600/35',
  },
  downloaded: {
    label: 'Descargado',
    classes: 'bg-sky-700/15 text-sky-900 dark:text-sky-200 border border-sky-600/35',
  },
  error: {
    label: 'Error',
    classes: 'bg-rose-700/15 text-rose-900 dark:text-rose-200 border border-rose-600/35',
  },
};

export const Station4TransmediaSlideDeck: React.FC<Station4TransmediaSlideDeckProps> = ({
  station,
  radioArtifact,
  posterArtifact,
  onUpdateRadioArtifact,
  onUpdatePosterArtifact,
}) => {
  const [activityView, setActivityView] = useState<ActivityViewMode>('hub');
  const visitorSessionId = useMemo(() => getVisitorSessionId(), []);

  // Shared student group tools
  const [groupId, setGroupId] = useState<string>(
    () => radioArtifact?.groupId || posterArtifact?.groupId || 'Grupo1',
  );
  const [stereotype, setStereotype] = useState<StereotypeType>(
    () => radioArtifact?.stereotype || posterArtifact?.stereotype || 'belleza',
  );
  const [selectedChars, setSelectedChars] = useState<CharacterId[]>(
    () => radioArtifact?.characters || posterArtifact?.characters || ['shrek', 'fiona'],
  );
  const [studentIdeas, setStudentIdeas] = useState<string>(
    () => radioArtifact?.studentIdeas || posterArtifact?.studentIdeas || '',
  );
  const [customTitle, setCustomTitle] = useState<string>('');
  const [titleSuggestions, setTitleSuggestions] = useState<string[]>([]);
  const [titlesLoading, setTitlesLoading] = useState(false);
  const [failedCharImages, setFailedCharImages] = useState<Record<string, boolean>>({});

  // Activity 1: Cuña Radial state
  const [narrativeStyle, setNarrativeStyle] = useState<NarrativeStyleType>(
    () => radioArtifact?.narrativeStyle || 'humor_critico',
  );
  const [radioLoading, setRadioLoading] = useState(false);
  const [radioStage, setRadioStage] = useState<string>('');
  const [radioError, setRadioError] = useState<string | null>(null);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [radioCopied, setRadioCopied] = useState(false);
  const [wavLoading, setWavLoading] = useState(false);
  const [wavNotice, setWavNotice] = useState<string | null>(null);
  const [radioDownloadNotice, setRadioDownloadNotice] = useState<string | null>(null);
  const [radioFallbackLink, setRadioFallbackLink] = useState<PreparedLinkInfo | null>(null);
  const [radioStatus, setRadioStatus] = useState<ArtifactStatus>(
    radioArtifact ? 'generated' : 'idle',
  );

  // Activity 2: Cartel / Pieza Publicitaria state
  const [communicativePurpose, setCommunicativePurpose] = useState<string>(
    () => posterArtifact?.communicativePurpose || '',
  );
  const [targetAudience, setTargetAudience] = useState<string>(
    () => posterArtifact?.targetAudience || '',
  );
  const [aspectMode, setAspectMode] = useState<'cartel' | 'banner'>(
    () => posterArtifact?.aspectMode || 'cartel',
  );
  const [graphicStyle, setGraphicStyle] = useState<PosterGraphicStyleType>(
    () => posterArtifact?.graphicStyle || 'ilustracion_cuento',
  );
  const [layoutStyle, setLayoutStyle] = useState<PosterLayoutStyle>(
    () => posterArtifact?.layoutStyle || 'hero_top',
  );
  const [characterPlacement, setCharacterPlacement] = useState<'center' | 'spread' | 'badge'>(
    () => posterArtifact?.characterPlacement || 'center',
  );
  const [typography, setTypography] = useState<PosterTypographyStyle>(
    () => posterArtifact?.typography || 'classic_serif',
  );
  const [motif, setMotif] = useState<TransmediaPosterArtifact['motif']>(
    () => posterArtifact?.motif || 'mirror',
  );
  const [palette, setPalette] = useState<TransmediaPosterArtifact['palette']>(
    () => posterArtifact?.palette || PALETTE_PRESETS[0].palette,
  );
  const [posterLoading, setPosterLoading] = useState(false);
  const [posterStage, setPosterStage] = useState<string>('');
  const [posterError, setPosterError] = useState<string | null>(null);
  const [posterStatus, setPosterStatus] = useState<ArtifactStatus>(
    posterArtifact ? 'generated' : 'idle',
  );
  const [promptCopied, setPromptCopied] = useState(false);
  const [posterDownloadNotice, setPosterDownloadNotice] = useState<string | null>(null);
  const [posterFallbackLink, setPosterFallbackLink] = useState<PreparedLinkInfo | null>(null);
  const renderSeqRef = useRef(0);

  // Independent AbortControllers + duplicate-submission locks per flow
  const titlesAbortRef = useRef<AbortController | null>(null);
  const radioAbortRef = useRef<AbortController | null>(null);
  const posterAbortRef = useRef<AbortController | null>(null);
  const titlesInFlightRef = useRef(false);
  const radioInFlightRef = useRef(false);
  const posterInFlightRef = useRef(false);

  useEffect(() => {
    return () => {
      titlesAbortRef.current?.abort();
      radioAbortRef.current?.abort();
      posterAbortRef.current?.abort();
    };
  }, []);

  const filePrefix = useMemo(() => sanitizeProductFilenamePrefix(groupId), [groupId]);

  const radioWordCount = useMemo(
    () => (radioArtifact ? countRadioScriptWords(radioArtifact.lines) : 0),
    [radioArtifact],
  );

  const toggleCharacter = (cid: CharacterId) => {
    setSelectedChars((prev) => {
      let next: CharacterId[];
      if (prev.includes(cid)) {
        if (prev.length === 1) return prev;
        next = prev.filter((item) => item !== cid);
      } else {
        next = [...prev, cid].slice(0, 4);
      }
      if (activityView === 'banner' && posterArtifact) {
        void reRenderBannerArtifact({
          ...posterArtifact,
          characters: next,
          aspectMode,
          groupId: groupId.trim() || posterArtifact.groupId,
        });
      }
      return next;
    });
  };

  const validateGroupBeforeAction = (setErr: (msg: string | null) => void): string | null => {
    const trimmed = groupId.trim();
    if (!trimmed) {
      setErr('Escribe primero el nombre o identificador de tu grupo (ej. Grupo1).');
      return null;
    }
    return trimmed;
  };

  const handleSuggestTitles = async () => {
    if (titlesInFlightRef.current) return;
    const activeSetErr = activityView === 'radio' ? setRadioError : setPosterError;
    const trimmedGroup = validateGroupBeforeAction(activeSetErr);
    if (!trimmedGroup) return;

    titlesAbortRef.current?.abort();
    const controller = new AbortController();
    titlesAbortRef.current = controller;
    titlesInFlightRef.current = true;
    setTitlesLoading(true);
    activeSetErr(null);

    try {
      const result = await postJsonWithRetry(
        '/api/transmedia/titles',
        {
          groupId: trimmedGroup,
          productType: activityView === 'radio' ? 'radio' : 'poster',
          stereotype,
          characters: selectedChars,
          studentIdeas,
        },
        {
          validator: (raw) => {
            const v = validateTitlesResponse(raw);
            return v.ok ? { ok: true, data: v.titles } : { ok: false, reason: v.reason };
          },
          timeoutMs: 25_000,
          maxRetries: 2,
          signal: controller.signal,
        },
      );
      if (!result.ok) {
        if (result.code !== 'ABORTED') {
          activeSetErr(result.userMessage);
        }
        return;
      }
      setTitleSuggestions(result.data);
    } finally {
      titlesInFlightRef.current = false;
      setTitlesLoading(false);
    }
  };

  // --- ACTIVITY 1: CUÑA RADIAL HANDLERS ---
  const handleCancelRadio = () => {
    radioAbortRef.current?.abort();
    radioInFlightRef.current = false;
    setRadioLoading(false);
    setRadioStage('');
  };

  const handleGenerateRadio = async () => {
    if (radioInFlightRef.current) return;
    const trimmedGroup = validateGroupBeforeAction(setRadioError);
    if (!trimmedGroup) return;

    radioAbortRef.current?.abort();
    const controller = new AbortController();
    radioAbortRef.current = controller;
    radioInFlightRef.current = true;

    setRadioLoading(true);
    setRadioStage('Analizando tu idea y redactando el guion radial...');
    setRadioError(null);
    setWavNotice(null);
    setRadioDownloadNotice(null);
    setRadioFallbackLink(null);

    try {
      const result = await postJsonWithRetry(
        '/api/transmedia/radio',
        {
          groupId: trimmedGroup,
          stereotype,
          characters: selectedChars,
          stationSummary: station.modalSummary,
          studentIdeas,
          customTitle,
          narrativeStyle,
        },
        {
          validator: validateRadioArtifactResponse,
          timeoutMs: 55_000,
          maxRetries: 1,
          signal: controller.signal,
          onStageChange: (msg) => setRadioStage(msg),
        },
      );

      if (!result.ok) {
        if (result.code !== 'ABORTED') {
          setRadioStatus('error');
          setRadioError(result.userMessage);
        }
        return;
      }

      onUpdateRadioArtifact({
        ...result.data,
        groupId: trimmedGroup,
        studentIdeas,
        narrativeStyle,
        wordCount: countRadioScriptWords(result.data.lines),
      });
      setRadioStatus('generated');
    } finally {
      radioInFlightRef.current = false;
      setRadioLoading(false);
      setRadioStage('');
    }
  };

  const handleListenRadio = () => {
    if (!radioArtifact || radioArtifact.lines.length === 0) return;
    if (radioPlaying) {
      audioService.stop();
      setRadioPlaying(false);
      return;
    }
    setRadioPlaying(true);
    audioService.playSequence(
      radioArtifact.lines.map((line, i) => ({
        id: `radio-${i}`,
        characterId: line.characterId,
        speakerName: line.speakerName,
        text: line.text,
        actingInstruction: line.actingInstruction,
      })),
      {
        pauseBetweenTurnsMs: 360,
        onComplete: () => setRadioPlaying(false),
      },
    );
  };

  const updateRadioField = (patch: Partial<TransmediaRadioArtifact>) => {
    if (!radioArtifact) return;
    onUpdateRadioArtifact({ ...radioArtifact, ...patch });
  };

  const updateRadioLineText = (index: number, nextText: string) => {
    if (!radioArtifact) return;
    const nextLines = radioArtifact.lines.map((line, i) =>
      i === index ? { ...line, text: nextText } : line,
    );
    onUpdateRadioArtifact({
      ...radioArtifact,
      lines: nextLines,
      wordCount: countRadioScriptWords(nextLines),
      fullScriptText: nextLines.map((l) => `${l.speakerName}: ${l.text}`).join('\n'),
      audioDataUrl: undefined,
      wavAvailable: false,
    });
  };

  const handleCopyRadioScript = async () => {
    if (!radioArtifact) return;
    const text = buildRadioScriptText({ ...radioArtifact, groupId: filePrefix });
    try {
      await navigator.clipboard.writeText(text);
      setRadioCopied(true);
      window.setTimeout(() => setRadioCopied(false), 2200);
    } catch {
      setRadioError('No se pudo copiar automáticamente al portapapeles. Puedes descargarlo en TXT o PDF.');
    }
  };

  const handleDownloadRadioTxt = async () => {
    if (!radioArtifact) return;
    setRadioError(null);
    setRadioDownloadNotice(null);
    const text = buildRadioScriptText({ ...radioArtifact, groupId: filePrefix });
    const fileName = `${filePrefix}_Guion_Cuna_Radial.txt`;
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const res = await triggerVerifiedDownload({
      blob,
      fileName,
      expectedKind: 'txt',
    });
    if (!res.ok) {
      setRadioStatus('error');
      setRadioError(res.error || 'No se pudo descargar el guion en formato TXT.');
      return;
    }
    setRadioStatus('downloaded');
    setRadioDownloadNotice(`Archivo descargado: ${res.fileName} (${res.bytes} bytes).`);
    const fallback = await prepareServerDownloadFallback({
      blob,
      fileName,
      mimeType: 'text/plain',
      sessionId: visitorSessionId,
    });
    if (fallback.ok && fallback.downloadUrl) {
      setRadioFallbackLink({
        label: 'Guion (.txt)',
        url: fallback.downloadUrl,
        fileName: fallback.fileName || fileName,
      });
    }
  };

  const handleDownloadRadioPdf = async () => {
    if (!radioArtifact) return;
    setRadioError(null);
    setRadioDownloadNotice(null);
    try {
      const pdfBlob = generateRadioScriptPdfBlob({ ...radioArtifact, groupId: filePrefix });
      const fileName = `${filePrefix}_Guion_Cuna_Radial.pdf`;
      const res = await triggerVerifiedDownload({
        blob: pdfBlob,
        fileName,
        expectedKind: 'pdf',
      });
      if (!res.ok) {
        setRadioStatus('error');
        setRadioError(res.error || 'No se pudo generar un PDF válido del guion.');
        return;
      }
      setRadioStatus('downloaded');
      setRadioDownloadNotice(
        `Archivo descargado: ${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB).`,
      );
      const fallback = await prepareServerDownloadFallback({
        blob: pdfBlob,
        fileName,
        mimeType: 'application/pdf',
        sessionId: visitorSessionId,
      });
      if (fallback.ok && fallback.downloadUrl) {
        setRadioFallbackLink({
          label: 'Guion (.pdf)',
          url: fallback.downloadUrl,
          fileName: fallback.fileName || fileName,
        });
      }
    } catch (err) {
      setRadioStatus('error');
      setRadioError(
        err instanceof Error ? err.message : 'Ocurrió un error al crear el archivo PDF del guion.',
      );
    }
  };

  const handleSynthesizeAndDownloadWav = async () => {
    if (!radioArtifact || radioArtifact.lines.length === 0) return;
    setWavLoading(true);
    setWavNotice(null);
    setRadioError(null);
    setRadioDownloadNotice(null);
    try {
      const res = await audioService.synthesizeSequenceWavBlob(
        radioArtifact.lines.map((l) => ({
          characterId: l.characterId,
          speakerName: l.speakerName,
          text: l.text,
          actingInstruction: l.actingInstruction,
        })),
      );
      if (!res.ok || !res.blob) {
        setWavNotice(
          res.error ||
            'El audio WAV no pudo generarse en este momento. Puedes escuchar las voces en la aplicación o descargar el guion completo (.txt o .pdf).',
        );
        return;
      }
      const fileName = `${filePrefix}_Cuna_Radial.wav`;
      const dl = await triggerVerifiedDownload({
        blob: res.blob,
        fileName,
        expectedKind: 'wav',
      });
      if (!dl.ok) {
        setRadioStatus('error');
        setWavNotice(dl.error || 'El archivo de audio WAV generado no fue válido.');
        return;
      }
      onUpdateRadioArtifact({
        ...radioArtifact,
        audioDataUrl: res.dataUrl,
        wavAvailable: true,
      });
      setRadioStatus('downloaded');
      setRadioDownloadNotice(
        `Audio descargado: ${dl.fileName} (${Math.max(1, Math.round(dl.bytes / 1024))} KB).`,
      );
      const fallback = await prepareServerDownloadFallback({
        blob: res.blob,
        fileName,
        mimeType: 'audio/wav',
        sessionId: visitorSessionId,
      });
      if (fallback.ok && fallback.downloadUrl) {
        setRadioFallbackLink({
          label: 'Audio (.wav)',
          url: fallback.downloadUrl,
          fileName: fallback.fileName || fileName,
        });
      }
    } finally {
      setWavLoading(false);
    }
  };

  // --- ACTIVITY 2: CARTEL / PIEZA PUBLICITARIA HANDLERS ---
  const reRenderBannerArtifact = async (updated: TransmediaPosterArtifact) => {
    const seq = ++renderSeqRef.current;
    const normalized: TransmediaPosterArtifact = {
      ...updated,
      backgroundImageUrl: '',
      aspectMode: updated.aspectMode || aspectMode,
    };
    const immediateUrl = renderPosterToPngDataUrl(normalized);
    onUpdatePosterArtifact({ ...normalized, pngDataUrl: immediateUrl });
    const fullUrl = await renderBannerToPngDataUrl(normalized);
    if (seq === renderSeqRef.current && fullUrl) {
      onUpdatePosterArtifact({ ...normalized, pngDataUrl: fullUrl });
    }
  };

  const handleCancelBanner = () => {
    posterAbortRef.current?.abort();
    posterInFlightRef.current = false;
    setPosterLoading(false);
    setPosterStage('');
  };

  const handleGenerateBanner = async () => {
    if (posterInFlightRef.current) return;
    const trimmedGroup = validateGroupBeforeAction(setPosterError);
    if (!trimmedGroup) return;

    posterAbortRef.current?.abort();
    const controller = new AbortController();
    posterAbortRef.current = controller;
    posterInFlightRef.current = true;

    setPosterLoading(true);
    setPosterStage('Analizando propósito, público y postura crítica del grupo...');
    setPosterError(null);
    setPosterDownloadNotice(null);
    setPosterFallbackLink(null);

    try {
      const result = await postJsonWithRetry(
        '/api/transmedia/poster',
        {
          groupId: trimmedGroup,
          stereotype,
          characters: selectedChars,
          stationSummary: station.modalSummary,
          studentIdeas,
          communicativePurpose,
          targetAudience,
          customTitle,
          colorScheme: palette,
          respectStudentPalette: true,
          graphicStyle,
          layoutStyle,
          characterPlacement,
          typography,
          motif,
          aspectMode,
        },
        {
          validator: validatePosterArtifactResponse,
          timeoutMs: 55_000,
          maxRetries: 1,
          signal: controller.signal,
          onStageChange: (msg) => setPosterStage(msg),
        },
      );

      if (!result.ok) {
        if (result.code !== 'ABORTED') {
          setPosterStatus('error');
          setPosterError(result.userMessage);
        }
        return;
      }

      setPosterStage('Renderizando el cartel gráfico en alta resolución...');
      const nextArtifact: TransmediaPosterArtifact = {
        ...result.data,
        groupId: trimmedGroup,
        characters: selectedChars,
        studentIdeas,
        communicativePurpose: communicativePurpose.trim() || result.data.communicativePurpose,
        targetAudience: targetAudience.trim() || result.data.targetAudience,
        graphicStyle,
        layoutStyle,
        characterPlacement,
        typography,
        motif: result.data.motif || motif,
        backgroundImageUrl: '',
        aspectMode,
        palette,
      };
      await reRenderBannerArtifact(nextArtifact);
      setPosterStatus('generated');
    } finally {
      posterInFlightRef.current = false;
      setPosterLoading(false);
      setPosterStage('');
    }
  };

  const updateBannerLive = (patch: Partial<TransmediaPosterArtifact>) => {
    if (!posterArtifact) return;
    void reRenderBannerArtifact({
      ...posterArtifact,
      ...patch,
      aspectMode: patch.aspectMode || aspectMode,
      groupId: groupId.trim() || posterArtifact.groupId,
    });
  };

  const handleDownloadBannerPng = async () => {
    if (!posterArtifact) return;
    setPosterError(null);
    setPosterDownloadNotice(null);
    try {
      const pngDataUrl =
        posterArtifact.pngDataUrl || renderPosterToPngDataUrl({ ...posterArtifact, aspectMode });
      if (!pngDataUrl) {
        setPosterStatus('error');
        setPosterError('No se pudo renderizar la imagen PNG del cartel. Intenta regenerarlo.');
        return;
      }
      const blob = dataUrlToBlob(pngDataUrl);
      const fileName = `${filePrefix}_Cartel_Un_Reino_sin_Etiquetas.png`;
      const res = await triggerVerifiedDownload({
        blob,
        fileName,
        expectedKind: 'png',
      });
      if (!res.ok) {
        setPosterStatus('error');
        setPosterError(res.error || 'El archivo PNG generado está vacío o corrupto.');
        return;
      }
      setPosterStatus('downloaded');
      setPosterDownloadNotice(
        `Cartel PNG descargado: ${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB).`,
      );
      const fallback = await prepareServerDownloadFallback({
        blob,
        fileName,
        mimeType: 'image/png',
        sessionId: visitorSessionId,
      });
      if (fallback.ok && fallback.downloadUrl) {
        setPosterFallbackLink({
          label: 'Cartel (PNG)',
          url: fallback.downloadUrl,
          fileName: fallback.fileName || fileName,
        });
      }
    } catch (err) {
      setPosterStatus('error');
      setPosterError(
        err instanceof Error ? err.message : 'No fue posible descargar el cartel en PNG.',
      );
    }
  };

  const handleDownloadBannerPdf = async () => {
    if (!posterArtifact) return;
    setPosterError(null);
    setPosterDownloadNotice(null);
    try {
      const pngDataUrl =
        posterArtifact.pngDataUrl || renderPosterToPngDataUrl({ ...posterArtifact, aspectMode });
      const pdfBlob = generatePosterPdfBlob(pngDataUrl, {
        ...posterArtifact,
        aspectMode,
        groupId: filePrefix,
      });
      const fileName = `${filePrefix}_Cartel_Un_Reino_sin_Etiquetas.pdf`;
      const res = await triggerVerifiedDownload({
        blob: pdfBlob,
        fileName,
        expectedKind: 'pdf',
      });
      if (!res.ok) {
        setPosterStatus('error');
        setPosterError(res.error || 'El archivo PDF generado no es válido.');
        return;
      }
      setPosterStatus('downloaded');
      setPosterDownloadNotice(
        `Cartel PDF descargado: ${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB).`,
      );
      const fallback = await prepareServerDownloadFallback({
        blob: pdfBlob,
        fileName,
        mimeType: 'application/pdf',
        sessionId: visitorSessionId,
      });
      if (fallback.ok && fallback.downloadUrl) {
        setPosterFallbackLink({
          label: 'Cartel (PDF)',
          url: fallback.downloadUrl,
          fileName: fallback.fileName || fileName,
        });
      }
    } catch (err) {
      setPosterStatus('error');
      setPosterError(
        err instanceof Error ? err.message : 'No fue posible exportar el cartel en PDF.',
      );
    }
  };

  const handleCopyMasterPrompt = async () => {
    const prompt = posterArtifact?.masterPrompt?.trim();
    if (!prompt) {
      setPosterError('Genera primero el cartel para obtener el prompt maestro.');
      return;
    }
    setPosterError(null);
    try {
      await navigator.clipboard.writeText(prompt);
      setPromptCopied(true);
      window.setTimeout(() => setPromptCopied(false), 2200);
    } catch {
      setPosterError(
        'No se pudo copiar automáticamente al portapapeles. Usa "Descargar prompt" para guardarlo en .txt.',
      );
    }
  };

  const handleDownloadMasterPrompt = async () => {
    const prompt = posterArtifact?.masterPrompt?.trim();
    if (!prompt) {
      setPosterError('Genera primero el cartel para descargar el prompt maestro.');
      return;
    }
    setPosterError(null);
    setPosterDownloadNotice(null);
    const res = await downloadMasterPromptTxt(prompt, filePrefix);
    if (!res.ok) {
      setPosterStatus('error');
      setPosterError(res.error || 'No se pudo descargar el archivo .txt del prompt maestro.');
      return;
    }
    setPosterStatus('downloaded');
    setPosterDownloadNotice(`Prompt maestro descargado: ${res.fileName} (${res.bytes} bytes).`);
    const blob = new Blob([prompt], { type: 'text/plain;charset=utf-8' });
    const fallback = await prepareServerDownloadFallback({
      blob,
      fileName: res.fileName,
      mimeType: 'text/plain',
      sessionId: visitorSessionId,
    });
    if (fallback.ok && fallback.downloadUrl) {
      setPosterFallbackLink({
        label: 'Prompt (.txt)',
        url: fallback.downloadUrl,
        fileName: fallback.fileName || res.fileName,
      });
    }
  };

  // --- HUB VIEW: EXACTLY TWO CLEAR ACTIVITY CARDS ---
  if (activityView === 'hub') {
    return (
      <div data-testid="station-4-transmedia" className="space-y-3 pt-1">
        <div
          data-testid="station-4-activities-hub"
          className="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          {/* ACTIVIDAD 1: CUÑA RADIAL */}
          <article
            data-testid="card-activity-radio"
            className="flex flex-col justify-between gap-3 p-4 rounded-xl border-2 border-[#2e5d3a]/45 bg-gradient-to-br from-[#f8efd8] to-[#efe0bd] dark:from-[#1b2b1f] dark:to-[#131e16] shadow-md"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[#2e5d3a] dark:text-emerald-300">
                  <Radio className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Actividad 1
                  </span>
                </div>
                {radioArtifact && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-700/15 text-emerald-900 dark:text-emerald-200">
                    Borrador listo
                  </span>
                )}
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#2b1c0e] dark:text-amber-100">
                CREA UNA CUÑA RADIAL
              </h3>
              <p className="text-xs leading-relaxed text-[#463119] dark:text-amber-100/85">
                {station.radioIntro ||
                  '¡El reino necesita una nueva voz! Diseña una cuña radial que invite a los visitantes a conocer Muy Muy Lejano y que cuestione los estereotipos que afectan a sus habitantes.'}
              </p>
            </div>

            <button
              type="button"
              data-testid="btn-start-radio-activity"
              onClick={() => setActivityView('radio')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-display font-bold tracking-wide text-white bg-[#2e5d3a] hover:bg-[#387147] shadow cursor-pointer transition-colors"
            >
              <Radio className="w-3.5 h-3.5" aria-hidden="true" />
              <span>COMENZAR CUÑA RADIAL</span>
            </button>
          </article>

          {/* ACTIVIDAD 2: CARTEL CRÍTICO */}
          <article
            data-testid="card-activity-banner"
            className="flex flex-col justify-between gap-3 p-4 rounded-xl border-2 border-[#b77c1f]/50 bg-gradient-to-br from-[#faf0d6] to-[#f1dfb7] dark:from-[#2c2113] dark:to-[#1d150b] shadow-md"
          >
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-[#8c5911] dark:text-amber-300">
                  <Palette className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="text-[11px] font-bold uppercase tracking-wider">
                    Actividad 2
                  </span>
                </div>
                {posterArtifact && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-700/15 text-amber-900 dark:text-amber-200">
                    Cartel listo
                  </span>
                )}
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#2b1c0e] dark:text-amber-100">
                DISEÑA UN CARTEL CRÍTICO
              </h3>
              <p className="text-xs leading-relaxed text-[#463119] dark:text-amber-100/85">
                {station.posterIntro ||
                  '¡Es hora de cambiar la imagen del reino! Diseña un cartel profesional con mensaje crítico desarrollado y su prompt maestro listo para descargar en tu dispositivo.'}
              </p>
            </div>

            <button
              type="button"
              data-testid="btn-start-banner-activity"
              onClick={() => setActivityView('banner')}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-display font-bold tracking-wide text-[#241404] bg-gradient-to-b from-[#ffe28a] to-[#d99d26] hover:from-[#ffeba8] hover:to-[#e5aa32] border border-[#b77c1f]/50 shadow cursor-pointer transition-colors"
            >
              <Palette className="w-3.5 h-3.5" aria-hidden="true" />
              <span>DISEÑAR CARTEL</span>
            </button>
          </article>
        </div>
      </div>
    );
  }

  const activeStatusBadge =
    activityView === 'radio'
      ? STATUS_BADGE_INFO[radioStatus]
      : STATUS_BADGE_INFO[posterStatus];

  const wordCountOk = radioWordCount >= 30 && radioWordCount <= 70;

  return (
    <div data-testid="station-4-transmedia" className="space-y-3.5">
      {/* Independent Activity Header + Back to Activities */}
      <div className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-xl bg-[#26180c]/10 dark:bg-black/35 border border-[#8e6a3a]/40">
        <button
          type="button"
          data-testid="btn-back-to-activities"
          onClick={() => setActivityView('hub')}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-white/85 dark:bg-white/10 hover:bg-white dark:hover:bg-white/20 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Volver a actividades</span>
        </button>

        <span
          data-testid="transmedia-active-view-title"
          className="font-display text-xs sm:text-sm font-bold text-[#2d1d0e] dark:text-amber-100"
        >
          {activityView === 'radio'
            ? 'ACTIVIDAD 1 · CUÑA RADIAL'
            : 'ACTIVIDAD 2 · DISEÑO DE CARTEL CRÍTICO'}
        </span>

        <span
          data-testid="transmedia-status-badge"
          className={`px-2 py-0.5 rounded-md text-[11px] font-bold ${activeStatusBadge.classes}`}
        >
          {activeStatusBadge.label}
        </span>
      </div>

      {/* INSTRUCCIONES PARA LOS ESTUDIANTES */}
      <section
        data-testid="activity-instructions"
        className="p-3.5 rounded-xl border border-[#8e6a3a]/45 bg-[#2e5d3a]/10 dark:bg-emerald-950/35 space-y-2"
      >
        <h3 className="text-xs font-display font-bold uppercase tracking-wide text-[#21472b] dark:text-emerald-300">
          INSTRUCCIONES PARA LOS ESTUDIANTES
        </h3>
        {activityView === 'radio' ? (
          <>
            <p className="text-xs leading-relaxed text-[#2d1d0e] dark:text-amber-50/95">
              Teniendo en cuenta esta situación, los reyes han decidido hacer otra convocatoria y han contratado a su grupo para hacer una cuña radial promocionando el Reino de Muy Muy Lejano de acuerdo con los siguientes elementos:
            </p>
            <ul className="text-xs space-y-1 list-disc list-inside text-[#3b2714] dark:text-amber-100/90">
              <li>Seleccionen el estereotipo que buscan cambiar a través de la cuña radial.</li>
              <li>Seleccionen el o los personajes que serán parte de la cuña.</li>
              <li>La cuña debe tener una duración de 25 a 30 segundos y entre 30 y 70 palabras.</li>
              <li>
                Elaboren el guion, escuchen las voces en la aplicación y descarguen directamente el guion (.txt o .pdf) y el audio (.wav) en su dispositivo.
              </li>
            </ul>
          </>
        ) : (
          <>
            <p className="text-xs leading-relaxed text-[#2d1d0e] dark:text-amber-50/95">
              Los reyes han encargado a su grupo diseñar un cartel profesional para transformar la mirada sobre el Reino de Muy Muy Lejano y cuestionar los prejuicios con profundidad argumentativa:
            </p>
            <ul className="text-xs space-y-1 list-disc list-inside text-[#3b2714] dark:text-amber-100/90">
              <li>Seleccionen el estereotipo que cuestionan y los personajes protagonistas (máximo 4).</li>
              <li>Definan el propósito comunicativo, el público objetivo y la postura crítica de su grupo.</li>
              <li>
                Generen el cartel directamente aquí: obtendrán la pieza visual descargable (PNG y PDF) y un único prompt maestro listo para copiar o descargar (.txt) en su dispositivo.
              </li>
            </ul>
          </>
        )}
      </section>

      {/* SHARED STUDENT TOOLS FOR CREATION */}
      <div className="p-3.5 rounded-xl border border-[#8e6a3a]/40 bg-white/75 dark:bg-black/35 space-y-3">
        {/* Mandatory Group ID + Output Filename */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <label className="block space-y-1">
            <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
              Identificador del grupo (obligatorio)
            </span>
            <input
              type="text"
              data-testid="input-transmedia-group-id"
              value={groupId}
              onChange={(e) => setGroupId(e.target.value)}
              placeholder="Ej. Grupo1"
              className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/45 bg-white dark:bg-black/40 text-xs font-semibold"
            />
          </label>
          <div className="p-2 rounded-lg bg-black/5 dark:bg-white/5 border border-[#8e6a3a]/25 text-[11px]">
            <span className="font-semibold block text-[#6f4f28] dark:text-amber-300">
              Nombre de archivo para tu dispositivo:
            </span>
            <span className="font-mono font-bold text-[#2e5d3a] dark:text-emerald-300 break-all">
              {activityView === 'radio'
                ? `${filePrefix}_Guion_Cuna_Radial.pdf`
                : `${filePrefix}_Cartel_Un_Reino_sin_Etiquetas.png`}
            </span>
          </div>
        </div>

        {/* 1. Stereotype Selector */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
            1. Selección del estereotipo a cuestionar
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
            {STEREOTYPE_OPTIONS.map((opt) => {
              const isSelected = stereotype === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  data-testid={`stereotype-option-${opt.id}`}
                  aria-pressed={isSelected}
                  onClick={() => setStereotype(opt.id)}
                  className={`p-2 rounded-lg border text-left cursor-pointer transition-colors duration-75 ${
                    isSelected
                      ? 'bg-[#b77c1f] text-white border-[#ffe49e] shadow-sm'
                      : 'bg-white/85 dark:bg-white/10 text-[#2b1c0e] dark:text-amber-100 border-[#8e6a3a]/35 hover:bg-white'
                  }`}
                >
                  <span className="block text-xs font-bold">{opt.label}</span>
                  <span
                    className={`block text-[10.5px] leading-snug mt-0.5 ${
                      isSelected ? 'text-amber-50' : 'text-[#5a3b18]/85 dark:text-amber-200/75'
                    }`}
                  >
                    {opt.desc}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Multi-character Selector */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
            2. Selección de personajes ({selectedChars.length}/4 seleccionados)
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
            {TRANSMEDIA_CHARACTER_IDS.map((cid) => {
              const entry = CHARACTER_REGISTRY[cid];
              const active = selectedChars.includes(cid);
              const showFallback = !entry.imageUrl || Boolean(failedCharImages[cid]);
              return (
                <button
                  key={cid}
                  type="button"
                  data-testid={`char-card-${cid}`}
                  data-character-id={entry.id}
                  data-internal-name={entry.internalName}
                  aria-pressed={active}
                  title={`${entry.displayName} · ${entry.role}: ${entry.description}`}
                  onClick={() => toggleCharacter(cid)}
                  className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border text-center cursor-pointer transition-colors duration-75 ${
                    active
                      ? 'bg-[#2e5d3a] text-white border-emerald-300 shadow-sm'
                      : 'bg-white/85 dark:bg-black/35 text-[#2b1c0e] dark:text-amber-100 border-[#8e6a3a]/30 hover:bg-white'
                  }`}
                >
                  <div
                    className="w-10 h-10 rounded-md overflow-hidden flex items-center justify-center text-[11px] font-bold text-white shrink-0 border border-white/25"
                    style={{ backgroundColor: entry.badgeColor }}
                  >
                    {!showFallback ? (
                      <img
                        src={entry.imageUrl}
                        alt={entry.altText}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setFailedCharImages((prev) => ({ ...prev, [cid]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span>{entry.initials}</span>
                    )}
                  </div>
                  <span className="text-[10px] font-bold leading-tight line-clamp-1">
                    {entry.displayName}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {selectedChars.map((cid) => {
              const entry = CHARACTER_REGISTRY[cid];
              const showFallback = !entry.imageUrl || Boolean(failedCharImages[cid]);
              return (
                <div
                  key={cid}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#2e5d3a]/15 border border-[#2e5d3a]/30 text-[10.5px]"
                >
                  <span
                    className="w-4 h-4 rounded-sm overflow-hidden inline-flex items-center justify-center text-[8px] font-bold text-white shrink-0"
                    style={{ backgroundColor: entry.badgeColor }}
                  >
                    {!showFallback ? (
                      <img
                        src={entry.imageUrl}
                        alt={entry.altText}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      entry.initials
                    )}
                  </span>
                  <span className="font-bold text-[#21472b] dark:text-emerald-200">
                    {entry.displayName}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Custom Title + Suggestions */}
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-end gap-1.5">
            <label className="flex-1 min-w-[160px] block space-y-1">
              <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
                3. {activityView === 'radio' ? 'Título de la cuña' : 'Título del cartel (opcional)'}
              </span>
              <input
                type="text"
                data-testid="input-transmedia-title"
                value={customTitle}
                onChange={(e) => setCustomTitle(e.target.value)}
                placeholder={
                  activityView === 'radio'
                    ? 'Ej. Chimichangas y respeto en Muy Muy Lejano'
                    : 'Ej. Más allá del espejo: dignidad sin etiquetas'
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/45 bg-white dark:bg-black/40 text-xs"
              />
            </label>
            <button
              type="button"
              data-testid="btn-suggest-titles"
              disabled={titlesLoading}
              onClick={handleSuggestTitles}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold bg-[#5a3b1c] text-white hover:bg-[#6f4924] disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {titlesLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Wand2 className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>Sugerir títulos</span>
            </button>
          </div>

          {titleSuggestions.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {titleSuggestions.map((sug, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setCustomTitle(sug)}
                  className="px-2 py-1 rounded-md text-[11px] font-medium bg-amber-500/15 hover:bg-amber-500/25 border border-amber-700/30 text-left cursor-pointer"
                >
                  + {sug}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* 4. Idea y postura del grupo */}
        <label className="block space-y-1">
          <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200 block">
            4. Idea y postura crítica del grupo
          </span>
          <textarea
            rows={3}
            data-testid="textarea-transmedia-ideas"
            value={studentIdeas}
            onChange={(e) => setStudentIdeas(e.target.value)}
            placeholder="Describe: ¿qué estereotipo cuestionan?, ¿por qué es injusto o dañino?, ¿qué postura proponen? y ¿qué quieren transformar en Muy Muy Lejano?"
            className="w-full px-2.5 py-2 rounded-lg border border-[#8e6a3a]/45 bg-white dark:bg-black/40 text-xs leading-relaxed"
          />
        </label>
      </div>

      {/* ACTIVITY-SPECIFIC WORKSPACE */}
      {activityView === 'radio' ? (
        /* ACTIVIDAD 1: CUÑA RADIAL */
        <div
          data-testid="transmedia-slide-radio"
          className="p-3.5 rounded-xl border border-[#8e6a3a]/45 bg-white/70 dark:bg-black/35 space-y-3"
        >
          <div className="space-y-1">
            <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200">
              Estilo narrativo de la cuña
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {NARRATIVE_STYLE_OPTIONS.map((ns) => (
                <button
                  key={ns.id}
                  type="button"
                  onClick={() => setNarrativeStyle(ns.id)}
                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                    narrativeStyle === ns.id
                      ? 'bg-[#2e5d3a] text-white border-emerald-300'
                      : 'bg-white/75 dark:bg-white/10 border-[#8e6a3a]/30'
                  }`}
                >
                  {ns.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="btn-generate-radio"
              disabled={radioLoading}
              onClick={() => void handleGenerateRadio()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] disabled:opacity-60 cursor-pointer shadow"
            >
              {radioLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {radioLoading
                  ? 'Creando cuña radial profesional...'
                  : radioArtifact
                    ? 'Regenerar cuña radial'
                    : 'Generar cuña radial'}
              </span>
            </button>

            {radioLoading && (
              <button
                type="button"
                data-testid="btn-cancel-radio"
                onClick={handleCancelRadio}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cancelar</span>
              </button>
            )}
          </div>

          {radioLoading && radioStage && (
            <p
              data-testid="radio-loading-stage"
              className="text-[11px] font-medium text-[#21472b] dark:text-emerald-300"
            >
              {radioStage}
            </p>
          )}

          {radioError && (
            <div
              role="alert"
              data-testid="radio-error-alert"
              className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium px-3 py-2.5 rounded-lg bg-rose-700/15 text-rose-950 dark:text-rose-200 border border-rose-600/35"
            >
              <span>{radioError}</span>
              <button
                type="button"
                data-testid="btn-retry-radio"
                onClick={() => void handleGenerateRadio()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-rose-700 text-white hover:bg-rose-800 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reintentar</span>
              </button>
            </div>
          )}

          {radioArtifact && (
            <div
              data-testid="radio-result-card"
              className="p-3.5 rounded-xl bg-[#fbf2dd] dark:bg-black/45 border border-[#8e6a3a]/45 space-y-3"
            >
              <div className="space-y-1.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <label className="block space-y-0.5">
                    <span className="text-[10px] font-bold uppercase text-[#6f4f28] dark:text-amber-300">
                      Título de la cuña radial
                    </span>
                    <input
                      type="text"
                      aria-label="Título editable de la cuña radial"
                      value={radioArtifact.title}
                      onChange={(e) => updateRadioField({ title: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#8e6a3a]/35 bg-white/85 dark:bg-black/30 font-display text-sm font-bold"
                    />
                  </label>
                  <label className="block space-y-0.5">
                    <span className="text-[10px] font-bold uppercase text-[#6f4f28] dark:text-amber-300">
                      Campaña
                    </span>
                    <input
                      type="text"
                      aria-label="Nombre de campaña"
                      value={radioArtifact.campaignName || ''}
                      onChange={(e) => updateRadioField({ campaignName: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-md border border-[#8e6a3a]/35 bg-white/85 dark:bg-black/30 text-xs font-semibold"
                    />
                  </label>
                </div>

                {radioArtifact.communicativeGoal && (
                  <p className="text-[11px] px-2.5 py-1.5 rounded-md bg-white/60 dark:bg-white/5 border border-[#8e6a3a]/20 text-[#463119] dark:text-amber-100/90">
                    <strong className="text-[#21472b] dark:text-emerald-300">
                      Objetivo comunicativo:
                    </strong>{' '}
                    {radioArtifact.communicativeGoal}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-[#6f4f28] dark:text-amber-300/90">
                    Duración estimada: {radioArtifact.durationHint || '25 a 30 segundos'}
                  </span>
                  <span
                    data-testid="radio-word-count"
                    className={`px-2 py-0.5 rounded font-bold tabular-nums ${
                      wordCountOk
                        ? 'bg-emerald-700/15 text-emerald-900 dark:text-emerald-200'
                        : 'bg-amber-700/20 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    {radioWordCount} palabras (meta: 30–70)
                  </span>
                </div>
              </div>

              {/* Organized Script by Speaker */}
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {radioArtifact.lines.map((line, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 rounded-lg bg-white/85 dark:bg-white/5 border border-[#8e6a3a]/25 text-xs space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-1">
                      <span className="font-bold text-[#2e5d3a] dark:text-emerald-300">
                        {line.speakerName}
                      </span>
                      <span className="italic text-[10px] text-[#7b582e] dark:text-amber-200/75">
                        ({line.actingInstruction})
                      </span>
                    </div>
                    <textarea
                      rows={2}
                      value={line.text}
                      onChange={(e) => updateRadioLineText(idx, e.target.value)}
                      className="w-full px-2 py-1 rounded border border-[#8e6a3a]/25 bg-white dark:bg-black/30 text-xs"
                    />
                    {line.pauseNote && (
                      <p className="text-[10px] text-[#5a3b18]/85 dark:text-amber-200/80 italic">
                        Pausa / ritmo: {line.pauseNote}
                      </p>
                    )}
                  </div>
                ))}
              </div>

              {/* Editable Production & Montage Support */}
              <div className="p-2.5 rounded-lg bg-white/65 dark:bg-black/30 border border-[#8e6a3a]/25 space-y-2 text-[11px]">
                <label className="block space-y-0.5">
                  <span className="font-bold text-[#5a3b18] dark:text-amber-300">
                    Música de fondo sugerida:
                  </span>
                  <textarea
                    rows={2}
                    value={radioArtifact.musicSuggestion || ''}
                    onChange={(e) => updateRadioField({ musicSuggestion: e.target.value })}
                    className="w-full px-2 py-1 rounded border border-[#8e6a3a]/25 bg-white/90 dark:bg-black/30 text-[11px] leading-snug resize-y"
                  />
                </label>

                {radioArtifact.sfxCues && radioArtifact.sfxCues.length > 0 && (
                  <p>
                    <strong className="text-[#5a3b18] dark:text-amber-300">
                      Efectos sonoros sugeridos:
                    </strong>{' '}
                    {radioArtifact.sfxCues.join(' · ')}
                  </p>
                )}

                <label className="block space-y-0.5" data-testid="radio-montage-notes">
                  <span className="font-bold text-[#21472b] dark:text-emerald-300">
                    Indicaciones para el montaje:
                  </span>
                  <textarea
                    rows={2}
                    value={radioArtifact.montageNotes || ''}
                    onChange={(e) => updateRadioField({ montageNotes: e.target.value })}
                    className="w-full px-2 py-1 rounded border border-[#8e6a3a]/25 bg-white/90 dark:bg-black/30 text-[11px] leading-snug resize-y"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <label className="block space-y-0.5">
                  <span className="text-[10px] font-bold uppercase text-[#6f4f28] dark:text-amber-300">
                    Lema / cierre editable
                  </span>
                  <textarea
                    rows={2}
                    value={radioArtifact.slogan}
                    onChange={(e) => updateRadioField({ slogan: e.target.value })}
                    className="w-full px-2 py-1 rounded border border-[#8e6a3a]/35 bg-white/85 dark:bg-black/30 text-xs font-semibold leading-snug resize-y"
                  />
                </label>
                <label className="block space-y-0.5">
                  <span className="text-[10px] font-bold uppercase text-[#6f4f28] dark:text-amber-300">
                    Llamado final a la reflexión
                  </span>
                  <textarea
                    rows={2}
                    value={radioArtifact.reflectionCall || ''}
                    onChange={(e) => updateRadioField({ reflectionCall: e.target.value })}
                    className="w-full px-2 py-1 rounded border border-[#8e6a3a]/35 bg-white/85 dark:bg-black/30 text-xs leading-snug resize-y"
                  />
                </label>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={handleListenRadio}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-[#b77c1f] hover:bg-[#c88a27] cursor-pointer"
                >
                  <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{radioPlaying ? 'Detener audio' : 'Escuchar voces'}</span>
                </button>

                <button
                  type="button"
                  data-testid="btn-copy-radio-text"
                  onClick={() => void handleCopyRadioScript()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                >
                  {radioCopied ? (
                    <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{radioCopied ? 'Copiado' : 'Copiar texto'}</span>
                </button>

                <button
                  type="button"
                  data-testid="btn-download-radio-txt"
                  onClick={() => void handleDownloadRadioTxt()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Guion (.txt)</span>
                </button>

                <button
                  type="button"
                  data-testid="btn-download-radio-pdf"
                  onClick={() => void handleDownloadRadioPdf()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Guion (.pdf)</span>
                </button>

                <button
                  type="button"
                  data-testid="btn-download-radio-wav"
                  disabled={wavLoading}
                  onClick={() => void handleSynthesizeAndDownloadWav()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2e5d3a]/15 hover:bg-[#2e5d3a]/25 text-[#21472b] dark:text-emerald-200 border border-[#2e5d3a]/35 cursor-pointer disabled:opacity-60"
                >
                  {wavLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                  ) : (
                    <FileAudio className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                  <span>{wavLoading ? 'Generando WAV...' : 'Audio (.wav)'}</span>
                </button>
              </div>

              {/* External AI Tools for improving the radio script */}
              <div
                data-testid="radio-external-ai-links"
                className="pt-2 border-t border-[#8e6a3a]/25 space-y-1.5"
              >
                <p className="text-[11px] font-semibold text-[#5a3b18] dark:text-amber-200/85">
                  Lleva tu guion a una IA para mejorar el guion de la cuña:
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href="https://claude.ai/new"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="btn-radio-ai-claude"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[#241404] bg-gradient-to-b from-[#ffe28a] to-[#d99d26] hover:from-[#ffeba8] hover:to-[#e5aa32] border border-[#b77c1f]/60 shadow-sm transition-colors"
                  >
                    <span>Abrir Claude</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                  <a
                    href="https://www.luzia.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    data-testid="btn-radio-ai-luzia"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] border border-[#1f422b]/40 shadow-sm transition-colors"
                  >
                    <span>Abrir Luzia</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>

              {wavNotice && (
                <p className="text-[11px] px-2.5 py-1.5 rounded-md bg-amber-700/15 text-amber-950 dark:text-amber-200 border border-amber-600/30">
                  {wavNotice}
                </p>
              )}

              {(radioDownloadNotice || radioFallbackLink) && (
                <div
                  data-testid="radio-download-status"
                  className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-2.5 py-2 rounded-lg bg-emerald-700/10 text-emerald-950 dark:text-emerald-200 border border-emerald-600/30"
                >
                  <span>{radioDownloadNotice}</span>
                  {radioFallbackLink && (
                    <a
                      href={radioFallbackLink.url}
                      download={radioFallbackLink.fileName}
                      data-testid="radio-direct-download-link"
                      className="inline-flex items-center gap-1 font-bold underline text-[#21472b] dark:text-emerald-300"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>Descarga directa ({radioFallbackLink.label})</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        /* ACTIVIDAD 2: DISEÑO DE CARTEL CRÍTICO */
        <div
          data-testid="transmedia-slide-poster"
          className="p-3.5 rounded-xl border border-[#8e6a3a]/45 bg-white/70 dark:bg-black/35 space-y-3"
        >
          {/* 5. Propósito comunicativo, Público y Personalización gráfica */}
          <div className="space-y-2.5">
            <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
              5. Enfoque comunicativo y diseño gráfico del cartel
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
                  Propósito comunicativo
                </span>
                <input
                  type="text"
                  data-testid="input-poster-purpose"
                  value={communicativePurpose}
                  onChange={(e) => setCommunicativePurpose(e.target.value)}
                  placeholder="Ej. Sensibilizar para que nadie sea juzgado por su apariencia"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
                  Público al que se dirige
                </span>
                <input
                  type="text"
                  data-testid="input-poster-audience"
                  value={targetAudience}
                  onChange={(e) => setTargetAudience(e.target.value)}
                  placeholder="Ej. Estudiantes de secundaria, familias y docentes"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
                />
              </label>
            </div>

            {/* Formato del cartel */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
                Formato visual:
              </span>
              {(
                [
                  { id: 'cartel', label: 'Cartel vertical (3:4)' },
                  { id: 'banner', label: 'Banner horizontal (16:10)' },
                ] as const
              ).map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  data-testid={`poster-format-${fmt.id}`}
                  aria-pressed={aspectMode === fmt.id}
                  onClick={() => {
                    setAspectMode(fmt.id);
                    if (posterArtifact) updateBannerLive({ aspectMode: fmt.id });
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                    aspectMode === fmt.id
                      ? 'bg-[#2e5d3a] text-white border-emerald-400'
                      : 'bg-white/80 dark:bg-white/10 border-[#8e6a3a]/35'
                  }`}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <label className="block space-y-1">
                <span className="text-[11px] font-bold">Estilo gráfico</span>
                <select
                  value={graphicStyle}
                  onChange={(e) => {
                    const next = e.target.value as PosterGraphicStyleType;
                    setGraphicStyle(next);
                    if (posterArtifact) updateBannerLive({ graphicStyle: next });
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
                >
                  {POSTER_GRAPHIC_STYLES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold">Composición y retícula</span>
                <select
                  value={layoutStyle}
                  onChange={(e) => {
                    const next = e.target.value as PosterLayoutStyle;
                    setLayoutStyle(next);
                    if (posterArtifact) updateBannerLive({ layoutStyle: next });
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
                >
                  {POSTER_LAYOUTS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold">Tipografía</span>
                <select
                  value={typography}
                  onChange={(e) => {
                    const next = e.target.value as PosterTypographyStyle;
                    setTypography(next);
                    if (posterArtifact) updateBannerLive({ typography: next });
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
                >
                  {POSTER_TYPOGRAPHIES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[11px] font-bold">Símbolo visual integrador</span>
                <select
                  value={motif}
                  onChange={(e) => {
                    const next = e.target.value as TransmediaPosterArtifact['motif'];
                    setMotif(next);
                    if (posterArtifact) updateBannerLive({ motif: next });
                  }}
                  className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
                >
                  {POSTER_MOTIFS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {/* Palette Presets, Character Placement & Color Pickers */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap gap-1.5">
                {PALETTE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setPalette(preset.palette);
                      if (posterArtifact) updateBannerLive({ palette: preset.palette });
                    }}
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold bg-white/80 dark:bg-white/10 border border-[#8e6a3a]/35 cursor-pointer"
                  >
                    <span
                      className="w-3 h-3 rounded-sm border border-white/40"
                      style={{ backgroundColor: preset.palette.bgTop }}
                    />
                    <span>{preset.label}</span>
                  </button>
                ))}
                {(['center', 'spread', 'badge'] as const).map((pos) => (
                  <button
                    key={pos}
                    type="button"
                    onClick={() => {
                      setCharacterPlacement(pos);
                      if (posterArtifact) updateBannerLive({ characterPlacement: pos });
                    }}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold border cursor-pointer ${
                      characterPlacement === pos
                        ? 'bg-[#2e5d3a] text-white border-emerald-400'
                        : 'bg-black/5 dark:bg-white/10 border-[#8e6a3a]/30'
                    }`}
                  >
                    {pos === 'center' ? 'Centro' : pos === 'spread' ? 'Abanico' : 'Insignia'}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[11px]">
                <label className="inline-flex items-center gap-1">
                  <span>Fondo</span>
                  <input
                    type="color"
                    value={palette.bgTop}
                    onChange={(e) => {
                      const next = { ...palette, bgTop: e.target.value };
                      setPalette(next);
                      if (posterArtifact) updateBannerLive({ palette: next });
                    }}
                    className="w-6 h-5 rounded cursor-pointer"
                  />
                </label>
                <label className="inline-flex items-center gap-1">
                  <span>Acento</span>
                  <input
                    type="color"
                    value={palette.accent}
                    onChange={(e) => {
                      const next = { ...palette, accent: e.target.value };
                      setPalette(next);
                      if (posterArtifact) updateBannerLive({ palette: next });
                    }}
                    className="w-6 h-5 rounded cursor-pointer"
                  />
                </label>
                <label className="inline-flex items-center gap-1">
                  <span>Etiqueta</span>
                  <input
                    type="color"
                    value={palette.badgeBg}
                    onChange={(e) => {
                      const next = { ...palette, badgeBg: e.target.value };
                      setPalette(next);
                      if (posterArtifact) updateBannerLive({ palette: next });
                    }}
                    className="w-6 h-5 rounded cursor-pointer"
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="btn-generate-poster"
              disabled={posterLoading}
              onClick={() => void handleGenerateBanner()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] disabled:opacity-60 cursor-pointer shadow"
            >
              {posterLoading ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              ) : (
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>
                {posterLoading
                  ? 'Diseñando cartel y prompt maestro...'
                  : posterArtifact
                    ? 'Regenerar cartel'
                    : 'Generar cartel y prompt maestro'}
              </span>
            </button>

            {posterLoading && (
              <button
                type="button"
                data-testid="btn-cancel-poster"
                onClick={handleCancelBanner}
                className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cancelar</span>
              </button>
            )}
          </div>

          {posterLoading && posterStage && (
            <p
              data-testid="poster-loading-stage"
              className="text-[11px] font-medium text-[#21472b] dark:text-emerald-300"
            >
              {posterStage}
            </p>
          )}

          {posterError && (
            <div
              role="alert"
              data-testid="poster-error-alert"
              className="flex flex-wrap items-center justify-between gap-2 text-xs font-medium px-3 py-2.5 rounded-lg bg-rose-700/15 text-rose-950 dark:text-rose-200 border border-rose-600/35"
            >
              <span>{posterError}</span>
              <button
                type="button"
                data-testid="btn-retry-poster"
                onClick={() => void handleGenerateBanner()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-rose-700 text-white hover:bg-rose-800 cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Reintentar</span>
              </button>
            </div>
          )}

          {posterArtifact && (
            <div data-testid="banner-result-card" className="space-y-3 pt-1">
              {/* 1. Visual Poster Preview */}
              {posterArtifact.pngDataUrl && (
                <div className="rounded-xl overflow-hidden border-2 border-[#8e6a3a]/60 bg-[#140e08] shadow-xl">
                  <img
                    src={posterArtifact.pngDataUrl}
                    alt={posterArtifact.headline}
                    data-testid="poster-preview-image"
                    className="w-full h-auto object-contain max-h-[560px] mx-auto"
                  />
                </div>
              )}

              {/* 2. Poster Visual Download Actions */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="btn-download-poster-png"
                  onClick={() => void handleDownloadBannerPng()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#b77c1f] hover:bg-[#c88a27] cursor-pointer shadow-sm"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Descargar cartel (PNG)</span>
                </button>

                <button
                  type="button"
                  data-testid="btn-download-poster-pdf"
                  onClick={() => void handleDownloadBannerPdf()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Descargar cartel (PDF)</span>
                </button>
              </div>

              {/* 3. Single Unified Master Prompt Deliverable (ONLY Copy & Download prompt buttons) */}
              {posterArtifact.masterPrompt && (
                <section
                  data-testid="poster-master-prompt-card"
                  className="p-3.5 rounded-xl bg-[#fbf2dd] dark:bg-black/45 border border-[#8e6a3a]/45 space-y-2.5"
                >
                  <div className="space-y-0.5">
                    <h4 className="font-display text-xs sm:text-sm font-bold text-[#2d1d0e] dark:text-amber-100">
                      Prompt maestro para generar el cartel
                    </h4>
                    <p className="text-[11px] text-[#5a3b18] dark:text-amber-200/80">
                      Copia o descarga este prompt autónomo para generar una versión de estudio en cualquier generador de imágenes sin depender de archivos previos.
                    </p>
                  </div>

                  <textarea
                    readOnly
                    rows={10}
                    data-testid="textarea-master-prompt"
                    aria-label="Prompt maestro para generar el cartel"
                    value={posterArtifact.masterPrompt}
                    className="w-full px-3 py-2.5 rounded-lg border border-[#8e6a3a]/40 bg-white/95 dark:bg-black/50 text-xs leading-relaxed text-[#23160a] dark:text-amber-50 font-sans select-all"
                  />

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-testid="btn-copy-master-prompt"
                      onClick={() => void handleCopyMasterPrompt()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] cursor-pointer shadow-sm"
                    >
                      {promptCopied ? (
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                      )}
                      <span>{promptCopied ? 'Prompt copiado' : 'Copiar prompt'}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="btn-download-master-prompt"
                      onClick={() => void handleDownloadMasterPrompt()}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Descargar prompt</span>
                    </button>
                  </div>

                  {/* External AI Tools for generating the image or refining the script */}
                  <div
                    data-testid="poster-external-ai-links"
                    className="pt-2.5 border-t border-[#8e6a3a]/30 space-y-2"
                  >
                    <p className="text-[11px] font-semibold text-[#5a3b18] dark:text-amber-200/90">
                      Usa tu prompt en una IA para crear la imagen o mejorar el guion de la cuña:
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href="https://claude.ai/new"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="btn-prompt-ai-claude"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-[#241404] bg-gradient-to-b from-[#ffe28a] to-[#d99d26] hover:from-[#ffeba8] hover:to-[#e5aa32] border border-[#b77c1f]/60 shadow-sm transition-colors"
                      >
                        <span>Abrir Claude</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>

                      <a
                        href="https://www.luzia.com/"
                        target="_blank"
                        rel="noopener noreferrer"
                        data-testid="btn-prompt-ai-luzia"
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] border border-[#1f422b]/40 shadow-sm transition-colors"
                      >
                        <span>Abrir Luzia</span>
                        <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                      </a>
                    </div>
                  </div>
                </section>
              )}

              {(posterDownloadNotice || posterFallbackLink) && (
                <div
                  data-testid="poster-download-status"
                  className="flex flex-wrap items-center justify-between gap-2 text-[11px] px-2.5 py-2 rounded-lg bg-emerald-700/10 text-emerald-950 dark:text-emerald-200 border border-emerald-600/30"
                >
                  <span>{posterDownloadNotice}</span>
                  {posterFallbackLink && (
                    <a
                      href={posterFallbackLink.url}
                      download={posterFallbackLink.fileName}
                      data-testid="poster-direct-download-link"
                      className="inline-flex items-center gap-1 font-bold underline text-[#21472b] dark:text-emerald-300"
                    >
                      <Download className="w-3 h-3" aria-hidden="true" />
                      <span>Descarga directa ({posterFallbackLink.label})</span>
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
