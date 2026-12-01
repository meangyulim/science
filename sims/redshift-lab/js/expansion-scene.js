import { photonAt } from './cosmology.js';
import { wavelengthColor } from './animation.js';

export const EMITTED_NM = 400;
const GRID_ACCENT = '#85dff2';
const LABEL_FONT = '650 13px "Noto Sans CJK KR", "Apple SD Gothic Neo", "Malgun Gothic", system-ui, sans-serif';

export function expansionMoment(samples, progress) {
  const emission = samples.at(-1);
  const lookback = emission.lookbackGyr * (1 - progress);
  const photon = photonAt(samples, lookback, EMITTED_NM);
  const stretch = photon.wavelength / EMITTED_NM;
  const flight = 1 - photon.properMpc / (emission.properMpc * stretch);

  return {
    wavelength: photon.wavelength,
    stretch,
    lookback,
    flight: Math.max(0, Math.min(1, flight)),
  };
}

export function waveGeometry(width, height, maxStretch, { stretch, flight }, endStretch = maxStretch) {
  const margin = Math.min(82, Math.max(36, width * 0.075));
  const available = width - 2 * margin;
  const period = available * stretch / (6.8 * maxStretch);
  const distance = available * stretch / endStretch;
  const sourceX = (width - distance) / 2;
  const earthX = sourceX + distance;
  const front = sourceX + flight * distance;

  return {
    sourceX,
    earthX,
    front,
    tail: Math.max(sourceX, front - 2.8 * period),
    waveY: height * 0.56,
    period,
    amplitude: Math.min(25, Math.max(11, width * 0.025)),
    gridStep: width * 0.058 * stretch,
    gridRise: Math.min(31, Math.max(16, height * 0.086)) * stretch,
    bodyRadius: Math.min(25, Math.max(14, width * 0.027)),
  };
}

function line(ctx, x1, y1, x2, y2) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function dot(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.fill();
}

function sceneLabel(ctx, width, text, x, y, color, align = 'top') {
  ctx.save();
  ctx.font = LABEL_FONT;
  ctx.textAlign = 'center';
  ctx.textBaseline = align;
  ctx.fillStyle = color;
  const inset = ctx.measureText(text).width / 2 + 7;
  ctx.fillText(text, Math.max(inset, Math.min(width - inset, x)), y);
  ctx.restore();
}

function drawRuler(ctx, left, right, y, color) {
  ctx.save();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = color;
  line(ctx, left, y, right, y);
  line(ctx, left, y - 4, left, y + 4);
  line(ctx, right, y - 4, right, y + 4);
  ctx.restore();
}

function drawGrid(ctx, width, height, { gridStep, gridRise, waveY }) {
  const center = width / 2;
  const left = center - gridStep / 2;
  const right = center + gridStep / 2;
  const gridFade = ctx.createLinearGradient(0, 0, width, 0);
  gridFade.addColorStop(0, '#6f97b92a');
  gridFade.addColorStop(0.5, '#6f97b956');
  gridFade.addColorStop(1, '#6f97b92a');
  ctx.lineWidth = 1;
  ctx.strokeStyle = gridFade;

  for (let y = waveY % gridRise; y < height; y += gridRise) {
    line(ctx, 0, y, width, y);
  }

  const verticalFade = ctx.createLinearGradient(0, 0, 0, height);
  verticalFade.addColorStop(0, '#5c87a419');
  verticalFade.addColorStop(0.33, '#5c87a469');
  verticalFade.addColorStop(0.69, '#5c87a469');
  verticalFade.addColorStop(1, '#5c87a41a');
  ctx.strokeStyle = verticalFade;
  for (let x = left % gridStep; x < width; x += gridStep) {
    if (x >= 0) line(ctx, x, 0, x, height);
  }

  ctx.fillStyle = '#b9dbf677';
  for (const [column, row] of [[-5, -3], [-3, 2], [-2, -2], [2, 2], [3, -3], [5, 1]]) {
    const x = left + column * gridStep;
    const y = waveY + row * gridRise;
    if (x > 8 && x < width - 8 && y > 9 && y < height - 12) dot(ctx, x, y, 1.6);
  }

  const rulerY = 40;
  ctx.strokeStyle = '#85dff264';
  line(ctx, left, rulerY, left, rulerY + 12);
  line(ctx, right, rulerY, right, rulerY + 12);
  drawRuler(ctx, left, right, rulerY, GRID_ACCENT);
  sceneLabel(ctx, width, '공간 눈금 한 칸', center, rulerY - 8, GRID_ACCENT, 'bottom');
}

function radialGlow(ctx, x, y, radius, color, opacity) {
  ctx.save();
  ctx.globalAlpha = opacity;
  const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius);
  gradient.addColorStop(0, color);
  gradient.addColorStop(1, 'transparent');
  ctx.fillStyle = gradient;
  dot(ctx, x, y, radius);
  ctx.restore();
}

function drawBody(ctx, x, y, radius, image, cropRatio, kind, emphasis) {
  const source = kind === 'source';
  const accent = source ? '#e3aaf8' : '#82d6ff';
  radialGlow(ctx, x, y, radius * (1.85 + emphasis * 0.75), accent, 0.57 + emphasis * 0.38);

  ctx.save();
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, 2 * Math.PI);
  ctx.clip();
  const ground = ctx.createRadialGradient(x - radius * .28, y - radius * .32, 1, x, y, radius * 1.07);
  ground.addColorStop(0, source ? '#fbe8ff' : '#a1e9f8');
  ground.addColorStop(0.47, source ? '#aa59d7' : '#3385b9');
  ground.addColorStop(1, source ? '#33244d' : '#19375a');
  ctx.fillStyle = ground;
  ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);

  if (image) {
    const crop = Math.min(image.width, image.height) * cropRatio;
    ctx.drawImage(image, (image.width - crop) / 2, (image.height - crop) / 2, crop, crop,
      x - radius, y - radius, 2 * radius, 2 * radius);
  }
  ctx.restore();

  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x, y, radius + 0.5, 0, 2 * Math.PI);
  ctx.stroke();
}

