import type {
  CharacterId,
  PosterGraphicStyleType,
  PosterLayoutStyle,
  PosterTypographyStyle,
  StereotypeType,
} from '../types/story.ts';

export const STEREOTYPE_PROMPT_LABELS: Record<StereotypeType, string> = {
  belleza: 'Estereotipos de belleza e ideales físicos impuestos',
  raza: 'Estereotipos de racialización, alteridad y rechazo a lo diferente',
  clase_social: 'Estereotipos de clase social, origen y privilegio económico',
  genero: 'Estereotipos de género y roles rígidos asignados',
};

export const GRAPHIC_STYLE_DESCRIPTIONS: Record<PosterGraphicStyleType, string> = {
  ilustracion_cuento:
    'Ilustración pictórica contemporánea con estética editorial de cuento fantástico reinterpretado, pincelada rica, texturas atmosféricas y acabado cinematográfico de alta definición',
  editorial_critico:
    'Diseño gráfico editorial crítico de alto impacto con retícula limpia, contraste tipográfico marcado, encuadres geométricos sobrios y fuerza comunicativa institucional',
  campana_juvenil:
    'Afiche cultural contemporáneo de campaña juvenil con dinamismo visual, formas orgánicas envolventes, energía luminosa y lenguaje visual cercano',
  grabado_satirico:
    'Ilustración editorial con trazo de grabado clásico modernizado, líneas finas de sombreado, ornamentación sutil y sátira visual elegante',
};

export const TYPOGRAPHY_DESCRIPTIONS: Record<PosterTypographyStyle, string> = {
  classic_serif:
    'Tipografía serif clásica con presencia editorial para el título y tipografía humanista limpia de alta legibilidad para el mensaje central',
  bold_display:
    'Tipografía display de alto impacto en mayúsculas bien espaciadas para el título, combinada con sans-serif clara y estructurada para los párrafos',
  editorial_clean:
    'Tipografía sans-serif moderna, geométrica y equilibrada con jerarquía precisa entre titular, subtítulo, eslogan y cuerpo argumentativo',
};

export const LAYOUT_DESCRIPTIONS: Record<PosterLayoutStyle, string> = {
  hero_top:
    'Composición jerárquica equilibrada con encabezado superior despejado, escena ilustrativa protagonista en el tercio medio, bloque editorial legible en la zona inferior y barra de cierre',
  split_columns:
    'Composición asimétrica balanceada con columna tipográfica principal de alta legibilidad y escena visual protagonista con profundidad atmosférica en el costado complementario',
  editorial_badge:
    'Composición de afiche con marco editorial definido, emblema simbólico superior, escena central enmarcada y tarjeta contrastada de lectura cómoda para el mensaje crítico',
};

export const MOTIF_DESCRIPTIONS: Record<
  'mirror' | 'crown' | 'swamp' | 'lantern' | 'scroll',
  string
> = {
  mirror:
    'un espejo ornamentado que refleja la identidad auténtica más allá de las apariencias superficiales y disuelve marcos de juicio',
  crown:
    'una corona simbólica abierta y luminosa que representa dignidad compartida y ruptura con jerarquías excluyentes',
  swamp:
    'un claro sereno de vegetación natural y aguas calmas atravesado por luz cálida que dignifica los espacios periféricos',
  lantern:
    'un farol encendido de luz dorada que simboliza escucha activa, encuentro comunitario y claridad frente al prejuicio',
  scroll:
    'un pergamino desplegado con trazos vivos que simboliza la reescritura colectiva de las historias heredadas',
};

/**
 * Original, self-contained textual character descriptions for autonomous image generation.
 * Never depends on external URLs, app files, or copying existing artworks.
 */
