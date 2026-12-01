import { photonAt } from './cosmology.js';
import { canvasSurface, niceStep } from './charts.js';

export const MPC_TO_100MLY = 3.26156e6 / 1e8; // 1 Mpc = 326만 광년 = 0.0326억 광년

const LIGHT_COLORS = [
  [400, [188, 166, 255]],
  [475, [140, 180, 255]],
  [520, [125, 227, 204]],
  [560, [235, 224, 133]],
  [600, [255, 171, 123]],
  [650, [250, 136, 136]],
  [750, [213, 121, 148]],
  [1400, [191, 158, 173]],
];

const phaseNames = {
  waiting: '출발 전',
  travelling: '이동 중',
  arrived: '도착',
};

export function wavelengthColor(wavelength) {
  const upper = LIGHT_COLORS.findIndex(([nm]) => nm >= wavelength);
  if (upper <= 0) {
    const entry = upper === 0 ? LIGHT_COLORS[0] : LIGHT_COLORS.at(-1);
    return `rgb(${entry[1].join(' ')})`;
  }

  const [start, from] = LIGHT_COLORS[upper - 1];
  const [end, to] = LIGHT_COLORS[upper];
  const progress = (wavelength - start) / (end - start);
  const color = from.map((channel, i) => Math.round(channel + (to[i] - channel) * progress));
  return `rgb(${color.join(' ')})`;
}

function distanceX(distance, extent, width) {
  return width - 12 - (distance / extent) * (width - 24);
}

export class PhotonView {
  constructor(axis, container, template, emittedWavelength) {
    this.axis = axis;
    this.container = container;
    this.template = template;
    this.emittedWavelength = emittedWavelength;
    this.progress = 0;
    this.tracks = [];
    this.lanes = [];
    new ResizeObserver(() => this.draw()).observe(container);
  }

  update(tracks) {
    this.tracks = tracks;
    if (this.lanes.length !== tracks.length) {
      this.lanes = tracks.map(() => this.template.content.firstElementChild.cloneNode(true));
      this.container.replaceChildren(...this.lanes);
    }

    tracks.forEach((track, i) => {
      const lane = this.lanes[i];
      lane.style.setProperty('--model', track.color);
      lane.querySelector('.lane-name').textContent = track.shortLabel;
    });

    this.maxTime = Math.max(...tracks.map((track) => track.samples.at(-1).lookbackGyr));
    const maxDistance = Math.max(...tracks.flatMap((track) => track.samples.map((point) => point.properMpc)));
    // 눈금은 억 광년 단위로 깔끔하게 (1 Mpc = 0.0326억 광년)
    this.tickLy = niceStep(maxDistance * MPC_TO_100MLY * 1.06 / 3);
    this.tickDistance = this.tickLy / MPC_TO_100MLY;
    this.extent = 3 * this.tickDistance;
  }

  setProgress(progress) {
    this.progress = progress;
    this.draw();
    return this.maxTime * (1 - progress);
  }

  draw() {
    if (this.tracks.length === 0) return;
    const remaining = (1 - this.progress) * this.maxTime;
    this.drawAxis();
    this.tracks.forEach((track, i) => {
      const lane = this.lanes[i];
      const photon = photonAt(track.samples, remaining, this.emittedWavelength);
      const wavelength = lane.querySelector('.lane-wavelength');
      const phase = lane.querySelector('.lane-phase');
      const nm = Math.round(photon.wavelength);
      wavelength.textContent = `${nm} nm`;
      wavelength.style.color = photon.phase === 'waiting' ? '' : wavelengthColor(photon.wavelength);
      phase.textContent = phaseNames[photon.phase];
      this.drawLane(lane.querySelector('canvas'), track, photon);
    });
  }

  drawAxis() {
    const surface = canvasSurface(this.axis);
    if (!surface) return;

    const { ctx, width, height } = surface;
    const narrow = width < 175;
    ctx.font = '11px ui-monospace, Consolas, monospace';
    ctx.fillStyle = '#a7b4cb';
    ctx.textBaseline = 'middle';

    for (let i = 0; i <= 3; i += 1) {
      if (narrow && i !== 0 && i !== 3) continue;
      const value = this.tickDistance * i;
      const label = i === 0 ? '0' : String(Math.round(this.tickLy * i));
      const x = distanceX(value, this.extent, width);
      ctx.textAlign = 'center';
      ctx.fillText(label, x, height / 2 + 1);
    }
  }

  drawLane(canvas, track, photon) {
    const surface = canvasSurface(canvas);
    if (!surface) return;

    const { ctx, width, height } = surface;
    const y = height / 2;
    const origin = distanceX(track.samples.at(-1).properMpc, this.extent, width);
    const observer = distanceX(0, this.extent, width);
    const position = distanceX(photon.properMpc, this.extent, width);

    ctx.strokeStyle = '#475876';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(12, y);
    ctx.lineTo(observer, y);
    ctx.stroke();

    ctx.strokeStyle = '#33425b';
    for (let i = 1; i <= 3; i += 1) {
      const x = distanceX(this.tickDistance * i, this.extent, width);
      ctx.beginPath();
      ctx.moveTo(x, y - 4);
      ctx.lineTo(x, y + 4);
      ctx.stroke();
    }

    ctx.fillStyle = track.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(origin, y, 3, 0, 2 * Math.PI);
    ctx.fill();

    ctx.strokeStyle = '#9fb9d5';
    ctx.beginPath();
    ctx.arc(observer, y, 5, 0, 2 * Math.PI);
    ctx.stroke();
    ctx.globalAlpha = 1;

    if (photon.phase === 'waiting') return;
    const color = wavelengthColor(photon.wavelength);
    const packetWidth = Math.min(82, (width - 16) * 0.53);
    const packetStart = Math.max(1, Math.min(position - packetWidth / 2, width - packetWidth - 1));
    const period = 15 * photon.wavelength / this.emittedWavelength;
    const fade = ctx.createLinearGradient(packetStart, 0, packetStart + packetWidth, 0);
    fade.addColorStop(0, 'transparent');
    fade.addColorStop(.23, color);
    fade.addColorStop(.77, color);
    fade.addColorStop(1, 'transparent');
    ctx.strokeStyle = fade;
    ctx.lineWidth = 1.9;
    ctx.shadowBlur = 7;
    ctx.shadowColor = color;
    ctx.beginPath();
    for (let n = 0; n <= packetWidth; n += 1) {
      const x = packetStart + n;
      const envelope = Math.sin(Math.PI * n / packetWidth);
      const crest = Math.sin((x - position) * Math.PI * 2 / period);
      const waveY = y + 9 * envelope * crest;
      if (n === 0) ctx.moveTo(x, waveY);
      else ctx.lineTo(x, waveY);
    }
    ctx.stroke();

    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(position, y, photon.phase === 'arrived' ? 4.3 : 3, 0, 2 * Math.PI);
    ctx.fill();
    ctx.shadowBlur = 0;
  }
}