function drawWavePacket(ctx, start, front, waveY, period, amplitude, color, ghost = false) {
  if (front <= start) return;

  const naturalTail = front - 2.8 * period;
  const stroke = ctx.createLinearGradient(naturalTail, 0, front, 0);
  stroke.addColorStop(0, 'transparent');
  stroke.addColorStop(.36, color);
  stroke.addColorStop(1, color);

  ctx.save();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = ghost ? 1.65 : 2.6;
  ctx.lineCap = 'round';
  if (!ghost) {
    ctx.shadowBlur = 13;
    ctx.shadowColor = color;
  }
  ctx.beginPath();
  const offsetY = (x) => {
    const cycles = (front - x) / period;
    const taper = Math.min(1, (2.8 - cycles) / 0.48);
    return waveY - amplitude * Math.sin(2 * Math.PI * cycles) * taper;
  };
  ctx.moveTo(start, offsetY(start));
  for (let x = start + 1; x < front; x += 1) ctx.lineTo(x, offsetY(x));
  ctx.lineTo(front, waveY);
  ctx.stroke();
  ctx.restore();
}

function drawCrests(ctx, width, height, geometry, color) {
  const { sourceX, front, tail, waveY, period, amplitude, bodyRadius } = geometry;
  const left = front - 2.25 * period;
  const right = front - 1.25 * period;
  if (left < Math.max(tail, sourceX + bodyRadius + 4)) return;

  const peakY = waveY - amplitude;
  const rulerY = height - 31;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.globalAlpha = 0.56;
  ctx.setLineDash([2, 4]);
  line(ctx, left, peakY + 5, left, rulerY);
  line(ctx, right, peakY + 5, right, rulerY);
  ctx.restore();

  ctx.fillStyle = color;
  dot(ctx, left, peakY, 4);
  dot(ctx, right, peakY, 4);
  ctx.fillStyle = '#fff4ff';
  dot(ctx, left, peakY, 1.7);
  dot(ctx, right, peakY, 1.7);
  drawRuler(ctx, left, right, rulerY, color);
  sceneLabel(ctx, width, '마루 사이 = 한 파장', (left + right) / 2, rulerY + 7, color);
}

export function drawExpandingSpace(ctx, width, height, moment, maxStretch, endStretch = maxStretch, images = {}) {
  const geometry = waveGeometry(width, height, maxStretch, moment, endStretch);
  const { sourceX, earthX, front, tail, bodyRadius, waveY, period, amplitude } = geometry;
  const background = ctx.createRadialGradient(width / 2, waveY, 0, width / 2, waveY, width * .62);
  background.addColorStop(0, '#162b44');
  background.addColorStop(.54, '#111e34');
  background.addColorStop(1, '#0a1426');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  drawGrid(ctx, width, height, geometry);

  ctx.save();
  ctx.setLineDash([4, 5]);
  ctx.strokeStyle = '#9ab4d3a3';
  line(ctx, sourceX, waveY, earthX, waveY);
  ctx.restore();

  const color = wavelengthColor(moment.wavelength);
  drawWavePacket(ctx, tail, front, waveY, period, amplitude, color);
  drawCrests(ctx, width, height, geometry, color);

  const atSource = moment.flight <= 1e-8;
  const arrived = moment.lookback <= 0;
  const sourceLight = Math.max(0, 1 - moment.flight * 6);
  drawBody(ctx, sourceX, waveY, bodyRadius, images.source, .70, 'source', sourceLight);
  drawBody(ctx, earthX, waveY, bodyRadius, images.earth, 1, 'earth', arrived ? 1 : 0);

  const labelY = waveY - bodyRadius - 12;
  sceneLabel(ctx, width, '초신성', sourceX, labelY, '#f2d5fb', 'bottom');
  sceneLabel(ctx, width, '지구', earthX, labelY, '#c9ecff', 'bottom');

  if (arrived) {
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(earthX, waveY, bodyRadius + 6, 0, 2 * Math.PI);
    ctx.stroke();
    sceneLabel(ctx, width, `${Math.round(moment.wavelength)} nm 도착`, earthX, waveY + bodyRadius + 12, color);
  } else if (atSource) {
    sceneLabel(ctx, width, `${EMITTED_NM} nm 출발`, sourceX, waveY + bodyRadius + 12, color);
  } else if (front > sourceX + bodyRadius && front < earthX - bodyRadius) {
    radialGlow(ctx, front, waveY, 12, color, .9);
    ctx.fillStyle = '#fff5ff';
    dot(ctx, front, waveY, 2.8);
  }
}

export function drawEmissionReference(ctx, width, height, maxStretch) {
  const { period } = waveGeometry(width, height, maxStretch, { stretch: 1, flight: 0 });
  const front = width / 2 + 1.05 * period;
  const color = '#b8a6e9';
  drawWavePacket(ctx, front - 2.8 * period, front, height * .42, period, Math.min(8, period * .6), color, true);
  drawRuler(ctx, front - 1.25 * period, front - .25 * period, height - 8, color);
}
