import { CHARACTER_REGISTRY } from '../data/characterRegistry';
import { CharacterId, StereotypeType, TransmediaPosterArtifact } from '../types/story';

const STEREOTYPE_BADGE_LABELS: Record<StereotypeType, string> = {
  belleza: 'CONTRA LOS ESTEREOTIPOS DE BELLEZA',
  raza: 'CONTRA LA RACIALIZACIÓN Y ALTERIDAD',
  clase_social: 'CONTRA LOS ESTEREOTIPOS DE CLASE SOCIAL',
  genero: 'CONTRA LOS ESTEREOTIPOS DE GÉNERO',
};

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number,
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width <= maxWidth) {
      current = test;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    }
  }
  if (current && lines.length < maxLines) {
    lines.push(current);
  }
  return lines;
}

function drawCharacterVectorPortrait(
  ctx: CanvasRenderingContext2D,
  cid: CharacterId,
  cx: number,
  cy: number,
  radius: number,
  accent: string,
  ink: string,
): void {
  const entry = CHARACTER_REGISTRY[cid] ?? CHARACTER_REGISTRY.shrek;
  ctx.save();

  // Ambient halo glow
  const halo = ctx.createRadialGradient(cx, cy, radius * 0.25, cx, cy, radius * 1.45);
  halo.addColorStop(0, `${accent}44`);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.45, 0, Math.PI * 2);
  ctx.fill();

  // Medallion base with rich depth gradient
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 8;
  const discGrad = ctx.createRadialGradient(
    cx - radius * 0.25,
    cy - radius * 0.3,
    radius * 0.1,
    cx,
    cy,
    radius,
  );
  discGrad.addColorStop(0, entry.badgeColor);
  discGrad.addColorStop(1, '#120d08');
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = discGrad;
  ctx.fill();
  ctx.restore();

  // Inner scenic silhouette clipped inside medallion
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius - 4, 0, Math.PI * 2);
  ctx.clip();

  // Subtle rim light behind silhouette
  const rimGrad = ctx.createLinearGradient(cx, cy - radius, cx, cy + radius);
  rimGrad.addColorStop(0, `${accent}30`);
  rimGrad.addColorStop(0.55, 'rgba(255,255,255,0.06)');
  rimGrad.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = rimGrad;
  ctx.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);

  // Stylized vector character bust & signature silhouette per CharacterId
  const s = radius / 52;
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  ctx.fillStyle = '#fff5dc';
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2.2;

  // Shoulders base
  ctx.beginPath();
  ctx.moveTo(-34, 52);
  ctx.quadraticCurveTo(-30, 20, 0, 18);
  ctx.quadraticCurveTo(30, 20, 34, 52);
  ctx.closePath();
  ctx.fillStyle = 'rgba(255, 245, 220, 0.22)';
  ctx.fill();
  ctx.strokeStyle = `${accent}aa`;
  ctx.stroke();

  ctx.fillStyle = '#fff5dc';
  ctx.strokeStyle = accent;

  if (cid === 'shrek') {
    // Ogre head + iconic trumpet ears
    ctx.beginPath();
    ctx.moveTo(-19, -8);
    ctx.lineTo(-33, -23);
    ctx.lineTo(-27, -28);
    ctx.lineTo(-14, -15);
    ctx.moveTo(19, -8);
    ctx.lineTo(33, -23);
    ctx.lineTo(27, -28);
    ctx.lineTo(14, -15);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -4, 19, 21, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (cid === 'fiona') {
    // Warrior princess crown + silhouette
    ctx.beginPath();
    ctx.arc(0, -3, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-12, -20);
    ctx.lineTo(-14, -32);
    ctx.lineTo(-5, -24);
    ctx.lineTo(0, -35);
    ctx.lineTo(5, -24);
    ctx.lineTo(14, -32);
    ctx.lineTo(12, -20);
    ctx.closePath();
    ctx.fill();
  } else if (cid === 'burro') {
    // Long cheerful donkey ears + head
    ctx.beginPath();
    ctx.ellipse(-11, -24, 5.5, 17, -0.22, 0, Math.PI * 2);
    ctx.ellipse(11, -24, 5.5, 17, 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -1, 14, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (cid === 'gato') {
    // Wide feathered cavalier hat + cat ears
    ctx.beginPath();
    ctx.arc(0, 1, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.ellipse(0, -13, 28, 6.5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(-8, -32);
    ctx.lineTo(10, -30);
    ctx.lineTo(14, -14);
    ctx.closePath();
    ctx.fill();
  } else if (cid === 'dragona') {
    // Majestic dragon wings + horned crest
    ctx.fillStyle = `${accent}cc`;
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(-38, -24);
    ctx.lineTo(-26, 8);
    ctx.closePath();
    ctx.moveTo(0, 4);
    ctx.lineTo(38, -24);
    ctx.lineTo(26, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff5dc';
    ctx.beginPath();
    ctx.moveTo(-12, -16);
    ctx.lineTo(-20, -34);
    ctx.lineTo(-6, -20);
    ctx.moveTo(12, -16);
    ctx.lineTo(20, -34);
    ctx.lineTo(6, -20);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, -3, 15, 18, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'pinocho') {
    // Tyrolean hat + wooden puppet profile
    ctx.beginPath();
    ctx.arc(0, 0, 15, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(-18, -12);
    ctx.lineTo(0, -34);
    ctx.lineTo(18, -12);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffdf8e';
    ctx.beginPath();
    ctx.moveTo(6, -24);
    ctx.quadraticCurveTo(22, -34, 24, -18);
    ctx.stroke();
  } else if (cid === 'hada') {
    // Starburst wand & crown halo
    ctx.beginPath();
    ctx.arc(0, -2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.beginPath();
    ctx.moveTo(18, 18);
    ctx.lineTo(28, -20);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(28, -20, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'lobo') {
    // Cozy bonnet + wolf ears + open book
    ctx.beginPath();
    ctx.moveTo(-14, -12);
    ctx.lineTo(-18, -31);
    ctx.lineTo(-4, -18);
    ctx.moveTo(14, -12);
    ctx.lineTo(18, -31);
    ctx.lineTo(4, -18);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -2, 16, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'cerditos') {
    // Three united silhouettes
    ctx.beginPath();
    ctx.arc(-16, 2, 10, 0, Math.PI * 2);
    ctx.arc(16, 2, 10, 0, Math.PI * 2);
    ctx.arc(0, -6, 12.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'jengibre') {
    // Brave gingerbread cookie silhouette
    ctx.beginPath();
    ctx.arc(0, -10, 13, 0, Math.PI * 2);
    ctx.roundRect(-12, 3, 24, 24, 8);
    ctx.fill();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(0, 11, 2.8, 0, Math.PI * 2);
    ctx.arc(0, 19, 2.8, 0, Math.PI * 2);
    ctx.fill();
  } else if (cid === 'farquaad' || cid === 'principe') {
    // Ornate geometric crest + crown
    ctx.beginPath();
    ctx.arc(0, -2, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = accent;
    ctx.strokeRect(-14, -30, 28, 10);
  } else {
    // Narrador: open illuminated book & quill
    ctx.beginPath();
    ctx.moveTo(-24, 10);
    ctx.quadraticCurveTo(-12, 2, 0, 10);
    ctx.quadraticCurveTo(12, 2, 24, 10);
    ctx.lineTo(24, -14);
    ctx.quadraticCurveTo(12, -22, 0, -14);
    ctx.quadraticCurveTo(-12, -22, -24, -14);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  // Outer double metallic ring
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = accent;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, radius - 5, 0, Math.PI * 2);
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = 'rgba(255, 248, 232, 0.42)';
  ctx.stroke();

  // Crisp character label pill below medallion
  const label = entry.displayName.slice(0, 18);
  ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
  const measuredW = ctx.measureText(label).width + 26;
  const badgeW = Math.max(radius * 1.85, Math.min(measuredW, 190));
  const badgeY = cy + radius * 0.78;

  ctx.fillStyle = 'rgba(14, 10, 6, 0.92)';
  ctx.beginPath();
  ctx.roundRect(cx - badgeW / 2, badgeY, badgeW, 25, 10);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.3;
  ctx.stroke();

  ctx.fillStyle = ink;
  ctx.textAlign = 'center';
  ctx.fillText(label, cx, badgeY + 17);

  ctx.restore();
}

function drawMotifEmblem(
  ctx: CanvasRenderingContext2D,
  motif: TransmediaPosterArtifact['motif'],
  cx: number,
  cy: number,
  accent: string,
  scale = 1,
): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.strokeStyle = accent;
  ctx.fillStyle = accent;
  ctx.lineWidth = 2.6;

  if (motif === 'crown') {
    ctx.beginPath();
    ctx.moveTo(-40, 16);
    ctx.lineTo(-46, -16);
    ctx.lineTo(-18, 2);
    ctx.lineTo(0, -24);
    ctx.lineTo(18, 2);
    ctx.lineTo(46, -16);
    ctx.lineTo(40, 16);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 54, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif === 'swamp') {
    ctx.beginPath();
    ctx.arc(0, 0, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 13, 32, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -10, 14, 0, Math.PI * 2);
    ctx.stroke();
  } else if (motif === 'lantern') {
    ctx.strokeRect(-20, -24, 40, 48);
    ctx.beginPath();
    ctx.arc(0, 0, 13, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'scroll') {
    ctx.strokeRect(-30, -24, 60, 48);
    ctx.beginPath();
    ctx.arc(-30, -24, 7, 0, Math.PI * 2);
    ctx.arc(30, 24, 7, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Ornate mirror bursting into light
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 44, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 34, 0, 0, Math.PI * 2);
    ctx.globalAlpha = 0.24;
    ctx.fill();
  }
  ctx.restore();
}

function drawAtmosphericBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  artifact: TransmediaPosterArtifact,
): void {
  const { palette } = artifact;
  const graphicStyle = artifact.graphicStyle ?? 'ilustracion_cuento';

  // Rich directional base gradient
  const grad = ctx.createLinearGradient(0, 0, width * 0.3, height);
  grad.addColorStop(0, palette.bgTop);
  grad.addColorStop(0.55, palette.bgBottom);
  grad.addColorStop(1, '#0c0907');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  // Volumetric focal light aura
  const heroLightX = width / 2;
  const heroLightY = height * 0.28;
  const radial = ctx.createRadialGradient(
    heroLightX,
    heroLightY,
    24,
    heroLightX,
    heroLightY,
    Math.max(width, height) * 0.56,
  );
  radial.addColorStop(0, `${palette.accent}33`);
  radial.addColorStop(0.45, `${palette.badgeBg}24`);
  radial.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, width, height);

  // Graphic-style atmospheric layers
  ctx.save();
  ctx.fillStyle = palette.accent;
  ctx.strokeStyle = palette.accent;

  if (graphicStyle === 'grabado_satirico') {
    ctx.globalAlpha = 0.08;
    for (let y = 32; y < height - 32; y += 11) {
      ctx.fillRect(32, y, width - 64, 1);
    }
    ctx.globalAlpha = 0.14;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(width / 2, height * 0.27, 250, 0, Math.PI * 2);
    ctx.stroke();
  } else if (graphicStyle === 'editorial_critico') {
    ctx.globalAlpha = 0.12;
    ctx.fillRect(42, 118, width - 84, 3);
    ctx.fillRect(42, height - 108, width - 84, 3);
    ctx.globalAlpha = 0.06;
    for (let x = 120; x < width - 80; x += 160) {
      ctx.fillRect(x, 36, 1, height - 72);
    }
  } else if (graphicStyle === 'campana_juvenil') {
    ctx.globalAlpha = 0.11;
    ctx.beginPath();
    ctx.arc(width - 110, 170, 185, 0, Math.PI * 2);
    ctx.arc(110, height - 180, 210, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 0.18;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(width / 2, height * 0.28, 220, -Math.PI * 0.85, -Math.PI * 0.15);
    ctx.stroke();
  } else {
    // Ilustración de cuento: sunbeams + subtle magical dust motes + arch horizon
    ctx.globalAlpha = 0.07;
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(heroLightX, heroLightY);
      ctx.lineTo(heroLightX + Math.cos(a) * 950, heroLightY + Math.sin(a) * 950);
      ctx.lineTo(heroLightX + Math.cos(a + 0.1) * 950, heroLightY + Math.sin(a + 0.1) * 950);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 0.22;
    for (let i = 0; i < 24; i += 1) {
      const px = ((i * 197) % (width - 120)) + 60;
      const py = ((i * 263) % (height - 200)) + 70;
      const r = 1.6 + (i % 4) * 0.9;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Edge vignette for editorial framing
  const vignette = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.34,
    width / 2,
    height / 2,
    Math.max(width, height) * 0.78,
  );
  vignette.addColorStop(0, 'rgba(0,0,0,0)');
  vignette.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, width, height);

  // Double ornamental border
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = graphicStyle === 'editorial_critico' ? 4.5 : 3.5;
  ctx.strokeRect(20, 20, width - 40, height - 40);
  ctx.lineWidth = 1.25;
  ctx.strokeStyle = `${palette.accent}99`;
  ctx.strokeRect(30, 30, width - 60, height - 60);
}

function paintEditorialPosterCanvas(
  ctx: CanvasRenderingContext2D,
  artifact: TransmediaPosterArtifact,
): void {
  const isBanner = artifact.aspectMode === 'banner';
  const width = isBanner ? 1360 : 1080;
  const height = isBanner ? 850 : 1440;

  const { palette } = artifact;
  const typography = artifact.typography ?? 'classic_serif';
  const layoutStyle = artifact.layoutStyle ?? 'hero_top';
  const charPlacement = artifact.characterPlacement ?? 'center';
  const chars = artifact.characters.slice(0, 4);
  const badgeText = STEREOTYPE_BADGE_LABELS[artifact.stereotype];

  const displayFont =
    typography === 'bold_display'
      ? '"Impact", "Arial Black", sans-serif'
      : typography === 'editorial_clean'
        ? '"Plus Jakarta Sans", "Helvetica Neue", sans-serif'
        : '"Cinzel", Georgia, "Times New Roman", serif';
  const bodyFont =
    typography === 'classic_serif'
      ? '"Lora", Georgia, serif'
      : '"Plus Jakarta Sans", system-ui, sans-serif';

  drawAtmosphericBackdrop(ctx, width, height, artifact);

  const groupLabel = (artifact.groupId || 'Grupo1').trim().toUpperCase();
  const subtitleText = (artifact.subtitle || '').trim();
  const reflectionText = (artifact.reflectionMessage || '').trim();

  if (isBanner) {
    // LANDSCAPE EDITORIAL BANNER (1360 x 850 logical -> 2040 x 1275 px)
    // Left Column: Typographic Hierarchy & Deep Critical Message (750px wide)
    // Right Column: Visual Showcase Stage (480px wide)
    const leftX = 64;
    const leftW = 736;

    // Eyebrow Badge
    const topLabel = `${badgeText} · ${groupLabel}`;
    ctx.font = 'bold 13px "Plus Jakarta Sans", sans-serif';
    const pillW = Math.min(leftW, Math.max(360, ctx.measureText(topLabel).width + 38));
    ctx.fillStyle = palette.badgeBg;
    ctx.beginPath();
    ctx.roundRect(leftX, 54, pillW, 32, 16);
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#fff8e8';
    ctx.textAlign = 'left';
    ctx.fillText(topLabel, leftX + 18, 75);

    // Headline
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.6)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = palette.accent;
    ctx.font = `bold 44px ${displayFont}`;
    const headlineLines = wrapLines(ctx, artifact.headline.toUpperCase(), leftW, 2);
    let y = 136;
    for (const line of headlineLines) {
      ctx.fillText(line, leftX, y);
      y += 48;
    }
    ctx.restore();

    // Subtitle
    if (subtitleText) {
      ctx.fillStyle = palette.ink;
      ctx.font = `600 20px ${bodyFont}`;
      const subLines = wrapLines(ctx, subtitleText, leftW, 2);
      y += 2;
      for (const line of subLines) {
        ctx.fillText(line, leftX, y);
        y += 27;
      }
    }

    // Slogan Callout Ribbon
    y += 10;
    ctx.font = `bold 18px ${displayFont}`;
    const sloganLines = wrapLines(ctx, `"${artifact.slogan}"`, leftW - 28, 2);
    const sloganBoxH = Math.max(44, sloganLines.length * 24 + 18);
    ctx.fillStyle = `${palette.accent}24`;
    ctx.beginPath();
    ctx.roundRect(leftX, y, leftW, sloganBoxH, 10);
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = palette.accent;
    let sY = y + 27;
    for (const line of sloganLines) {
      ctx.fillText(line, leftX + 14, sY);
      sY += 24;
    }
    y += sloganBoxH + 14;

    // Deep Critical Message Card (80-140 words auto-fitted so zero words clip)
    const footerTop = height - 92;
    const availH = Math.max(190, footerTop - y - 16);
    let bodyFontSize = 16.5;
    let lineH = 24;
    let bodyLines: string[] = [];
    for (const candidateSize of [16.5, 15.5, 14.5, 13.5, 12.5]) {
      ctx.font = `${candidateSize}px ${bodyFont}`;
      const candidateLineH = Math.round(candidateSize * 1.46);
      const maxFitLines = Math.max(6, Math.floor((availH - 36) / candidateLineH));
      const wrapped = wrapLines(ctx, artifact.bodyMessage, leftW - 40, maxFitLines + 4);
      bodyFontSize = candidateSize;
      lineH = candidateLineH;
      bodyLines = wrapped.slice(0, maxFitLines);
      if (wrapped.length <= maxFitLines) break;
    }

    ctx.fillStyle = 'rgba(10, 8, 6, 0.76)';
    ctx.beginPath();
    ctx.roundRect(leftX, y, leftW, availH, 14);
    ctx.fill();
    ctx.strokeStyle = `${palette.accent}bb`;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = `${bodyFontSize}px ${bodyFont}`;
    let bY = y + 30;
    for (const line of bodyLines) {
      ctx.fillText(line, leftX + 20, bY);
      bY += lineH;
    }

    // Right Visual Showcase Panel
    const panelX = 834;
    const panelW = width - panelX - 58;
    const panelH = footerTop - 54 - 16;
    ctx.fillStyle = 'rgba(10, 8, 6, 0.56)';
    ctx.beginPath();
    ctx.roundRect(panelX, 54, panelW, panelH, 20);
    ctx.fill();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    drawMotifEmblem(ctx, artifact.motif, panelX + panelW / 2, 126, palette.accent, 0.85);

    const cols = chars.length === 1 ? 1 : 2;
    const spacingX = cols === 1 ? 0 : 196;
    const startX = panelX + panelW / 2 - ((cols - 1) * spacingX) / 2;
    chars.forEach((cid, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const cy = chars.length <= 2 ? 345 : 275 + row * 185;
      const radius = chars.length === 1 ? 88 : chars.length === 2 ? 68 : 54;
      drawCharacterVectorPortrait(
        ctx,
        cid,
        startX + col * spacingX,
        cy,
        radius,
        palette.accent,
        palette.ink,
      );
    });

    // Character quote inside right panel bottom
    if (artifact.characterQuote) {
      ctx.fillStyle = palette.accent;
      ctx.font = `italic 15.5px ${bodyFont}`;
      ctx.textAlign = 'center';
      const qLines = wrapLines(ctx, artifact.characterQuote, panelW - 44, 3);
      qLines.forEach((line, idx) => {
        ctx.fillText(line, panelX + panelW / 2, 54 + panelH - 68 + idx * 21);
      });
    }

    // Footer reflection bar
    ctx.fillStyle = 'rgba(10, 8, 6, 0.72)';
    ctx.beginPath();
    ctx.roundRect(54, height - 80, width - 108, 42, 10);
    ctx.fill();
    ctx.strokeStyle = `${palette.accent}88`;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = `bold 13.5px "Plus Jakarta Sans", sans-serif`;
    ctx.textAlign = 'center';
    const footerCopy = reflectionText
      ? `${reflectionText.slice(0, 102)} · UN REINO SIN ETIQUETAS`
      : `${groupLabel} · UN REINO SIN ETIQUETAS`;
    ctx.fillText(footerCopy, width / 2, height - 54);
    return;
  }

  // PORTRAIT EDITORIAL POSTER (1080 x 1440 logical -> 1620 x 2160 px crisp 3:4 print poster)
  const padX = 76;
  const contentW = width - padX * 2;

  // 1. Top Category Pill + Group Stamp
  const topLabel = `${badgeText} · ${groupLabel}`;
  ctx.font = 'bold 14px "Plus Jakarta Sans", sans-serif';
  const pillW = Math.min(contentW, Math.max(460, ctx.measureText(topLabel).width + 48));
  ctx.fillStyle = palette.badgeBg;
  ctx.beginPath();
  ctx.roundRect((width - pillW) / 2, 56, pillW, 36, 18);
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = '#fff8e8';
  ctx.textAlign = 'center';
  ctx.fillText(topLabel, width / 2, 79);

  // 2. Hero Headline + Amplifying Subtitle
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = palette.accent;
  ctx.font = `bold 50px ${displayFont}`;
  const headlineLines = wrapLines(ctx, artifact.headline.toUpperCase(), contentW, 2);
  let y = 148;
  for (const line of headlineLines) {
    ctx.fillText(line, width / 2, y);
    y += 56;
  }
  ctx.restore();

  if (subtitleText) {
    ctx.fillStyle = palette.ink;
    ctx.font = `500 22px ${bodyFont}`;
    const subLines = wrapLines(ctx, subtitleText, contentW - 40, 2);
    y += 6;
    for (const line of subLines) {
      ctx.fillText(line, width / 2, y);
      y += 30;
    }
  }

  // 3. Focal Visual Stage (Motif Crest + Autonomous Character Vector Portraits)
  const stageTop = Math.max(y + 18, 286);
  const stageH = layoutStyle === 'editorial_badge' ? 280 : 292;
  ctx.fillStyle = 'rgba(10, 8, 6, 0.42)';
  ctx.beginPath();
  ctx.roundRect(padX, stageTop, contentW, stageH, 22);
  ctx.fill();
  ctx.strokeStyle = `${palette.accent}99`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Flanking ornamental motif crests
  drawMotifEmblem(ctx, artifact.motif, padX + 74, stageTop + stageH / 2, palette.accent, 0.72);
  drawMotifEmblem(ctx, artifact.motif, width - padX - 74, stageTop + stageH / 2, palette.accent, 0.72);

  const radius =
    chars.length === 1 ? 82 : chars.length === 2 ? 70 : charPlacement === 'badge' ? 54 : 60;
  const spreadRange =
    charPlacement === 'spread' ? 580 : charPlacement === 'badge' ? 430 : 510;
  const spacing =
    chars.length <= 1 ? 0 : Math.min(190, spreadRange / Math.max(1, chars.length - 1));
  const startX = width / 2 - ((chars.length - 1) * spacing) / 2;
  const charY = stageTop + stageH * 0.46;

  chars.forEach((cid, idx) => {
    drawCharacterVectorPortrait(
      ctx,
      cid,
      startX + idx * spacing,
      charY,
      radius,
      palette.accent,
      palette.ink,
    );
  });

  // 4. Memorable Slogan Banner
  const sloganTop = stageTop + stageH + 22;
  ctx.font = `bold 23px ${displayFont}`;
  const sloganLines = wrapLines(ctx, `"${artifact.slogan}"`, contentW - 60, 2);
  const sloganH = Math.max(58, sloganLines.length * 30 + 24);
  ctx.fillStyle = `${palette.accent}24`;
  ctx.beginPath();
  ctx.roundRect(padX, sloganTop, contentW, sloganH, 14);
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.fillStyle = palette.accent;
  let sY = sloganTop + 36;
  for (const line of sloganLines) {
    ctx.fillText(line, width / 2, sY);
    sY += 30;
  }

  // 5. Deep Critical Essay Card (80-140 words dynamically measured so ZERO text ever overflows)
  const cardTop = sloganTop + sloganH + 20;
  const footerH = 88;
  const footerTop = height - 48 - footerH;
  const quoteSpace = artifact.characterQuote ? 54 : 12;
  const cardH = Math.max(250, footerTop - cardTop - quoteSpace - 14);

  let bodyFontSize = 20;
  let bodyLineH = 30;
  let bodyLines: string[] = [];
  for (const candidateSize of [20, 18.5, 17.5, 16.5, 15.5]) {
    ctx.font = `${candidateSize}px ${bodyFont}`;
    const candidateLineH = Math.round(candidateSize * 1.48);
    const maxFitLines = Math.max(8, Math.floor((cardH - 54) / candidateLineH));
    const wrapped = wrapLines(ctx, artifact.bodyMessage, contentW - 84, maxFitLines + 4);
    bodyFontSize = candidateSize;
    bodyLineH = candidateLineH;
    bodyLines = wrapped.slice(0, maxFitLines);
    if (wrapped.length <= maxFitLines) break;
  }

  ctx.fillStyle =
    layoutStyle === 'editorial_badge' ? 'rgba(10, 8, 6, 0.84)' : 'rgba(10, 8, 6, 0.74)';
  ctx.beginPath();
  ctx.roundRect(padX, cardTop, contentW, cardH, 18);
  ctx.fill();
  ctx.strokeStyle = `${palette.accent}cc`;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Subtle decorative top rule inside reading card
  ctx.fillStyle = palette.accent;
  ctx.fillRect(width / 2 - 48, cardTop + 18, 96, 3);

  ctx.fillStyle = palette.ink;
  ctx.font = `${bodyFontSize}px ${bodyFont}`;
  ctx.textAlign = 'center';
  const textBlockH = bodyLines.length * bodyLineH;
  let bY = cardTop + 34 + Math.max(12, (cardH - 54 - textBlockH) / 2);
  for (const line of bodyLines) {
    ctx.fillText(line, width / 2, bY);
    bY += bodyLineH;
  }

  // 6. Character Quote
  if (artifact.characterQuote) {
    ctx.fillStyle = palette.accent;
    ctx.font = `italic 17.5px ${bodyFont}`;
    const qLines = wrapLines(ctx, artifact.characterQuote, contentW - 36, 2);
    let qY = cardTop + cardH + 28;
    for (const line of qLines) {
      ctx.fillText(line, width / 2, qY);
      qY += 23;
    }
  }

  // 7. Call to Reflection / Action Footer Bar
  ctx.fillStyle = palette.badgeBg;
  ctx.beginPath();
  ctx.roundRect(padX, footerTop, contentW, footerH, 14);
  ctx.fill();
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = '#fff8e8';
  ctx.font = `bold 16.5px "Plus Jakarta Sans", sans-serif`;
  const refCopy = reflectionText || 'Cuestiona los estereotipos y construye un reino sin etiquetas.';
  const refLines = wrapLines(ctx, refCopy, contentW - 48, 2);
  let rY = footerTop + (refLines.length === 1 ? 41 : 31);
  for (const line of refLines) {
    ctx.fillText(line, width / 2, rY);
    rY += 22;
  }

  ctx.fillStyle = palette.accent;
  ctx.font = `bold 11.5px "Plus Jakarta Sans", sans-serif`;
  ctx.fillText(`${groupLabel} · UN REINO SIN ETIQUETAS`, width / 2, footerTop + footerH - 12);
}

function createScaledPosterCanvas(isBanner: boolean): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D | null;
} {
  const scaleFactor = 1.5; // 1620 x 2160 crisp editorial poster OR 2040 x 1275 landscape banner
  const canvas = document.createElement('canvas');
  canvas.width = (isBanner ? 1360 : 1080) * scaleFactor;
  canvas.height = (isBanner ? 850 : 1440) * scaleFactor;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.scale(scaleFactor, scaleFactor);
  }
  return { canvas, ctx };
}

export function renderPosterToPngDataUrl(artifact: TransmediaPosterArtifact): string {
  if (typeof document === 'undefined') return '';
  const isBanner = artifact.aspectMode === 'banner';
  const { canvas, ctx } = createScaledPosterCanvas(isBanner);
  if (!ctx) return '';

  paintEditorialPosterCanvas(ctx, artifact);
  return canvas.toDataURL('image/png');
}

export async function renderBannerToPngDataUrl(
  artifact: TransmediaPosterArtifact,
): Promise<string> {
  return renderPosterToPngDataUrl(artifact);
}
