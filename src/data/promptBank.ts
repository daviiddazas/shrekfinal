import type {
  CharacterId,
  PosterGraphicStyleType,
  PosterLayoutStyle,
  PosterToneId,
  PosterTypographyStyle,
  PosterVisualStyleId,
  RadioStyleId,
  StereotypeType,
  TargetAudienceId,
} from '../types/story';
import { CHARACTER_VISUAL_PROFILES } from '../utils/posterPromptBuilder';

export interface StereotypePromptModule {
  id: StereotypeType;
  label: string;
  shortLabel: string;
  description: string;
  specificThemes: Array<{ id: string; label: string; focus: string }>;
  prejudiceProblem: string;
  consequences: string;
  alternativeGaze: string;
  communicativeObjective: string;
  criticalStancePresets: string[];
  antiStereotypeGuardrails: string;
  defaultSetting: string;
  defaultMotif: 'mirror' | 'crown' | 'swamp' | 'lantern' | 'scroll';
  defaultRadioTitle: string;
  defaultRadioSlogan: string;
  defaultRadioReflection: string;
  defaultPosterHeadline: string;
  defaultPosterSubtitle: string;
  defaultPosterSlogan: string;
  defaultPosterBody: string;
  defaultPosterCallToAction: string;
}

export interface TargetAudienceModule {
  id: TargetAudienceId;
  label: string;
  shortLabel: string;
  description: string;
  languageGuidance: string;
  visualGuidance: string;
  radioAdaptation: string;
}

export interface RadioStyleModule {
  id: RadioStyleId;
  label: string;
  description: string;
  creativeApproach: string;
  musicDirection: string;
  sfxSuggestions: string[];
  rhythmAndPauses: string;
  vocalIntonation: string;
  closingStyle: string;
}

export interface PosterVisualStyleModule {
  id: PosterVisualStyleId;
  label: string;
  description: string;
  artDirection: string;
  lightingDirection: string;
  textureDirection: string;
  compositionGuidance: string;
  typographyPairing: string;
  canvasGraphicStyle: PosterGraphicStyleType;
  recommendedLayout: PosterLayoutStyle;
  recommendedTypography: PosterTypographyStyle;
}

export interface PosterToneModule {
  id: PosterToneId;
  label: string;
  description: string;
  communicativeVoice: string;
  emotionalArc: string;
  headlineCadence: string;
  childSafeAdaptation: string;
}

export interface CharacterPromptModule {
  id: CharacterId;
  displayName: string;
  role: string;
  compatibilityRole: 'protagonist' | 'critical_contrast';
  appearanceDescription: string;
  personalityAndVoice: string;
  criticalContribution: string;
  radioDeliveryCue: string;
  sampleCriticalQuote: Record<StereotypeType, string>;
}

