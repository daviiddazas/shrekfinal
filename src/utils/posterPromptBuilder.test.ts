import test from 'node:test';
import assert from 'node:assert/strict';
import { CHARACTER_REGISTRY } from '../data/characterRegistry';
import type { CharacterId } from '../types/story';
import {
  buildMasterPosterPrompt,
  CHARACTER_VISUAL_PROFILES,
  sanitizeNoExternalDependencies,
  validateMasterPrompt,
} from './posterPromptBuilder';

test('CHARACTER_VISUAL_PROFILES covers every character in CHARACTER_REGISTRY without URLs', () => {
  const keys = Object.keys(CHARACTER_REGISTRY) as CharacterId[];
  for (const cid of keys) {
    const profile = CHARACTER_VISUAL_PROFILES[cid];
    assert.ok(profile && profile.trim().length > 20, `Missing profile for ${cid}`);
    assert.ok(!/https?:\/\//i.test(profile), `Profile for ${cid} must not include URLs`);
  }
});

test('sanitizeNoExternalDependencies strips URLs and external platform names', () => {
  const cleaned = sanitizeNoExternalDependencies(
    'Usa https://raw.githubusercontent.com/foo/bar.png y sube a Google Drive o Padlet',
  );
  assert.ok(!cleaned.includes('https://'));
  assert.ok(!/google\s*drive/i.test(cleaned));
  assert.ok(!/padlet/i.test(cleaned));
});

test('buildMasterPosterPrompt creates an autonomous, complete prompt ready for AI generators', () => {
  const prompt = buildMasterPosterPrompt({
    stereotype: 'belleza',
    communicativePurpose: 'Desmontar la presión por cumplir cánones irreales de belleza',
    targetAudience: 'Jóvenes de secundaria y familias',
    creativeConcept: 'Un espejo roto que revela el valor auténtico más allá de la apariencia',
    headline: 'ROMPE EL ESPEJO DEL PREJUICIO',
    subtitle: 'La dignidad de cada persona no se mide por cánones externos ni apariencias impuestas.',
    slogan: 'Tu valor real no cabe en una etiqueta.',
    bodyMessage:
      'Durante generaciones los cuentos y la publicidad han repetido que solo un cuerpo perfecto merece admiración o protagonismo. Cuestionar este estereotipo de belleza es urgente porque produce exclusión, inseguridad y rechazo hacia quienes lucen distintos. Cuando reducimos a las personas a su apariencia ignoramos su voz, su talento y su historia. Al mirar con empatía descubrimos que la diversidad fortalece a toda la comunidad y nos invita a construir espacios donde cada quien sea respetado tal como es.',
    reflectionMessage: 'Mira más allá de la superficie y valora la diversidad humana.',
    characters: ['shrek', 'fiona'],
    sceneDescription: 'Un sendero iluminado entre árboles del pantano abriéndose hacia una plaza acogedora.',
    lightingAndAtmosphere: 'Luz dorada cálida lateral con contraste atmosférico suave.',
    compositionAndLayout: 'Personajes al centro superior y bloque tipográfico inferior limpio sin tapar rostros.',
    typographyAndTextPlacement: 'Título protagonista arriba, mensaje crítico centrado abajo en tarjeta contrastada.',
    graphicStyle: 'ilustracion_cuento',
    layoutStyle: 'hero_top',
    typography: 'classic_serif',
    motif: 'mirror',
    aspectMode: 'cartel',
    palette: {
      bgTop: '#1f422b',
      bgBottom: '#112217',
      accent: '#e8b944',
      ink: '#faf3e1',
      badgeBg: '#7a4f1b',
    },
  });

  const validation = validateMasterPrompt(prompt);
  assert.equal(validation.ok, true, validation.reasons.join('; '));
  assert.ok(prompt.includes('ROMPE EL ESPEJO DEL PREJUICIO'));
  assert.ok(prompt.includes('Tu valor real no cabe en una etiqueta.'));
  assert.ok(prompt.includes('Jóvenes de secundaria y familias'));
  assert.ok(prompt.includes('#1f422b'));
  assert.ok(prompt.includes('#e8b944'));
  assert.ok(!/https?:\/\//i.test(prompt));
  assert.ok(!/google\s*drive|padlet/i.test(prompt));
});
