import {
  AspectRatioMode,
  SubtitleCue,
  SubtitleLanguageMode,
  TributeChapter,
} from "../film/tributeData";
import { calculateKenBurnsCropRect, getActiveCue } from "../film/timelineMath";

interface DustParticle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

const PARTICLES: DustParticle[] = Array.from({ length: 68 }, (_, i) => {
  const s1 = Math.sin(i * 12.9898) * 43758.5453;
  const s2 = Math.sin(i * 78.233) * 43758.5453;
  const s3 = Math.sin(i * 39.425) * 43758.5453;
  const rand = (n: number) => n - Math.floor(n);
  return {
    x: rand(s1),
    y: rand(s2),
    r: 0.7 + rand(s3) * 2.1,
    vx: (rand(s2) - 0.5) * 0.008,
    vy: -0.004 - rand(s1) * 0.012,
    alpha: 0.25 + rand(s3) * 0.55,
    phase: rand(s1) * Math.PI * 2,
  };
});

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  chapter: TributeChapter;
  prevChapter?: TributeChapter | null;
  localTimeSec: number;
  chapterProgress: number;
  aspectMode: AspectRatioMode;
  subtitleMode: SubtitleLanguageMode;
  images: Map<string, HTMLImageElement>;
  shortsTitle?: string;
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawSacredGeometryStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  rotation: number,
  alpha: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(rotation);
  ctx.strokeStyle = `rgba(212, 175, 55, ${alpha})`;
  ctx.lineWidth = Math.max(1, radius * 0.01);

  for (let sq = 0; sq < 2; sq++) {
    ctx.save();
    ctx.rotate((sq * Math.PI) / 4);
    const side = radius * 1.25;
    ctx.strokeRect(-side / 2, -side / 2, side, side);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.94, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.62, 0, Math.PI * 2);
  ctx.strokeStyle = `rgba(212, 175, 55, ${alpha * 0.6})`;
  ctx.stroke();
  ctx.restore();
}

function drawProceduralConstellation(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#05070D");
  sky.addColorStop(0.55, "#0B1120");
  sky.addColorStop(1, "#16110D");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Starfield
  for (let i = 0; i < 120; i++) {
    const sx = ((Math.sin(i * 91.7) * 43758.5) % 1 + 1) % 1;
    const sy = ((Math.sin(i * 47.3) * 23421.6) % 1 + 1) % 1;
    const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.9 + i));
    ctx.fillStyle = `rgba(244, 241, 234, ${twinkle * 0.7})`;
    ctx.beginPath();
    ctx.arc(sx * w, sy * h * 0.78, (i % 3 === 0 ? 1.8 : 1.0) * (w / 1280), 0, Math.PI * 2);
    ctx.fill();
  }

  // Radiant central revelation halo & sacred geometry (strictly aniconic)
  const cx = w * 0.5;
  const cy = h * 0.4;
  const maxR = Math.min(w, h) * 0.34;
  const glow = ctx.createRadialGradient(cx, cy, maxR * 0.04, cx, cy, maxR * 1.4);
  glow.addColorStop(0, "rgba(245, 214, 130, 0.42)");
  glow.addColorStop(0.4, "rgba(212, 175, 55, 0.14)");
  glow.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  drawSacredGeometryStar(ctx, cx, cy, maxR * 0.72, t * 0.03, 0.35);
  drawSacredGeometryStar(ctx, cx, cy, maxR * 0.48, -t * 0.045, 0.48);

  // Slender crescent moon
  ctx.save();
  ctx.translate(w * 0.74, h * 0.22);
  const mr = Math.min(w, h) * 0.042;
  ctx.fillStyle = "rgba(248, 232, 186, 0.9)";
  ctx.beginPath();
  ctx.arc(0, 0, mr, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#080C18";
  ctx.beginPath();
  ctx.arc(mr * 0.38, -mr * 0.16, mr * 0.88, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Mountain & sanctuary silhouette along bottom
  ctx.fillStyle = "#070709";
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * 0.76);
  ctx.quadraticCurveTo(w * 0.22, h * 0.66, w * 0.46, h * 0.75);
  ctx.quadraticCurveTo(w * 0.72, h * 0.82, w, h * 0.71);
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();
}