export const STEREOTYPE_MODULES: Record<StereotypeType, StereotypePromptModule> = {
  belleza: {
    id: 'belleza',
    label: 'Belleza y apariencia física',
    shortLabel: 'Belleza',
    description:
      'Cuestiona los cánones físicos impuestos, la obsesión por encajar en un molde estético y los juicios basados solo en la apariencia.',
    specificThemes: [
      {
        id: 'canones_irreales',
        label: 'Cánones físicos irreales',
        focus: 'la presión por cumplir ideales físicos artificiales que excluyen los cuerpos reales y diversos',
      },
      {
        id: 'juicio_apariencia',
        label: 'Juicio por la primera impresión',
        focus: 'el hábito de juzgar el valor, la bondad o la inteligencia de alguien según su aspecto exterior',
      },
      {
        id: 'perfeccion_fabricada',
        label: 'Industria de la perfección fabricada',
        focus: 'los mensajes publicitarios y cuentos que venden una perfección falsa como requisito para ser aceptado',
      },
      {
        id: 'autenticidad_corporal',
        label: 'Autenticidad y respeto a la diversidad',
        focus: 'el derecho de cada persona a habitar su identidad sin vergüenza ni comparaciones dañinas',
      },
    ],
    prejudiceProblem:
      'reducir la dignidad y el valor humano a un canon estético rígido que clasifica a las personas según su cuerpo, rostro o vestimenta',
    consequences:
      'genera inseguridad, burlas, exclusión en la escuela y silencio en quienes sienten que no encajan en el molde impuesto',
    alternativeGaze:
      'reconocer que la autenticidad, la empatía, las acciones cotidianas y la diversidad de cuerpos y rostros enriquecen la convivencia',
    communicativeObjective:
      'cuestionar la tiranía de las apariencias e invitar a valorar a cada persona por su historia, carácter y dignidad',
    criticalStancePresets: [
      'Nadie debería ser rechazado ni subestimado por su físico; las etiquetas de belleza lastiman y empobrecen nuestra comunidad.',
      'La verdadera belleza nace de la autenticidad y el respeto, no de filtros, pociones ni moldes imposibles.',
      'Juzgar por la apariencia nos impide descubrir el talento, la ternura y la valentía de quienes nos rodean.',
    ],
    antiStereotypeGuardrails:
      'No ridiculices rasgos físicos ni refuerces la idea de que cambiar el cuerpo es el camino al éxito; representa todos los cuerpos con dignidad, expresividad y respeto.',
    defaultSetting:
      'un cruce luminoso entre el sendero cálido del pantano y la plaza abierta de Muy Muy Lejano, con vegetación viva y un horizonte acogedor',
    defaultMotif: 'mirror',
    defaultRadioTitle: 'Más allá del espejo en Muy Muy Lejano',
    defaultRadioSlogan: 'Tu valor real no cabe en ningún espejo ni etiqueta.',
    defaultRadioReflection: 'Hoy elige mirar más allá de la superficie y valorar lo auténtico.',
    defaultPosterHeadline: 'MÁS ALLÁ DEL ESPEJO: DIGNIDAD SIN ETIQUETAS',
    defaultPosterSubtitle:
      'Cuando juzgamos por la apariencia, borramos la historia y el talento de las personas reales.',
    defaultPosterSlogan: 'Ningún molde define cuánto vales.',
    defaultPosterBody:
      'Durante demasiado tiempo, los cuentos y los anuncios han repetido que solo una apariencia perfecta merece respeto, afecto o protagonismo. Ese estereotipo de belleza lastima profundamente porque convierte las diferencias físicas en motivo de burla, vergüenza y exclusión cotidiana. En Muy Muy Lejano descubrimos que las etiquetas superficiales siempre fallan: quienes fueron señalados por su aspecto demostraron nobleza, coraje y solidaridad. Cuestionar estos estándares no es solo cambiar una imagen, sino construir una comunidad donde cada rostro y cada cuerpo sean tratados con respeto genuino.',
    defaultPosterCallToAction:
      'Rompe el prejuicio estético hoy: escucha antes de juzgar y celebra la autenticidad en tu entorno.',
  },
  raza: {
    id: 'raza',
    label: 'Racialización y alteridad',
    shortLabel: 'Racialización y alteridad',
    description:
      'Desafía prejuicios por origen, especie, rasgos culturales o por ser percibido como distinto o forastero.',
    specificThemes: [
      {
        id: 'miedo_diferente',
        label: 'Miedo y estigma hacia lo diferente',
        focus: 'cómo los rumores y la desconfianza convierten en amenaza a quienes tienen otro origen o rasgos distintos',
      },
      {
        id: 'exclusion_comunidades',
        label: 'Exclusión de comunidades diversas',
        focus: 'la injusticia de desplazar o aislar a grupos enteros por no encajar en una norma dominante',
      },
      {
        id: 'identidad_cultural',
        label: 'Valor de la identidad y el origen',
        focus: 'el orgullo de las raíces culturales y la riqueza que aporta convivir con miradas diversas',
      },
      {
        id: 'convivencia_intercultural',
        label: 'Convivencia intercultural sin prejuicios',
        focus: 'la construcción de espacios comunes donde la diferencia se escucha y se celebra con respeto',
      },
    ],
    prejudiceProblem:
      'estigmatizar, temer o excluir a personas y comunidades por su origen, rasgos culturales, lengua o por ser consideradas distintas',
    consequences:
      'produce discriminación, aislamiento, desconfianza social y la negación de derechos y oportunidades en la vida diaria',
    alternativeGaze:
      'valorar la alteridad como fuente de aprendizaje mutuo, encuentro intercultural y riqueza colectiva basada en el respeto',
    communicativeObjective:
      'desmontar los prejuicios hacia lo diferente y fomentar una convivencia intercultural respetuosa y solidaria',
    criticalStancePresets: [
      'Ser distinto nunca es una amenaza: el verdadero peligro es repetir rumores y excluir a quien no conocemos.',
      'En un reino justo caben todas las voces, orígenes y culturas sin exigir que nadie borre su identidad.',
      'Cuando reemplazamos el miedo al diferente por la escucha activa, descubrimos aliados y comunidades más fuertes.',
    ],
    antiStereotypeGuardrails:
      'No caricaturices rasgos culturales, acentos ni orígenes; evita representar a ningún grupo como exótico, inferior o amenazante, y muestra siempre vínculos horizontales de respeto.',
    defaultSetting:
      'una gran plaza comunitaria de Muy Muy Lejano al atardecer, iluminada por faroles cálidos donde conviven caminos del bosque, el pantano y la ciudad',
    defaultMotif: 'lantern',
    defaultRadioTitle: 'Voces diversas en un mismo reino',
    defaultRadioSlogan: 'La diferencia no divide: el prejuicio sí.',
    defaultRadioReflection: 'Abre la conversación antes de creer una etiqueta sobre alguien distinto.',
    defaultPosterHeadline: 'SER DISTINTO NO ES UNA AMENAZA',
    defaultPosterSubtitle:
      'Los rumores y la exclusión por origen nos privan de construir una comunidad verdaderamente justa.',
    defaultPosterSlogan: 'Todas las raíces merecen respeto y voz.',
    defaultPosterBody:
      'Cuando una sociedad señala como peligroso o inferior a quien luce distinto, habla diferente o proviene de otro lugar, levanta muros invisibles que hieren a toda la comunidad. Los prejuicios basados en la racialización y la alteridad silencian historias valiosas, justifican la exclusión y alimentan el temor entre vecinos que ni siquiera se han escuchado. En Muy Muy Lejano, las criaturas expulsadas demostraron que la convivencia florece cuando derribamos el estigma. Reconocer la dignidad de cada origen es el primer paso hacia un encuentro honesto y solidario.',
    defaultPosterCallToAction:
      'Cuestiona los rumores discriminatorios y construye espacios donde cada origen y cultura sea respetado.',
  },
  clase_social: {
    id: 'clase_social',
    label: 'Clase social y desigualdad',
    shortLabel: 'Clase social',
    description:
      'Cuestiona los juicios por dinero, estatus, títulos reales o lugar de procedencia, reivindicando la dignidad de todas las personas.',
    specificThemes: [
      {
        id: 'estatus_vs_merito',
        label: 'Estatus heredado frente a valor humano',
        focus: 'la falsa idea de que los títulos, el dinero o los apellidos definen la calidad ética de una persona',
      },
      {
        id: 'periferia_digna',
        label: 'Dignidad de los espacios periféricos',
        focus: 'el desprecio injusto hacia quienes viven en zonas humildes, rurales o alejadas de los centros de poder',
      },
      {
        id: 'desigualdad_oportunidades',
        label: 'Desigualdad de oportunidades y trato',
        focus: 'cómo los prejuicios económicos cierran puertas y naturalizan privilegios injustos',
      },
      {
        id: 'solidaridad_colectiva',
        label: 'Solidaridad frente al elitismo',
        focus: 'el poder del apoyo mutuo y el trabajo honesto por encima de las jerarquías de riqueza',
      },
    ],
    prejudiceProblem:
      'medir el respeto, los derechos y el mérito de las personas según su riqueza, sus títulos, su ropa o el lugar donde viven',
    consequences:
      'reproduce clasismo, humillación, brechas de acceso y la falsa creencia de que unas vidas merecen más reconocimiento que otras',
    alternativeGaze:
      'afirmar que la dignidad humana no se compra ni se hereda y que toda comunidad, del centro o la periferia, merece trato justo',
    communicativeObjective:
      'evidenciar la injusticia del clasismo y defender el respeto igualitario más allá del dinero o el estatus',
    criticalStancePresets: [
      'Ni una corona ni una fortuna hacen superior a nadie: el respeto se debe a toda persona sin importar su origen económico.',
      'Despreciar a alguien por vivir en el pantano o no tener lujos es una forma de desigualdad que debemos transformar.',
      'El verdadero valor de una comunidad se mide por su justicia y solidaridad, no por sus palacios ni privilegios.',
    ],
    antiStereotypeGuardrails:
      'No romantices la pobreza ni caricaturices a las personas humildes; enfoca la crítica en los privilegios excluyentes y las barreras clasistas, destacando siempre la dignidad y la agencia colectiva.',
    defaultSetting:
      'un puente amplio y luminoso que une el pantano natural con las torres abiertas de la ciudad, simbolizando acceso, encuentro y equidad',
    defaultMotif: 'swamp',
    defaultRadioTitle: 'Sin coronas de privilegio: dignidad para todos',
    defaultRadioSlogan: 'El respeto no tiene precio ni código postal.',
    defaultRadioReflection: 'Mira a cada persona por su humanidad, nunca por lo que posee.',
    defaultPosterHeadline: 'LA DIGNIDAD NO SE MIDE EN CORONAS',
    defaultPosterSubtitle:
      'El estatus y la riqueza nunca deberían decidir quién merece escucha, respeto u oportunidades.',
    defaultPosterSlogan: 'Más humanidad, cero clasismo.',
    defaultPosterBody:
      'En muchos relatos y en la vida cotidiana se asume que quien habita un palacio merece admiración automática, mientras quien viene de la periferia debe demostrar el doble para ser escuchado. Los estereotipos de clase social convierten la desigualdad económica en un juicio moral injusto que excluye, avergüenza y limita sueños desde edades tempranas. En Muy Muy Lejano comprobamos que el compromiso, la honestidad y la solidaridad no dependen del apellido ni del dinero. Transformar esta mirada implica exigir trato digno y oportunidades justas para cada integrante de nuestra comunidad.',
    defaultPosterCallToAction:
      'Rechaza el clasismo en tus palabras y acciones: defiende el trato digno sin importar el estatus.',
  },
  genero: {
    id: 'genero',
    label: 'Género y roles sociales',
    shortLabel: 'Género',
    description:
      'Transforma los roles rígidos y expectativas tradicionales sobre cómo deben actuar, sentir o decidir mujeres y hombres.',
    specificThemes: [
      {
        id: 'ruptura_damisela',
        label: 'Ruptura del rol pasivo femenino',
        focus: 'superar la idea de que las mujeres deben esperar ser rescatadas o limitarse a roles secundarios',
      },
      {
        id: 'masculinidad_sensible',
        label: 'Masculinidades libres y respetuosas',
        focus: 'cuestionar el mandato que exige a los hombres ser duros, arrogantes o insensibles para ser respetados',
      },
      {
        id: 'autonomia_decision',
        label: 'Autonomía y liderazgo compartido',
        focus: 'el derecho de todas las personas a liderar, cuidar, crear y decidir sin mandatos impuestos por su género',
      },
      {
        id: 'equidad_cotidiana',
        label: 'Equidad y corresponsabilidad',
        focus: 'construir relaciones de pareja, amistad y escuela basadas en la igualdad y el respeto mutuo',
      },
    ],
    prejudiceProblem:
      'encasillar a mujeres y hombres en mandatos rígidos que limitan sus emociones, sus vocaciones y su libertad para decidir',
    consequences:
      'frena proyectos de vida, silencia emociones legítimas, justifica desigualdades y castiga a quienes se salen del guion tradicional',
    alternativeGaze:
      'promover la equidad de género reconociendo que la valentía, el liderazgo, el cuidado y la sensibilidad pertenecen a todas las personas',
    communicativeObjective:
      'cuestionar los roles tradicionales de género y promover la libertad, autonomía y equidad en la convivencia',
    criticalStancePresets: [
      'Nadie nace para esperar en una torre ni para esconder sus sentimientos: la fuerza y la sensibilidad no tienen género.',
      'Romper los roles rígidos de género nos permite elegir nuestros sueños con libertad y construir relaciones igualitarias.',
      'El respeto y el liderazgo compartido reemplazan los cuentos antiguos donde unos mandan y otras solo obedecen.',
    ],
    antiStereotypeGuardrails:
      'No inviertas el prejuicio descalificando a un género ni reproduzcas roles pasivos o burlas sexistas; presenta relaciones equitativas, autónomas y respetuosas.',
    defaultSetting:
      'una torre abierta con ventanas luminosas hacia un horizonte amplio y despejado, donde los personajes caminan hombro con hombro en igualdad',
    defaultMotif: 'crown',
    defaultRadioTitle: 'Reescribimos los roles del cuento',
    defaultRadioSlogan: 'La valentía, el cuidado y la libertad no tienen género.',
    defaultRadioReflection: '¿Qué regla heredada sobre cómo debes ser decides transformar hoy?',
    defaultPosterHeadline: 'NINGÚN CUENTO DECIDE QUIÉN PUEDES SER',
    defaultPosterSubtitle:
      'La autonomía, la fuerza y la empatía pertenecen a todas las personas sin moldes de género.',
    defaultPosterSlogan: 'Libertad e igualdad para escribir tu propia historia.',
    defaultPosterBody:
      'Desde la infancia escuchamos mandatos que dicen quién debe ser rescatada, quién tiene prohibido mostrar vulnerabilidad y qué sueños corresponden a cada género. Estos estereotipos parecen inofensivos, pero restringen la libertad, producen desigualdad en el liderazgo y castigan a quienes deciden vivir con autenticidad. En Muy Muy Lejano aprendimos que las historias cambian cuando nadie acepta quedar atrapado en una torre ni en una armadura de apariencias. Construir relaciones justas significa reconocer que todas las personas pueden liderar, cuidar, sentir y decidir en igualdad.',
    defaultPosterCallToAction:
      'Cuestiona los mandatos de género en tu día a día y promueve el respeto y la equidad.',
  },
};

