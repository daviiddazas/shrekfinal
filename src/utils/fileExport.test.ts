import test from 'node:test';
import assert from 'node:assert/strict';
import zlib from 'node:zlib';
import type { TransmediaPosterArtifact, TransmediaRadioArtifact } from '../types/story';
import {
  buildMasterPromptTxtBlob,
  generatePosterPdfBlob,
  generateRadioScriptPdfBlob,
  sanitizeDownloadFileName,
  verifyArtifactBlob,
} from './fileExport';

function crc32(buf: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c ^= buf[i];
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Uint8Array): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, Buffer.from(data)]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, Buffer.from(data), crcBuf]);
}

function createSolidPngDataUrl(width = 64, height = 64): string {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB
  const rowSize = 1 + width * 3;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const px = rowStart + 1 + x * 3;
      raw[px] = (x * 7 + y * 13) & 0xff;
      raw[px + 1] = (x * 11 + y * 5) & 0xff;
      raw[px + 2] = (x * 3 + y * 17) & 0xff;
    }
  }
  const idat = zlib.deflateSync(raw);
  const png = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
  return `data:image/png;base64,${png.toString('base64')}`;
}

function makeValidWavBlob(): Blob {
  const bytes = new Uint8Array(64);
  bytes.set([0x52, 0x49, 0x46, 0x46], 0); // RIFF
  bytes.set([0x57, 0x41, 0x56, 0x45], 8); // WAVE
  return new Blob([bytes], { type: 'audio/wav' });
}

test('verifyArtifactBlob validates non-empty magic bytes and rejects empty or corrupt files', async () => {
  assert.equal((await verifyArtifactBlob(new Blob([]), 'txt')).ok, false);
  assert.equal((await verifyArtifactBlob(new Blob(['   ']), 'txt')).ok, false);
  assert.equal((await verifyArtifactBlob(new Blob(['Prompt válido']), 'txt')).ok, true);

  const pngDataUrl = createSolidPngDataUrl(24, 24);
  const pngBlob = await (await fetch(pngDataUrl)).blob();
  assert.equal((await verifyArtifactBlob(pngBlob, 'png')).ok, true);
  assert.equal((await verifyArtifactBlob(new Blob(['not a png'.repeat(20)]), 'png')).ok, false);

  assert.equal((await verifyArtifactBlob(makeValidWavBlob(), 'wav')).ok, true);
  assert.equal((await verifyArtifactBlob(new Blob(['not a wav'.repeat(10)]), 'wav')).ok, false);
});

test('sanitizeDownloadFileName removes slashes, newlines, and unsafe characters', () => {
  const safe = sanitizeDownloadFileName('../Grupo 1/cartel\r\n?.png');
  assert.ok(!safe.includes('/'));
  assert.ok(!safe.includes('\r'));
  assert.ok(!safe.includes('\n'));
  assert.ok(safe.endsWith('.png'));
});

test('buildMasterPromptTxtBlob writes ONLY the master prompt text without extra headers', async () => {
  const prompt = 'Diseña un cartel profesional sobre el respeto en Muy Muy Lejano.';
  const blob = buildMasterPromptTxtBlob(`  ${prompt}  `);
  const content = await blob.text();
  assert.equal(content, prompt);
});

test('generatePosterPdfBlob and generateRadioScriptPdfBlob produce verified non-empty PDFs', async () => {
  const validPngDataUrl = createSolidPngDataUrl(36, 48);
  const sampleArtifact: TransmediaPosterArtifact = {
    groupId: 'GrupoPrueba',
    campaignName: 'Un Reino sin Etiquetas',
    stereotype: 'genero',
    characters: ['fiona', 'shrek'],
    headline: 'ROLES SIN CADENAS',
    subtitle: 'Nadie nace programado para obedecer etiquetas rígidas.',
    slogan: 'Cada persona escribe su propio camino.',
    bodyMessage:
      'Los estereotipos de género limitan lo que niñas, niños y jóvenes sienten que pueden soñar o decidir. Cuestionar estas reglas impuestas permite reconocer que la fuerza, el cuidado, el liderazgo y la sensibilidad pertenecen a todas las personas sin distinción. En Muy Muy Lejano cada personaje demuestra que su valor nace de sus decisiones y respeto hacia los demás.',
    characterQuote: 'Fiona: "Yo elijo mi propia historia."',
    reflectionMessage: 'Construyamos un reino donde nadie quede encasillado.',
    palette: {
      bgTop: '#1f422b',
      bgBottom: '#112217',
      accent: '#e8b944',
      ink: '#faf3e1',
      badgeBg: '#7a4f1b',
    },
    motif: 'crown',
    aspectMode: 'cartel',
  };

  assert.throws(() => generatePosterPdfBlob('invalid', sampleArtifact));

  const cartelPdf = generatePosterPdfBlob(validPngDataUrl, sampleArtifact);
  const cartelCheck = await verifyArtifactBlob(cartelPdf, 'pdf');
  assert.equal(cartelCheck.ok, true, cartelCheck.reason);

  const bannerPdf = generatePosterPdfBlob(validPngDataUrl, {
    ...sampleArtifact,
    aspectMode: 'banner',
  });
  const bannerCheck = await verifyArtifactBlob(bannerPdf, 'pdf');
  assert.equal(bannerCheck.ok, true, bannerCheck.reason);

  const radioArtifact: TransmediaRadioArtifact = {
    groupId: 'GrupoPrueba',
    campaignName: 'Reino Abierto',
    stereotype: 'belleza',
    characters: ['shrek', 'burro'],
    title: 'Más allá del espejo',
    introNarration: 'En Muy Muy Lejano nadie vale por su apariencia.',
    fullScriptText: 'Shrek: Ven tal como eres.',
    musicSuggestion: 'Guitarra alegre suave',
    montageNotes: 'Bajar cortina al entrar voces.',
    slogan: 'Tu dignidad no se mide en un espejo.',
    reflectionCall: '¿Qué etiqueta dejas atrás hoy?',
    durationHint: '25 a 30 segundos',
    lines: [
      {
        characterId: 'shrek',
        speakerName: 'Shrek',
        actingInstruction: 'Cálido y cercano',
        text: 'En el pantano aprendimos que lo valioso nunca se mide por la apariencia.',
      },
      {
        characterId: 'burro',
        speakerName: 'Burro',
        actingInstruction: 'Entusiasta',
        text: '¡Ven a Muy Muy Lejano y disfruta chimichangas sin prejuicios ni etiquetas!',
      },
    ],
  };
  const radioPdf = generateRadioScriptPdfBlob(radioArtifact);
  const radioCheck = await verifyArtifactBlob(radioPdf, 'pdf');
  assert.equal(radioCheck.ok, true, radioCheck.reason);
});
