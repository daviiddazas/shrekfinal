import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, Eye, Search, Sparkles, X } from 'lucide-react';
import { CHARACTER_REGISTRY, TRANSMEDIA_CHARACTER_IDS } from '../data/characterRegistry';
import {
  POSTER_TONE_MODULES,
  POSTER_VISUAL_STYLE_MODULES,
  RADIO_STYLE_MODULES,
  STEREOTYPE_MODULES,
  TARGET_AUDIENCE_MODULES,
} from '../data/promptBank';
import type {
  CharacterId,
  PromptActivityType,
  StereotypeType,
  TargetAudienceId,
} from '../types/story';
import { downloadPosterPromptTxt, downloadRadioPromptTxt } from '../utils/fileExport';
import {
  PromptBankCatalogEntry,
  buildPromptFromCatalogEntry,
  getPromptBankStats,
  searchPromptBankCatalog,
} from '../utils/promptBankEngine';

interface PromptBankSearchPanelProps {
  initialActivity?: PromptActivityType | 'all';
  onApplyEntry: (entry: PromptBankCatalogEntry) => void;
}

async function copyTextWithFallback(text: string): Promise<boolean> {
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

export const PromptBankSearchPanel: React.FC<PromptBankSearchPanelProps> = ({
  initialActivity = 'all',
  onApplyEntry,
}) => {
  const [activity, setActivity] = useState<PromptActivityType | 'all'>(initialActivity);
  const [stereotype, setStereotype] = useState<StereotypeType | 'all'>('all');
  const [character, setCharacter] = useState<CharacterId | 'all'>('all');
  const [styleOrTone, setStyleOrTone] = useState<string>('all');
  const [audience, setAudience] = useState<TargetAudienceId | 'all'>('all');
  const [query, setQuery] = useState('');
  const [previewEntry, setPreviewEntry] = useState<PromptBankCatalogEntry | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [downloadMsg, setDownloadMsg] = useState<string | null>(null);

  const stats = useMemo(() => getPromptBankStats(), []);

  const results = useMemo(
    () =>
      searchPromptBankCatalog({
        activity,
        stereotype,
        character,
        styleOrTone,
        audience,
        query,
        limit: 12,
      }),
    [activity, stereotype, character, styleOrTone, audience, query],
  );

  const previewPrompt = useMemo(
    () => (previewEntry ? buildPromptFromCatalogEntry(previewEntry) : ''),
    [previewEntry],
  );

  const handleCopyPreview = async () => {
    if (!previewEntry || !previewPrompt) return;
    const ok = await copyTextWithFallback(previewPrompt);
    if (ok) {
      setCopiedId(previewEntry.id);
      window.setTimeout(() => setCopiedId(null), 2200);
    }
  };

  const handleDownloadPreview = async () => {
    if (!previewEntry || !previewPrompt) return;
    setDownloadMsg(null);
    const res =
      previewEntry.activity === 'radio'
        ? await downloadRadioPromptTxt(previewPrompt)
        : await downloadPosterPromptTxt(previewPrompt);
    if (res.ok) {
      setDownloadMsg(`Descargado: ${res.fileName} (${res.bytes} bytes).`);
    }
  };

  const resetFilters = () => {
    setActivity(initialActivity);
    setStereotype('all');
    setCharacter('all');
    setStyleOrTone('all');
    setAudience('all');
    setQuery('');
  };

  return (
    <section
      data-testid="prompt-bank-search-panel"
      aria-label="Buscador del banco interno de prompts"
      className="p-3.5 sm:p-4 rounded-xl border-2 border-[#8e6a3a]/45 bg-white/80 dark:bg-black/40 space-y-3"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display text-xs sm:text-sm font-bold text-[#2b1c0e] dark:text-amber-100 flex items-center gap-1.5">
            <Search className="w-4 h-4 text-[#2e5d3a] dark:text-emerald-300" aria-hidden="true" />
            <span>Buscador del Banco Interno de Prompts</span>
          </h4>
          <p className="text-[11px] text-[#5a3b18] dark:text-amber-200/80 mt-0.5">
            Funciona 100% en tu navegador sin depender de IA externa ({stats.totalCombinations.toLocaleString('es-ES')} combinaciones válidas posibles).
          </p>
        </div>

        <button
          type="button"
          onClick={resetFilters}
          className="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-black/5 dark:bg-white/10 hover:bg-black/10 cursor-pointer"
        >
          Limpiar filtros
        </button>
      </div>

      {/* Filters Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
        <label className="block space-y-0.5">
          <span className="text-[10.5px] font-bold text-[#5a3b18] dark:text-amber-200">
            Actividad
          </span>
          <select
            data-testid="search-filter-activity"
            value={activity}
            onChange={(e) => setActivity(e.target.value as PromptActivityType | 'all')}
            className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/50 text-xs"
          >
            <option value="all">Todas las actividades</option>
            <option value="radio">Actividad 1: Cuña radial</option>
            <option value="poster">Actividad 2: Cartel publicitario</option>
          </select>
        </label>

        <label className="block space-y-0.5">
          <span className="text-[10.5px] font-bold text-[#5a3b18] dark:text-amber-200">
            Estereotipo
          </span>
          <select
            data-testid="search-filter-stereotype"
            value={stereotype}
            onChange={(e) => setStereotype(e.target.value as StereotypeType | 'all')}
            className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/50 text-xs"
          >
            <option value="all">Todos los estereotipos</option>
            {(Object.keys(STEREOTYPE_MODULES) as StereotypeType[]).map((st) => (
              <option key={st} value={st}>
                {STEREOTYPE_MODULES[st].label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-0.5">
          <span className="text-[10.5px] font-bold text-[#5a3b18] dark:text-amber-200">
            Personaje
          </span>
          <select
            data-testid="search-filter-character"
            value={character}
            onChange={(e) => setCharacter(e.target.value as CharacterId | 'all')}
            className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/50 text-xs"
          >
            <option value="all">Cualquier personaje</option>
            {TRANSMEDIA_CHARACTER_IDS.map((cid) => (
              <option key={cid} value={cid}>
                {CHARACTER_REGISTRY[cid].displayName}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-0.5">
          <span className="text-[10.5px] font-bold text-[#5a3b18] dark:text-amber-200">
            Tono o estilo
          </span>
          <select
            data-testid="search-filter-style"
            value={styleOrTone}
            onChange={(e) => setStyleOrTone(e.target.value)}
            className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/50 text-xs"
          >
            <option value="all">Todos los estilos y tonos</option>
            <optgroup label="Estilos de cuña radial">
              {Object.values(RADIO_STYLE_MODULES).map((m) => (
                <option key={`r-${m.id}`} value={m.id}>
                  Cuña · {m.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Estilos visuales de cartel">
              {Object.values(POSTER_VISUAL_STYLE_MODULES).map((m) => (
                <option key={`v-${m.id}`} value={m.id}>
                  Cartel · {m.label}
                </option>
              ))}
            </optgroup>
            <optgroup label="Tonos comunicativos de cartel">
              {Object.values(POSTER_TONE_MODULES).map((m) => (
                <option key={`t-${m.id}`} value={m.id}>
                  Tono · {m.label}
                </option>
              ))}
            </optgroup>
          </select>
        </label>

        <label className="block space-y-0.5">
          <span className="text-[10.5px] font-bold text-[#5a3b18] dark:text-amber-200">
            Público
          </span>
          <select
            data-testid="search-filter-audience"
            value={audience}
            onChange={(e) => setAudience(e.target.value as TargetAudienceId | 'all')}
            className="w-full px-2 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/50 text-xs"
          >
            <option value="all">Todos los públicos</option>
            {Object.values(TARGET_AUDIENCE_MODULES).map((aud) => (
              <option key={aud.id} value={aud.id}>
                {aud.label}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-0.5">
          <span className="text-[10.5px] font-bold text-[#5a3b18] dark:text-amber-200">
            Palabra clave
          </span>
          <input
            type="search"
            data-testid="search-filter-query"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Ej. espejo, Fiona, humor..."
            className="w-full px-2.5 py-1.5 rounded-lg border border-[#8e6a3a]/40 bg-white dark:bg-black/50 text-xs"
          />
        </label>
      </div>

      {/* Results list */}
      <div
        data-testid="prompt-bank-search-results"
        className="space-y-2 max-h-64 overflow-y-auto pr-1"
      >
        {results.length === 0 ? (
          <p className="text-xs text-[#6f4f28] dark:text-amber-200/80 py-3 text-center">
            No hubo coincidencias con esa palabra clave. Prueba limpiando los filtros o seleccionando directamente tus opciones en el creador.
          </p>
        ) : (
          results.map((entry) => (
            <div
              key={entry.id}
              data-testid={`catalog-entry-${entry.id}`}
              className="p-2.5 rounded-lg border border-[#8e6a3a]/30 bg-[#fbf4e4] dark:bg-white/5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                  <span
                    className={`px-1.5 py-0.5 rounded ${
                      entry.activity === 'radio'
                        ? 'bg-[#2e5d3a]/15 text-[#21472b] dark:text-emerald-200'
                        : 'bg-[#b77c1f]/20 text-[#744813] dark:text-amber-200'
                    }`}
                  >
                    {entry.activity === 'radio' ? 'Cuña radial' : 'Cartel'}
                  </span>
                  <span className="text-[#6f4f28] dark:text-amber-300">
                    {entry.stereotypeLabel}
                  </span>
                  <span className="text-[#5a3b18]/80 dark:text-amber-200/75">
                    · {entry.styleOrToneLabel}
                    {entry.secondaryToneLabel ? ` (${entry.secondaryToneLabel})` : ''}
                  </span>
                </div>
                <p className="text-xs font-bold text-[#2b1c0e] dark:text-amber-100">
                  {entry.title}
                </p>
                <p className="text-[11px] text-[#4d361d] dark:text-amber-100/80 leading-snug">
                  {entry.summary}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setPreviewEntry(entry);
                    setDownloadMsg(null);
                  }}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
                >
                  <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Ver prompt</span>
                </button>
                <button
                  type="button"
                  data-testid={`btn-apply-catalog-${entry.id}`}
                  onClick={() => onApplyEntry(entry)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-[11px] font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Usar combinación</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Inline Preview Drawer */}
      {previewEntry && previewPrompt && (
        <div
          data-testid="catalog-prompt-preview"
          className="p-3 rounded-xl border border-[#2e5d3a]/45 bg-white dark:bg-black/60 space-y-2"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-[#21472b] dark:text-emerald-300">
              Vista previa del prompt · {previewEntry.title}
            </span>
            <button
              type="button"
              aria-label="Cerrar vista previa del prompt"
              onClick={() => setPreviewEntry(null)}
              className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <textarea
            readOnly
            rows={7}
            aria-label="Prompt recuperado del banco interno"
            value={previewPrompt}
            className="w-full px-2.5 py-2 rounded-lg border border-[#8e6a3a]/35 bg-[#fbf7ed] dark:bg-black/40 text-[11.5px] leading-relaxed"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleCopyPreview()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[#2e5d3a] hover:bg-[#387147] cursor-pointer"
            >
              {copiedId === previewEntry.id ? (
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              )}
              <span>{copiedId === previewEntry.id ? 'Copiado' : 'Copiar prompt'}</span>
            </button>
            <button
              type="button"
              onClick={() => void handleDownloadPreview()}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-black/10 dark:bg-white/10 hover:bg-black/15 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Descargar TXT</span>
            </button>
            <button
              type="button"
              onClick={() => onApplyEntry(previewEntry)}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold text-[#241404] bg-[#f4d482] hover:bg-[#fae099] border border-[#b77c1f]/50 cursor-pointer"
            >
              <span>Personalizar en el creador</span>
            </button>
          </div>
          {downloadMsg && (
            <p className="text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
              {downloadMsg}
            </p>
          )}
        </div>
      )}
    </section>
  );
};