export const TARGET_AUDIENCE_MODULES: Record<TargetAudienceId, TargetAudienceModule> = {
  ninos: {
    id: 'ninos',
    label: 'Niños y niñas',
    shortLabel: 'Niños',
    description: 'Lenguaje claro, cercano y visual, con ejemplos cotidianos de empatía y juego justo.',
    languageGuidance:
      'utiliza un español claro, cálido, directo y fácil de comprender para niñas y niños, evitando tecnicismos abstractos y conectando con situaciones de amistad y respeto',
    visualGuidance:
      'formas expresivas, amigables y luminosas, excelente claridad narrativa y lectura sencilla a primera vista',
    radioAdaptation:
      'frases breves, dicción ágil y expresiva, imágenes sonoras alegres y un cierre cercano fácil de recordar',
  },
  jovenes: {
    id: 'jovenes',
    label: 'Jóvenes',
    shortLabel: 'Jóvenes',
    description: 'Tono auténtico, crítico y contemporáneo, directo al grano y sin sermones.',
    languageGuidance:
      'emplea un español actual, agudo y auténtico que conecte con estudiantes y jóvenes sin sonar moralista ni paternalista',
    visualGuidance:
      'estética contemporánea de alto impacto visual, ritmo dinámico y contraste moderno atractivo para audiencias juveniles',
    radioAdaptation:
      'ritmo dinámico, gancho inicial inmediato, diálogos con chispa crítica y un remate contundente',
  },
  comunidad_educativa: {
    id: 'comunidad_educativa',
    label: 'Comunidad educativa',
    shortLabel: 'Comunidad educativa',
    description: 'Pensado para estudiantes, docentes y familias, promoviendo diálogo y reflexión escolar.',
    languageGuidance:
      'utiliza un español cuidado, reflexivo y convocante que invite al diálogo entre estudiantes, docentes y familias',
    visualGuidance:
      'jerarquía editorial limpia y profesional, adecuada para pasillos escolares, aulas y murales digitales educativos',
    radioAdaptation:
      'locución clara y equilibrada que funcione tanto en emisora escolar como en espacios de conversación en clase',
  },
  publico_general: {
    id: 'publico_general',
    label: 'Público general',
    shortLabel: 'Público general',
    description: 'Mensaje universal, claro e inclusivo para todo tipo de oyentes y lectores.',
    languageGuidance:
      'emplea un español natural, universal e inclusivo que resulte comprensible y persuasivo para personas de distintas edades',
    visualGuidance:
      'composición sólida de campaña cultural pública, legible a distancia y de comprensión inmediata',
    radioAdaptation:
      'estructura radial clásica y efectiva, con gancho claro, desarrollo nítido y cierre memorable para cualquier oyente',
  },
};

