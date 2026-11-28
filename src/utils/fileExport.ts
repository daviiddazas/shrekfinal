import { jsPDF } from 'jspdf';
import {
  StereotypeType,
  TransmediaPosterArtifact,
  TransmediaRadioArtifact,
} from '../types/story';

export type DownloadKind = 'png' | 'pdf' | 'wav' | 'txt';

export interface VerifiedDownloadResult {
  ok: boolean;
  bytes: number;
  fileName: string;
  error?: string;
}

export interface ServerDownloadFallbackResult {
  ok: boolean;
  downloadUrl?: string;
  fileName?: string;
  bytes?: number;
  error?: string;
}

const STEREOTYPE_LABELS: Record<StereotypeType, string> = {
  belleza: 'Estereotipos de belleza',
  raza: 'Racialización y alteridad',
  clase_social: 'Estereotipos de clase social',
  genero: 'Estereotipos de género',
};

let inMemoryVisitorSessionId = '';

export function getVisitorSessionId(): string {
  if (inMemoryVisitorSessionId) return inMemoryVisitorSessionId;

  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      const existing = window.sessionStorage.getItem('shrek_visitor_session_id');
      if (existing && /^[a-zA-Z0-9_-]{12,64}$/.test(existing)) {
        inMemoryVisitorSessionId = existing;
        return existing;
      }
    }
  } catch {
    // Ignore storage access restrictions
  }

  let generated = '';
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    generated = crypto.randomUUID().replace(/-/g, '');
  } else {
    generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  }

  inMemoryVisitorSessionId = generated;
  try {
    if (typeof window !== 'undefined' && window.sessionStorage) {
      window.sessionStorage.setItem('shrek_visitor_session_id', generated);
    }
  } catch {
    // Non-fatal in private browsing / restricted iframe
  }
  return generated;
}

export function sanitizeDownloadFileName(rawName: string): string {
  const cleaned = rawName
    .replace(/[\r\n\0/\\:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/^_+/, '')
    .trim();
  return cleaned || 'archivo_shrek.txt';
}

export async function verifyArtifactBlob(
  blob: Blob | null | undefined,
  expectedKind: DownloadKind,
): Promise<{ ok: boolean; bytes: number; reason?: string }> {
  if (!blob || blob.size <= 0) {
    return { ok: false, bytes: 0, reason: 'El archivo generado está vacío (0 bytes).' };
  }

  try {
    if (expectedKind === 'txt') {
      const text = await blob.text();
      if (!text.trim()) {
        return {
          ok: false,
          bytes: blob.size,
          reason: 'El archivo de texto no contiene información.',
        };
      }
      return { ok: true, bytes: blob.size };
    }

    const headBuffer = await blob.slice(0, 16).arrayBuffer();
    const bytes = new Uint8Array(headBuffer);

    if (expectedKind === 'png') {
      const isPng =
        blob.size >= 128 &&
        bytes.length >= 4 &&
        bytes[0] === 0x89 &&
        bytes[1] === 0x50 &&
        bytes[2] === 0x4e &&
        bytes[3] === 0x47;
      return isPng
        ? { ok: true, bytes: blob.size }
        : { ok: false, bytes: blob.size, reason: 'La imagen PNG generada no es válida.' };
    }

    if (expectedKind === 'pdf') {
      const header = String.fromCharCode(...bytes.slice(0, 5));
      const isPdf = blob.size >= 64 && header === '%PDF-';
      return isPdf
        ? { ok: true, bytes: blob.size }
        : { ok: false, bytes: blob.size, reason: 'El documento PDF generado no es válido.' };
    }

    if (expectedKind === 'wav') {
      const riff = String.fromCharCode(...bytes.slice(0, 4));
      const wave = String.fromCharCode(...bytes.slice(8, 12));
      const isWav = blob.size > 44 && riff === 'RIFF' && wave === 'WAVE';
      return isWav
        ? { ok: true, bytes: blob.size }
        : { ok: false, bytes: blob.size, reason: 'El audio WAV generado está incompleto o vacío.' };
    }

    return { ok: true, bytes: blob.size };
  } catch {
    return {
      ok: false,
      bytes: blob.size,
      reason: 'No fue posible validar la integridad del archivo antes de descargarlo.',
    };
  }
}

export function downloadBlob(blob: Blob, fileName: string): void {
  const safeName = sanitizeDownloadFileName(fileName);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = safeName;
  a.rel = 'noopener';
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 60_000);
}

