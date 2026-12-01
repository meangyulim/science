const LABEL_COLOR = '#a4b0c8';
const GRID_COLOR = '#29334a';
const MONO_FONT = '12px ui-monospace, Consolas, monospace';

export function canvasSurface(canvas) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (width === 0 || height === 0) return null;

  const ratio = Math.min(3, window.devicePixelRatio || 1);
  const bufferWidth = Math.round(width * ratio);
  const bufferHeight = Math.round(height * ratio);
  if (canvas.width !== bufferWidth || canvas.height !== bufferHeight) {
    canvas.width = bufferWidth;
    canvas.height = bufferHeight;
  }

  const ctx = canvas.getContext('2d');
  ctx.setTransform(bufferWidth / width, 0, 0, bufferHeight / height, 0, 0);
  ctx.clearRect(0, 0, width, height);
  return { ctx, width, height };
}

export function niceStep(rough) {
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const factor = [1, 2, 2.5, 5, 10].find((size) => size >= normalized) ?? 10;
  return factor * magnitude;
}

function yAxis(series) {
  const values = series.flatMap((line) => line.points.map((point) => point.y)).filter(Number.isFinite);
  const low = Math.min(...values);
  const high = Math.max(...values);
  const step = niceStep((high - low || 1) / 4);
  const min = Math.floor(low / step) * step;
  const max = Math.ceil(high / step) * step;
  const count = Math.round((max - min) / step);
  const precision = Number(step.toPrecision(8)).toString().split('.')[1]?.length ?? 0;
  return { min, max, count, step, precision };
}

function interpolate(points, z, endZ) {
  const location = z * (points.length - 1) / endZ;
  const a = points[Math.floor(location)];
  const b = points[Math.min(Math.ceil(location), points.length - 1)];
  if (a.y === null) return b.y;
  return a.y + (b.y - a.y) * (location % 1);
}