export const RADIO_STYLE_MODULES: Record<RadioStyleId, RadioStyleModule> = {
  reflexivo: {
    id: 'reflexivo',
    label: 'Reflexivo',
    description: 'Invita a detenerse, hacerse preguntas honestas y mirar más allá de las etiquetas.',
    creativeApproach:
      'una conversación pausada y lúcida que parte de una pregunta cotidiana para desmontar el prejuicio con claridad',
    musicDirection:
      'cortina acústica cálida con guitarra suave y cuerdas ligeras en volumen bajo (plano de fondo) que acompañe sin invadir las voces',
    sfxSuggestions: [
      'sonido sutil de brisa o campana suave de apertura',
      'silencio breve intencional antes de la frase clave',
      'acorde final luminoso en desvanecimiento',
    ],
    rhythmAndPauses:
      'ritmo pausado y articulado, con micro-pausas de 0.5 segundos antes de las preguntas reflexivas y una transición limpia hacia el cierre',
    vocalIntonation:
      'entonación serena, cercana y reflexiva, con énfasis suave en las palabras clave sin caer en tono rígido',
    closingStyle:
      'pregunta abierta o afirmación serena que deje resonando la idea en el oyente',
  },
  emotivo: {
    id: 'emotivo',
    label: 'Emotivo',
    description: 'Conecta desde la empatía, el valor de la escucha y las experiencias humanas reales.',
    creativeApproach:
      'un relato breve cargado de calidez humana donde los personajes comparten cómo duele ser juzgado y cómo transforma ser aceptado',
    musicDirection:
      'melodía emotiva de piano y cuerdas cálidas que crece sutilmente hacia el cierre esperanzador',
    sfxSuggestions: [
      'ambiente suave de bosque o plaza tranquila al inicio',
      'respiración o pausa cálida antes del mensaje central',
      'cierre musical ascendente con fade-out delicado',
    ],
    rhythmAndPauses:
      'ritmo cadencioso y cercano, dando aire de 0.4 a 0.6 segundos a las frases emocionales para que respiren con naturalidad',
    vocalIntonation:
      'voces cálidas, sinceras y expresivas, evitando la exageración melodramática y priorizando la autenticidad',
    closingStyle:
      'mensaje afectivo y esperanzador que convoque a la empatía cotidiana',
  },
  humoristico: {
    id: 'humoristico',
    label: 'Humorístico',
    description: 'Usa la ironía amable y el ingenio para evidenciar lo absurdo de los prejuicios.',
    creativeApproach:
      'un intercambio ágil con ironía inteligente y chispa humorística que ridiculiza el prejuicio (nunca a las personas) y sorprende con un giro crítico',
    musicDirection:
      'música folk-pop medieval alegre y rítmica con percusión ligera y punteo vivaz en plano secundario',
    sfxSuggestions: [
      'efecto cómico breve de freno o golpe de plato al desmentir un cliché',
      'crujido divertido o redoble corto de transición',
      'fanfarria alegre y breve de remate',
    ],
    rhythmAndPauses:
      'ritmo ágil y chispeante, réplicas rápidas bien temporizadas y una pausa breve de 0.3 segundos justo antes del remate crítico',
    vocalIntonation:
      'entonación juguetona, cómplice e irónica, manteniendo siempre claridad al pronunciar el mensaje final',
    closingStyle:
      'remate ingenioso y memorable que combine sonrisa y conciencia crítica',
  },
  dramatico: {
    id: 'dramatico',
    label: 'Dramático',
    description: 'Plantea una tensión clara frente a la injusticia y resuelve con fuerza transformadora.',
    creativeApproach:
      'una escena radial breve con contraste intenso entre la voz del prejuicio y la respuesta firme que defiende la dignidad',
    musicDirection:
      'base sonora cinematográfica sobria con percusión contenida que se abre hacia un acorde claro y resuelto en el cierre',
    sfxSuggestions: [
      'eco breve de puerta pesada o murmullo de multitud que se apaga',
      'golpe rítmico sutil marcando el giro narrativo',
      'silencio seco de 0.5 segundos antes del lema final',
    ],
    rhythmAndPauses:
      'inicio firme y tenso con pausas marcadas, seguido de una aceleración controlada y un cierre contundente y claro',
    vocalIntonation:
      'proyección vocal firme, expresiva y decidida, modulando intensidad para destacar el quiebre frente a la injusticia',
    closingStyle:
      'declaración potente y clara que deje una postura inolvidable',
  },
  persuasivo: {
    id: 'persuasivo',
    label: 'Persuasivo',
    description: 'Estructura publicitaria convincente orientada a cambiar actitudes y mover a la acción.',
    creativeApproach:
      'un llamado radial directo con gancho inicial potente, argumento crítico claro y convocatoria concreta para transformar la mirada',
    musicDirection:
      'cortina moderna y enérgica de pulso constante con instrumentos acústicos y rítmicos que mantengan el dinamismo publicitario',
    sfxSuggestions: [
      'ráfaga sonora limpia de entrada radial',
      'acento sonoro breve al presentar el cambio de mirada',
      'sello sonoro nítido junto al lema final',
    ],
    rhythmAndPauses:
      'ritmo fluido, seguro y preciso, con énfasis claro en verbos de acción y transición ágil entre problema y propuesta',
    vocalIntonation:
      'entonación segura, entusiasta y convincente, propia de una campaña social de alta calidad',
    closingStyle:
      'llamado directo a la acción acompañado de un eslogan breve de alto impacto',
  },
  narrativo: {
    id: 'narrativo',
    label: 'Narrativo',
    description: 'Cuenta una microhistoria sonora con inicio, giro y aprendizaje dentro de Muy Muy Lejano.',
    creativeApproach:
      'una microhistoria radial envolvente ambientada en Muy Muy Lejano donde una situación concreta derriba una etiqueta en pocos segundos',
    musicDirection:
      'música instrumental de cuento contemporáneo con flauta suave, cuerdas y laúd ligero que acompañe el avance del relato',
    sfxSuggestions: [
      'sonido breve de página pasando o pasos sobre adoquines',
      'efecto ambiental característico del lugar de la escena',
      'acorde final de cierre de cuento renovado',
    ],
    rhythmAndPauses:
      'progresión narrativa clara (inicio, giro y desenlace), con pausas breves para separar la narración de las voces de los personajes',
    vocalIntonation:
      'narración evocadora combinada con diálogos naturales y diferenciados por personaje',
    closingStyle:
      'moraleja crítica renovada que invite a reescribir la historia cotidiana',
  },
  comunitario: {
    id: 'comunitario',
    label: 'Comunitario',
    description: 'Destaca las voces colectivas, la participación y el encuentro en un reino sin exclusión.',
    creativeApproach:
      'un coro de voces diversas y cercanas que se alternan con entusiasmo para invitar a construir juntos un entorno sin etiquetas',
    musicDirection:
      'melodía festiva y cálida con palmas suaves, guitarra y percusión comunitaria en volumen equilibrado',
    sfxSuggestions: [
      'murmullo alegre de plaza o encuentro vecinal en plano suave',
      'transición rítmica ágil entre cada intervención',
      'cierre coral luminoso y acogedor',
    ],
    rhythmAndPauses:
      'ritmo participativo y dinámico, alternando intervenciones cortas que se complementan como una cadena de voces',
    vocalIntonation:
      'tono hospitalario, plural y entusiasta, transmitiendo cercanía y sentido de pertenencia',
    closingStyle:
      'invitación colectiva inclusiva que una todas las voces en un lema compartido',
  },
};