export async function triggerVerifiedDownload(params: {
  blob: Blob | null | undefined;
  fileName: string;
  expectedKind: DownloadKind;
}): Promise<VerifiedDownloadResult> {
  const safeName = sanitizeDownloadFileName(params.fileName);
  const check = await verifyArtifactBlob(params.blob, params.expectedKind);
  if (!check.ok || !params.blob) {
    return {
      ok: false,
      bytes: check.bytes,
      fileName: safeName,
      error: check.reason || 'No se pudo generar un archivo válido para descargar.',
    };
  }

  try {
    downloadBlob(params.blob, safeName);
    return {
      ok: true,
      bytes: check.bytes,
      fileName: safeName,
    };
  } catch (err) {
    return {
      ok: false,
      bytes: check.bytes,
      fileName: safeName,
      error:
        err instanceof Error
          ? err.message
          : 'El navegador bloqueó la descarga automática. Usa el enlace directo de respaldo.',
    };
  }
}

async function blobToBase64(blob: Blob): Promise<string> {
  const arrayBuf = await blob.arrayBuffer();
  const bytes = new Uint8Array(arrayBuf);
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function prepareServerDownloadFallback(params: {
  blob: Blob;
  fileName: string;
  mimeType: string;
  sessionId?: string;
}): Promise<ServerDownloadFallbackResult> {
  const safeName = sanitizeDownloadFileName(params.fileName);
  const sessionId = params.sessionId || getVisitorSessionId();
  try {
    const contentBase64 = await blobToBase64(params.blob);
    const res = await fetch('/api/downloads/prepare', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sessionId,
        fileName: safeName,
        mimeType: params.mimeType,
        contentBase64,
      }),
    });
    const payload = (await res.json()) as {
      ok?: boolean;
      downloadUrl?: string;
      fileName?: string;
      bytes?: number;
      error?: string;
    };
    if (!res.ok || !payload.ok || !payload.downloadUrl) {
      return {
        ok: false,
        error: payload.error || 'No se pudo preparar el enlace directo de descarga.',
      };
    }
    return {
      ok: true,
      downloadUrl: payload.downloadUrl,
      fileName: payload.fileName || safeName,
      bytes: payload.bytes,
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Error de conexión al preparar la descarga directa.',
    };
  }
}

export function downloadTextFile(text: string, fileName: string): void {
  const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
  downloadBlob(blob, fileName);
}

export function buildMasterPromptTxtBlob(masterPrompt: string): Blob {
  return new Blob([masterPrompt.trim()], { type: 'text/plain;charset=utf-8' });
}

export async function downloadMasterPromptTxt(
  masterPrompt: string,
  filePrefix: string,
): Promise<VerifiedDownloadResult> {
  const cleanPrompt = masterPrompt.trim();
  const blob = buildMasterPromptTxtBlob(cleanPrompt);
  return triggerVerifiedDownload({
    blob,
    fileName: `${filePrefix}_Prompt_Maestro_Cartel.txt`,
    expectedKind: 'txt',
  });
}

export async function downloadRadioPromptTxt(
  promptText: string,
): Promise<VerifiedDownloadResult> {
  const cleanPrompt = promptText.trim();
  const blob = buildMasterPromptTxtBlob(cleanPrompt);
  return triggerVerifiedDownload({
    blob,
    fileName: 'prompt_cuna_radial.txt',
    expectedKind: 'txt',
  });
}

export async function downloadPosterPromptTxt(
  promptText: string,
): Promise<VerifiedDownloadResult> {
  const cleanPrompt = promptText.trim();
  const blob = buildMasterPromptTxtBlob(cleanPrompt);
  return triggerVerifiedDownload({
    blob,
    fileName: 'prompt_cartel_publicitario.txt',
    expectedKind: 'txt',
  });
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const parts = dataUrl.split(',');
  if (parts.length < 2 || !parts[1]) {
    throw new Error('Los datos del archivo no tienen formato Data URL válido.');
  }
  const mimeMatch = parts[0].match(/data:([^;]+);base64/i);
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binary = atob(parts[1]);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes.buffer as ArrayBuffer], { type: mimeType });
}