function segment(ctx, x1, y1, x2, y2, color) {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export class Plot {
  constructor(wrap, onSelect) {
    this.wrap = wrap;
    this.canvas = wrap.querySelector('canvas');
    this.tooltip = wrap.querySelector('.chart-tooltip');
    this.onSelect = onSelect;
    this.hover = null;
    this.config = null;
    this.bounds = null;

    new ResizeObserver(() => this.draw()).observe(wrap);
    this.canvas.addEventListener('pointermove', (event) => {
      if (event.pointerType === 'touch') return;
      this.hover = this.eventRedshift(event);
      this.draw();
    });
    this.canvas.addEventListener('pointerleave', () => {
      this.hover = null;
      this.draw();
    });
    this.canvas.addEventListener('click', (event) => {
      const value = this.eventRedshift(event);
      if (value !== null) this.onSelect(value);
    });
    this.canvas.addEventListener('keydown', (event) => this.onKey(event));
  }

  update(config) {
    this.config = config;
    this.axis = yAxis(config.series);
    this.draw();
  }

  eventRedshift(event) {
    if (!this.bounds) return null;
    const { left, right, top, bottom } = this.bounds;
    const rect = this.canvas.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    if (x < left - 4 || x > right + 4 || y < top - 3 || y > bottom + 16) return null;
    return this.clampZ((x - left) * this.config.endZ / (right - left));
  }

  clampZ(z) {
    return Math.max(this.config.startZ, Math.min(this.config.endZ, z));
  }

  onKey(event) {
    if (!this.config) return;
    const step = event.shiftKey ? 0.1 : 0.01;
    let next = this.config.selectedZ;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') next -= step;
    else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') next += step;
    else if (event.key === 'Home') next = this.config.startZ;
    else if (event.key === 'End') next = this.config.endZ;
    else return;

    event.preventDefault();
    this.onSelect(this.clampZ(next));
  }

  draw() {
    if (!this.config) return;
    const surface = canvasSurface(this.canvas);
    if (!surface) return;

    const { ctx, width, height } = surface;
    const { min, max, step, count, precision } = this.axis;
    const { series, selectedZ, endZ, transition, showZero } = this.config;
    const left = 43;
    const right = width - 15;
    const top = 11;
    const bottom = height - 26;
    const layers = [...series].reverse();
    this.bounds = { left, right, top, bottom };
    const xAt = (z) => left + z / endZ * (right - left);
    const yAt = (value) => top + (max - value) / (max - min) * (bottom - top);
    const selectionX = xAt(selectedZ);

    if (transition > 0) {
      ctx.fillStyle = '#82d5ed0b';
      ctx.fillRect(left, top, xAt(Math.min(transition, endZ)) - left, bottom - top);
    }

    ctx.lineWidth = 1;
    ctx.font = MONO_FONT;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';

    for (let index = 0; index <= count; index += 1) {
      const value = min + index * step;
      const y = yAt(value);
      segment(ctx, left, y, right, y, GRID_COLOR);
      ctx.fillStyle = LABEL_COLOR;
      const formatted = Math.abs(value) < 1e-9 ? 0 : value;
      ctx.fillText(formatted.toFixed(precision), left - 8, y);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const ticks = width < 305 ? [0, 0.4, 0.8, 1] : [0, 0.2, 0.4, 0.6, 0.8, 1];

    for (const fraction of ticks) {
      const z = fraction * endZ;
      const x = xAt(z);
      segment(ctx, x, top, x, bottom, '#263047');
      ctx.fillStyle = LABEL_COLOR;
      ctx.fillText(z.toFixed(1), x, bottom + 7);
    }
    ctx.fillText('z', left - 23, bottom + 7);

    if (showZero && min < 0 && max >= 0) {
      ctx.setLineDash([3, 4]);
      segment(ctx, left, yAt(0), right, yAt(0), '#8393ae');
    }

    if (transition > 0 && transition < endZ) {
      ctx.setLineDash([3, 5]);
      segment(ctx, xAt(transition), top, xAt(transition), bottom, '#6bbbcd99');
    }

    ctx.setLineDash([4, 4]);
    segment(ctx, selectionX, top, selectionX, bottom, '#c3d1e7');
    if (this.hover !== null) segment(ctx, xAt(this.hover), top, xAt(this.hover), bottom, '#b7cff56c');

    ctx.save();
    ctx.beginPath();
    ctx.rect(left - 2, top - 3, right - left + 4, bottom - top + 6);
    ctx.clip();
    ctx.lineJoin = 'round';
    for (const line of layers) {
      ctx.strokeStyle = line.color;
      ctx.lineWidth = line.dashed ? 1.7 : 2.15;
      ctx.setLineDash(line.dashed ? [6, 4] : []);
      ctx.beginPath();
      let open = false;
      for (const { z, y } of line.points) {
        if (y === null) {
          open = false;
          continue;
        }
        if (open) ctx.lineTo(xAt(z), yAt(y));
        else ctx.moveTo(xAt(z), yAt(y));
        open = true;
      }
      ctx.stroke();
    }
    ctx.restore();
    ctx.setLineDash([]);

    for (const line of layers) {
      const value = interpolate(line.points, selectedZ, endZ);
      if (value === null) continue;
      ctx.fillStyle = line.color;
      ctx.strokeStyle = '#101524';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(selectionX, yAt(value), 4.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.stroke();
    }

    this.drawTooltip(width, xAt);
  }

  drawTooltip(width, xAt) {
    this.tooltip.hidden = this.hover === null;
    if (this.hover === null) return;

    const heading = document.createElement('strong');
    heading.className = 'mono';
    heading.textContent = `z = ${this.hover.toFixed(2)}`;

    const rows = this.config.series.map((line) => {
      const row = document.createElement('div');
      const name = document.createElement('span');
      const value = document.createElement('span');
      name.textContent = line.label;
      name.style.color = line.color;
      value.className = 'mono';
      const y = interpolate(line.points, this.hover, this.config.endZ);
      value.textContent = y === null ? '—' : this.config.format(y);
      row.append(name, value);
      return row;
    });

    this.tooltip.replaceChildren(heading, ...rows);
    const tooltipWidth = this.tooltip.offsetWidth;
    const x = xAt(this.hover);
    const desired = x + tooltipWidth + 15 <= width ? x + 10 : x - tooltipWidth - 10;
    this.tooltip.style.left = `${Math.max(2, Math.min(desired, width - tooltipWidth - 2))}px`;
  }
}
