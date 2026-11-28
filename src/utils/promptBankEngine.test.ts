import test from 'node:test';
import assert from 'node:assert/strict';
import {
  POSTER_TONE_MODULES,
  POSTER_VISUAL_STYLE_MODULES,
  RADIO_STYLE_MODULES,
  STEREOTYPE_MODULES,
  TARGET_AUDIENCE_MODULES,
} from '../data/promptBank';
import type {
  PosterToneId,
  PosterVisualStyleId,
  RadioStyleId,
  StereotypeType,
  TargetAudienceId,
} from '../types/story';
import {
  buildLocalPosterArtifactFromBank,
  buildLocalRadioDraftFromBank,
  buildPosterMasterPromptFromBank,
  buildPromptFromCatalogEntry,
  buildRadioMasterPromptFromBank,
  getPromptBankCatalog,
  getPromptBankStats,
  searchPromptBankCatalog,
  validatePosterMasterPrompt,
  validateRadioMasterPrompt,
} from './promptBankEngine';
import { countWords } from './storyLogic';

test('Prompt Bank covers all requested stereotypes, radio styles, poster styles, tones, audiences, and combinatorial space', () => {
  const stats = getPromptBankStats();
  assert.equal(stats.stereotypesCount, 4);
  assert.equal(stats.radioStylesCount, 7);
  assert.equal(stats.posterVisualStylesCount, 8);
  assert.equal(stats.posterTonesCount, 6);
  assert.equal(stats.audiencesCount, 4);
  assert.equal(stats.charactersCount, 12);
  assert.ok(stats.radioCombinations > 10_000, 'Expected large combinatorial space for radio');
  assert.ok(stats.posterCombinations > 100_000, 'Expected large combinatorial space for poster');
});

