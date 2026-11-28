import { TRANSMEDIA_CHARACTER_IDS } from '../data/characterRegistry';
import {
  CHARACTER_PROMPT_MODULES,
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
  PromptActivityType,
  RadioScriptLine,
  RadioStyleId,
  StereotypeType,
  TargetAudienceId,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from '../types/story';
import {
  LAYOUT_DESCRIPTIONS,
  MOTIF_DESCRIPTIONS,
  TYPOGRAPHY_DESCRIPTIONS,
  sanitizeNoExternalDependencies,
} from './posterPromptBuilder';
import { countRadioScriptWords, countWords } from './storyLogic';

export interface RadioPromptRequest {
  groupId?: string;
  stereotype: StereotypeType;
  specificThemeId?: string;
  characters: CharacterId[];
  studentIdea: string;
  criticalStance: string;
  targetAudienceId: TargetAudienceId;
  radioStyleId: RadioStyleId;
  customTitle?: string;
}

export interface PosterPromptRequest {
  groupId?: string;
  stereotype: StereotypeType;
  specificThemeId?: string;
  characters: CharacterId[];
  studentIdea: string;
  criticalStance: string;
  communicativeObjective?: string;
  targetAudienceId: TargetAudienceId;
  visualStyleId: PosterVisualStyleId;
  toneId: PosterToneId;
  customTitle?: string;
  aspectMode?: 'cartel' | 'banner';
  layoutStyle?: PosterLayoutStyle;
  typography?: PosterTypographyStyle;
  motif?: 'mirror' | 'crown' | 'swamp' | 'lantern' | 'scroll';
  characterPlacement?: 'center' | 'spread' | 'badge';
  palette?: {
    bgTop: string;
    bgBottom: string;
    accent: string;
    ink: string;
    badgeBg: string;
  };
}

export interface PromptValidationResult {
  ok: boolean;
  reasons: string[];
}

export interface PromptBankCatalogEntry {
  id: string;
  activity: PromptActivityType;
  title: string;
  stereotype: StereotypeType;
  stereotypeLabel: string;
  specificThemeId: string;
  specificThemeLabel: string;
  characters: CharacterId[];
  characterNames: string[];
  targetAudienceId: TargetAudienceId;
  audienceLabel: string;
  styleOrToneId: string;
  styleOrToneLabel: string;
  secondaryToneId?: PosterToneId;
  secondaryToneLabel?: string;
  summary: string;
  defaultIdea: string;
  defaultStance: string;
}

export interface PromptBankSearchFilter {
  activity?: PromptActivityType | 'all';
  stereotype?: StereotypeType | 'all';
  character?: CharacterId | 'all';
  styleOrTone?: string | 'all';
  audience?: TargetAudienceId | 'all';
  query?: string;
  limit?: number;
}

export interface PromptBankStats {
  radioCombinations: number;
  posterCombinations: number;
  totalCombinations: number;
  stereotypesCount: number;
  charactersCount: number;
  radioStylesCount: number;
  posterVisualStylesCount: number;
  posterTonesCount: number;
  audiencesCount: number;
}

function cleanUserText(raw?: string): string {
  if (!raw) return '';
  return sanitizeNoExternalDependencies(raw).replace(/\s+/g, ' ').trim();
}

function normalizeCharacters(rawCharacters: CharacterId[]): CharacterId[] {
  const unique: CharacterId[] = [];
  for (const cid of rawCharacters) {
    if (cid in CHARACTER_PROMPT_MODULES && !unique.includes(cid)) {
      unique.push(cid);
    }
    if (unique.length >= 4) break;
  }
  return unique.length > 0 ? unique : ['shrek', 'fiona'];
}

function formatSpanishList(items: string[]): string {
  if (items.length === 0) return '';
  if (items.length === 1) return items[0];
  if (items.length === 2) return `${items[0]} y ${items[1]}`;
  return `${items.slice(0, -1).join(', ')} y ${items[items.length - 1]}`;
}

function resolveSpecificTheme(stereotype: StereotypeType, specificThemeId?: string) {
  const mod = STEREOTYPE_MODULES[stereotype];
  const found = mod.specificThemes.find((t) => t.id === specificThemeId);
  return found ?? mod.specificThemes[0];
}

function buildCharacterRoleGuidance(characters: CharacterId[], activity: PromptActivityType): {
  protagonists: CharacterId[];
  contrasts: CharacterId[];
  characterSectionText: string;
  compatibilityNote: string;
} {
  const protagonists: CharacterId[] = [];
  const contrasts: CharacterId[] = [];
  for (const cid of characters) {
    const mod = CHARACTER_PROMPT_MODULES[cid];
    if (mod.compatibilityRole === 'critical_contrast') {
      contrasts.push(cid);
    } else {
      protagonists.push(cid);
    }
  }

  const lines = characters.map((cid) => {
    const mod = CHARACTER_PROMPT_MODULES[cid];
    if (activity === 'radio') {
      return `- ${mod.displayName} (${mod.role}): ${mod.personalityAndVoice} Aporte crítico: ${mod.criticalContribution} Guía vocal: ${mod.radioDeliveryCue}.`;
    }
    return `- ${mod.displayName} (${mod.role}): ${mod.appearanceDescription} Aporte simbólico: ${mod.criticalContribution}`;
  });

  let compatibilityNote = '';
  if (contrasts.length > 0 && protagonists.length > 0) {
    const contrastNames = formatSpanishList(contrasts.map((c) => CHARACTER_PROMPT_MODULES[c].displayName));
    const protagNames = formatSpanishList(protagonists.map((c) => CHARACTER_PROMPT_MODULES[c].displayName));
    compatibilityNote = `Regla de coherencia narrativa: ${contrastNames} representa el prejuicio o la norma rígida únicamente como contraste crítico, mientras ${protagNames} desmonta esa mirada y sostiene el mensaje transformador.`;
  } else if (contrasts.length > 0 && protagonists.length === 0) {
    const contrastNames = formatSpanishList(contrasts.map((c) => CHARACTER_PROMPT_MODULES[c].displayName));
    compatibilityNote = `Regla de coherencia narrativa: aunque participa ${contrastNames}, la pieza debe cuestionar críticamente su visión superficial o excluyente mediante ironía lúcida o un giro reflexivo, sin validar jamás el estereotipo.`;
  }

  return {
    protagonists,
    contrasts,
    characterSectionText: lines.join('\n'),
    compatibilityNote,
  };
}

function deduplicateParagraphs(blocks: string[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
  }
  return out.join('\n\n');
}

export function getPromptBankStats(): PromptBankStats {
  const charCount = TRANSMEDIA_CHARACTER_IDS.length; // 12
  // Single + pairs + trios of characters = C(12,1) + C(12,2) + C(12,3) = 12 + 66 + 220 = 298
  const characterCombinations =
    charCount + (charCount * (charCount - 1)) / 2 + (charCount * (charCount - 1) * (charCount - 2)) / 6;
  const stereotypesCount = Object.keys(STEREOTYPE_MODULES).length;
  const radioStylesCount = Object.keys(RADIO_STYLE_MODULES).length;
  const posterVisualStylesCount = Object.keys(POSTER_VISUAL_STYLE_MODULES).length;
  const posterTonesCount = Object.keys(POSTER_TONE_MODULES).length;
  const audiencesCount = Object.keys(TARGET_AUDIENCE_MODULES).length;

  const radioCombinations =
    stereotypesCount * radioStylesCount * audiencesCount * characterCombinations;
  const posterCombinations =
    stereotypesCount *
    posterVisualStylesCount *
    posterTonesCount *
    audiencesCount *
    characterCombinations;

  return {
    radioCombinations,
    posterCombinations,
    totalCombinations: radioCombinations + posterCombinations,
    stereotypesCount,
    charactersCount: charCount,
    radioStylesCount,
    posterVisualStylesCount,
    posterTonesCount,
    audiencesCount,
  };
}

export function buildCombinationCode(
  activity: PromptActivityType,
  stereotype: StereotypeType,
  characters: CharacterId[],
  styleId: string,
  audienceId: TargetAudienceId,
  toneId?: string,
): string {
  const charsPart = normalizeCharacters(characters)
    .map((c) => c.slice(0, 2).toUpperCase())
    .join('-');
  const base = `${activity === 'radio' ? 'CR' : 'CP'}-${stereotype.slice(0, 3).toUpperCase()}-${styleId
    .slice(0, 3)
    .toUpperCase()}-${audienceId.slice(0, 3).toUpperCase()}`;
  return toneId ? `${base}-${toneId.slice(0, 3).toUpperCase()}-${charsPart}` : `${base}-${charsPart}`;
}

/**
 * ACTIVITY 1: Builds a complete, autonomous, professional Radio Spot Prompt (100% local, zero AI calls).
 */
export function buildRadioMasterPromptFromBank(request: RadioPromptRequest): {
  prompt: string;
  combinationCode: string;
  validation: PromptValidationResult;
} {
  const stereotypeMod = STEREOTYPE_MODULES[request.stereotype];
  const theme = resolveSpecificTheme(request.stereotype, request.specificThemeId);
  const audienceMod = TARGET_AUDIENCE_MODULES[request.targetAudienceId];
  const styleMod = RADIO_STYLE_MODULES[request.radioStyleId];
  const characters = normalizeCharacters(request.characters);
  const charNames = characters.map((cid) => CHARACTER_PROMPT_MODULES[cid].displayName);
  const roleInfo = buildCharacterRoleGuidance(characters, 'radio');

  const cleanIdea = cleanUserText(request.studentIdea);
  const cleanStance = cleanUserText(request.criticalStance);
  const cleanTitle = cleanUserText(request.customTitle);
  const cleanGroup = cleanUserText(request.groupId);

  const studentIdeaBlock = cleanIdea
    ? `Idea inicial propuesta por el grupo (respetar fielmente sin sustituir su intención): "${cleanIdea}".`
    : `Idea inicial base del banco: proponer una invitación radial a Muy Muy Lejano que cuestione ${theme.focus} mediante las voces de ${formatSpanishList(charNames)}.`;

  const criticalStanceBlock = cleanStance
    ? `Postura crítica definida por el grupo (conservar como eje central del mensaje): "${cleanStance}".`
    : `Postura crítica orientadora: cuestionar ${stereotypeMod.prejudiceProblem}, evidenciar que ${stereotypeMod.consequences}, y proponer ${stereotypeMod.alternativeGaze}.`;

  const titleGuidance = cleanTitle
    ? `Toma como título base propuesto por el estudiante: "${cleanTitle}" (puedes pulirlo mínimamente solo para ganar sonoridad radial, manteniendo su sentido original).`
    : `Propón un título atractivo y memorable en español acorde con el tema "${theme.label}".`;

  const compatibilityRules: string[] = [];
  if (roleInfo.compatibilityNote) {
    compatibilityRules.push(roleInfo.compatibilityNote);
  }
  if (request.targetAudienceId === 'ninos' && request.radioStyleId === 'dramatico') {
    compatibilityRules.push(
      'Adaptación por público infantil: mantén el contraste dramático con sensibilidad y resolución luminosa, evitando escenas angustiantes o lenguaje complejo.',
    );
  }
  if (request.targetAudienceId === 'ninos' && request.radioStyleId === 'humoristico') {
    compatibilityRules.push(
      'Adaptación por público infantil: usa humor blanco, ingenioso y comprensible, evitando ironías difíciles de captar.',
    );
  }

  const prompt = deduplicateParagraphs([
    `Actúa como guionista profesional de radio educativa y campañas sociales. Redacta en español natural y claro una cuña radial original y lista para grabar para el proyecto escolar "Shrek: Un Reino sin Etiquetas"${cleanGroup ? ` (equipo: ${cleanGroup})` : ''}.`,
    `1. CONTEXTO, ESTEREOTIPO Y TEMA ESPECÍFICO:\n- Estereotipo o problemática cuestionada: ${stereotypeMod.label}.\n- Tema específico seleccionado: ${theme.label} (${theme.focus}).\n- Objetivo comunicativo: ${stereotypeMod.communicativeObjective}.\n- Público destinatario: ${audienceMod.label} (${audienceMod.description}). Adecuación del lenguaje: ${audienceMod.languageGuidance}.`,
    `2. DECISIONES REALES DEL ESTUDIANTE (OBLIGATORIO RESPETAR):\n- ${studentIdeaBlock}\n- ${criticalStanceBlock}\n- ${titleGuidance}\n- Respeta la intención comunicativa del grupo: desarrolla y potencia su propuesta sin cambiar el tema ni reemplazar su postura crítica por frases genéricas vacías.`,
    `3. PERSONAJES PARTICIPANTES Y PERFIL VOCAL:\nParticipan exclusivamente ${formatSpanishList(charNames)} (y una breve intervención de locución de cierre si ayuda al remate):\n${roleInfo.characterSectionText}${compatibilityRules.length > 0 ? `\n${compatibilityRules.join('\n')}` : ''}`,
    `4. ESTILO CREATIVO Y CARACTERÍSTICAS TÉCNICAS DE LA CUÑA:\n- Estilo radial seleccionado: ${styleMod.label} (${styleMod.creativeApproach}).\n- Duración exacta objetivo: 25 a 30 segundos en lectura radial natural.\n- Extensión obligatoria del guion hablado: entre 30 y 70 palabras habladas en total (sin contar acotaciones técnicas ni nombres de personajes), para garantizar que quepa con naturalidad en 25 a 30 segundos.\n- Adaptación sonora para ${audienceMod.shortLabel.toLowerCase()}: ${audienceMod.radioAdaptation}.\n- Música sugerida: ${styleMod.musicDirection}.\n- Efectos sonoros sugeridos: ${styleMod.sfxSuggestions.join('; ')}.\n- Pausas y transiciones: ${styleMod.rhythmAndPauses}.\n- Ritmo y entonación: ${styleMod.vocalIntonation}.\n- Enfoque de cierre: ${styleMod.closingStyle}.`,
    `5. FORMATO DE SALIDA SOLICITADO:\nEntrega tu respuesta organizada exactamente en estas secciones listas para usar en clase o en producción sonora:\n1) Idea creativa central (2 a 3 líneas explicando el giro comunicativo).\n2) Título de la cuña radial.\n3) Guion radial completo (30 a 70 palabras habladas en total), con cada intervención claramente identificada por nombre de personaje, tono de voz, narración clara y natural, pausas y transiciones.\n4) Indicaciones técnicas de música de fondo, efectos sonoros (SFX), ritmo y entonación.\n5) Cierre memorable con eslogan breve y llamado a la reflexión.\n6) Verificación de conteo aproximado de palabras habladas y duración estimada (25 a 30 segundos).`,
    `6. RESTRICCIONES DE CONTENIDO Y CRITERIOS DE CALIDAD:\n- El mensaje crítico debe cuestionar explícitamente "${stereotypeMod.label}" sin reproducir el estereotipo que pretende desmontar.\n- ${stereotypeMod.antiStereotypeGuardrails}\n- Evita clichés vacíos como "todos somos iguales" sin explicación; muestra en pocas palabras por qué el prejuicio hace daño y qué mirada respetuosa propones.\n- Mantén el guion ágil, oral, fácil de leer en voz alta y completamente autónomo (no dependas de enlaces, archivos adjuntos ni recursos externos).`,
  ]);

  const combinationCode = buildCombinationCode(
    'radio',
    request.stereotype,
    characters,
    request.radioStyleId,
    request.targetAudienceId,
  );

  const validation = validateRadioMasterPrompt(prompt);
  return { prompt, combinationCode, validation };
}

export function validateRadioMasterPrompt(prompt: string): PromptValidationResult {
  const trimmed = prompt.trim();
  const reasons: string[] = [];
  if (trimmed.length < 400) {
    reasons.push('El prompt de cuña radial es demasiado corto.');
  }
  if (/https?:\/\//i.test(trimmed)) {
    reasons.push('El prompt no debe contener URLs externas.');
  }
  if (/google\s*drive|padlet|raw\.githubusercontent|firebase/i.test(trimmed)) {
    reasons.push('El prompt no debe mencionar servicios externos.');
  }
  if (!/25\s*a\s*30\s*segundos/i.test(trimmed)) {
    reasons.push('Falta especificar la duración de 25 a 30 segundos.');
  }
  if (!/30\s*a\s*70\s*palabras|30\s*y\s*70\s*palabras/i.test(trimmed)) {
    reasons.push('Falta especificar el rango de 30 a 70 palabras habladas.');
  }
  if (!/PERSONAJES PARTICIPANTES/i.test(trimmed)) {
    reasons.push('Falta la sección de personajes participantes.');
  }
  if (!/Música/i.test(trimmed) || !/Efectos sonoros/i.test(trimmed) || !/Pausas/i.test(trimmed)) {
    reasons.push('Faltan indicaciones técnicas de música, efectos sonoros o pausas.');
  }
  if (!/RESTRICCIONES DE CONTENIDO/i.test(trimmed)) {
    reasons.push('Faltan las restricciones anti-estereotipo.');
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Builds a deterministic local radio draft (30-70 spoken words) so the student can immediately
 * preview/listen with existing character voices without any Gemini call.
 */
export function buildLocalRadioDraftFromBank(
  request: RadioPromptRequest,
  masterPrompt: string,
  combinationCode: string,
): TransmediaRadioArtifact {
  const stereotypeMod = STEREOTYPE_MODULES[request.stereotype];
  const theme = resolveSpecificTheme(request.stereotype, request.specificThemeId);
  const styleMod = RADIO_STYLE_MODULES[request.radioStyleId];
  const characters = normalizeCharacters(request.characters);
  const cleanTitle = cleanUserText(request.customTitle) || stereotypeMod.defaultRadioTitle;
  const cleanIdea = cleanUserText(request.studentIdea);
  const cleanStance = cleanUserText(request.criticalStance);

  const lines: RadioScriptLine[] = [];
  const leadChar = characters[0];
  const secondChar = characters[1];
  const leadMod = CHARACTER_PROMPT_MODULES[leadChar];

  if (characters.length === 1) {
    lines.push({
      characterId: leadChar,
      speakerName: leadMod.displayName,
      actingInstruction: leadMod.radioDeliveryCue,
      text: leadMod.sampleCriticalQuote[request.stereotype],
      pauseNote: 'Pausa breve de 0.4s tras el gancho inicial',
    });
    lines.push({
      characterId: 'narrador',
      speakerName: 'Narrador',
      actingInstruction: styleMod.vocalIntonation,
      text: cleanStance
        ? `${cleanStance.slice(0, 145).replace(/[.!?]*$/, '.')} ${stereotypeMod.defaultRadioSlogan}`
        : `En Muy Muy Lejano cuestionamos ${theme.label.toLowerCase()}. ${stereotypeMod.defaultRadioSlogan}`,
      pauseNote: 'Subir cortina musical suave al cierre',
    });
  } else {
    const secondMod = CHARACTER_PROMPT_MODULES[secondChar];
    lines.push({
      characterId: leadChar,
      speakerName: leadMod.displayName,
      actingInstruction: leadMod.radioDeliveryCue,
      text: leadMod.sampleCriticalQuote[request.stereotype],
      pauseNote: 'Pausa breve de 0.3s para dar paso a la respuesta',
    });
    lines.push({
      characterId: secondChar,
      speakerName: secondMod.displayName,
      actingInstruction: secondMod.radioDeliveryCue,
      text: secondMod.sampleCriticalQuote[request.stereotype],
      pauseNote: 'Pausa de 0.4s antes del cierre',
    });
    lines.push({
      characterId: 'narrador',
      speakerName: 'Narrador',
      actingInstruction: styleMod.vocalIntonation,
      text: `${stereotypeMod.defaultRadioSlogan} ${stereotypeMod.defaultRadioReflection}`,
      pauseNote: 'Acorde final limpio y desvanecimiento',
    });
  }

  // Ensure spoken word count stays comfortably in 30-70 words
  let wordCount = countRadioScriptWords(lines);
  if (wordCount > 70 && lines.length >= 2) {
    lines[lines.length - 1] = {
      ...lines[lines.length - 1],
      text: stereotypeMod.defaultRadioSlogan,
    };
    wordCount = countRadioScriptWords(lines);
  }

  return {
    groupId: cleanUserText(request.groupId) || 'Grupo1',
    campaignName: 'Shrek: Un Reino sin Etiquetas',
    communicativeGoal: stereotypeMod.communicativeObjective,
    stereotype: request.stereotype,
    specificTheme: theme.label,
    characters,
    studentIdeas: cleanIdea,
    criticalStance: cleanStance,
    targetAudienceId: request.targetAudienceId,
    radioStyleId: request.radioStyleId,
    title: cleanTitle,
    fullScriptText: lines.map((l) => `${l.speakerName}: ${l.text}`).join('\n'),
    masterPrompt,
    combinationCode,
    sfxCues: styleMod.sfxSuggestions,
    musicSuggestion: styleMod.musicDirection,
    montageNotes: `${styleMod.rhythmAndPauses}. ${styleMod.vocalIntonation}.`,
    criticalMessage: cleanStance || stereotypeMod.alternativeGaze,
    slogan: stereotypeMod.defaultRadioSlogan,
    reflectionCall: stereotypeMod.defaultRadioReflection,
    durationHint: '25 a 30 segundos',
    wordCount,
    lines,
    source: 'prompt_bank',
  };
}

/**
 * Develops a cohesive 80-140 word critical poster message integrating the student's real idea & stance.
 */
export function composeDevelopedPosterMessage(request: PosterPromptRequest): string {
  const stereotypeMod = STEREOTYPE_MODULES[request.stereotype];
  const theme = resolveSpecificTheme(request.stereotype, request.specificThemeId);
  const audienceMod = TARGET_AUDIENCE_MODULES[request.targetAudienceId];
  const characters = normalizeCharacters(request.characters);
  const charNames = formatSpanishList(
    characters.map((cid) => CHARACTER_PROMPT_MODULES[cid].displayName),
  );
  const cleanIdea = cleanUserText(request.studentIdea);
  const cleanStance = cleanUserText(request.criticalStance);

  if (!cleanIdea && !cleanStance) {
    return stereotypeMod.defaultPosterBody;
  }

  const sentences: string[] = [];
  if (cleanIdea) {
    const ideaClean = cleanIdea.replace(/[.!?]*$/, '');
    sentences.push(
      `En Muy Muy Lejano alzamos la voz frente a ${theme.label.toLowerCase()}: ${ideaClean}.`,
    );
  } else {
    sentences.push(
      `Cuando aceptamos sin cuestionar ${stereotypeMod.prejudiceProblem}, permitimos que las etiquetas definan el destino de personas reales.`,
    );
  }

  sentences.push(
    `Este estereotipo de ${stereotypeMod.shortLabel.toLowerCase()} tiene consecuencias concretas porque ${stereotypeMod.consequences}.`,
  );

  if (cleanStance) {
    const stanceClean = cleanStance.replace(/[.!?]*$/, '');
    sentences.push(`Nuestra postura crítica es clara: ${stanceClean}.`);
  } else {
    sentences.push(
      `Por eso proponemos ${stereotypeMod.alternativeGaze}, transformando la mirada desde lo cotidiano.`,
    );
  }

  sentences.push(
    `Junto a ${charNames}, invitamos a ${audienceMod.label.toLowerCase()} a mirar más allá de las apariencias y construir una comunidad respetuosa, justa y libre de prejuicios.`,
  );

  let text = sentences.join(' ');
  const wc = countWords(text);
  if (wc < 80) {
    text = `${text} Cada palabra y cada gesto cuentan para reemplazar el estigma por escucha, empatía y reconocimiento genuino de la dignidad humana.`;
  } else if (wc > 140) {
    const words = text.split(/\s+/).slice(0, 134);
    text = `${words.join(' ').replace(/[,;:\s]+$/, '')}.`;
  }
  return text;
}

function capitalizeFirst(text: string): string {
  const trimmed = text.trim();
  if (!trimmed) return '';
  return trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
}

/**
 * ACTIVITY 2: Builds a complete, autonomous, professional Advertising Poster Prompt (100% local, zero AI calls).
 * Covers all 20 required creative direction specifications and 80-140 word developed message.
 */
export function buildPosterMasterPromptFromBank(request: PosterPromptRequest): {
  prompt: string;
  combinationCode: string;
  developedMessage: string;
  headline: string;
  subtitle: string;
  slogan: string;
  callToAction: string;
  validation: PromptValidationResult;
} {
  const stereotypeMod = STEREOTYPE_MODULES[request.stereotype];
  const theme = resolveSpecificTheme(request.stereotype, request.specificThemeId);
  const audienceMod = TARGET_AUDIENCE_MODULES[request.targetAudienceId];
  const styleMod = POSTER_VISUAL_STYLE_MODULES[request.visualStyleId];
  const toneMod = POSTER_TONE_MODULES[request.toneId];
  const characters = normalizeCharacters(request.characters);
  const charNames = characters.map((cid) => CHARACTER_PROMPT_MODULES[cid].displayName);
  const roleInfo = buildCharacterRoleGuidance(characters, 'poster');

  const aspectMode = request.aspectMode ?? 'cartel';
  const layoutStyle = request.layoutStyle ?? styleMod.recommendedLayout;
  const typography = request.typography ?? styleMod.recommendedTypography;
  const motif = request.motif ?? stereotypeMod.defaultMotif;
  const palette = request.palette ?? PALETTE_PRESETS[0].palette;

  const cleanIdea = cleanUserText(request.studentIdea);
  const cleanStance = cleanUserText(request.criticalStance);
  const cleanObjective =
    cleanUserText(request.communicativeObjective) || stereotypeMod.communicativeObjective;
  const cleanGroup = cleanUserText(request.groupId);

  const headline = (cleanUserText(request.customTitle) || stereotypeMod.defaultPosterHeadline).toUpperCase();
  const subtitle = cleanStance
    ? cleanStance.length <= 135
      ? cleanStance
      : `${cleanStance.slice(0, 130).replace(/\s+\S*$/, '')}.`
    : stereotypeMod.defaultPosterSubtitle;
  const slogan = stereotypeMod.defaultPosterSlogan;
  const callToAction = stereotypeMod.defaultPosterCallToAction;
  const developedMessage = composeDevelopedPosterMessage(request);
  const developedWordCount = countWords(developedMessage);

  // Compatibility checks so combinations never contradict each other
  const effectiveToneVoice =
    request.targetAudienceId === 'ninos' &&
    (request.toneId === 'provocador' || request.toneId === 'critico')
      ? toneMod.childSafeAdaptation
      : toneMod.communicativeVoice;

  const effectiveTexture =
    request.visualStyleId === 'minimalista'
      ? `${styleMod.textureDirection}.`
      : `${styleMod.textureDirection}. Asegura que las áreas detrás del titular y del mensaje desarrollado mantengan contraste alto y superficie limpia.`;

  const formatAndResolution =
    aspectMode === 'banner'
      ? 'Formato horizontal panorámico proporción 16:10; resolución recomendada mínima 2400 × 1500 px a 300 PPP para impresión profesional y difusión digital nítida.'
      : 'Formato cartel publicitario vertical proporción 3:4; resolución recomendada mínima 1800 × 2400 px a 300 PPP para impresión de alta calidad y visualización digital nítida.';

  const creativeConcept = cleanIdea
    ? `Interpretar visualmente la propuesta del grupo ("${cleanIdea}") confrontando "${theme.label}" mediante la presencia expresiva de ${formatSpanishList(charNames)} y el símbolo integrador de ${MOTIF_DESCRIPTIONS[motif]}.`
    : `Construir una metáfora visual luminosa que cuestione "${theme.label}" reuniendo a ${formatSpanishList(charNames)} junto a ${MOTIF_DESCRIPTIONS[motif]}, evidenciando el paso de la etiqueta excluyente hacia la dignidad compartida.`;

  const compatibilityRules: string[] = [];
  if (roleInfo.compatibilityNote) {
    compatibilityRules.push(roleInfo.compatibilityNote);
  }
  if (request.visualStyleId === 'minimalista' && characters.length > 2) {
    compatibilityRules.push(
      'Regla de equilibrio minimalista: agrupa a los personajes en una única silueta armónica bien proporcionada para preservar el espacio negativo y evitar saturación.',
    );
  }

  const prompt = deduplicateParagraphs([
    `Diseña un cartel publicitario educativo y profesional en español para la campaña "Shrek: Un Reino sin Etiquetas"${cleanGroup ? ` (equipo: ${cleanGroup})` : ''}, con estética de estudio gráfico, mensaje crítico desarrollado y máxima legibilidad.`,
    `1. CONCEPTO CREATIVO, OBJETIVO Y PÚBLICO DESTINATARIO:\n- Concepto creativo: ${creativeConcept}\n- Estereotipo o problemática cuestionada: ${stereotypeMod.label} — tema específico: ${theme.label} (${theme.focus}).\n- Objetivo de comunicación: ${cleanObjective}.\n- Público destinatario: ${audienceMod.label} (${audienceMod.description}). Orientación comunicativa: ${audienceMod.languageGuidance}.\n- Tono comunicativo: ${toneMod.label} — ${effectiveToneVoice}. Arco emocional: ${toneMod.emotionalArc}.`,
    `2. MENSAJE PUBLICITARIO DESARROLLADO Y TEXTOS EXACTOS EN ESPAÑOL:\nIntegra con claridad editorial, ortografía impecable y relación directa con el estereotipo seleccionado los siguientes bloques de texto (sin recortar ni omitir ideas):\n- Etiqueta superior de campaña: "CONTRA ${stereotypeMod.label.toUpperCase()}"\n- Título principal impactante (${toneMod.headlineCadence}): "${headline}"\n- Subtítulo contextualizador del problema: "${subtitle}"\n- Mensaje central desarrollado (${developedWordCount} palabras, rango editorial 80–140 palabras): "${developedMessage}"\n- Eslogan breve y memorable: "${slogan}"\n- Llamado a la acción final: "${callToAction}"${cleanStance ? `\n- Postura crítica del grupo a respetar íntegramente: "${cleanStance}"` : ''}`,
    `3. PERSONAJES (DESCRIPCIÓN TEXTUAL AUTÓNOMA) Y ESCENARIO:\nNo utilices imágenes de referencia, archivos adjuntos ni enlaces externos; construye la escena completamente a partir de estas descripciones originales:\n${roleInfo.characterSectionText}${compatibilityRules.length > 0 ? `\n${compatibilityRules.join('\n')}` : ''}\n- Escenario: ${stereotypeMod.defaultSetting}, integrando de forma orgánica ${MOTIF_DESCRIPTIONS[motif]}.\n- Relación entre imagen y mensaje: las expresiones, posturas abiertas y el símbolo central deben reforzar visualmente la crítica al prejuicio y la mirada alternativa propuesta en el texto, evitando cualquier contradicción entre lo ilustrado y lo escrito.`,
    `4. DIRECCIÓN CREATIVA, ESTILO ARTÍSTICO, COMPOSICIÓN Y JERARQUÍA VISUAL:\n- Estilo artístico seleccionado: ${styleMod.label} — ${styleMod.artDirection}.\n- Composición y encuadre: ${LAYOUT_DESCRIPTIONS[layoutStyle]}. ${capitalizeFirst(styleMod.compositionGuidance)}.\n- Jerarquía visual: 1) título principal de impacto inmediato, 2) escena focal con los personajes y el símbolo, 3) tarjeta editorial limpia para el mensaje central de 80–140 palabras, 4) franja destacada con el eslogan y el llamado a la acción.\n- Paleta cromática armónica: fondo superior ${palette.bgTop}, fondo inferior ${palette.bgBottom}, color de acento luminoso ${palette.accent}, color principal de lectura ${palette.ink} y sello/acento secundario ${palette.badgeBg}, garantizando alto contraste entre texto y fondo.\n- Iluminación: ${styleMod.lightingDirection}.\n- Texturas: ${effectiveTexture}\n- Tipografía: ${TYPOGRAPHY_DESCRIPTIONS[typography]}. ${capitalizeFirst(styleMod.typographyPairing)}.\n- Distribución del texto y legibilidad: organiza el texto con márgenes amplios, interlineado generoso y alineación limpia; nunca superpongas párrafos sobre los rostros de los personajes ni comprimas el cuerpo argumentativo. ${capitalizeFirst(audienceMod.visualGuidance)}.`,
    `5. FORMATO, PROPORCIÓN, RESOLUCIÓN Y RESTRICCIONES DE DISEÑO:\n- Formato, proporción y resolución recomendada: ${formatAndResolution}\n- Restricciones de diseño y contenido: ${stereotypeMod.antiStereotypeGuardrails} Prohibido usar frases genéricas vacías como "todos somos iguales" sin argumento, prohibido caricaturizar grupos sociales o emplear lenguaje discriminatorio. Todo texto debe aparecer en español correcto, nítido y sin letras deformadas. No incluyas marcas de agua, firmas ajenas, logotipos inventados, elementos recargados ni dependencias de imágenes externas.`,
  ]);

  const combinationCode = buildCombinationCode(
    'poster',
    request.stereotype,
    characters,
    request.visualStyleId,
    request.targetAudienceId,
    request.toneId,
  );

  const validation = validatePosterMasterPrompt(prompt);
  return {
    prompt,
    combinationCode,
    developedMessage,
    headline,
    subtitle,
    slogan,
    callToAction,
    validation,
  };
}

export function validatePosterMasterPrompt(prompt: string): PromptValidationResult {
  const trimmed = prompt.trim();
  const reasons: string[] = [];
  if (trimmed.length < 650) {
    reasons.push('El prompt publicitario es demasiado corto.');
  }
  if (/https?:\/\//i.test(trimmed)) {
    reasons.push('El prompt no debe contener enlaces externos.');
  }
  if (/google\s*drive|padlet|raw\.githubusercontent|firebase/i.test(trimmed)) {
    reasons.push('El prompt no debe mencionar servicios externos.');
  }
  const requiredTokens: Array<[RegExp, string]> = [
    [/Concepto creativo/i, 'Falta concepto creativo'],
    [/Objetivo de comunicación/i, 'Falta objetivo de comunicación'],
    [/Público destinatario/i, 'Falta público destinatario'],
    [/Título principal/i, 'Falta título principal'],
    [/Subtítulo/i, 'Falta subtítulo'],
    [/Mensaje central desarrollado/i, 'Falta mensaje central desarrollado'],
    [/Eslogan/i, 'Falta eslogan'],
    [/Llamado a la acción/i, 'Falta llamado a la acción'],
    [/Escenario/i, 'Falta escenario'],
    [/Composición/i, 'Falta composición'],
    [/Jerarquía visual/i, 'Falta jerarquía visual'],
    [/Paleta cromática/i, 'Falta paleta cromática'],
    [/Tipografía/i, 'Falta tipografía'],
    [/Iluminación/i, 'Falta iluminación'],
    [/Texturas/i, 'Faltan texturas'],
    [/Distribución del texto/i, 'Falta distribución del texto'],
    [/Relación entre imagen y mensaje/i, 'Falta relación entre imagen y mensaje'],
    [/Estilo artístico/i, 'Falta estilo artístico'],
    [/resolución recomendada/i, 'Falta formato y resolución recomendada'],
    [/Restricciones de diseño/i, 'Faltan restricciones de diseño'],
  ];
  for (const [rx, msg] of requiredTokens) {
    if (!rx.test(trimmed)) {
      reasons.push(msg);
    }
  }
  return { ok: reasons.length === 0, reasons };
}

/**
 * Builds a complete local TransmediaPosterArtifact ready for canvas rendering (PNG & PDF)
 * with ZERO network or Gemini dependency.
 */
export function buildLocalPosterArtifactFromBank(
  request: PosterPromptRequest,
): TransmediaPosterArtifact {
  const built = buildPosterMasterPromptFromBank(request);
  const stereotypeMod = STEREOTYPE_MODULES[request.stereotype];
  const theme = resolveSpecificTheme(request.stereotype, request.specificThemeId);
  const styleMod = POSTER_VISUAL_STYLE_MODULES[request.visualStyleId];
  const toneMod = POSTER_TONE_MODULES[request.toneId];
  const audienceMod = TARGET_AUDIENCE_MODULES[request.targetAudienceId];
  const characters = normalizeCharacters(request.characters);
  const leadChar = CHARACTER_PROMPT_MODULES[characters[0]];
  const aspectMode = request.aspectMode ?? 'cartel';
  const palette = request.palette ?? PALETTE_PRESETS[0].palette;

  return {
    groupId: cleanUserText(request.groupId) || 'Grupo1',
    campaignName: 'Un Reino sin Etiquetas',
    stereotype: request.stereotype,
    specificTheme: theme.label,
    characters,
    studentIdeas: cleanUserText(request.studentIdea),
    criticalStance: cleanUserText(request.criticalStance),
    communicativePurpose:
      cleanUserText(request.communicativeObjective) || stereotypeMod.communicativeObjective,
    targetAudience: audienceMod.label,
    targetAudienceId: request.targetAudienceId,
    visualStyleId: request.visualStyleId,
    toneId: request.toneId,
    combinationCode: built.combinationCode,
    headline: built.headline,
    subtitle: built.subtitle,
    slogan: built.slogan,
    bodyMessage: built.developedMessage,
    characterQuote: `${leadChar.displayName}: "${leadChar.sampleCriticalQuote[request.stereotype]}"`,
    reflectionMessage: built.callToAction,
    visualComposition: styleMod.compositionGuidance,
    designNotes: `${styleMod.label} · Tono ${toneMod.label}`,
    creativeAnalysis: {
      communicativeIntent:
        cleanUserText(request.communicativeObjective) || stereotypeMod.communicativeObjective,
      questionedPrejudice: `${stereotypeMod.label} (${theme.label})`,
      targetAudience: audienceMod.label,
      intendedEmotion: toneMod.emotionalArc,
    },
    masterPrompt: built.prompt,
    palette,
    motif: request.motif ?? stereotypeMod.defaultMotif,
    graphicStyle: styleMod.canvasGraphicStyle,
    layoutStyle: request.layoutStyle ?? styleMod.recommendedLayout,
    characterPlacement: request.characterPlacement ?? 'center',
    typography: request.typography ?? styleMod.recommendedTypography,
    backgroundImageUrl: '',
    aspectMode,
    source: 'prompt_bank',
  };
}

/**
 * Generates a rich, searchable catalog of valid combinations across all stereotypes,
 * characters, audiences, radio styles, poster visual styles, and tones.
 */
const CHARACTER_PAIRINGS: Record<StereotypeType, CharacterId[][]> = {
  belleza: [
    ['shrek', 'fiona'],
    ['shrek', 'burro', 'hada'],
    ['dragona', 'jengibre'],
    ['fiona', 'pinocho'],
  ],
  raza: [
    ['shrek', 'dragona', 'burro'],
    ['lobo', 'cerditos'],
    ['shrek', 'farquaad', 'jengibre'],
    ['gato', 'pinocho'],
  ],
  clase_social: [
    ['shrek', 'farquaad'],
    ['cerditos', 'burro', 'principe'],
    ['gato', 'jengibre'],
    ['fiona', 'shrek'],
  ],
  genero: [
    ['fiona', 'shrek'],
    ['fiona', 'dragona', 'principe'],
    ['lobo', 'fiona'],
    ['jengibre', 'fiona', 'burro'],
  ],
};

let cachedCatalog: PromptBankCatalogEntry[] | null = null;

export function getPromptBankCatalog(): PromptBankCatalogEntry[] {
  if (cachedCatalog) return cachedCatalog;

  const entries: PromptBankCatalogEntry[] = [];
  const stereotypes = Object.keys(STEREOTYPE_MODULES) as StereotypeType[];
  const radioStyles = Object.keys(RADIO_STYLE_MODULES) as RadioStyleId[];
  const posterStyles = Object.keys(POSTER_VISUAL_STYLE_MODULES) as PosterVisualStyleId[];
  const posterTones = Object.keys(POSTER_TONE_MODULES) as PosterToneId[];
  const audiences = Object.keys(TARGET_AUDIENCE_MODULES) as TargetAudienceId[];

  // Build representative catalog combinations covering every stereotype, style, tone, audience, and character
  let idx = 0;
  for (const st of stereotypes) {
    const stMod = STEREOTYPE_MODULES[st];
    const pairings = CHARACTER_PAIRINGS[st];

    // Radio catalog entries (4 stereotypes × 7 styles = 28 rich combinations covering all audiences & characters)
    for (let sIdx = 0; sIdx < radioStyles.length; sIdx += 1) {
      const styleId = radioStyles[sIdx];
      const styleMod = RADIO_STYLE_MODULES[styleId];
      const audienceId = audiences[(idx + sIdx) % audiences.length];
      const audienceMod = TARGET_AUDIENCE_MODULES[audienceId];
      const theme = stMod.specificThemes[sIdx % stMod.specificThemes.length];
      const chars = pairings[sIdx % pairings.length];
      const charNames = chars.map((c) => CHARACTER_PROMPT_MODULES[c].displayName);
      entries.push({
        id: `radio-${st}-${styleId}-${audienceId}`,
        activity: 'radio',
        title: `Cuña ${styleMod.label.toLowerCase()}: ${theme.label}`,
        stereotype: st,
        stereotypeLabel: stMod.label,
        specificThemeId: theme.id,
        specificThemeLabel: theme.label,
        characters: chars,
        characterNames: charNames,
        targetAudienceId: audienceId,
        audienceLabel: audienceMod.label,
        styleOrToneId: styleId,
        styleOrToneLabel: styleMod.label,
        summary: `Cuña radial de 25–30 s para ${audienceMod.shortLabel.toLowerCase()} con ${formatSpanishList(charNames)} en tono ${styleMod.label.toLowerCase()}.`,
        defaultIdea: `Cuestionar ${theme.focus} con un diálogo radial cercano protagonizado por ${formatSpanishList(charNames)}.`,
        defaultStance: stMod.criticalStancePresets[sIdx % stMod.criticalStancePresets.length],
      });
    }

    // Poster catalog entries (4 stereotypes × 8 visual styles = 32 rich combinations covering all 6 tones & 4 audiences)
    for (let vIdx = 0; vIdx < posterStyles.length; vIdx += 1) {
      const visualId = posterStyles[vIdx];
      const visualMod = POSTER_VISUAL_STYLE_MODULES[visualId];
      const toneId = posterTones[(idx + vIdx) % posterTones.length];
      const toneMod = POSTER_TONE_MODULES[toneId];
      const audienceId = audiences[(idx + vIdx + 1) % audiences.length];
      const audienceMod = TARGET_AUDIENCE_MODULES[audienceId];
      const theme = stMod.specificThemes[vIdx % stMod.specificThemes.length];
      const chars = pairings[vIdx % pairings.length];
      const charNames = chars.map((c) => CHARACTER_PROMPT_MODULES[c].displayName);
      entries.push({
        id: `poster-${st}-${visualId}-${toneId}-${audienceId}`,
        activity: 'poster',
        title: `Cartel ${visualMod.label.toLowerCase()}: ${theme.label}`,
        stereotype: st,
        stereotypeLabel: stMod.label,
        specificThemeId: theme.id,
        specificThemeLabel: theme.label,
        characters: chars,
        characterNames: charNames,
        targetAudienceId: audienceId,
        audienceLabel: audienceMod.label,
        styleOrToneId: visualId,
        styleOrToneLabel: visualMod.label,
        secondaryToneId: toneId,
        secondaryToneLabel: toneMod.label,
        summary: `Cartel ${visualMod.label.toLowerCase()} en tono ${toneMod.label.toLowerCase()} para ${audienceMod.shortLabel.toLowerCase()} con ${formatSpanishList(charNames)}.`,
        defaultIdea: `Diseñar una pieza visual sobre ${theme.focus} protagonizada por ${formatSpanishList(charNames)}.`,
        defaultStance: stMod.criticalStancePresets[vIdx % stMod.criticalStancePresets.length],
      });
    }

    idx += 1;
  }

  cachedCatalog = entries;
  return entries;
}

export function searchPromptBankCatalog(
  filter: PromptBankSearchFilter = {},
): PromptBankCatalogEntry[] {
  const all = getPromptBankCatalog();
  const normalizedQuery = (filter.query ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();

  let matched = all.filter((entry) => {
    if (filter.activity && filter.activity !== 'all' && entry.activity !== filter.activity) {
      return false;
    }
    if (filter.stereotype && filter.stereotype !== 'all' && entry.stereotype !== filter.stereotype) {
      return false;
    }
    if (
      filter.character &&
      filter.character !== 'all' &&
      !entry.characters.includes(filter.character)
    ) {
      return false;
    }
    if (filter.audience && filter.audience !== 'all' && entry.targetAudienceId !== filter.audience) {
      return false;
    }
    if (filter.styleOrTone && filter.styleOrTone !== 'all') {
      const matchesPrimary = entry.styleOrToneId === filter.styleOrTone;
      const matchesSecondary = entry.secondaryToneId === filter.styleOrTone;
      if (!matchesPrimary && !matchesSecondary) return false;
    }
    if (normalizedQuery) {
      const haystack = [
        entry.title,
        entry.stereotypeLabel,
        entry.specificThemeLabel,
        entry.characterNames.join(' '),
        entry.audienceLabel,
        entry.styleOrToneLabel,
        entry.secondaryToneLabel ?? '',
        entry.summary,
      ]
        .join(' ')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      if (!haystack.includes(normalizedQuery)) return false;
    }
    return true;
  });

  // Dynamic synthesis: if user filters by a specific valid combination not directly in the curated 60 list
  // (e.g. a specific character + specific visual style + specific tone), synthesize it on the fly!
  if (matched.length === 0 && !normalizedQuery) {
    const targetAct: PromptActivityType =
      filter.activity && filter.activity !== 'all' ? filter.activity : 'poster';
    const targetSt: StereotypeType =
      filter.stereotype && filter.stereotype !== 'all' ? filter.stereotype : 'belleza';
    const targetChar: CharacterId =
      filter.character && filter.character !== 'all' ? filter.character : 'shrek';
    const targetAud: TargetAudienceId =
      filter.audience && filter.audience !== 'all' ? filter.audience : 'jovenes';
    const stMod = STEREOTYPE_MODULES[targetSt];
    const audMod = TARGET_AUDIENCE_MODULES[targetAud];
    const theme = stMod.specificThemes[0];
    const chars: CharacterId[] =
      targetChar === 'shrek' ? ['shrek', 'fiona'] : [targetChar, 'shrek'];
    const charNames = chars.map((c) => CHARACTER_PROMPT_MODULES[c].displayName);

    if (targetAct === 'radio') {
      const rStyle: RadioStyleId =
        filter.styleOrTone && filter.styleOrTone in RADIO_STYLE_MODULES
          ? (filter.styleOrTone as RadioStyleId)
          : 'reflexivo';
      const styleMod = RADIO_STYLE_MODULES[rStyle];
      matched = [
        {
          id: `synth-radio-${targetSt}-${rStyle}-${targetChar}-${targetAud}`,
          activity: 'radio',
          title: `Cuña ${styleMod.label.toLowerCase()}: ${theme.label}`,
          stereotype: targetSt,
          stereotypeLabel: stMod.label,
          specificThemeId: theme.id,
          specificThemeLabel: theme.label,
          characters: chars,
          characterNames: charNames,
          targetAudienceId: targetAud,
          audienceLabel: audMod.label,
          styleOrToneId: rStyle,
          styleOrToneLabel: styleMod.label,
          summary: `Combinación dinámica de cuña radial (${styleMod.label.toLowerCase()}) con ${formatSpanishList(charNames)} para ${audMod.shortLabel.toLowerCase()}.`,
          defaultIdea: `Cuestionar ${theme.focus} con ${formatSpanishList(charNames)}.`,
          defaultStance: stMod.criticalStancePresets[0],
        },
      ];
    } else {
      const vStyle: PosterVisualStyleId =
        filter.styleOrTone && filter.styleOrTone in POSTER_VISUAL_STYLE_MODULES
          ? (filter.styleOrTone as PosterVisualStyleId)
          : 'publicidad_social';
      const pTone: PosterToneId =
        filter.styleOrTone && filter.styleOrTone in POSTER_TONE_MODULES
          ? (filter.styleOrTone as PosterToneId)
          : 'reflexivo';
      const visualMod = POSTER_VISUAL_STYLE_MODULES[vStyle];
      const toneMod = POSTER_TONE_MODULES[pTone];
      matched = [
        {
          id: `synth-poster-${targetSt}-${vStyle}-${pTone}-${targetChar}-${targetAud}`,
          activity: 'poster',
          title: `Cartel ${visualMod.label.toLowerCase()}: ${theme.label}`,
          stereotype: targetSt,
          stereotypeLabel: stMod.label,
          specificThemeId: theme.id,
          specificThemeLabel: theme.label,
          characters: chars,
          characterNames: charNames,
          targetAudienceId: targetAud,
          audienceLabel: audMod.label,
          styleOrToneId: vStyle,
          styleOrToneLabel: visualMod.label,
          secondaryToneId: pTone,
          secondaryToneLabel: toneMod.label,
          summary: `Combinación dinámica de cartel (${visualMod.label.toLowerCase()}, tono ${toneMod.label.toLowerCase()}) con ${formatSpanishList(charNames)}.`,
          defaultIdea: `Diseñar un cartel sobre ${theme.focus} con ${formatSpanishList(charNames)}.`,
          defaultStance: stMod.criticalStancePresets[0],
        },
      ];
    }
  }

  return typeof filter.limit === 'number' ? matched.slice(0, filter.limit) : matched;
}

export function buildPromptFromCatalogEntry(entry: PromptBankCatalogEntry): string {
  if (entry.activity === 'radio') {
    const rStyle: RadioStyleId =
      entry.styleOrToneId in RADIO_STYLE_MODULES
        ? (entry.styleOrToneId as RadioStyleId)
        : 'reflexivo';
    return buildRadioMasterPromptFromBank({
      stereotype: entry.stereotype,
      specificThemeId: entry.specificThemeId,
      characters: entry.characters,
      studentIdea: entry.defaultIdea,
      criticalStance: entry.defaultStance,
      targetAudienceId: entry.targetAudienceId,
      radioStyleId: rStyle,
    }).prompt;
  }

  const vStyle: PosterVisualStyleId =
    entry.styleOrToneId in POSTER_VISUAL_STYLE_MODULES
      ? (entry.styleOrToneId as PosterVisualStyleId)
      : 'editorial';
  const toneId: PosterToneId = entry.secondaryToneId ?? 'reflexivo';
  return buildPosterMasterPromptFromBank({
    stereotype: entry.stereotype,
    specificThemeId: entry.specificThemeId,
    characters: entry.characters,
    studentIdea: entry.defaultIdea,
    criticalStance: entry.defaultStance,
    targetAudienceId: entry.targetAudienceId,
    visualStyleId: vStyle,
    toneId,
  }).prompt;
}