function drawProceduralZulfiqar(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.04, w * 0.5, h * 0.5, w * 0.78);
  bg.addColorStop(0, "#1A1B24");
  bg.addColorStop(0.45, "#0D0E14");
  bg.addColorStop(1, "#050507");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w * 0.5;
  const cy = h * 0.44;
  const scale = Math.min(w, h) / 900;

  // Atmospheric silver-gold aura behind blade
  const aura = ctx.createRadialGradient(cx, cy, 10, cx, cy, 340 * scale);
  aura.addColorStop(0, "rgba(229, 193, 88, 0.26)");
  aura.addColorStop(0.45, "rgba(148, 163, 184, 0.12)");
  aura.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // Subtle geometric stone archway framing
  ctx.save();
  ctx.strokeStyle = "rgba(212, 175, 55, 0.16)";
  ctx.lineWidth = 2 * scale;
  ctx.beginPath();
  ctx.arc(cx, cy - 30 * scale, 240 * scale, Math.PI, 0);
  ctx.lineTo(cx + 240 * scale, h * 0.88);
  ctx.moveTo(cx - 240 * scale, cy - 30 * scale);
  ctx.lineTo(cx - 240 * scale, h * 0.88);
  ctx.stroke();
  ctx.restore();

  // Symbolic bifurcated Zulfiqar silhouette (double-tipped Damascus steel)
  ctx.save();
  ctx.translate(cx, cy + Math.sin(t * 0.7) * 4 * scale);

  // Hilt & crossguard
  ctx.fillStyle = "#C6A248";
  ctx.beginPath();
  ctx.ellipse(0, -165 * scale, 14 * scale, 16 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(-5 * scale, -155 * scale, 10 * scale, 56 * scale);

  // Curved brass crossguard
  ctx.beginPath();
  ctx.moveTo(-64 * scale, -95 * scale);
  ctx.quadraticCurveTo(0, -108 * scale, 64 * scale, -95 * scale);
  ctx.quadraticCurveTo(0, -88 * scale, -64 * scale, -95 * scale);
  ctx.fill();

  // Twin-tipped blade body
  const bladeGrad = ctx.createLinearGradient(-18 * scale, -90 * scale, 18 * scale, 180 * scale);
  bladeGrad.addColorStop(0, "#E5E7EB");
  bladeGrad.addColorStop(0.5, "#9CA3AF");
  bladeGrad.addColorStop(1, "#D4AF37");
  ctx.fillStyle = bladeGrad;

  ctx.beginPath();
  ctx.moveTo(-12 * scale, -92 * scale);
  ctx.lineTo(12 * scale, -92 * scale);
  ctx.lineTo(17 * scale, 130 * scale);
  // Right bifurcated tip
  ctx.lineTo(24 * scale, 195 * scale);
  ctx.lineTo(4 * scale, 152 * scale);
  // Central cleft
  ctx.lineTo(0, 128 * scale);
  // Left bifurcated tip
  ctx.lineTo(-4 * scale, 152 * scale);
  ctx.lineTo(-24 * scale, 195 * scale);
  ctx.lineTo(-17 * scale, 130 * scale);
  ctx.closePath();
  ctx.fill();

  // Fuller light highlight
  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 1.6 * scale;
  ctx.beginPath();
  ctx.moveTo(0, -82 * scale);
  ctx.lineTo(0, 118 * scale);
  ctx.stroke();

  ctx.restore();

  // Basalt stone pedestal & warm embers
  const rockGrad = ctx.createLinearGradient(0, h * 0.72, 0, h);
  rockGrad.addColorStop(0, "#141418");
  rockGrad.addColorStop(1, "#060608");
  ctx.fillStyle = rockGrad;
  ctx.fillRect(0, h * 0.74, w, h * 0.26);
}