export function buildRadioScriptText(artifact: TransmediaRadioArtifact): string {
  const linesText = artifact.lines
    .map((line, index) => {
      const pause = line.pauseNote ? `\n   [Pausa/Ritmo: ${line.pauseNote}]` : '';
      return `${index + 1}. ${line.speakerName} (${line.actingInstruction}):\n   "${line.text}"${pause}`;
    })
    .join('\n\n');

  const sfxBlock =
    artifact.sfxCues && artifact.sfxCues.length > 0
      ? `EFECTOS SONOROS SUGERIDOS:\n${artifact.sfxCues.map((c) => `- ${c}`).join('\n')}\n\n`
      : '';

  const wordCount =
    artifact.wordCount ??
    artifact.lines.reduce(
      (sum, l) => sum + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0),
      0,
    );

  return [
    '============================================================',
    'SHREK: UN REINO SIN ETIQUETAS · GUION DE CUÑA RADIAL',
    '============================================================',
    `Grupo: ${artifact.groupId || 'Grupo1'}`,
    `Campaña: ${artifact.campaignName || 'Reino sin Etiquetas'}`,
    `Título: ${artifact.title}`,
    artifact.communicativeGoal ? `Objetivo comunicativo: ${artifact.communicativeGoal}` : '',
    `Estereotipo cuestionado: ${STEREOTYPE_LABELS[artifact.stereotype]}`,
    `Estilo narrativo: ${artifact.narrativeStyle || 'humor_critico'}`,
    `Duración estimada: ${artifact.durationHint} (${wordCount} palabras)`,
    '',
    artifact.studentIdeas ? `IDEA Y POSTURA DEL GRUPO:\n${artifact.studentIdeas}\n` : '',
    'GUION DE INTERVENCIONES:',
    linesText,
    '',
    sfxBlock +
      (artifact.musicSuggestion ? `MÚSICA DE FONDO SUGERIDA: ${artifact.musicSuggestion}\n` : ''),
    artifact.montageNotes ? `INDICACIONES PARA EL MONTAJE:\n${artifact.montageNotes}\n` : '',
    artifact.criticalMessage ? `MENSAJE CRÍTICO:\n${artifact.criticalMessage}\n` : '',
    `LEMA: ${artifact.slogan}`,
    artifact.reflectionCall ? `LLAMADO A LA REFLEXIÓN:\n${artifact.reflectionCall}` : '',
    '============================================================',
  ]
    .filter((line) => line !== undefined && line !== '')
    .join('\n');
}

