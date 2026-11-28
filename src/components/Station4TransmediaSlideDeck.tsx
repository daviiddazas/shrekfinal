import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  FileAudio,
  FileText,
  Image as ImageIcon,
  Loader2,
  Mic,
  Palette,
  Radio,
  Search,
  Sparkles,
} from 'lucide-react';
import { audioService } from '../audio/audioService';
import {
  CHARACTER_REGISTRY,
  TRANSMEDIA_CHARACTER_IDS,
} from '../data/characterRegistry';
import {
  PALETTE_PRESETS,
  POSTER_TONE_MODULES,
  POSTER_VISUAL_STYLE_MODULES,
  RADIO_STYLE_MODULES,
  STEREOTYPE_MODULES,
  TARGET_AUDIENCE_MODULES,
} from '../data/promptBank';
import type {
  CharacterId,
  PosterLayoutStyle,
  PosterToneId,
  PosterTypographyStyle,
  PosterVisualStyleId,
  RadioStyleId,
  StereotypeType,
  StoryStation,
  TargetAudienceId,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from '../types/story';
import {
  dataUrlToBlob,
  downloadPosterPromptTxt,
  downloadRadioPromptTxt,
  generatePosterPdfBlob,
  triggerVerifiedDownload,
} from '../utils/fileExport';
import { renderBannerToPngDataUrl, renderPosterToPngDataUrl } from '../utils/posterRenderer';
import {
  PromptBankCatalogEntry,
  buildLocalPosterArtifactFromBank,
  buildLocalRadioDraftFromBank,
  buildPosterMasterPromptFromBank,
  buildRadioMasterPromptFromBank,
  getPromptBankStats,
} from '../utils/promptBankEngine';
import { countRadioScriptWords, sanitizeProductFilenamePrefix } from '../utils/storyLogic';
import { PadletPublishCard } from './PadletPublishCard';
import { PromptBankSearchPanel } from './PromptBankSearchPanel';

interface Station4TransmediaSlideDeckProps {
  station: StoryStation;
  radioArtifact: TransmediaRadioArtifact | null;
  posterArtifact: TransmediaPosterArtifact | null;
  onUpdateRadioArtifact: (artifact: TransmediaRadioArtifact | null) => void;
  onUpdatePosterArtifact: (artifact: TransmediaPosterArtifact | null) => void;
}

type ActivityViewMode = 'hub' | 'radio' | 'banner';

const SESSION_DRAFT_KEY = 'shrek_station4_visitor_draft_v1';

interface VisitorDraftState {
  groupId: string;
  stereotype: StereotypeType;
  specificThemeId: string;
  selectedChars: CharacterId[];
  studentIdea: string;
  criticalStance: string;
  targetAudienceId: TargetAudienceId;
  radioTitle: string;
  radioStyleId: RadioStyleId;
  posterTitle: string;
  communicativeObjective: string;
  visualStyleId: PosterVisualStyleId;
  toneId: PosterToneId;
  aspectMode: 'cartel' | 'banner';
  layoutStyle: PosterLayoutStyle;
  typography: PosterTypographyStyle;
  motif: TransmediaPosterArtifact['motif'];
  characterPlacement: 'center' | 'spread' | 'badge';
  palette: TransmediaPosterArtifact['palette'];
}

function loadVisitorDraft(
  radioArtifact: TransmediaRadioArtifact | null,
  posterArtifact: TransmediaPosterArtifact | null,
): VisitorDraftState {
  const defaultState: VisitorDraftState = {
    groupId: radioArtifact?.groupId || posterArtifact?.groupId || 'Grupo1',
    stereotype: radioArtifact?.stereotype || posterArtifact?.stereotype || 'belleza',
    specificThemeId: STEREOTYPE_MODULES.belleza.specificThemes[0].id,
    selectedChars: radioArtifact?.characters || posterArtifact?.characters || ['shrek', 'fiona'],
    studentIdea: radioArtifact?.studentIdeas || posterArtifact?.studentIdeas || '',
    criticalStance: radioArtifact?.criticalStance || posterArtifact?.criticalStance || '',
    targetAudienceId:
      radioArtifact?.targetAudienceId || posterArtifact?.targetAudienceId || 'jovenes',
    radioTitle: radioArtifact?.title || '',
    radioStyleId: radioArtifact?.radioStyleId || 'reflexivo',
    posterTitle: posterArtifact?.headline || '',
    communicativeObjective: posterArtifact?.communicativePurpose || '',
    visualStyleId: posterArtifact?.visualStyleId || 'publicidad_social',
    toneId: posterArtifact?.toneId || 'reflexivo',
    aspectMode: posterArtifact?.aspectMode || 'cartel',
    layoutStyle: posterArtifact?.layoutStyle || 'hero_top',
    typography: posterArtifact?.typography || 'classic_serif',
    motif: posterArtifact?.motif || 'mirror',
    characterPlacement: posterArtifact?.characterPlacement || 'center',
    palette: posterArtifact?.palette || PALETTE_PRESETS[0].palette,
  };

  if (typeof window === 'undefined') return defaultState;
  try {
    const raw = window.sessionStorage.getItem(SESSION_DRAFT_KEY);
    if (!raw) return defaultState;
    const parsed = JSON.parse(raw) as Partial<VisitorDraftState>;
    const validSt: StereotypeType =
      parsed.stereotype && parsed.stereotype in STEREOTYPE_MODULES
        ? parsed.stereotype
        : defaultState.stereotype;
    return {
      ...defaultState,
      ...parsed,
      stereotype: validSt,
      selectedChars:
        Array.isArray(parsed.selectedChars) && parsed.selectedChars.length > 0
          ? parsed.selectedChars.slice(0, 4)
          : defaultState.selectedChars,
      palette: parsed.palette?.bgTop ? parsed.palette : defaultState.palette,
    };
  } catch {
    return defaultState;
  }
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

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

export const Station4TransmediaSlideDeck: React.FC<Station4TransmediaSlideDeckProps> = ({
  station,
  radioArtifact,
  posterArtifact,
  onUpdateRadioArtifact,
  onUpdatePosterArtifact,
}) => {
  const initialDraft = useMemo(
    () => loadVisitorDraft(radioArtifact, posterArtifact),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const [activityView, setActivityView] = useState<ActivityViewMode>('hub');
  const [showBankSearch, setShowBankSearch] = useState<boolean>(false);

  // Visitor-isolated customization state (persists in sessionStorage across editing)
  const [groupId, setGroupId] = useState<string>(initialDraft.groupId);
  const [stereotype, setStereotype] = useState<StereotypeType>(initialDraft.stereotype);
  const [specificThemeId, setSpecificThemeId] = useState<string>(initialDraft.specificThemeId);
  const [selectedChars, setSelectedChars] = useState<CharacterId[]>(initialDraft.selectedChars);
  const [studentIdea, setStudentIdea] = useState<string>(initialDraft.studentIdea);
  const [criticalStance, setCriticalStance] = useState<string>(initialDraft.criticalStance);
  const [targetAudienceId, setTargetAudienceId] = useState<TargetAudienceId>(
    initialDraft.targetAudienceId,
  );
  const [failedCharImages, setFailedCharImages] = useState<Record<string, boolean>>({});

  // Activity 1: Cuña Radial state
  const [radioTitle, setRadioTitle] = useState<string>(initialDraft.radioTitle);
  const [radioStyleId, setRadioStyleId] = useState<RadioStyleId>(initialDraft.radioStyleId);
  const [radioStep, setRadioStep] = useState<'edit' | 'result'>(
    radioArtifact?.masterPrompt ? 'result' : 'edit',
  );
  const [radioPromptCopied, setRadioPromptCopied] = useState(false);
  const [radioDownloadNotice, setRadioDownloadNotice] = useState<string | null>(null);
  const [radioPlaying, setRadioPlaying] = useState(false);
  const [wavLoading, setWavLoading] = useState(false);
  const [wavNotice, setWavNotice] = useState<string | null>(null);

  // Activity 2: Cartel Publicitario state
  const [posterTitle, setPosterTitle] = useState<string>(initialDraft.posterTitle);
  const [communicativeObjective, setCommunicativeObjective] = useState<string>(
    initialDraft.communicativeObjective,
  );
  const [visualStyleId, setVisualStyleId] = useState<PosterVisualStyleId>(
    initialDraft.visualStyleId,
  );
  const [toneId, setToneId] = useState<PosterToneId>(initialDraft.toneId);
  const [aspectMode, setAspectMode] = useState<'cartel' | 'banner'>(initialDraft.aspectMode);
  const [layoutStyle, setLayoutStyle] = useState<PosterLayoutStyle>(initialDraft.layoutStyle);
  const [typography, setTypography] = useState<PosterTypographyStyle>(initialDraft.typography);
  const [motif, setMotif] = useState<TransmediaPosterArtifact['motif']>(initialDraft.motif);
  const [characterPlacement, setCharacterPlacement] = useState<'center' | 'spread' | 'badge'>(
    initialDraft.characterPlacement,
  );
  const [palette, setPalette] = useState<TransmediaPosterArtifact['palette']>(initialDraft.palette);
  const [posterStep, setPosterStep] = useState<'edit' | 'result'>(
    posterArtifact?.masterPrompt ? 'result' : 'edit',
  );
  const [posterPromptCopied, setPosterPromptCopied] = useState(false);
  const [posterDownloadNotice, setPosterDownloadNotice] = useState<string | null>(null);
  const [posterVisualNotice, setPosterVisualNotice] = useState<string | null>(null);

  const formTopRef = useRef<HTMLDivElement | null>(null);
  const resultTopRef = useRef<HTMLDivElement | null>(null);
  const renderSeqRef = useRef(0);

  const bankStats = useMemo(() => getPromptBankStats(), []);
  const currentStereotypeMod = STEREOTYPE_MODULES[stereotype];
  const filePrefix = useMemo(() => sanitizeProductFilenamePrefix(groupId), [groupId]);

  // Save visitor-private session draft automatically
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const payload: VisitorDraftState = {
      groupId,
      stereotype,
      specificThemeId,
      selectedChars,
      studentIdea,
      criticalStance,
      targetAudienceId,
      radioTitle,
      radioStyleId,
      posterTitle,
      communicativeObjective,
      visualStyleId,
      toneId,
      aspectMode,
      layoutStyle,
      typography,
      motif,
      characterPlacement,
      palette,
    };
    try {
      window.sessionStorage.setItem(SESSION_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore restricted storage environments
    }
  }, [
    groupId,
    stereotype,
    specificThemeId,
    selectedChars,
    studentIdea,
    criticalStance,
    targetAudienceId,
    radioTitle,
    radioStyleId,
    posterTitle,
    communicativeObjective,
    visualStyleId,
    toneId,
    aspectMode,
    layoutStyle,
    typography,
    motif,
    characterPlacement,
    palette,
  ]);

  // Keep specificThemeId synchronized when stereotype changes
  const handleSelectStereotype = (nextSt: StereotypeType) => {
    setStereotype(nextSt);
    const mod = STEREOTYPE_MODULES[nextSt];
    setSpecificThemeId(mod.specificThemes[0].id);
    setMotif(mod.defaultMotif);
  };

  const toggleCharacter = (cid: CharacterId) => {
    setSelectedChars((prev) => {
      if (prev.includes(cid)) {
        if (prev.length === 1) return prev;
        return prev.filter((item) => item !== cid);
      }
      return [...prev, cid].slice(0, 4);
    });
  };

  const scrollToRef = (ref: React.RefObject<HTMLDivElement | null>) => {
    window.setTimeout(() => {
      ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 40);
  };

  // --- ACTIVITY 1: 100% LOCAL PROMPT BANK GENERATION (ZERO GEMINI DEPENDENCY) ---
  const handleGenerateRadioPrompt = () => {
    setRadioDownloadNotice(null);
    setWavNotice(null);
    const req = {
      groupId: groupId.trim() || 'Grupo1',
      stereotype,
      specificThemeId,
      characters: selectedChars,
      studentIdea,
      criticalStance,
      targetAudienceId,
      radioStyleId,
      customTitle: radioTitle,
    };
    const built = buildRadioMasterPromptFromBank(req);
    const localArtifact = buildLocalRadioDraftFromBank(req, built.prompt, built.combinationCode);
    onUpdateRadioArtifact(localArtifact);
    setRadioStep('result');
    scrollToRef(resultTopRef);
  };

  const handleCopyRadioPrompt = async () => {
    const text = radioArtifact?.masterPrompt?.trim();
    if (!text) return;
    const ok = await copyTextSafely(text);
    if (ok) {
      setRadioPromptCopied(true);
      window.setTimeout(() => setRadioPromptCopied(false), 2400);
    } else {
      setRadioDownloadNotice(
        'No se pudo copiar automáticamente. Selecciona el texto del recuadro o usa DESCARGAR PROMPT.',
      );
    }
  };

  const handleDownloadRadioPrompt = async () => {
    const text = radioArtifact?.masterPrompt?.trim();
    if (!text) return;
    setRadioDownloadNotice(null);
    const res = await downloadRadioPromptTxt(text);
    if (!res.ok) {
      setRadioDownloadNotice(res.error || 'No se pudo iniciar la descarga del archivo TXT.');
      return;
    }
    setRadioDownloadNotice(
      `Prompt descargado en tu dispositivo: ${res.fileName} (${res.bytes} bytes).`,
    );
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
        id: `radio-bank-${i}`,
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

  const handleDownloadRealRadioWav = async () => {
    if (!radioArtifact || radioArtifact.lines.length === 0) return;
    setWavLoading(true);
    setWavNotice(null);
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
          'El servicio de grabación WAV no está disponible en este momento. Puedes copiar o descargar tu prompt completo (.txt) y escuchar la lectura con las voces del navegador.',
        );
        return;
      }
      const dl = await triggerVerifiedDownload({
        blob: res.blob,
        fileName: `${filePrefix}_cuna_radial.wav`,
        expectedKind: 'wav',
      });
      if (!dl.ok) {
        setWavNotice(dl.error || 'No fue posible verificar el audio WAV generado.');
        return;
      }
      setWavNotice(
        `Audio WAV descargado: ${dl.fileName} (${Math.max(1, Math.round(dl.bytes / 1024))} KB).`,
      );
    } finally {
      setWavLoading(false);
    }
  };

  // --- ACTIVITY 2: 100% LOCAL PROMPT BANK + LOCAL CANVAS POSTER (ZERO GEMINI DEPENDENCY) ---
  const reRenderLocalPoster = async (artifact: TransmediaPosterArtifact) => {
    const seq = ++renderSeqRef.current;
    const immediateUrl = renderPosterToPngDataUrl(artifact);
    onUpdatePosterArtifact({ ...artifact, pngDataUrl: immediateUrl });
    const fullUrl = await renderBannerToPngDataUrl(artifact);
    if (seq === renderSeqRef.current && fullUrl) {
      onUpdatePosterArtifact({ ...artifact, pngDataUrl: fullUrl });
    }
  };

  const handleGeneratePosterPrompt = async () => {
    setPosterDownloadNotice(null);
    setPosterVisualNotice(null);
    const req = {
      groupId: groupId.trim() || 'Grupo1',
      stereotype,
      specificThemeId,
      characters: selectedChars,
      studentIdea,
      criticalStance,
      communicativeObjective,
      targetAudienceId,
      visualStyleId,
      toneId,
      customTitle: posterTitle,
      aspectMode,
      layoutStyle,
      typography,
      motif,
      characterPlacement,
      palette,
    };
    const artifact = buildLocalPosterArtifactFromBank(req);
    setPosterStep('result');
    await reRenderLocalPoster(artifact);
    scrollToRef(resultTopRef);
  };

  const handleCopyPosterPrompt = async () => {
    const text = posterArtifact?.masterPrompt?.trim();
    if (!text) return;
    const ok = await copyTextSafely(text);
    if (ok) {
      setPosterPromptCopied(true);
      window.setTimeout(() => setPosterPromptCopied(false), 2400);
    } else {
      setPosterDownloadNotice(
        'No se pudo copiar automáticamente. Selecciona el texto del recuadro o usa DESCARGAR PROMPT.',
      );
    }
  };

  const handleDownloadPosterPrompt = async () => {
    const text = posterArtifact?.masterPrompt?.trim();
    if (!text) return;
    setPosterDownloadNotice(null);
    const res = await downloadPosterPromptTxt(text);
    if (!res.ok) {
      setPosterDownloadNotice(res.error || 'No se pudo iniciar la descarga del archivo TXT.');
      return;
    }
    setPosterDownloadNotice(
      `Prompt publicitario descargado en tu dispositivo: ${res.fileName} (${res.bytes} bytes).`,
    );
  };

  const handleDownloadPosterPng = async () => {
    if (!posterArtifact) return;
    setPosterVisualNotice(null);
    try {
      const pngDataUrl =
        posterArtifact.pngDataUrl || renderPosterToPngDataUrl({ ...posterArtifact, aspectMode });
      const blob = dataUrlToBlob(pngDataUrl);
      const res = await triggerVerifiedDownload({
        blob,
        fileName: `${filePrefix}_cartel_un_reino_sin_etiquetas.png`,
        expectedKind: 'png',
      });
      if (!res.ok) {
        setPosterVisualNotice(res.error || 'No se pudo exportar la imagen PNG del cartel.');
        return;
      }
      setPosterVisualNotice(
        `Cartel PNG descargado: ${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB).`,
      );
    } catch (err) {
      setPosterVisualNotice(
        err instanceof Error ? err.message : 'No fue posible descargar el cartel en PNG.',
      );
    }
  };

  const handleDownloadPosterPdf = async () => {
    if (!posterArtifact) return;
    setPosterVisualNotice(null);
    try {
      const pngDataUrl =
        posterArtifact.pngDataUrl || renderPosterToPngDataUrl({ ...posterArtifact, aspectMode });
      const pdfBlob = generatePosterPdfBlob(pngDataUrl, {
        ...posterArtifact,
        aspectMode,
        groupId: filePrefix,
      });
      const res = await triggerVerifiedDownload({
        blob: pdfBlob,
        fileName: `${filePrefix}_cartel_un_reino_sin_etiquetas.pdf`,
        expectedKind: 'pdf',
      });
      if (!res.ok) {
        setPosterVisualNotice(res.error || 'No se pudo exportar el cartel en PDF.');
        return;
      }
      setPosterVisualNotice(
        `Cartel PDF descargado: ${res.fileName} (${Math.max(1, Math.round(res.bytes / 1024))} KB).`,
      );
    } catch (err) {
      setPosterVisualNotice(
        err instanceof Error ? err.message : 'No fue posible exportar el cartel en PDF.',
      );
    }
  };

  // Apply a combination chosen from the internal Prompt Bank Search Panel
  const handleApplyCatalogEntry = (entry: PromptBankCatalogEntry) => {
    setStereotype(entry.stereotype);
    setSpecificThemeId(entry.specificThemeId);
    setSelectedChars(entry.characters);
    setTargetAudienceId(entry.targetAudienceId);
    setStudentIdea(entry.defaultIdea);
    setCriticalStance(entry.defaultStance);
    setMotif(STEREOTYPE_MODULES[entry.stereotype].defaultMotif);

    if (entry.activity === 'radio') {
      const styleId: RadioStyleId =
        entry.styleOrToneId in RADIO_STYLE_MODULES
          ? (entry.styleOrToneId as RadioStyleId)
          : 'reflexivo';
      setRadioStyleId(styleId);
      setRadioTitle(entry.title);
      const req = {
        groupId: groupId.trim() || 'Grupo1',
        stereotype: entry.stereotype,
        specificThemeId: entry.specificThemeId,
        characters: entry.characters,
        studentIdea: entry.defaultIdea,
        criticalStance: entry.defaultStance,
        targetAudienceId: entry.targetAudienceId,
        radioStyleId: styleId,
        customTitle: entry.title,
      };
      const built = buildRadioMasterPromptFromBank(req);
      onUpdateRadioArtifact(buildLocalRadioDraftFromBank(req, built.prompt, built.combinationCode));
      setActivityView('radio');
      setRadioStep('result');
      setShowBankSearch(false);
    } else {
      const vStyle: PosterVisualStyleId =
        entry.styleOrToneId in POSTER_VISUAL_STYLE_MODULES
          ? (entry.styleOrToneId as PosterVisualStyleId)
          : 'publicidad_social';
      const pTone: PosterToneId = entry.secondaryToneId ?? 'reflexivo';
      const styleMod = POSTER_VISUAL_STYLE_MODULES[vStyle];
      setVisualStyleId(vStyle);
      setToneId(pTone);
      setLayoutStyle(styleMod.recommendedLayout);
      setTypography(styleMod.recommendedTypography);
      setPosterTitle(STEREOTYPE_MODULES[entry.stereotype].defaultPosterHeadline);
      const artifact = buildLocalPosterArtifactFromBank({
        groupId: groupId.trim() || 'Grupo1',
        stereotype: entry.stereotype,
        specificThemeId: entry.specificThemeId,
        characters: entry.characters,
        studentIdea: entry.defaultIdea,
        criticalStance: entry.defaultStance,
        communicativeObjective: STEREOTYPE_MODULES[entry.stereotype].communicativeObjective,
        targetAudienceId: entry.targetAudienceId,
        visualStyleId: vStyle,
        toneId: pTone,
        aspectMode,
        layoutStyle: styleMod.recommendedLayout,
        typography: styleMod.recommendedTypography,
        motif: STEREOTYPE_MODULES[entry.stereotype].defaultMotif,
        characterPlacement,
        palette,
      });
      setActivityView('banner');
      setPosterStep('result');
      setShowBankSearch(false);
      void reRenderLocalPoster(artifact);
    }
  };

  // --- HUB VIEW ---
  if (activityView === 'hub') {
    return (
      <div data-testid="station-4-transmedia" className="space-y-3.5 pt-1">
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
                {radioArtifact?.masterPrompt && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-700/15 text-emerald-900 dark:text-emerald-200">
                    Prompt listo
                  </span>
                )}
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#2b1c0e] dark:text-amber-100">
                CREA UNA CUÑA RADIAL
              </h3>
              <p className="text-xs leading-relaxed text-[#463119] dark:text-amber-100/85">
                {station.radioIntro ||
                  '¡El reino necesita una nueva voz! Construye el prompt completo de tu cuña radial (25 a 30 segundos) desde el banco interno, cópialo, descárgalo en TXT y publícalo en Padlet.'}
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

          {/* ACTIVIDAD 2: CARTEL PUBLICITARIO */}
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
                {posterArtifact?.masterPrompt && (
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-700/15 text-amber-900 dark:text-amber-200">
                    Prompt listo
                  </span>
                )}
              </div>
              <h3 className="font-display text-sm sm:text-base font-bold text-[#2b1c0e] dark:text-amber-100">
                DISEÑA UN CARTEL CRÍTICO
              </h3>
              <p className="text-xs leading-relaxed text-[#463119] dark:text-amber-100/85">
                {station.posterIntro ||
                  '¡Es hora de cambiar la imagen del reino! Crea tu prompt publicitario completo con mensaje crítico desarrollado y dirección creativa profesional, descárgalo y compártelo en Padlet.'}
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

        {/* Internal Prompt Bank Search Toggle */}
        <div className="space-y-2.5">
          <button
            type="button"
            data-testid="btn-toggle-prompt-bank-search"
            aria-expanded={showBankSearch}
            onClick={() => setShowBankSearch((prev) => !prev)}
            className="w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-[#8e6a3a]/45 bg-white/75 dark:bg-black/35 hover:bg-white dark:hover:bg-black/50 text-xs font-bold text-[#2d1d0e] dark:text-amber-100 cursor-pointer transition-colors"
          >
            <span className="inline-flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[#2e5d3a] dark:text-emerald-300" aria-hidden="true" />
              <span>
                Explorar y buscar en el Banco Interno de Prompts (
                {bankStats.totalCombinations.toLocaleString('es-ES')} combinaciones)
              </span>
            </span>
            <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
          </button>

          {showBankSearch && (
            <PromptBankSearchPanel onApplyEntry={handleApplyCatalogEntry} />
          )}
        </div>
      </div>
    );
  }

  const isRadio = activityView === 'radio';
  const activeStep = isRadio ? radioStep : posterStep;
  const radioWordCount = radioArtifact ? countRadioScriptWords(radioArtifact.lines) : 0;

  return (
    <div data-testid="station-4-transmedia" className="space-y-4">
      <div ref={formTopRef} />

      {/* Header bar */}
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
          {isRadio
            ? 'ACTIVIDAD 1 · CUÑA RADIAL'
            : 'ACTIVIDAD 2 · CARTEL PUBLICITARIO'}
        </span>

        <button
          type="button"
          data-testid="btn-toggle-inline-bank-search"
          aria-expanded={showBankSearch}
          onClick={() => setShowBankSearch((prev) => !prev)}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-bold bg-[#2e5d3a]/15 text-[#21472b] dark:text-emerald-200 border border-[#2e5d3a]/35 hover:bg-[#2e5d3a]/25 cursor-pointer"
        >
          <Search className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{showBankSearch ? 'Ocultar banco' : 'Buscar en el banco'}</span>
        </button>
      </div>

      {/* Inline Search Panel when opened */}
      {showBankSearch && (
        <PromptBankSearchPanel
          initialActivity={isRadio ? 'radio' : 'poster'}
          onApplyEntry={handleApplyCatalogEntry}
        />
      )}

      {/* Instructions */}
      <section
        data-testid="activity-instructions"
        className="p-3.5 rounded-xl border border-[#8e6a3a]/45 bg-[#2e5d3a]/10 dark:bg-emerald-950/35 space-y-1.5"
      >
        <h3 className="text-xs font-display font-bold uppercase tracking-wide text-[#21472b] dark:text-emerald-300">
          INSTRUCCIONES · BANCO INTERNO DE PROMPTS
        </h3>
        {isRadio ? (
          <p className="text-xs leading-relaxed text-[#2d1d0e] dark:text-amber-50/95">
            Personaliza tu estereotipo, personajes, idea inicial, postura crítica, público y estilo de cuña (25 a 30 segundos, 30 a 70 palabras habladas). El banco interno construirá al instante tu prompt completo sin depender de IA externa, listo para copiar, descargar en TXT y llevar a producción.
          </p>
        ) : (
          <p className="text-xs leading-relaxed text-[#2d1d0e] dark:text-amber-50/95">
            Combina el estereotipo, personajes, idea inicial, postura crítica, público, estilo visual y tono comunicativo. El banco interno redactará un prompt publicitario profesional y autónomo (con mensaje crítico de 80 a 140 palabras y dirección creativa completa), además de una vista previa visual descargable.
          </p>
        )}
      </section>

      {/* FORMULARIO DE PERSONALIZACIÓN (visible in edit step, or collapsed neatly with VOLVER A EDITAR) */}
      {activeStep === 'edit' && (
        <div
          data-testid={isRadio ? 'radio-customization-form' : 'poster-customization-form'}
          className="p-3.5 sm:p-4 rounded-xl border border-[#8e6a3a]/40 bg-white/80 dark:bg-black/35 space-y-4"
        >
          {/* Optional Group Name + Optional Custom Title */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
                Nombre del grupo o estudiante (opcional)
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

            <label className="block space-y-1">
              <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
                {isRadio ? 'Título tentativo de la cuña (opcional)' : 'Título tentativo del cartel (opcional)'}
              </span>
              <input
                type="text"
                data-testid="input-transmedia-title"
                value={isRadio ? radioTitle : posterTitle}
                onChange={(e) =>
                  isRadio ? setRadioTitle(e.target.value) : setPosterTitle(e.target.value)
                }
                placeholder={
                  isRadio
                    ? 'Ej. Más allá del espejo en Muy Muy Lejano'
                    : 'Ej. Ningún molde define cuánto vales'
                }
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/45 bg-white dark:bg-black/40 text-xs"
              />
            </label>
          </div>

          {/* 1. Stereotype Selector + Specific Theme */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
              1. Estereotipo o problemática
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {(Object.keys(STEREOTYPE_MODULES) as StereotypeType[]).map((stId) => {
                const mod = STEREOTYPE_MODULES[stId];
                const isSelected = stereotype === stId;
                return (
                  <button
                    key={stId}
                    type="button"
                    data-testid={`stereotype-option-${stId}`}
                    aria-pressed={isSelected}
                    onClick={() => handleSelectStereotype(stId)}
                    className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-[#b77c1f] text-white border-[#ffe49e] shadow-sm'
                        : 'bg-white/90 dark:bg-white/10 text-[#2b1c0e] dark:text-amber-100 border-[#8e6a3a]/35 hover:bg-white'
                    }`}
                  >
                    <span className="block text-xs font-bold">{mod.label}</span>
                    <span
                      className={`block text-[10.5px] leading-snug mt-0.5 ${
                        isSelected ? 'text-amber-50' : 'text-[#5a3b18]/85 dark:text-amber-200/75'
                      }`}
                    >
                      {mod.description}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Specific sub-theme selector */}
            <label className="block space-y-1 pt-0.5">
              <span className="text-[11px] font-bold text-[#5a3b18] dark:text-amber-200">
                Enfoque o tema específico
              </span>
              <select
                data-testid="select-specific-theme"
                value={specificThemeId}
                onChange={(e) => setSpecificThemeId(e.target.value)}
                className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
              >
                {currentStereotypeMod.specificThemes.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* 2. Characters Selector */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
              2. Personajes participantes ({selectedChars.length}/4 seleccionados)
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
                    aria-pressed={active}
                    title={`${entry.displayName} · ${entry.role}`}
                    onClick={() => toggleCharacter(cid)}
                    className={`flex flex-col items-center gap-1 p-1.5 rounded-lg border text-center cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#2e5d3a] text-white border-emerald-300 shadow-sm'
                        : 'bg-white/90 dark:bg-black/35 text-[#2b1c0e] dark:text-amber-100 border-[#8e6a3a]/30 hover:bg-white'
                    }`}
                  >
                    <div
                      className="w-9 h-9 rounded-md overflow-hidden flex items-center justify-center text-[11px] font-bold text-white shrink-0 border border-white/25"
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
          </div>

          {/* 3. Idea inicial */}
          <label className="block space-y-1">
            <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
              3. Idea inicial del estudiante o grupo
            </span>
            <textarea
              rows={3}
              data-testid="textarea-transmedia-ideas"
              value={studentIdea}
              onChange={(e) => setStudentIdea(e.target.value)}
              placeholder={
                isRadio
                  ? 'Explica qué quieres comunicar en tu cuña radial, qué situación o diálogo imaginas con estos personajes...'
                  : 'Explica tu propuesta visual y comunicativa para el cartel: qué quieres mostrar y qué mensaje quieres posicionar...'
              }
              className="w-full px-2.5 py-2 rounded-lg border border-[#8e6a3a]/45 bg-white dark:bg-black/40 text-xs leading-relaxed"
            />
          </label>

          {/* 4. Postura crítica */}
          <div className="space-y-1.5">
            <label className="block space-y-1">
              <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
                4. Postura crítica del grupo
              </span>
              <textarea
                rows={3}
                data-testid="textarea-critical-stance"
                value={criticalStance}
                onChange={(e) => setCriticalStance(e.target.value)}
                placeholder="¿Qué estereotipo o prejuicio cuestionan? ¿Qué reflexión o transformación de mirada quieren provocar?"
                className="w-full px-2.5 py-2 rounded-lg border border-[#8e6a3a]/45 bg-white dark:bg-black/40 text-xs leading-relaxed"
              />
            </label>
            <div className="flex flex-wrap gap-1.5">
              {currentStereotypeMod.criticalStancePresets.map((preset, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCriticalStance(preset)}
                  className="px-2 py-1 rounded-md text-[10.5px] font-medium bg-amber-500/15 hover:bg-amber-500/25 border border-amber-700/30 text-left text-[#462d0f] dark:text-amber-100 cursor-pointer"
                >
                  + Usar idea base {idx + 1}
                </button>
              ))}
            </div>
          </div>

          {/* 5. Público destinatario */}
          <div className="space-y-1.5">
            <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
              5. Público destinatario
            </span>
            <div className="grid grid-cols-2 gap-1.5">
              {(Object.keys(TARGET_AUDIENCE_MODULES) as TargetAudienceId[]).map((audId) => {
                const mod = TARGET_AUDIENCE_MODULES[audId];
                const active = targetAudienceId === audId;
                return (
                  <button
                    key={audId}
                    type="button"
                    data-testid={`audience-option-${audId}`}
                    aria-pressed={active}
                    onClick={() => setTargetAudienceId(audId)}
                    className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                      active
                        ? 'bg-[#2e5d3a] text-white border-emerald-300 shadow-sm'
                        : 'bg-white/90 dark:bg-white/10 border-[#8e6a3a]/35 hover:bg-white'
                    }`}
                  >
                    <span className="block text-xs font-bold">{mod.label}</span>
                    <span
                      className={`block text-[10px] leading-snug mt-0.5 ${
                        active ? 'text-emerald-50' : 'text-[#5a3b18]/80 dark:text-amber-200/75'
                      }`}
                    >
                      {mod.description}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 6. Activity-specific options */}
          {isRadio ? (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200">
                  6. Estilo de la cuña radial
                </span>
                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-bold bg-[#2e5d3a]/15 text-[#21472b] dark:text-emerald-200">
                  Duración fija: 25 a 30 segundos (30–70 palabras)
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(Object.keys(RADIO_STYLE_MODULES) as RadioStyleId[]).map((stId) => {
                  const mod = RADIO_STYLE_MODULES[stId];
                  const active = radioStyleId === stId;
                  return (
                    <button
                      key={stId}
                      type="button"
                      data-testid={`radio-style-${stId}`}
                      aria-pressed={active}
                      onClick={() => setRadioStyleId(stId)}
                      className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#b77c1f] text-white border-[#ffe49e] shadow-sm'
                          : 'bg-white/90 dark:bg-white/10 border-[#8e6a3a]/35 hover:bg-white'
                      }`}
                    >
                      <span className="block text-xs font-bold">{mod.label}</span>
                      <span
                        className={`block text-[10px] leading-snug mt-0.5 ${
                          active ? 'text-amber-50' : 'text-[#5a3b18]/80 dark:text-amber-200/75'
                        }`}
                      >
                        {mod.description}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* BIG PRIMARY BUTTON: GENERAR MI PROMPT */}
              <div className="pt-2">
                <button
                  type="button"
                  data-testid="btn-generate-radio"
                  onClick={handleGenerateRadioPrompt}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-display text-sm font-bold tracking-wide text-white bg-[#2e5d3a] hover:bg-[#387147] border-2 border-[#1b3a23] shadow-lg cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>GENERAR MI PROMPT</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Objetivo comunicativo */}
              <label className="block space-y-1">
                <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
                  6. Objetivo comunicativo (opcional)
                </span>
                <input
                  type="text"
                  data-testid="input-poster-purpose"
                  value={communicativeObjective}
                  onChange={(e) => setCommunicativeObjective(e.target.value)}
                  placeholder="Ej. Sensibilizar para que nadie sea juzgado por su apariencia ni origen"
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/40 text-xs"
                />
              </label>

              {/* Estilo visual (8 styles) */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
                  7. Estilo visual del cartel
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {(Object.keys(POSTER_VISUAL_STYLE_MODULES) as PosterVisualStyleId[]).map(
                    (vsId) => {
                      const mod = POSTER_VISUAL_STYLE_MODULES[vsId];
                      const active = visualStyleId === vsId;
                      return (
                        <button
                          key={vsId}
                          type="button"
                          data-testid={`poster-visual-style-${vsId}`}
                          aria-pressed={active}
                          onClick={() => {
                            setVisualStyleId(vsId);
                            setLayoutStyle(mod.recommendedLayout);
                            setTypography(mod.recommendedTypography);
                          }}
                          className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#2e5d3a] text-white border-emerald-300 shadow-sm'
                              : 'bg-white/90 dark:bg-white/10 border-[#8e6a3a]/35 hover:bg-white'
                          }`}
                        >
                          <span className="block text-xs font-bold">{mod.label}</span>
                          <span
                            className={`block text-[10px] leading-snug mt-0.5 ${
                              active ? 'text-emerald-50' : 'text-[#5a3b18]/80 dark:text-amber-200/75'
                            }`}
                          >
                            {mod.description}
                          </span>
                        </button>
                      );
                    },
                  )}
                </div>
              </div>

              {/* Tono comunicativo (6 tones) */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
                  8. Tono comunicativo
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                  {(Object.keys(POSTER_TONE_MODULES) as PosterToneId[]).map((tId) => {
                    const mod = POSTER_TONE_MODULES[tId];
                    const active = toneId === tId;
                    return (
                      <button
                        key={tId}
                        type="button"
                        data-testid={`poster-tone-${tId}`}
                        aria-pressed={active}
                        onClick={() => setToneId(tId)}
                        className={`p-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#b77c1f] text-white border-[#ffe49e] shadow-sm'
                            : 'bg-white/90 dark:bg-white/10 border-[#8e6a3a]/35 hover:bg-white'
                        }`}
                      >
                        <span className="block text-xs font-bold">{mod.label}</span>
                        <span
                          className={`block text-[10px] leading-snug mt-0.5 ${
                            active ? 'text-amber-50' : 'text-[#5a3b18]/80 dark:text-amber-200/75'
                          }`}
                        >
                          {mod.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Format, Palette & Visual Details */}
              <div className="p-3 rounded-lg border border-[#8e6a3a]/30 bg-black/5 dark:bg-white/5 space-y-2.5">
                <span className="text-[11px] font-bold uppercase text-[#5a3b18] dark:text-amber-200 block">
                  9. Formato, paleta y composición (opcional)
                </span>

                <div className="flex flex-wrap items-center gap-1.5">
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
                      onClick={() => setAspectMode(fmt.id)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-bold border cursor-pointer ${
                        aspectMode === fmt.id
                          ? 'bg-[#2e5d3a] text-white border-emerald-400'
                          : 'bg-white/85 dark:bg-white/10 border-[#8e6a3a]/35'
                      }`}
                    >
                      {fmt.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <label className="block space-y-0.5">
                    <span className="text-[10.5px] font-bold">Composición</span>
                    <select
                      value={layoutStyle}
                      onChange={(e) => setLayoutStyle(e.target.value as PosterLayoutStyle)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/35 bg-white dark:bg-black/40 text-xs"
                    >
                      {POSTER_LAYOUTS.map((l) => (
                        <option key={l.id} value={l.id}>
                          {l.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-0.5">
                    <span className="text-[10.5px] font-bold">Tipografía</span>
                    <select
                      value={typography}
                      onChange={(e) => setTypography(e.target.value as PosterTypographyStyle)}
                      className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/35 bg-white dark:bg-black/40 text-xs"
                    >
                      {POSTER_TYPOGRAPHIES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-0.5">
                    <span className="text-[10.5px] font-bold">Símbolo visual</span>
                    <select
                      value={motif}
                      onChange={(e) =>
                        setMotif(e.target.value as TransmediaPosterArtifact['motif'])
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/35 bg-white dark:bg-black/40 text-xs"
                    >
                      {POSTER_MOTIFS.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {PALETTE_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => setPalette(preset.palette)}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-[11px] font-semibold border cursor-pointer ${
                        palette.bgTop === preset.palette.bgTop
                          ? 'bg-[#2e5d3a] text-white border-emerald-400'
                          : 'bg-white/85 dark:bg-white/10 border-[#8e6a3a]/35'
                      }`}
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
                      onClick={() => setCharacterPlacement(pos)}
                      className={`px-2 py-1 rounded-md text-[10.5px] font-bold border cursor-pointer ${
                        characterPlacement === pos
                          ? 'bg-[#b77c1f] text-white border-amber-300'
                          : 'bg-white/80 dark:bg-white/10 border-[#8e6a3a]/30'
                      }`}
                    >
                      {pos === 'center' ? 'Centro' : pos === 'spread' ? 'Abanico' : 'Insignia'}
                    </button>
                  ))}
                </div>
              </div>

              {/* BIG PRIMARY BUTTON: GENERAR MI PROMPT PUBLICITARIO */}
              <div className="pt-2">
                <button
                  type="button"
                  data-testid="btn-generate-poster"
                  onClick={() => void handleGeneratePosterPrompt()}
                  className="w-full min-h-[50px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl font-display text-sm font-bold tracking-wide text-[#241404] bg-gradient-to-b from-[#ffe28a] to-[#d99d26] hover:from-[#ffeba8] hover:to-[#e5aa32] border-2 border-[#a87518] shadow-lg cursor-pointer transition-all"
                >
                  <Sparkles className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>GENERAR MI PROMPT PUBLICITARIO</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* RESULTADO GENERADO */}
      <div ref={resultTopRef} />

      {isRadio && radioStep === 'result' && radioArtifact?.masterPrompt && (
        <div data-testid="radio-result-card" className="space-y-4">
          {/* Complete Radio Master Prompt Card */}
          <section
            data-testid="radio-master-prompt-card"
            className="p-4 rounded-xl bg-[#fbf2dd] dark:bg-black/45 border-2 border-[#2e5d3a]/45 space-y-3 shadow-md"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="font-display text-sm sm:text-base font-bold text-[#21472b] dark:text-emerald-300">
                  Prompt completo para tu cuña radial
                </h4>
                <p className="text-[11px] text-[#5a3b18] dark:text-amber-200/85">
                  Construido localmente desde el banco interno · 25 a 30 segundos · Listo para copiar o descargar en TXT.
                </p>
              </div>
              {radioArtifact.combinationCode && (
                <span className="px-2 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px] font-bold">
                  {radioArtifact.combinationCode}
                </span>
              )}
            </div>

            <textarea
              readOnly
              rows={12}
              data-testid="textarea-radio-prompt"
              aria-label="Prompt completo para tu cuña radial"
              value={radioArtifact.masterPrompt}
              className="w-full px-3 py-2.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/55 text-xs leading-relaxed text-[#23160a] dark:text-amber-50 font-sans select-all"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="btn-copy-radio-prompt"
                onClick={() => void handleCopyRadioPrompt()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] cursor-pointer shadow-sm"
              >
                {radioPromptCopied ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{radioPromptCopied ? 'PROMPT COPIADO' : 'COPIAR PROMPT'}</span>
              </button>

              <button
                type="button"
                data-testid="btn-download-radio-prompt"
                onClick={() => void handleDownloadRadioPrompt()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-[#241404] bg-[#f4d482] hover:bg-[#fae099] border border-[#b77c1f]/50 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>DESCARGAR PROMPT</span>
              </button>

              <button
                type="button"
                data-testid="btn-edit-radio"
                onClick={() => {
                  setRadioStep('edit');
                  scrollToRef(formTopRef);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>VOLVER A EDITAR</span>
              </button>
            </div>

            {radioDownloadNotice && (
              <p
                data-testid="radio-download-status"
                className="text-xs font-semibold px-3 py-2 rounded-lg bg-emerald-700/15 text-emerald-950 dark:text-emerald-200 border border-emerald-600/35"
              >
                {radioDownloadNotice}
              </p>
            )}
          </section>

          {/* Optional Local Voice Preview (real audio playback using existing character voices) */}
          {radioArtifact.lines.length > 0 && (
            <section className="p-3.5 rounded-xl bg-white/75 dark:bg-black/35 border border-[#8e6a3a]/35 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-xs font-bold text-[#2d1d0e] dark:text-amber-100">
                  Borrador sonoro orientador ({radioWordCount} palabras habladas)
                </h4>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleListenRadio}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold text-white bg-[#b77c1f] hover:bg-[#c88a27] cursor-pointer"
                  >
                    <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{radioPlaying ? 'Detener voces' : 'Escuchar voces'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="btn-download-radio-wav"
                    disabled={wavLoading}
                    onClick={() => void handleDownloadRealRadioWav()}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-[#2e5d3a]/15 hover:bg-[#2e5d3a]/25 text-[#21472b] dark:text-emerald-200 border border-[#2e5d3a]/35 cursor-pointer disabled:opacity-60"
                  >
                    {wavLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <FileAudio className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    <span>{wavLoading ? 'Verificando audio...' : 'Descargar audio (.wav)'}</span>
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                {radioArtifact.lines.map((line, i) => (
                  <p
                    key={i}
                    className="text-xs px-2.5 py-1.5 rounded-lg bg-[#fbf4e4] dark:bg-white/5 border border-[#8e6a3a]/20"
                  >
                    <strong className="text-[#2e5d3a] dark:text-emerald-300">
                      {line.speakerName}:
                    </strong>{' '}
                    “{line.text}”
                  </p>
                ))}
              </div>

              {wavNotice && (
                <p className="text-[11px] px-2.5 py-1.5 rounded-md bg-amber-700/15 text-amber-950 dark:text-amber-200 border border-amber-600/30">
                  {wavNotice}
                </p>
              )}
            </section>
          )}
        </div>
      )}

      {!isRadio && posterStep === 'result' && posterArtifact?.masterPrompt && (
        <div data-testid="banner-result-card" className="space-y-4">
          {/* 1. Complete Advertising Poster Prompt Card */}
          <section
            data-testid="poster-master-prompt-card"
            className="p-4 rounded-xl bg-[#fbf2dd] dark:bg-black/45 border-2 border-[#b77c1f]/55 space-y-3 shadow-md"
          >
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="space-y-0.5">
                <h4 className="font-display text-sm sm:text-base font-bold text-[#2d1d0e] dark:text-amber-100">
                  Prompt publicitario completo (autónomo)
                </h4>
                <p className="text-[11px] text-[#5a3b18] dark:text-amber-200/85">
                  Incluye dirección creativa completa, descripciones autónomas de personajes y mensaje crítico desarrollado de 80 a 140 palabras.
                </p>
              </div>
              {posterArtifact.combinationCode && (
                <span className="px-2 py-0.5 rounded bg-black/10 dark:bg-white/10 font-mono text-[10px] font-bold">
                  {posterArtifact.combinationCode}
                </span>
              )}
            </div>

            <textarea
              readOnly
              rows={12}
              data-testid="textarea-master-prompt"
              aria-label="Prompt publicitario completo"
              value={posterArtifact.masterPrompt}
              className="w-full px-3 py-2.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/55 text-xs leading-relaxed text-[#23160a] dark:text-amber-50 font-sans select-all"
            />

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                data-testid="btn-copy-master-prompt"
                onClick={() => void handleCopyPosterPrompt()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] cursor-pointer shadow-sm"
              >
                {posterPromptCopied ? (
                  <Check className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Copy className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{posterPromptCopied ? 'PROMPT COPIADO' : 'COPIAR PROMPT'}</span>
              </button>

              <button
                type="button"
                data-testid="btn-download-master-prompt"
                onClick={() => void handleDownloadPosterPrompt()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg text-xs font-bold text-[#241404] bg-[#f4d482] hover:bg-[#fae099] border border-[#b77c1f]/50 cursor-pointer shadow-sm"
              >
                <Download className="w-4 h-4" aria-hidden="true" />
                <span>DESCARGAR PROMPT</span>
              </button>

              <button
                type="button"
                data-testid="btn-edit-poster"
                onClick={() => {
                  setPosterStep('edit');
                  scrollToRef(formTopRef);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg text-xs font-bold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>VOLVER A EDITAR</span>
              </button>
            </div>

            {posterDownloadNotice && (
              <p
                data-testid="poster-download-status"
                className="text-xs font-semibold px-3 py-2 rounded-lg bg-emerald-700/15 text-emerald-950 dark:text-emerald-200 border border-emerald-600/35"
              >
                {posterDownloadNotice}
              </p>
            )}
          </section>

          {/* 2. Clearly Separate Visual Poster Preview + PNG/PDF Exports */}
          {posterArtifact.pngDataUrl && (
            <section
              data-testid="poster-visual-export-section"
              className="p-4 rounded-xl bg-white/80 dark:bg-black/35 border border-[#8e6a3a]/40 space-y-3"
            >
              <div className="space-y-0.5">
                <h4 className="font-display text-xs sm:text-sm font-bold text-[#2d1d0e] dark:text-amber-100">
                  Pieza visual del cartel (vista previa generada localmente)
                </h4>
                <p className="text-[11px] text-[#5a3b18] dark:text-amber-200/80">
                  Estas opciones descargan la imagen del cartel (PNG o PDF), independiente del archivo TXT del prompt anterior.
                </p>
              </div>

              <div className="rounded-xl overflow-hidden border-2 border-[#8e6a3a]/60 bg-[#140e08] shadow-lg">
                <img
                  src={posterArtifact.pngDataUrl}
                  alt={posterArtifact.headline}
                  data-testid="poster-preview-image"
                  className="w-full h-auto object-contain max-h-[540px] mx-auto"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="btn-download-poster-png"
                  onClick={() => void handleDownloadPosterPng()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold text-white bg-[#b77c1f] hover:bg-[#c88a27] cursor-pointer shadow-sm"
                >
                  <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Descargar cartel (PNG)</span>
                </button>

                <button
                  type="button"
                  data-testid="btn-download-poster-pdf"
                  onClick={() => void handleDownloadPosterPdf()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Descargar cartel (PDF)</span>
                </button>
              </div>

              {posterVisualNotice && (
                <p
                  data-testid="poster-visual-download-status"
                  className="text-xs font-semibold px-3 py-2 rounded-lg bg-emerald-700/15 text-emerald-950 dark:text-emerald-200 border border-emerald-600/35"
                >
                  {posterVisualNotice}
                </p>
              )}
            </section>
          )}
        </div>
      )}

      {/* BOTONES PARA LLEVAR EL PROMPT A CLAUDE O LUZIA */}
      <section
        data-testid={isRadio ? 'ai-launchers-radio' : 'ai-launchers-poster'}
        className="p-4 rounded-xl bg-white/85 dark:bg-black/40 border-2 border-[#8e6a3a]/40 space-y-3 shadow-sm"
      >
        <div className="flex items-start gap-2.5">
          <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-[#2e5d3a]/15 dark:bg-emerald-400/15 text-[#2e5d3a] dark:text-emerald-300 shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" aria-hidden="true" />
          </span>
          <div className="space-y-0.5">
            <h4 className="font-display text-xs sm:text-sm font-bold text-[#2d1d0e] dark:text-amber-100">
              {isRadio
                ? 'Lleva tu prompt a una IA para mejorar el guion de tu cuña'
                : 'Lleva tu prompt a una IA para crear tu imagen o cartel'}
            </h4>
            <p className="text-[11px] sm:text-xs text-[#5a3b18] dark:text-amber-200/85 leading-relaxed">
              Ingresa a cualquiera de estas plataformas y pega tu prompt generado para{' '}
              {isRadio
                ? 'perfeccionar el guion y la locución de tu cuña radial.'
                : 'generar la imagen de tu pieza publicitaria o mejorar su propuesta.'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <a
            href="https://claude.ai/new"
            target="_blank"
            rel="noopener noreferrer"
            data-testid={isRadio ? 'btn-claude-radio' : 'btn-claude-poster'}
            onClick={() => {
              const currentPrompt = isRadio
                ? radioArtifact?.masterPrompt
                : posterArtifact?.masterPrompt;
              if (currentPrompt) {
                void copyTextSafely(currentPrompt).then((copied) => {
                  if (copied) {
                    if (isRadio) {
                      setRadioPromptCopied(true);
                      window.setTimeout(() => setRadioPromptCopied(false), 2600);
                    } else {
                      setPosterPromptCopied(true);
                      window.setTimeout(() => setPosterPromptCopied(false), 2600);
                    }
                  }
                });
              }
            }}
            className="inline-flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#d97757] hover:bg-[#c86646] border border-[#b85838] shadow-sm transition-colors"
          >
            <span className="flex flex-col text-left leading-tight">
              <span>Ir a Claude</span>
              <span className="text-[10px] font-medium text-white/90">
                {isRadio ? 'Mejorar el guion de la cuña' : 'Crear o refinar tu propuesta'}
              </span>
            </span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>

          <a
            href="https://www.luzia.com/"
            target="_blank"
            rel="noopener noreferrer"
            data-testid={isRadio ? 'btn-luzia-radio' : 'btn-luzia-poster'}
            onClick={() => {
              const currentPrompt = isRadio
                ? radioArtifact?.masterPrompt
                : posterArtifact?.masterPrompt;
              if (currentPrompt) {
                void copyTextSafely(currentPrompt).then((copied) => {
                  if (copied) {
                    if (isRadio) {
                      setRadioPromptCopied(true);
                      window.setTimeout(() => setRadioPromptCopied(false), 2600);
                    } else {
                      setPosterPromptCopied(true);
                      window.setTimeout(() => setPosterPromptCopied(false), 2600);
                    }
                  }
                });
              }
            }}
            className="inline-flex items-center justify-between gap-2 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-[#4f46e5] hover:bg-[#4338ca] border border-[#3730a3] shadow-sm transition-colors"
          >
            <span className="flex flex-col text-left leading-tight">
              <span>Ir a Luzia</span>
              <span className="text-[10px] font-medium text-white/90">
                {isRadio ? 'Mejorar guion o generar ideas' : 'Crear la imagen de tu cartel'}
              </span>
            </span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </section>

      {/* PROMINENT PADLET PUBLICATION BUTTON AT THE END OF EACH ACTIVITY */}
      {isRadio ? (
        <PadletPublishCard
          buttonLabel="PUBLICAR MI CUÑA RADIAL EN PADLET"
          guidanceText="Cuando termines tu cuña radial, publícala en el muro colectivo para compartir tu creación con los demás participantes."
          testId="btn-padlet-radio"
        />
      ) : (
        <PadletPublishCard
          buttonLabel="PUBLICAR MI CARTEL EN PADLET"
          guidanceText="Comparte tu cartel en el muro colectivo y permite que otros participantes conozcan el mensaje que has creado."
          testId="btn-padlet-poster"
        />
      )}
    </div>
  );
};