export const CHARACTER_VISUAL_PROFILES: Record<CharacterId, string> = {
  narrador:
    'Una figura serena de cronista literario sosteniendo una pluma luminosa junto a un libro abierto de páginas cálidas, en actitud reflexiva y acogedora.',
  shrek:
    'Un ogro robusto de piel verde oliva y rostro expresivo y noble, vestido con camisa holgada de lino claro y chaleco rústico marrón, con postura abierta, mirada amable y sonrisa tranquila que transmite cercanía y autenticidad.',
  fiona:
    'Una mujer decidida de porte valiente y serenidad firme, con vestido medieval verde bosque y detalles dorados, postura erguida, mirada segura y expresión empoderada que rompe el rol pasivo tradicional.',
  burro:
    'Un burro simpático de pelaje gris cálido, orejas largas expresivas y sonrisa entusiasta, en actitud vivaz, amistosa y comunicativa que irradia compañerismo.',
  gato:
    'Un gato ágil de pelaje anaranjado atigrado con sombrero amplio de ala curvada con pluma, capa corta oscura y botas de cuero, en pose gallarda y mirada astuta pero cordial.',
  farquaad:
    'Un gobernante de estatura baja y expresión severa vestido con túnica ceremonial carmesí y ribetes dorados, simbolizando las normas rígidas que la composición visual cuestiona y deja atrás.',
  dragona:
    'Una dragona majestuosa de escamas carmesí profundo, alas desplegadas con elegancia y cuernos dorados, con mirada cálida y protectora que contrasta fuerza imponente con ternura.',
  pinocho:
    'Una marioneta articulada de madera tallada con sombrero amarillo de pluma roja, mostrando un gesto sincero y espontáneo con hilos simbólicamente sueltos en señal de libertad.',
  principe:
    'Un joven caballero de cabello rubio peinado con exceso de cuidado y armadura brillante ornamentada, representado de forma sutilmente teatral para evidenciar la superficialidad de las apariencias.',
  hada:
    'Una figura elegante de cabello plateado recogido, vestido nacarado y varita luminosa, cuya expresión calculadora contrasta con la autenticidad luminosa del resto de la escena.',
  lobo:
    'Un lobo sereno de pelaje gris suave vestido con una bata floral cómoda y gorro de encaje, en postura relajada y pacífica leyendo o conversando sin actitud amenazante.',
  cerditos:
    'Tres cerditos alegres vestidos con chalecos festivos de aldea, juntos hombro con hombro en actitud solidaria, entusiasta y de trabajo en equipo.',
  jengibre:
    'Una pequeña figura de galleta horneada con glaseado blanco y botones dulces, de pie con los brazos en jarra, expresión valiente y determinación firme pese a su tamaño diminuto.',
};

export interface BuildMasterPromptInput {
  stereotype: StereotypeType;
  communicativePurpose: string;
  targetAudience: string;
  creativeConcept: string;
  headline: string;
  subtitle: string;
  slogan: string;
  bodyMessage: string;
  reflectionMessage: string;
  characters: CharacterId[];
  characterVisualDescriptions?: string;
  sceneDescription: string;
  lightingAndAtmosphere: string;
  compositionAndLayout: string;
  typographyAndTextPlacement: string;
  graphicStyle: PosterGraphicStyleType;
  layoutStyle: PosterLayoutStyle;
  typography: PosterTypographyStyle;
  motif: 'mirror' | 'crown' | 'swamp' | 'lantern' | 'scroll';
  aspectMode: 'cartel' | 'banner';
  palette: {
    bgTop: string;
    bgBottom: string;
    accent: string;
    ink: string;
    badgeBg: string;
  };
}