test('buildRadioMasterPromptFromBank builds a complete autonomous prompt across all stereotypes and styles', () => {
  const stereotypes = Object.keys(STEREOTYPE_MODULES) as StereotypeType[];
  const styles = Object.keys(RADIO_STYLE_MODULES) as RadioStyleId[];
  const audiences = Object.keys(TARGET_AUDIENCE_MODULES) as TargetAudienceId[];

  for (let i = 0; i < styles.length; i += 1) {
    const stereotype = stereotypes[i % stereotypes.length];
    const radioStyleId = styles[i];
    const targetAudienceId = audiences[i % audiences.length];
    const res = buildRadioMasterPromptFromBank({
      groupId: 'EquipoAurora',
      stereotype,
      characters: ['shrek', 'fiona', 'farquaad'],
      studentIdea: 'Mostrar cómo una conversación respetuosa desmonta las burlas escolares.',
      criticalStance: 'Las etiquetas físicas lastiman y nos impiden conocer a quienes nos rodean.',
      targetAudienceId,
      radioStyleId,
      customTitle: 'Voces sin etiquetas',
    });

    assert.equal(res.validation.ok, true, res.validation.reasons.join('; '));
    assert.ok(res.prompt.includes('Voces sin etiquetas'));
    assert.ok(res.prompt.includes('Mostrar cómo una conversación respetuosa desmonta las burlas escolares.'));
    assert.ok(res.prompt.includes('Las etiquetas físicas lastiman'));
    assert.ok(res.prompt.includes('Shrek'));
    assert.ok(res.prompt.includes('Fiona'));
    assert.ok(res.prompt.includes('Lord Farquaad'));
    assert.ok(res.prompt.includes('contraste crítico'), 'Farquaad must trigger contrast compatibility rule');
    assert.ok(!/https?:\/\//i.test(res.prompt));
    assert.ok(!/google\s*drive|padlet/i.test(res.prompt));
  }
});

test('buildLocalRadioDraftFromBank produces a valid 30-70 spoken-word draft locally without Gemini', () => {
  const req = {
    groupId: 'Grupo3',
    stereotype: 'genero' as StereotypeType,
    characters: ['fiona', 'shrek'] as ('fiona' | 'shrek')[],
    studentIdea: 'Demostrar que las niñas y los niños pueden elegir sus sueños sin moldes.',
    criticalStance: 'La valentía y el cuidado no tienen género.',
    targetAudienceId: 'comunidad_educativa' as TargetAudienceId,
    radioStyleId: 'persuasivo' as RadioStyleId,
  };
  const built = buildRadioMasterPromptFromBank(req);
  const draft = buildLocalRadioDraftFromBank(req, built.prompt, built.combinationCode);
  assert.equal(draft.source, 'prompt_bank');
  assert.ok(draft.lines.length >= 2);
  assert.ok((draft.wordCount ?? 0) >= 30 && (draft.wordCount ?? 0) <= 70, `Word count was ${draft.wordCount}`);
  assert.equal(draft.masterPrompt, built.prompt);
});

test('buildPosterMasterPromptFromBank includes all 20 required creative direction fields and 80-140 word developed message', () => {
  const stereotypes = Object.keys(STEREOTYPE_MODULES) as StereotypeType[];
  const visualStyles = Object.keys(POSTER_VISUAL_STYLE_MODULES) as PosterVisualStyleId[];
  const tones = Object.keys(POSTER_TONE_MODULES) as PosterToneId[];
  const audiences = Object.keys(TARGET_AUDIENCE_MODULES) as TargetAudienceId[];

  for (let i = 0; i < visualStyles.length; i += 1) {
    const stereotype = stereotypes[i % stereotypes.length];
    const visualStyleId = visualStyles[i];
    const toneId = tones[i % tones.length];
    const targetAudienceId = audiences[i % audiences.length];
    const res = buildPosterMasterPromptFromBank({
      groupId: 'GrupoSol',
      stereotype,
      characters: ['dragona', 'burro', 'principe'],
      studentIdea: 'Reemplazar los juicios rápidos por diálogo y respeto en nuestra comunidad.',
      criticalStance: 'Ninguna apariencia ni origen define el valor humano de una persona.',
      communicativeObjective: 'Despertar reflexión crítica en pasillos escolares',
      targetAudienceId,
      visualStyleId,
      toneId,
      customTitle: 'Mira más allá de la etiqueta',
    });

    assert.equal(res.validation.ok, true, res.validation.reasons.join('; '));
    const wc = countWords(res.developedMessage);
    assert.ok(wc >= 80 && wc <= 140, `Developed message word count should be 80-140, got ${wc}`);
    assert.ok(res.prompt.includes('MIRA MÁS ALLÁ DE LA ETIQUETA'));
    assert.ok(res.prompt.includes('Despertar reflexión crítica en pasillos escolares'));
    assert.ok(res.prompt.includes('Ninguna apariencia ni origen define el valor humano'));
    assert.ok(!/https?:\/\//i.test(res.prompt));
    assert.ok(!/google\s*drive|padlet/i.test(res.prompt));
  }
});

test('buildPosterMasterPromptFromBank adapts provocador tone safely for children and prevents minimalist clutter', () => {
  const res = buildPosterMasterPromptFromBank({
    stereotype: 'belleza',
    characters: ['shrek', 'fiona', 'burro'],
    studentIdea: 'Aprender a respetar a todos en el recreo.',
    criticalStance: 'Las burlas por el físico duelen y no deben repetirse.',
    targetAudienceId: 'ninos',
    visualStyleId: 'minimalista',
    toneId: 'provocador',
  });
  assert.equal(res.validation.ok, true, res.validation.reasons.join('; '));
  assert.ok(res.prompt.includes('público infantil'));
  assert.ok(res.prompt.includes('Regla de equilibrio minimalista'));
});

test('buildLocalPosterArtifactFromBank creates a complete local poster artifact without network', () => {
  const artifact = buildLocalPosterArtifactFromBank({
    groupId: 'Grupo7',
    stereotype: 'clase_social',
    characters: ['shrek', 'cerditos'],
    studentIdea: 'Defender el trato justo para quienes viven en el pantano o barrios periféricos.',
    criticalStance: 'La dignidad humana no depende del dinero ni de los títulos.',
    targetAudienceId: 'publico_general',
    visualStyleId: 'publicidad_social',
    toneId: 'esperanzador',
  });

  assert.equal(artifact.source, 'prompt_bank');
  assert.ok(artifact.masterPrompt && validatePosterMasterPrompt(artifact.masterPrompt).ok);
  assert.ok(artifact.headline.length > 5);
  assert.ok(countWords(artifact.bodyMessage) >= 80);
});

test('Prompt Bank catalog search filters by activity, stereotype, character, style/tone, and synthesizes custom combinations', () => {
  const catalog = getPromptBankCatalog();
  assert.ok(catalog.length >= 60, `Expected >= 60 catalog entries, got ${catalog.length}`);

  const radioOnly = searchPromptBankCatalog({ activity: 'radio', stereotype: 'genero' });
  assert.ok(radioOnly.length > 0);
  assert.ok(radioOnly.every((e) => e.activity === 'radio' && e.stereotype === 'genero'));

  const posterEditorial = searchPromptBankCatalog({
    activity: 'poster',
    styleOrTone: 'editorial',
  });
  assert.ok(posterEditorial.length > 0);
  assert.ok(posterEditorial.every((e) => e.activity === 'poster' && e.styleOrToneId === 'editorial'));

  // Synthesize combination not directly present in curated list (e.g., jengibre + collage_artistico + raza)
  const synthesized = searchPromptBankCatalog({
    activity: 'poster',
    stereotype: 'raza',
    character: 'jengibre',
    styleOrTone: 'collage_artistico',
  });
  assert.equal(synthesized.length, 1);
  assert.ok(synthesized[0].characters.includes('jengibre'));

  const promptFromEntry = buildPromptFromCatalogEntry(synthesized[0]);
  assert.equal(validatePosterMasterPrompt(promptFromEntry).ok, true);

  const radioPromptFromEntry = buildPromptFromCatalogEntry(radioOnly[0]);
  assert.equal(validateRadioMasterPrompt(radioPromptFromEntry).ok, true);
});