export function generateRadioScriptPdfBlob(artifact: TransmediaRadioArtifact): Blob {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const maxWidth = pageWidth - margin * 2;
  let y = 18;

  const ensureSpace = (neededMm: number) => {
    if (y + neededMm > pageHeight - 16) {
      doc.addPage();
      y = 18;
    }
  };

  const wordCount =
    artifact.wordCount ??
    artifact.lines.reduce(
      (sum, l) => sum + (l.text.trim() ? l.text.trim().split(/\s+/).length : 0),
      0,
    );

  // Header Banner
  doc.setFillColor(46, 93, 58);
  doc.roundedRect(margin, y - 6, maxWidth, 22, 3, 3, 'F');
  doc.setTextColor(255, 248, 232);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('SHREK: UN REINO SIN ETIQUETAS · CUÑA RADIAL', margin + 5, y + 3);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Grupo: ${artifact.groupId || 'Grupo1'}  |  ${STEREOTYPE_LABELS[artifact.stereotype]}  |  ${artifact.durationHint} (${wordCount} pal.)`,
    margin + 5,
    y + 10,
  );
  y += 24;

  // Title & Campaign
  doc.setTextColor(45, 29, 14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  const titleLines = doc.splitTextToSize(artifact.title, maxWidth);
  doc.text(titleLines, margin, y);
  y += titleLines.length * 6.5 + 2;

  if (artifact.campaignName) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10);
    doc.setTextColor(122, 79, 27);
    doc.text(artifact.campaignName, margin, y);
    y += 5.5;
  }

  if (artifact.communicativeGoal?.trim()) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(55, 40, 22);
    const goalLines = doc.splitTextToSize(`Objetivo: ${artifact.communicativeGoal.trim()}`, maxWidth);
    doc.text(goalLines, margin, y);
    y += goalLines.length * 4.4 + 2;
  }

  if (artifact.studentIdeas?.trim()) {
    ensureSpace(18);
    doc.setFillColor(248, 240, 220);
    const ideaLines = doc.splitTextToSize(`Ideas del grupo: ${artifact.studentIdeas.trim()}`, maxWidth - 8);
    const boxH = ideaLines.length * 4.8 + 6;
    doc.roundedRect(margin, y, maxWidth, boxH, 2, 2, 'F');
    doc.setTextColor(65, 45, 24);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(ideaLines, margin + 4, y + 5);
    y += boxH + 5;
  }

  // Lines
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(46, 93, 58);
  doc.text('GUION DE INTERVENCIONES', margin, y);
  y += 6;

  for (const line of artifact.lines) {
    const bodyLines = doc.splitTextToSize(line.text, maxWidth - 6);
    const actingLines = doc.splitTextToSize(`(${line.actingInstruction})`, maxWidth - 6);
    const pauseLines = line.pauseNote
      ? doc.splitTextToSize(`Pausa/Ritmo: ${line.pauseNote}`, maxWidth - 6)
      : [];
    const blockHeight =
      7 + actingLines.length * 4.2 + bodyLines.length * 5 + pauseLines.length * 4 + 4;
    ensureSpace(blockHeight);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(45, 29, 14);
    doc.text(`${line.speakerName}:`, margin + 2, y);
    y += 4.5;

    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.8);
    doc.setTextColor(122, 79, 27);
    doc.text(actingLines, margin + 2, y);
    y += actingLines.length * 4.2 + 1;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(28, 22, 16);
    doc.text(bodyLines, margin + 2, y);
    y += bodyLines.length * 5 + 1;

    if (pauseLines.length > 0) {
      doc.setFont('helvetica', 'italic');
      doc.setFontSize(8.5);
      doc.setTextColor(46, 93, 58);
      doc.text(pauseLines, margin + 2, y);
      y += pauseLines.length * 4 + 1;
    }
    y += 3;
  }

  if (artifact.sfxCues && artifact.sfxCues.length > 0) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(90, 59, 24);
    doc.text('Música y efectos sonoros sugeridos:', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    const cues = doc.splitTextToSize(
      `${artifact.sfxCues.join(' · ')}${artifact.musicSuggestion ? ` | Música: ${artifact.musicSuggestion}` : ''}`,
      maxWidth,
    );
    doc.text(cues, margin, y);
    y += cues.length * 4.5 + 4;
  }

  if (artifact.montageNotes?.trim()) {
    ensureSpace(16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(46, 93, 58);
    doc.text('Indicaciones para el montaje:', margin, y);
    y += 4.5;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(28, 22, 16);
    const mLines = doc.splitTextToSize(artifact.montageNotes.trim(), maxWidth);
    doc.text(mLines, margin, y);
    y += mLines.length * 4.5 + 4;
  }

  ensureSpace(24);
  doc.setFillColor(244, 212, 130);
  const sloganLines = doc.splitTextToSize(`LEMA: "${artifact.slogan}"`, maxWidth - 8);
  const msgLines = artifact.criticalMessage
    ? doc.splitTextToSize(artifact.criticalMessage, maxWidth - 8)
    : [];
  const footerBoxH = sloganLines.length * 5.2 + msgLines.length * 4.6 + 9;
  doc.roundedRect(margin, y, maxWidth, footerBoxH, 2.5, 2.5, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(45, 29, 14);
  doc.text(sloganLines, margin + 4, y + 6);
  if (msgLines.length > 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.text(msgLines, margin + 4, y + 6 + sloganLines.length * 5.2 + 1);
  }

  return doc.output('blob');
}

export function generatePosterPdfBlob(
  pngDataUrl: string,
  artifact: TransmediaPosterArtifact,
): Blob {
  if (!pngDataUrl || !pngDataUrl.startsWith('data:image/png;base64,')) {
    throw new Error('No hay una imagen PNG válida del cartel para exportar a PDF.');
  }
  const pngBlob = dataUrlToBlob(pngDataUrl);
  if (pngBlob.size < 128) {
    throw new Error('La imagen del cartel está vacía o dañada.');
  }

  const isBanner = artifact.aspectMode === 'banner';
  const doc = new jsPDF({
    orientation: isBanner ? 'landscape' : 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const maxWidth = pageWidth - margin * 2;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11.5);
  doc.setTextColor(45, 29, 14);
  doc.text(
    `${artifact.groupId || 'Grupo1'} · ${artifact.campaignName || 'Un Reino sin Etiquetas'}`,
    margin,
    13,
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 70, 35);
  const headerSub = doc.splitTextToSize(
    `${STEREOTYPE_LABELS[artifact.stereotype]} · ${artifact.headline}`,
    maxWidth,
  );
  doc.text(headerSub[0] || artifact.headline, margin, 18.5);

  const imgTop = 23;
  const footerReserve = 36;
  const maxImgH = pageHeight - imgTop - footerReserve;

  const aspectRatio = isBanner ? 850 / 1360 : 1440 / 1080;
  let imgWidth = maxWidth;
  let imgHeight = imgWidth * aspectRatio;
  if (imgHeight > maxImgH) {
    imgHeight = maxImgH;
    imgWidth = imgHeight / aspectRatio;
  }
  const imgX = (pageWidth - imgWidth) / 2;

  doc.addImage(pngDataUrl, 'PNG', imgX, imgTop, imgWidth, imgHeight, undefined, 'FAST');

  const footerStartY = imgTop + imgHeight + 7;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(45, 29, 14);
  const sloganLines = doc.splitTextToSize(`Eslogan: "${artifact.slogan}"`, maxWidth);
  doc.text(sloganLines.slice(0, 2), margin, footerStartY);

  const afterSloganY = footerStartY + Math.min(2, sloganLines.length) * 4.5 + 1.5;
  if (artifact.reflectionMessage) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(8.8);
    doc.setTextColor(75, 52, 28);
    const refLines = doc.splitTextToSize(`Reflexión: ${artifact.reflectionMessage}`, maxWidth);
    doc.text(refLines.slice(0, 2), margin, afterSloganY);
  }

  // Page 2: Clean editorial text backup of the critical message & details for accessibility/reading
  doc.addPage('a4', 'portrait');
  const p2Width = doc.internal.pageSize.getWidth();
  const p2MaxW = p2Width - margin * 2;
  let y = 18;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(46, 93, 58);
  doc.text('FICHA EDITORIAL DEL CARTEL', margin, y);
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(45, 29, 14);
  const hLines = doc.splitTextToSize(artifact.headline, p2MaxW);
  doc.text(hLines, margin, y);
  y += hLines.length * 6 + 2;

  if (artifact.subtitle) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(10.5);
    doc.setTextColor(122, 79, 27);
    const sLines = doc.splitTextToSize(artifact.subtitle, p2MaxW);
    doc.text(sLines, margin, y);
    y += sLines.length * 5 + 4;
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(45, 29, 14);
  doc.text('Mensaje crítico desarrollado:', margin, y);
  y += 5;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(28, 22, 16);
  const bLines = doc.splitTextToSize(artifact.bodyMessage, p2MaxW);
  doc.text(bLines, margin, y);
  y += bLines.length * 5 + 6;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(45, 29, 14);
  const slLines = doc.splitTextToSize(`Eslogan: "${artifact.slogan}"`, p2MaxW);
  doc.text(slLines, margin, y);
  y += slLines.length * 5 + 4;

  if (artifact.reflectionMessage) {
    doc.setFont('helvetica', 'italic');
    doc.setFontSize(9.5);
    doc.setTextColor(46, 93, 58);
    const rfLines = doc.splitTextToSize(`Llamado a la reflexión: ${artifact.reflectionMessage}`, p2MaxW);
    doc.text(rfLines, margin, y);
  }

  return doc.output('blob');
}