export const POSTER_VISUAL_STYLE_MODULES: Record<PosterVisualStyleId, PosterVisualStyleModule> = {
  cinematografico: {
    id: 'cinematografico',
    label: 'Cinematográfico',
    description: 'Encuadre de película, profundidad atmosférica e iluminación dramática de estudio.',
    artDirection:
      'dirección de arte cinematográfica de estudio con profundidad de campo natural, encuadre épico equilibrado, volumen realista estilizado y atmósfera envolvente',
    lightingDirection:
      'iluminación cinematográfica cálida con contraluz dorado suave, volumen tridimensional en los rostros y separación clara entre primer plano y fondo',
    textureDirection:
      'texturas ricas y sutiles en telas, piedra, follaje y partículas de luz ambiental sin ruido excesivo en las áreas destinadas al texto',
    compositionGuidance:
      'escena protagonista en plano medio amplio con zonas de aire limpias para alojar el titular y el bloque argumentativo sin invadir rostros',
    typographyPairing:
      'tipografía display serif cinematográfica con espaciado elegante para el título y sans-serif humanista limpia de alta legibilidad para el texto central',
    canvasGraphicStyle: 'ilustracion_cuento',
    recommendedLayout: 'hero_top',
    recommendedTypography: 'classic_serif',
  },
  fantastico: {
    id: 'fantastico',
    label: 'Fantástico',
    description: 'Estética de cuento reinterpretado con atmósfera mágica, cálida y expresiva.',
    artDirection:
      'ilustración fantástica contemporánea de cuento reinventado, detalles ornamentales sutiles, pincelada pictórica luminosa y narrativa visual evocadora',
    lightingDirection:
      'resplandor mágico cálido de faroles y luz natural filtrada, creando contraste acogedor y profundidad de cuento ilustrado',
    textureDirection:
      'textura pictórica suave de papel fino y acuarela/óleo digital controlado, manteniendo limpios los bloques tipográficos',
    compositionGuidance:
      'composición equilibrada de libro ilustrado con marco sutil, protagonistas expresivos y símbolo central integrado de forma orgánica',
    typographyPairing:
      'tipografía serif narrativa clásica para titulares combinada con cuerpo legible de trazos claros y generoso interlineado',
    canvasGraphicStyle: 'ilustracion_cuento',
    recommendedLayout: 'editorial_badge',
    recommendedTypography: 'classic_serif',
  },
  editorial: {
    id: 'editorial',
    label: 'Editorial',
    description: 'Diseño de revista cultural o afiche institucional con retícula precisa y rigor visual.',
    artDirection:
      'diseño gráfico editorial contemporáneo de alta factura, retícula suiza flexible, contraste tipográfico refinado e ilustración conceptual integrada',
    lightingDirection:
      'iluminación limpia y direccional con sombras definidas y contraste armónico que priorice la claridad comunicativa',
    textureDirection:
      'acabado de papel editorial mate de alta densidad con grano muy sutil y bordes geométricos precisos',
    compositionGuidance:
      'retícula estructurada en bloques jerárquicos claros donde imagen y columna argumentativa dialogan con amplio espacio negativo',
    typographyPairing:
      'combinación editorial de titular con carácter y tipografía sans-serif moderna de máxima legibilidad para el desarrollo de 80 a 140 palabras',
    canvasGraphicStyle: 'editorial_critico',
    recommendedLayout: 'split_columns',
    recommendedTypography: 'editorial_clean',
  },
  minimalista: {
    id: 'minimalista',
    label: 'Minimalista',
    description: 'Síntesis visual limpia, amplio espacio libre y foco absoluto en el mensaje.',
    artDirection:
      'diseño gráfico minimalista contemporáneo de síntesis precisa, formas depuradas, ausencia de adornos innecesarios y protagonismo de la idea central',
    lightingDirection:
      'luz uniforme, suave y limpia con contrastes controlados que resalten siluetas claras y legibilidad instantánea',
    textureDirection:
      'superficies limpias y mates sin recargamiento visual ni texturas saturadas, preservando aire y claridad en todo el cartel',
    compositionGuidance:
      'amplio espacio negativo, pocos elementos cuidadosamente dispuestos, foco central despejado y alineación tipográfica impecable',
    typographyPairing:
      'tipografía sans-serif geométrica sobria con jerarquía nítida por peso y escala, sin ornamentos que distraigan',
    canvasGraphicStyle: 'editorial_critico',
    recommendedLayout: 'hero_top',
    recommendedTypography: 'editorial_clean',
  },
  ilustracion_artistica: {
    id: 'ilustracion_artistica',
    label: 'Ilustración artística',
    description: 'Trazo autoral expresivo, pincelada visible y sensibilidad plástica de galería.',
    artDirection:
      'ilustración artística autoral con trazo expresivo, riqueza cromática artesanal, composición pictórica cuidada y estética de afiche cultural ilustrado',
    lightingDirection:
      'luz natural pictórica con reflejos cálidos y sombras cromáticas armoniosas que realzan la expresividad de los personajes',
    textureDirection:
      'textura de papel de algodón y pinceladas visibles cuidadosamente suavizadas detrás de las zonas de lectura',
    compositionGuidance:
      'integración fluida entre escena ilustrada y cartela tipográfica contrastada que garantice lectura cómoda del mensaje completo',
    typographyPairing:
      'tipografía serif artesanal elegante en titulares junto a sans-serif cálida y abierta para subtítulo y cuerpo argumentativo',
    canvasGraphicStyle: 'grabado_satirico',
    recommendedLayout: 'editorial_badge',
    recommendedTypography: 'classic_serif',
  },
  publicidad_social: {
    id: 'publicidad_social',
    label: 'Publicidad social contemporánea',
    description: 'Impacto de campaña pública real, claridad inmediata y fuerza persuasiva.',
    artDirection:
      'afiche de campaña de publicidad social contemporánea de alto impacto comunicativo, estética profesional de agencia cultural y claridad inmediata',
    lightingDirection:
      'iluminación nítida de estudio con alto contraste controlado que dirija la mirada del rostro protagonista hacia el mensaje central',
    textureDirection:
      'acabado gráfico pulcro, moderno y nítido de póster impreso profesional sin ruido visual',
    compositionGuidance:
      'jerarquía publicitaria directa: etiqueta de campaña, titular contundente, escena focal emotiva, bloque crítico legible y barra de llamado a la acción',
    typographyPairing:
      'tipografía display de alto impacto para el titular y sans-serif estructurada de lectura ágil para el cuerpo y el eslogan',
    canvasGraphicStyle: 'campana_juvenil',
    recommendedLayout: 'hero_top',
    recommendedTypography: 'bold_display',
  },
  conceptual_simbolico: {
    id: 'conceptual_simbolico',
    label: 'Conceptual y simbólico',
    description: 'Metáforas visuales potentes que condensan la crítica al estereotipo en una imagen.',
    artDirection:
      'afiche conceptual y simbólico de diseño cultural con metáfora visual ingeniosa, síntesis narrativa profunda e impacto intelectual inmediato',
    lightingDirection:
      'iluminación focal selectiva que destaque la metáfora central (espejo, corona, farol o puente) con contraste elegante',
    textureDirection:
      'texturas sutiles de litografía contemporánea y acabados mate que refuercen el carácter simbólico de la pieza',
    compositionGuidance:
      'eje visual central fuerte donde el símbolo y los personajes dialogan directamente con el texto crítico sin saturar la escena',
    typographyPairing:
      'tipografía de contraste editorial marcado para titular y bloque limpio alineado con precisión para el mensaje argumentativo',
    canvasGraphicStyle: 'grabado_satirico',
    recommendedLayout: 'split_columns',
    recommendedTypography: 'bold_display',
  },
  collage_artistico: {
    id: 'collage_artistico',
    label: 'Collage artístico original',
    description: 'Capas visuales creativas, recortes ilustrados y dinamismo gráfico contemporáneo.',
    artDirection:
      'collage artístico editorial contemporáneo construido con capas ilustradas originales, recortes geométricos armónicos y acentos cromáticos vibrantes',
    lightingDirection:
      'sombras sutiles entre capas gráficas que otorguen relieve táctil sin dificultar la lectura de ningún bloque de texto',
    textureDirection:
      'texturas de papel artesanal recortado, tramas editoriales suaves y paneles sólidos contrastados para contener los textos',
    compositionGuidance:
      'dinamismo equilibrado por capas visuales con recortes limpios alrededor de los personajes y una caja tipográfica firme y despejada',
    typographyPairing:
      'titular expresivo de alto impacto combinado con tipografía sans-serif moderna muy nítida sobre fondo sólido de alto contraste',
    canvasGraphicStyle: 'campana_juvenil',
    recommendedLayout: 'editorial_badge',
    recommendedTypography: 'bold_display',
  },
};