function drawProceduralKufaLanterns(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, "#08070B");
  sky.addColorStop(0.6, "#130F0C");
  sky.addColorStop(1, "#090706");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Rhythmic Kufa mud-brick pointed archways
  const archCount = 5;
  const archW = w / archCount;
  for (let i = 0; i < archCount; i++) {
    const x0 = i * archW;
    const cx = x0 + archW * 0.5;
    const archTop = h * 0.24;
    const archBase = h * 0.78;

    ctx.fillStyle = i % 2 === 0 ? "#110E0B" : "#15110E";
    ctx.fillRect(x0, 0, archW + 1, h * 0.8);

    // Warm interior glow inside each archway
    const flicker = 0.85 + 0.15 * Math.sin(t * 2.4 + i * 1.7);
    const lanternGlow = ctx.createRadialGradient(
      cx,
      h * 0.52,
      w * 0.01,
      cx,
      h * 0.52,
      archW * 0.65
    );
    lanternGlow.addColorStop(0, `rgba(246, 189, 96, ${0.42 * flicker})`);
    lanternGlow.addColorStop(0.45, `rgba(212, 134, 48, ${0.14 * flicker})`);
    lanternGlow.addColorStop(1, "rgba(0, 0, 0, 0)");

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x0 + archW * 0.14, archBase);
    ctx.lineTo(x0 + archW * 0.14, archTop + archW * 0.25);
    ctx.quadraticCurveTo(cx, archTop - archW * 0.06, x0 + archW * 0.86, archTop + archW * 0.25);
    ctx.lineTo(x0 + archW * 0.86, archBase);
    ctx.closePath();
    ctx.clip();

    ctx.fillStyle = "#080708";
    ctx.fillRect(x0, 0, archW, h);
    ctx.fillStyle = lanternGlow;
    ctx.fillRect(x0, 0, archW, h);

    // Hanging brass lantern silhouette + flame
    ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
    ctx.lineWidth = Math.max(1, w / 900);
    ctx.beginPath();
    ctx.moveTo(cx, archTop);
    ctx.lineTo(cx, h * 0.47);
    ctx.stroke();

    const lr = Math.max(5, w * 0.008);
    ctx.fillStyle = `rgba(255, 214, 130, ${0.9 * flicker})`;
    ctx.beginPath();
    ctx.ellipse(cx, h * 0.50, lr, lr * 1.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Flagstone alley reflection floor
  const floor = ctx.createLinearGradient(0, h * 0.76, 0, h);
  floor.addColorStop(0, "#120F0C");
  floor.addColorStop(1, "#050506");
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.76, w, h * 0.24);
}

function drawVolumetricGodRays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  angleDeg: number,
  tint: string,
  t: number
) {
  ctx.save();
  const rad = (angleDeg * Math.PI) / 180;
  ctx.translate(w * 0.5, -h * 0.1);
  ctx.rotate(rad - Math.PI / 4 + Math.sin(t * 0.22) * 0.04);

  for (let i = -2; i <= 2; i++) {
    const x = i * w * 0.22 + Math.sin(t * 0.35 + i) * w * 0.025;
    const beamW = w * (0.09 + (i % 2 === 0 ? 0.05 : 0.02));
    const grad = ctx.createLinearGradient(x, 0, x, h * 1.45);
    grad.addColorStop(0, tint);
    grad.addColorStop(0.55, tint.replace(/[\d.]+\)$/, "0.06)"));
    grad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x - beamW * 0.35, 0);
    ctx.lineTo(x + beamW * 0.35, 0);
    ctx.lineTo(x + beamW * 1.35, h * 1.45);
    ctx.lineTo(x - beamW * 1.35, h * 1.45);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawAnimatedDesertAtmosphere(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  ctx.save();
  // Animated desert wind-blown sand ribbons gliding horizontally over the dunes
  for (let i = 0; i < 6; i++) {
    const bandY = h * (0.56 + i * 0.065);
    const drift = ((t * (0.045 + i * 0.012) + i * 0.21) % 1.4) - 0.2;
    const xStart = drift * w;
    const bandW = w * (0.48 + (i % 2) * 0.18);
    const wave = Math.sin(t * 1.1 + i * 1.4) * h * 0.012;

    const grad = ctx.createLinearGradient(xStart - bandW * 0.5, bandY, xStart + bandW * 0.5, bandY);
    grad.addColorStop(0, "rgba(232, 184, 108, 0)");
    grad.addColorStop(0.5, `rgba(232, 184, 108, ${0.065 + (i % 3) * 0.02})`);
    grad.addColorStop(1, "rgba(232, 184, 108, 0)");

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(xStart - bandW * 0.5, bandY + wave);
    ctx.quadraticCurveTo(xStart, bandY - h * 0.025 + wave, xStart + bandW * 0.5, bandY + wave);
    ctx.quadraticCurveTo(xStart, bandY + h * 0.03 + wave, xStart - bandW * 0.5, bandY + wave);
    ctx.closePath();
    ctx.fill();
  }

  // Horizon heat/twilight shimmer
  const shimmer = ctx.createLinearGradient(0, h * 0.42, 0, h * 0.72);
  shimmer.addColorStop(0, "rgba(244, 196, 112, 0)");
  shimmer.addColorStop(0.5, `rgba(244, 196, 112, ${0.04 + 0.025 * Math.sin(t * 1.4)})`);
  shimmer.addColorStop(1, "rgba(244, 196, 112, 0)");
  ctx.fillStyle = shimmer;
  ctx.fillRect(0, h * 0.42, w, h * 0.3);
  ctx.restore();
}