export function sanitizeNoExternalDependencies(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, '')
    .replace(/\b(google\s*drive|padlet|raw\.githubusercontent|firebase)\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

export function buildMasterPosterPrompt(input: BuildMasterPromptInput): string {
  const stereotypeLabel = STEREOTYPE_PROMPT_LABELS[input.stereotype];
  const styleDesc = GRAPHIC_STYLE_DESCRIPTIONS[input.graphicStyle];
  const typoDesc = TYPOGRAPHY_DESCRIPTIONS[input.typography];
  const layoutDesc = LAYOUT_DESCRIPTIONS[input.layoutStyle];
  const motifDesc = MOTIF_DESCRIPTIONS[input.motif];

  const charFallbackDesc = input.characters
    .slice(0, 4)
    .map((cid) => CHARACTER_VISUAL_PROFILES[cid])
    .filter(Boolean)
    .join(' ');

  const charDesc = sanitizeNoExternalDependencies(
    input.characterVisualDescriptions?.trim() || charFallbackDesc,
  );

  const formatLine =
    input.aspectMode === 'banner'
      ? 'Formato horizontal panorámico 16:10 (resolución mínima sugerida 2040 × 1275 px, 300 PPP para impresión o exportación digital nítida).'
      : 'Formato cartel editorial vertical 3:4 (resolución mínima sugerida 1800 × 2400 px, 300 PPP para impresión y visualización digital de alta nitidez).';

  const cleanPurpose = sanitizeNoExternalDependencies(input.communicativePurpose);
  const cleanAudience = sanitizeNoExternalDependencies(input.targetAudience);
  const cleanConcept = sanitizeNoExternalDependencies(input.creativeConcept);
  const cleanScene = sanitizeNoExternalDependencies(input.sceneDescription);
  const cleanLighting = sanitizeNoExternalDependencies(input.lightingAndAtmosphere);
  const cleanComposition = sanitizeNoExternalDependencies(input.compositionAndLayout);
  const cleanTextLayout = sanitizeNoExternalDependencies(input.typographyAndTextPlacement);

  return [
    `Diseña un cartel gráfico profesional y de alta calidad visual para la campaña educativa "Un Reino sin Etiquetas", orientado a ${cleanPurpose || 'cuestionar prejuicios y promover una mirada crítica e inclusiva'} y dirigido a ${cleanAudience || 'jóvenes, estudiantes y comunidad educativa'}.`,
    '',
    `OBJETIVO Y ESTEREOTIPO CUESTIONADO: La pieza aborda directamente "${stereotypeLabel}". Concepto creativo central: ${cleanConcept}.`,
    '',
    `DESCRIPCIÓN VISUAL Y PERSONAJES (COMPOSICIÓN AUTÓNOMA): ${cleanScene} En el plano focal aparecen representados de manera original, respetuosa y expresiva: ${charDesc} Como elemento simbólico integrador se incluye ${motifDesc}.`,
    '',
    `COMPOSICIÓN, ESTILO, COLOR E ILUMINACIÓN: ${layoutDesc}. ${cleanComposition} Estilo gráfico: ${styleDesc}. Paleta cromática armónica de alto contraste compuesta por fondo superior ${input.palette.bgTop}, fondo inferior ${input.palette.bgBottom}, acento dorado/luminoso ${input.palette.accent}, tinta clara de lectura ${input.palette.ink} y sello de categoría ${input.palette.badgeBg}. Iluminación y profundidad: ${cleanLighting}`,
    '',
    `JERARQUÍA TIPOGRÁFICA Y TEXTOS EXACTOS EN ESPAÑOL (INTEGRADOS CON CLARIDAD Y ESPACIOS AMPLIOS): ${typoDesc}. ${cleanTextLayout} Organiza el texto sin saturar el diseño, respetando márgenes generosos y contraste óptimo:`,
    `- Etiqueta superior: "CONTRA ${stereotypeLabel.toUpperCase()}"`,
    `- Título principal (en tipografía protagonista de alto impacto): "${input.headline}"`,
    `- Subtítulo (ampliando la idea crítica bajo el título): "${input.subtitle}"`,
    `- Eslogan destacado (en cinta o franja de acento legible): "${input.slogan}"`,
    `- Mensaje crítico central (en caja editorial limpia y muy legible, sin recortes): "${input.bodyMessage}"`,
    `- Llamado final a la reflexión o acción (al pie del cartel): "${input.reflectionMessage}"`,
    '',
    `FORMATO, CALIDAD Y RESTRICCIONES VISUALES: ${formatLine} Acabado gráfico profesional de estudio editorial, bordes nítidos, equilibrio entre ilustración y bloques tipográficos, texturas sutiles y excelente legibilidad a primera vista. Restricciones estrictas: todo el texto debe aparecer escrito exactamente en español correcto y sin errores ortográficos ni letras deformadas; no incluyas marcas de agua, firmas ajenas, logotipos inventados, elementos saturados que tapen los textos, anatomías distorsionadas, ni dependas de imágenes externas o archivos previos.`,
  ]
    .join('\n')
    .trim();
}

export function validateMasterPrompt(prompt: string): {
  ok: boolean;
  reasons: string[];
} {
  const trimmed = prompt.trim();
  const reasons: string[] = [];
  if (trimmed.length < 280) {
    reasons.push('El prompt maestro es demasiado corto.');
  }
  if (/https?:\/\//i.test(trimmed)) {
    reasons.push('El prompt maestro no debe contener enlaces externos.');
  }
  if (/google\s*drive|padlet|raw\.githubusercontent/i.test(trimmed)) {
    reasons.push('El prompt maestro no debe mencionar servicios externos.');
  }
  if (!/OBJETIVO|ESTEREOTIPO/i.test(trimmed)) {
    reasons.push('Falta objetivo y estereotipo cuestionado.');
  }
  if (!/COMPOSICIÓN|ESTILO/i.test(trimmed)) {
    reasons.push('Falta composición, estilo y paleta.');
  }
  if (!/TEXTOS EXACTOS|Título principal/i.test(trimmed)) {
    reasons.push('Falta la distribución y textos exactos.');
  }
  if (!/FORMATO|RESTRICCIONES/i.test(trimmed)) {
    reasons.push('Faltan formato, resolución y restricciones visuales.');
  }
  return { ok: reasons.length === 0, reasons };
}