export const POSTER_TONE_MODULES: Record<PosterToneId, PosterToneModule> = {
  reflexivo: {
    id: 'reflexivo',
    label: 'Reflexivo',
    description: 'Invita a pensar con calma, cuestionar hábitos cotidianos y revisar la propia mirada.',
    communicativeVoice:
      'voz serena, lúcida y argumentativa que invita a cuestionar nuestras suposiciones cotidianas sin agresividad',
    emotionalArc: 'de la pausa crítica hacia una comprensión más consciente y justa',
    headlineCadence: 'afirmación o pregunta lúcida que despierta pensamiento crítico inmediato',
    childSafeAdaptation:
      'preguntas amables y claras que ayuden a niñas y niños a pensar cómo se siente ponerse en el lugar del otro',
  },
  emotivo: {
    id: 'emotivo',
    label: 'Emotivo',
    description: 'Apela a la empatía, al cuidado mutuo y a la dignidad compartida.',
    communicativeVoice:
      'voz cálida, humana y cercana que conecta con las emociones reales detrás de cada etiqueta',
    emotionalArc: 'de la empatía frente al dolor de la exclusión hacia el abrazo comunitario',
    headlineCadence: 'titular cercano y conmovedor centrado en la humanidad compartida',
    childSafeAdaptation:
      'mensaje afectuoso y cálido que celebra la amistad, el respeto y la alegría de ser uno mismo',
  },
  critico: {
    id: 'critico',
    label: 'Crítico',
    description: 'Señala con claridad las causas y consecuencias del prejuicio y exige un cambio.',
    communicativeVoice:
      'voz firme, analítica y transparente que nombra el estereotipo con claridad y explica sus efectos concretos',
    emotionalArc: 'de la denuncia argumentada del prejuicio hacia la responsabilidad colectiva',
    headlineCadence: 'titular directo, contundente y libre de ambigüedades',
    childSafeAdaptation:
      'voz clara y justa que explica con palabras sencillas por qué las etiquetas son injustas y cómo cambiarlas',
  },
  esperanzador: {
    id: 'esperanzador',
    label: 'Esperanzador',
    description: 'Muestra que otro trato y otra convivencia son posibles desde hoy.',
    communicativeVoice:
      'voz luminosa y constructiva que reconoce el problema pero ilumina con claridad el camino hacia una convivencia justa',
    emotionalArc: 'de superar la herida del prejuicio hacia la posibilidad real de una comunidad inclusiva',
    headlineCadence: 'titular afirmativo, abierto y orientado al futuro compartido',
    childSafeAdaptation:
      'mensaje alegre y optimista que muestra lo bien que se vive cuando todos somos tratados con respeto',
  },
  provocador: {
    id: 'provocador',
    label: 'Provocador',
    description: 'Sacude la indiferencia con ironía aguda o contraste directo para romper clichés.',
    communicativeVoice:
      'voz audaz, incisiva y desafiante que confronta la comodidad de los clichés mediante contraste inteligente (sin ofender a personas)',
    emotionalArc: 'del sacudón intelectual frente a lo absurdo del prejuicio hacia una nueva conciencia',
    headlineCadence: 'titular incisivo y memorable que rompe una frase hecha o expectativa tradicional',
    childSafeAdaptation:
      'giro ingenioso y sorprendente que desarma el prejuicio con humor inteligente y respeto, adecuado para público infantil',
  },
  inspirador: {
    id: 'inspirador',
    label: 'Inspirador',
    description: 'Motiva a actuar, transformar el entorno y celebrar la autenticidad.',
    communicativeVoice:
      'voz motivadora y empoderadora que convoca a tomar acción cotidiana contra las etiquetas',
    emotionalArc: 'del reconocimiento de la dignidad propia hacia el compromiso activo con la comunidad',
    headlineCadence: 'titular enérgico y convocante que impulsa a actuar desde hoy',
    childSafeAdaptation:
      'mensaje entusiasta que anima a niñas y niños a ser valientes, amables y respetuosos con todos',
  },
};