function drawAnimatedZulfiqarAura(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number
) {
  ctx.save();
  // Diagonal metallic gleam sweeping along the curved Damascus blade
  const sweepCycle = (t * 0.28) % 1;
  const sweepY = h * (0.15 + sweepCycle * 0.7);
  const gleam = ctx.createLinearGradient(w * 0.35, sweepY - h * 0.08, w * 0.65, sweepY + h * 0.08);
  gleam.addColorStop(0, "rgba(255, 244, 210, 0)");
  gleam.addColorStop(0.5, "rgba(255, 244, 210, 0.14)");
  gleam.addColorStop(1, "rgba(255, 244, 210, 0)");
  ctx.fillStyle = gleam;
  ctx.fillRect(w * 0.3, sweepY - h * 0.08, w * 0.4, h * 0.16);

  // Rising golden embers
  const scale = w / 1280;
  for (let i = 0; i < 24; i++) {
    const seed = i * 31.7;
    const ex = w * (0.38 + (((Math.sin(seed) * 43758.5) % 1 + 1) % 1) * 0.24) + Math.sin(t * 1.8 + i) * 14 * scale;
    const ey = h * (1 - ((t * (0.09 + (i % 4) * 0.025) + i * 0.13) % 0.82));
    const alpha = 0.35 + 0.55 * Math.abs(Math.sin(t * 2.5 + i));
    ctx.fillStyle = `rgba(255, 206, 112, ${alpha})`;
    ctx.beginPath();
    ctx.arc(ex, ey, (1.2 + (i % 3) * 0.7) * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawDustParticles(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  t: number,
  desertDrift = false
) {
  ctx.save();
  const scale = w / 1280;
  for (const p of PARTICLES) {
    const vx = desertDrift ? Math.abs(p.vx) * 4.5 + 0.018 : p.vx;
    const vy = desertDrift ? p.vy * 0.35 : p.vy;
    const px = (((p.x + vx * t) % 1) + 1) % 1;
    const py = (((p.y + vy * t) % 1) + 1) % 1;
    const pulse = 0.45 + 0.55 * Math.sin(t * 1.2 + p.phase);
    ctx.fillStyle = desertDrift
      ? `rgba(246, 205, 132, ${p.alpha * pulse * 0.85})`
      : `rgba(244, 214, 140, ${p.alpha * pulse})`;
    ctx.beginPath();
    ctx.arc(px * w, py * h, p.r * scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawSubtitlesAndOverlays(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  chapter: TributeChapter,
  localTimeSec: number,
  aspectMode: AspectRatioMode,
  subtitleMode: SubtitleLanguageMode,
  cue: SubtitleCue | null,
  shortsTitle?: string
) {
  const isVertical = aspectMode === "9:16";
  const unit = isVertical ? w : h;

  // Measured contrast scrim top & bottom
  const topScrim = ctx.createLinearGradient(0, 0, 0, h * 0.28);
  topScrim.addColorStop(0, "rgba(5, 5, 7, 0.78)");
  topScrim.addColorStop(1, "rgba(5, 5, 7, 0)");
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, w, h * 0.28);

  const botScrim = ctx.createLinearGradient(0, h * 0.56, 0, h);
  botScrim.addColorStop(0, "rgba(5, 5, 7, 0)");
  botScrim.addColorStop(0.5, "rgba(5, 5, 7, 0.68)");
  botScrim.addColorStop(1, "rgba(5, 5, 7, 0.92)");
  ctx.fillStyle = botScrim;
  ctx.fillRect(0, h * 0.56, w, h * 0.44);

  // Subtle vignette
  const vig = ctx.createRadialGradient(w * 0.5, h * 0.5, unit * 0.35, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.48)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, w, h);

  // Chapter milestone header (quiet editorial typography at top)
  const padX = isVertical ? w * 0.08 : w * 0.055;
  const padY = isVertical ? h * 0.085 : h * 0.075;
  const headerFade =
    localTimeSec > chapter.durationSec - 1.0
      ? Math.max(0.2, (chapter.durationSec - localTimeSec) / 1.0)
      : 1;

  ctx.save();
  ctx.globalAlpha = headerFade;
  ctx.textBaseline = "top";
  ctx.textAlign = isVertical ? "center" : "left";
  const anchorX = isVertical ? w * 0.5 : padX;

  ctx.fillStyle = "rgba(212, 175, 55, 0.92)";
  ctx.font = `500 ${Math.round(unit * (isVertical ? 0.023 : 0.019))}px "Plus Jakarta Sans", sans-serif`;
  const kickerText = isVertical
    ? `CHAPTER ${String(chapter.index).padStart(2, "0")}  ·  ${chapter.milestoneDate}`
    : `CHAPTER ${String(chapter.index).padStart(2, "0")}  ·  ${chapter.milestoneDate}  ·  ${chapter.milestoneLocation}`;
  ctx.fillText(kickerText, anchorX, padY, isVertical ? w * 0.86 : w * 0.88);

  ctx.fillStyle = "rgba(244, 241, 234, 0.96)";
  ctx.font = `600 ${Math.round(unit * (isVertical ? 0.044 : 0.036))}px "Cormorant Garamond", Georgia, serif`;
  ctx.fillText(
    shortsTitle ?? chapter.titleEn,
    anchorX,
    padY + unit * 0.034,
    isVertical ? w * 0.86 : w * 0.88
  );
  ctx.restore();

  // Subtitles (English + Urdu)
  if (subtitleMode === "off" || !cue) return;

  const fadeIn =
    cue.startSec === 0
      ? 1
      : Math.min(1, Math.max(0, (localTimeSec - cue.startSec) / 0.4));
  const fadeOut = Math.min(1, Math.max(0, (cue.endSec - localTimeSec) / 0.4));
  const alpha = Math.min(fadeIn, fadeOut);

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";

  const maxSubWidth = isVertical ? w * 0.84 : w * 0.74;
  const enSize = Math.round(unit * (isVertical ? 0.036 : 0.031));
  const urSize = Math.round(unit * (isVertical ? 0.036 : 0.031));

  const showEn = subtitleMode === "bilingual" || subtitleMode === "en";
  const showUr = subtitleMode === "bilingual" || subtitleMode === "ur";

  let cursorY = h - (isVertical ? h * 0.12 : h * 0.075);

  if (showUr) {
    ctx.save();
    ctx.direction = "rtl";
    ctx.font = `400 ${urSize}px "Noto Nastaliq Urdu", "Amiri", Georgia, serif`;
    ctx.fillStyle =
      cue.speakerType === "verse" ? "#F3D98B" : "rgba(244, 241, 234, 0.97)";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 12;
    const urLines = wrapTextLines(ctx, cue.ur, maxSubWidth);
    const urLineHeight = urSize * 1.95;
    for (let i = urLines.length - 1; i >= 0; i--) {
      ctx.fillText(urLines[i], w * 0.5, cursorY);
      cursorY -= urLineHeight;
    }
    ctx.restore();
    cursorY -= unit * 0.012;
  }

  if (showEn) {
    ctx.save();
    ctx.direction = "ltr";
    const isPoetic = cue.speakerType === "verse" || cue.speakerType === "quote";
    ctx.font = `${isPoetic ? "italic 500" : "500"} ${enSize}px ${
      isPoetic
        ? '"Cormorant Garamond", Georgia, serif'
        : '"Plus Jakarta Sans", system-ui, sans-serif'
    }`;
    ctx.fillStyle =
      cue.speakerType === "verse"
        ? "rgba(246, 224, 158, 0.98)"
        : "rgba(255, 255, 255, 0.96)";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 10;
    const enLines = wrapTextLines(ctx, cue.en, maxSubWidth);
    const enLineHeight = enSize * 1.36;
    for (let i = enLines.length - 1; i >= 0; i--) {
      ctx.fillText(enLines[i], w * 0.5, cursorY);
      cursorY -= enLineHeight;
    }
    ctx.restore();
  }

  // Subtle ornament hairline above verse subtitles
  if (cue.speakerType === "verse") {
    ctx.strokeStyle = "rgba(212, 175, 55, 0.55)";
    ctx.lineWidth = Math.max(1, unit * 0.002);
    const lineW = w * (isVertical ? 0.24 : 0.14);
    ctx.beginPath();
    ctx.moveTo(w * 0.5 - lineW * 0.5, cursorY - unit * 0.012);
    ctx.lineTo(w * 0.5 + lineW * 0.5, cursorY - unit * 0.012);
    ctx.stroke();
  }

  ctx.restore();
}

function drawChapterVisualLayer(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  chapter: TributeChapter,
  localTimeSec: number,
  chapterProgress: number,
  images: Map<string, HTMLImageElement>
) {
  if (chapter.visualKind === "image" && chapter.imageSrc) {
    const img = images.get(chapter.imageSrc);
    if (img && img.complete && img.naturalWidth > 0) {
      const crop = calculateKenBurnsCropRect(
        img.naturalWidth,
        img.naturalHeight,
        width,
        height,
        chapter.focalX,
        chapter.kenBurns,
        chapterProgress
      );
      ctx.drawImage(
        img,
        crop.sx,
        crop.sy,
        crop.sw,
        crop.sh,
        0,
        0,
        width,
        height
      );
      return;
    }
  }
  if (chapter.visualKind === "procedural-zulfiqar") {
    drawProceduralZulfiqar(ctx, width, height, localTimeSec);
  } else if (chapter.visualKind === "procedural-kufa-lanterns") {
    drawProceduralKufaLanterns(ctx, width, height, localTimeSec);
  } else {
    drawProceduralConstellation(ctx, width, height, localTimeSec);
  }
}

export function renderCinematicFrame(params: RenderFrameParams) {
  const {
    ctx,
    width,
    height,
    chapter,
    prevChapter,
    localTimeSec,
    chapterProgress,
    aspectMode,
    subtitleMode,
    images,
    shortsTitle,
  } = params;

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#060608";
  ctx.fillRect(0, 0, width, height);

  // 1. Visual Layer with seamless 0.85s cross-dissolve from previous chapter
  const crossfadeDur = 0.85;
  if (prevChapter && localTimeSec < crossfadeDur) {
    drawChapterVisualLayer(
      ctx,
      width,
      height,
      prevChapter,
      prevChapter.durationSec,
      1.0,
      images
    );
    const alpha = Math.max(0, Math.min(1, localTimeSec / crossfadeDur));
    const smoothAlpha = alpha * alpha * (3 - 2 * alpha);
    ctx.save();
    ctx.globalAlpha = smoothAlpha;
    drawChapterVisualLayer(
      ctx,
      width,
      height,
      chapter,
      localTimeSec,
      chapterProgress,
      images
    );
    ctx.restore();
  } else {
    drawChapterVisualLayer(
      ctx,
      width,
      height,
      chapter,
      localTimeSec,
      chapterProgress,
      images
    );
  }

  // 2. Scene-specific animated atmospheric effects (desert wind sand / Zulfiqar ember sheen)
  if (chapter.desertFx) {
    drawAnimatedDesertAtmosphere(ctx, width, height, localTimeSec);
  }
  if (chapter.zulfiqarFx) {
    drawAnimatedZulfiqarAura(ctx, width, height, localTimeSec);
  }

  // 3. Volumetric God-Rays & Floating Dust Motes
  drawVolumetricGodRays(
    ctx,
    width,
    height,
    chapter.lightAngleDeg,
    chapter.accentTint,
    localTimeSec
  );
  drawDustParticles(ctx, width, height, localTimeSec, Boolean(chapter.desertFx));

  // 4. Active Subtitle Cue & Measured Scrim
  const activeCue = getActiveCue(chapter.cues, localTimeSec);
  drawSubtitlesAndOverlays(
    ctx,
    width,
    height,
    chapter,
    localTimeSec,
    aspectMode,
    subtitleMode,
    activeCue,
    shortsTitle
  );
}