export const CHARACTER_PROMPT_MODULES: Record<CharacterId, CharacterPromptModule> = {
  narrador: {
    id: 'narrador',
    displayName: 'Narrador',
    role: 'Cronista del cuento',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.narrador,
    personalityAndVoice: 'Voz cálida, sabia y envolvente que guía la reflexión y conecta las escenas.',
    criticalContribution: 'Enmarca el prejuicio con claridad y propone reescribir los cuentos heredados.',
    radioDeliveryCue: 'Tono narrativo cálido, dicción pausada y clara',
    sampleCriticalQuote: {
      belleza: 'Ningún cuento justo mide el valor de alguien por su reflejo en un espejo.',
      raza: 'Cuando abrimos el libro a todas las voces, el miedo al distinto desaparece.',
      clase_social: 'La grandeza de un reino no vive en sus coronas, sino en cómo trata a cada habitante.',
      genero: 'Las mejores historias comienzan cuando nadie acepta quedar encerrado en un rol impuesto.',
    },
  },
  shrek: {
    id: 'shrek',
    displayName: 'Shrek',
    role: 'Ogro del pantano',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.shrek,
    personalityAndVoice: 'Directo, irónico, gruñón en apariencia pero profundamente noble y protector.',
    criticalContribution: 'Encarna la experiencia de ser juzgado antes de hablar y reivindica la autenticidad por capas.',
    radioDeliveryCue: 'Voz grave, irónica al inicio y cálida al cerrar',
    sampleCriticalQuote: {
      belleza: 'Me juzgaron por mi piel verde antes de escucharme, y mira cuántas capas se perdieron.',
      raza: 'Nos llamaron monstruos por ser distintos, pero el verdadero problema siempre fue el prejuicio.',
      clase_social: 'En mi pantano no sobran los lujos, pero sobra la honestidad que falta en muchos palacios.',
      genero: 'Ser fuerte también significa saber escuchar, cuidar y respetar a quien camina a tu lado.',
    },
  },
  fiona: {
    id: 'fiona',
    displayName: 'Fiona',
    role: 'Princesa valiente',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.fiona,
    personalityAndVoice: 'Decidida, valiente, elocuente y empoderada, con humor inteligente y calidez.',
    criticalContribution: 'Rompe el canon de belleza impuesto y el rol pasivo de la princesa que espera rescate.',
    radioDeliveryCue: 'Voz clara, segura y empoderada',
    sampleCriticalQuote: {
      belleza: 'Mi belleza no depende de encajar en un retrato de palacio, sino de elegir ser quien soy.',
      raza: 'Aprendí a abrazar mi identidad completa y a rechazar cualquier mirada que excluya lo diferente.',
      clase_social: 'Renunciar a los privilegios superficiales me enseñó dónde está la verdadera dignidad.',
      genero: 'No nací para esperar en una torre: puedo decidir, luchar y escribir mi propia historia.',
    },
  },
  burro: {
    id: 'burro',
    displayName: 'Burro',
    role: 'Compañero entusiasta',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.burro,
    personalityAndVoice: 'Alegre, chispeante, hablador y leal, rompe el hielo con cercanía y optimismo.',
    criticalContribution: 'Demuestra que la amistad genuina y la escucha derriban cualquier frontera o etiqueta.',
    radioDeliveryCue: 'Voz ágil, entusiasta y expresiva',
    sampleCriticalQuote: {
      belleza: '¡Oye! Si solo miras la portada te pierdes lo mejor de las personas y de los amigos.',
      raza: 'Aquí cabemos todos: ogros, burros, dragones y quien quiera convivir con respeto.',
      clase_social: 'No necesitas carruaje dorado para ser valioso; con buena compañía y respeto alcanza.',
      genero: 'Cada quien puede ser valiente, sensible y libre sin pedir permiso a las viejas reglas.',
    },
  },
  gato: {
    id: 'gato',
    displayName: 'Gato con Botas',
    role: 'Espadachín galante',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.gato,
    personalityAndVoice: 'Teatral, ágil, elocuente y audaz, combina elegancia con ironía amistosa.',
    criticalContribution: 'Prueba que la capacidad y el coraje no se miden por el tamaño ni por las apariencias.',
    radioDeliveryCue: 'Voz gallarda, expresiva y con acento teatral cálido',
    sampleCriticalQuote: {
      belleza: 'Subestimaron mi tamaño y mis botas, olvidando que el carácter nunca cabe en un molde.',
      raza: 'Un viajero aprende pronto que la diversidad de acentos y orígenes hace más rico el camino.',
      clase_social: 'El honor verdadero se demuestra con lealtad hacia los demás, jamás con títulos vacíos.',
      genero: 'La valentía se lleva con elegancia cuando respeta la libertad y la igualdad de todos.',
    },
  },
  farquaad: {
    id: 'farquaad',
    displayName: 'Lord Farquaad',
    role: 'Gobernante de Duloc (contraste crítico)',
    compatibilityRole: 'critical_contrast',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.farquaad,
    personalityAndVoice: 'Rígido, autoritario y obsesionado con normas artificiales de perfección; funciona como contraste crítico.',
    criticalContribution: 'Evidencia lo absurdo e injusto de imponer perfección artificial y excluir a lo diverso.',
    radioDeliveryCue: 'Voz pretenciosa y rígida que queda en evidencia frente al argumento crítico',
    sampleCriticalQuote: {
      belleza: 'Quise imponer una ciudad de apariencias perfectas, y solo construí un lugar sin alma.',
      raza: 'Expulsar a quienes son diferentes nunca creó un reino mejor: solo reveló el miedo al cambio.',
      clase_social: 'Obsesionarse con títulos y jerarquías demuestra cuán vacío resulta el elitismo.',
      genero: 'Elegir a alguien como trofeo de cuento es un error del pasado que hoy queda atrás.',
    },
  },
  dragona: {
    id: 'dragona',
    displayName: 'Dragona',
    role: 'Guardiana incomprendida',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.dragona,
    personalityAndVoice: 'Majestuosa, protectora y sensible; su presencia imponente esconde gran ternura y lealtad.',
    criticalContribution: 'Desmiente el prejuicio de juzgar como peligroso o feroz a quien luce distinto.',
    radioDeliveryCue: 'Voz profunda, serena y protectora',
    sampleCriticalQuote: {
      belleza: 'Muchos vieron solo escamas y fuego, pero quienes se acercaron descubrieron ternura y cuidado.',
      raza: 'Juzgar por la apariencia feroz convierte en enemigo a quien solo busca respeto y paz.',
      clase_social: 'La fuerza puesta al servicio de cuidar a los demás vale más que cualquier tesoro.',
      genero: 'Se puede ser poderosa y afectuosa al mismo tiempo, sin encajar en etiquetas antiguas.',
    },
  },
  pinocho: {
    id: 'pinocho',
    displayName: 'Pinocho',
    role: 'Marioneta sincera',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.pinocho,
    personalityAndVoice: 'Curioso, sincero y espontáneo; busca vivir con autenticidad sin hilos ajenos.',
    criticalContribution: 'Simboliza la libertad de soltar los hilos del prejuicio y ser aceptado sin fingir.',
    radioDeliveryCue: 'Voz juvenil, franca y curiosa',
    sampleCriticalQuote: {
      belleza: 'No tengo que fingir ser otra persona para merecer amistad y respeto.',
      raza: 'Soltar los hilos del prejuicio nos permite conocernos sin miedo a lo diferente.',
      clase_social: 'Valemos por nuestra palabra honesta, no por de dónde venimos ni cuánto tenemos.',
      genero: 'Ser libre significa decidir quién eres sin dejar que las viejas reglas muevan tus hilos.',
    },
  },
  principe: {
    id: 'principe',
    displayName: 'Príncipe Encantador',
    role: 'Galán vanidoso (contraste crítico)',
    compatibilityRole: 'critical_contrast',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.principe,
    personalityAndVoice: 'Vanidoso y teatral; sirve como contraste irónico que expone la superficialidad y el privilegio vacío.',
    criticalContribution: 'Expone el mito vacío del estatus heredado y de la apariencia superficial como único mérito.',
    radioDeliveryCue: 'Voz presumida y teatral que sirve de contraste crítico',
    sampleCriticalQuote: {
      belleza: 'Un peinado impecable no reemplaza el respeto, la empatía ni el verdadero carácter.',
      raza: 'Creer que solo una imagen tradicional merece protagonismo deja fuera al mundo real.',
      clase_social: 'Heredar un título sin empatía demuestra que el privilegio no equivale a mérito.',
      genero: 'El viejo papel del príncipe arrogante ya no representa a una sociedad igualitaria.',
    },
  },
  hada: {
    id: 'hada',
    displayName: 'Hada Madrina',
    role: 'Dama calculadora (contraste crítico)',
    compatibilityRole: 'critical_contrast',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.hada,
    personalityAndVoice: 'Sofisticada y persuasiva en apariencia; funciona como contraste crítico frente a los ideales fabricados.',
    criticalContribution: 'Revela cómo la publicidad y los intereses fabrican ideales falsos de perfección y estatus.',
    radioDeliveryCue: 'Voz pulida y persuasiva que evidencia los ideales fabricados',
    sampleCriticalQuote: {
      belleza: 'Las pociones de belleza perfecta prometen felicidad, pero solo venden inseguridad.',
      raza: 'Imponer un único modelo de cuento silencia la riqueza de todas las demás historias.',
      clase_social: 'Quien diseña reglas solo para unos pocos privilegios teme la igualdad de los demás.',
      genero: 'Los finales felices no se dictan desde arriba: se eligen con libertad e igualdad.',
    },
  },
  lobo: {
    id: 'lobo',
    displayName: 'Lobo Feroz',
    role: 'Criatura tranquila',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.lobo,
    personalityAndVoice: 'Tranquilo, afable y relajado; rompe con humor calmo la fama de villano amenazante.',
    criticalContribution: 'Cuestiona tanto el estigma por apariencia como los roles rígidos sobre cómo vestirse o actuar.',
    radioDeliveryCue: 'Voz calmada, amable y serena',
    sampleCriticalQuote: {
      belleza: 'Me colgaron el apodo de feroz, pero prefiero la paz, la lectura y una buena charla.',
      raza: 'Una etiqueta repetida mil veces no dice quién eres realmente.',
      clase_social: 'La tranquilidad y el respeto cotidiano valen más que cualquier apariencia de poder.',
      genero: 'Visto como me siento cómodo y vivo sin miedo a lo que digan los viejos moldes.',
    },
  },
  cerditos: {
    id: 'cerditos',
    displayName: 'Tres Cerditos',
    role: 'Trío solidario',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.cerditos,
    personalityAndVoice: 'Entusiastas, alegres y solidarios; representan la fuerza del trabajo en equipo y la comunidad.',
    criticalContribution: 'Defienden la cooperación, la inclusión comunitaria y el valor del esfuerzo compartido.',
    radioDeliveryCue: 'Voces alegres, coordinadas y entusiastas en equipo',
    sampleCriticalQuote: {
      belleza: 'Juntos demostramos que la alegría y el respeto importan más que cualquier apariencia.',
      raza: 'Cuando una comunidad se apoya sin excluir a nadie, ninguna tormenta la derriba.',
      clase_social: 'El trabajo en equipo y la solidaridad construyen hogares más firmes que cualquier privilegio.',
      genero: 'Cuidar, construir y colaborar es tarea compartida de todas las personas por igual.',
    },
  },
  jengibre: {
    id: 'jengibre',
    displayName: 'Jengibre (Jengi)',
    role: 'Galleta valiente',
    compatibilityRole: 'protagonist',
    appearanceDescription: CHARACTER_VISUAL_PROFILES.jengibre,
    personalityAndVoice: 'Valiente, ingenioso y determinado; jamás se deja intimidar por el abuso de poder.',
    criticalContribution: 'Prueba que la dignidad y la valentía no dependen del tamaño físico ni del poder.',
    radioDeliveryCue: 'Voz aguda, decidida y valiente',
    sampleCriticalQuote: {
      belleza: 'Puede que sea pequeño, pero mi voz y mi dignidad no se miden en centímetros.',
      raza: 'Nadie tiene derecho a maltratar o burlarse de otro por ser diferente.',
      clase_social: 'Frente a los abusos del poder, la valentía de defender lo justo nos hace gigantes.',
      genero: 'Alzar la voz con respeto y firmeza es un derecho que nos pertenece a todos.',
    },
  },
};

export const PALETTE_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  palette: {
    bgTop: string;
    bgBottom: string;
    accent: string;
    ink: string;
    badgeBg: string;
  };
}> = [
  {
    id: 'pantano_dorado',
    label: 'Pantano Dorado',
    description: 'Verde bosque profundo con acentos dorados cálidos y crema editorial de alta lectura',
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
    description: 'Carmesí editorial intenso con dorado luminoso y marfil limpio de alto contraste',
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
    description: 'Azul nocturno profundo con reflejos celestes claros y contraste limpio',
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
    description: 'Tierra cálida tostada con ámbar dorado y verde esmeralda de acento',
    palette: {
      bgTop: '#4a3219',
      bgBottom: '#26180a',
      accent: '#fbbf24',
      ink: '#fef3c7',
      badgeBg: '#2e5d3a',
    },
  },
];
