// 적색 편이 실험실 — 한 장면
// 왼쪽: 팽창 속도 그래프(우리 우주 vs 등속 팽창). 등속보다 느린 구간(분홍)·빠른 구간(파랑).
// 오른쪽: 두 우주를 같은 배율로 늘리며 보낸 빛 — 늘 같은 파장, 출발한 곳만 다르다.
// 장면은 z 를 바꿀 때 한 번만 만들고, 프레임마다 몇 개 요소의 속성만 바꾼다.
import {
  compare, journeyAtTime, OURS_HISTORY, speedAtTime, zAtTime, timeOfZ,
  TRANSITION_Z, EQUAL_SPEED_Z, EQUAL_DISTANCE_Z, EQUAL_BRIGHTNESS_Z, MPC_TO_100MLY,
} from './journey.js';

const NS = 'http://www.w3.org/2000/svg';
const $ = (id) => document.getElementById(id);
const el = (tag, attrs, parent, text) => {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
  if (text !== undefined) n.textContent = text;
  if (parent) parent.appendChild(n);
  return n;
};
const clear = (n) => { while (n.firstChild) n.removeChild(n.firstChild); };
const lin = (d0, d1, r0, r1) => (v) => r0 + (v - d0) * (r1 - r0) / (d1 - d0);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const small = () => window.innerWidth < 640;
const pathOf = (pts) => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
const C = { ours: '#83d9ee', coast: '#f0bd7e', slow: '#ff8fb5', fast: '#7fb2ff', decel: '#b5e06a', accel: '#ff9cc0', mute: '#a5afc4', gold: '#ffe08a' };

const T_ACC = timeOfZ(TRANSITION_Z);       // 약 61억 년 전
const T_EQV = timeOfZ(EQUAL_SPEED_Z);      // 약 104억 년 전
const T_EQD = timeOfZ(EQUAL_DISTANCE_Z);   // 약 124억 년 전
const T_EQB = timeOfZ(EQUAL_BRIGHTNESS_Z); // 약 86억 년 전 (보충 자료의 0선)
const T_MAX = 130;

function waveColor(nm) {
  let r = 0, g = 0, b = 0;
  if (nm < 380) return 'rgb(160,130,240)';
  if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
  else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
  else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
  else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
  else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
  else if (nm <= 750) r = 1;
  else return 'rgb(200,90,110)';
  const f = nm < 420 ? 0.5 + 0.5 * (nm - 380) / 40 : nm > 700 ? 0.5 + 0.5 * (750 - nm) / 50 : 1;
  const c = (v) => Math.round(255 * Math.pow(v * f, 0.8));
  return `rgb(${c(r)},${c(g)},${c(b)})`;
}

// st.T = 공통 시계 (지금으로부터 몇 Gyr 전). 시점(CPS)마다 멈춘다: 빛을 낸 순간 ①② → 오늘 도착 ③
const st = { t: 50, T: 0, play: null, view: 'speed', speed: 1 };
let CPS = [];
let K = null;                 // 비교 결과 (compare)
let G = null, R = null;       // 그래프·경주 장면의 움직이는 요소

function setZFromTime(t) {
  st.t = clamp(t, 10, 128);
  K = compare(zAtTime(st.t));
}

// ── 왼쪽: 그래프 (팽창 속도 / 우주 크기 중 선택) ──────────────
// 팽창 속도 × 시간 = 우주가 커진 양 (속도 그래프의 넓이, 크기 그래프의 높이)
// 같은 적색 편이 = 같은 양만큼 커짐 → 속도가 낮은 우주는 시간이 더 걸린다.
const HT = 10 * 9777.8 / 70 / 10;           // 허블 시간 1/H₀ (억 년) ≈ 139.7 — 등속 우주의 a = 1 − t/HT
function graphFrame(svg, tall, H, yr, yTicks, yLabel) {
  clear(svg);
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const box = tall ? { l: 86, r: 620, t: 84, b: 430 } : { l: 58, r: 622, t: 58, b: 304 };
  const xs = lin(T_MAX, 0, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
  const defs = el('defs', {}, svg);
  const xA = xs(T_ACC);
  el('rect', { x: box.l, y: box.t, width: xA - box.l, height: box.b - box.t, fill: '#6b9a10', opacity: 0.1 }, svg);
  el('rect', { x: xA, y: box.t, width: box.r - xA, height: box.b - box.t, fill: '#d6336c', opacity: 0.1 }, svg);
  el('text', { x: (box.l + xA) / 2, y: box.t - (tall ? 46 : 32), 'text-anchor': 'middle', class: 't-m', fill: C.decel }, svg, '감속 팽창 시기');
  el('text', { x: (xA + box.r) / 2, y: box.t - (tall ? 46 : 32), 'text-anchor': 'middle', class: 't-m', fill: C.accel }, svg, '가속 팽창 시기');
  for (const v of yTicks) {
    el('line', { x1: box.l, x2: box.r, y1: ys(v), y2: ys(v), stroke: '#29334a' }, svg);
    el('text', { x: box.l - 8, y: ys(v) + 5, 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, String(v));
  }
  for (const t of tall ? [120, 80, 40, 0] : [120, 100, 80, 60, 40, 20, 0]) {
    el('line', { x1: xs(t), x2: xs(t), y1: box.b, y2: box.b + 6, stroke: C.mute }, svg);
    el('text', { x: xs(t), y: box.b + (tall ? 30 : 22), 'text-anchor': t === 0 ? 'end' : 'middle', class: 't-s', fill: C.mute }, svg, t ? `${t}억 년 전` : '지금');
  }
  el('text', { x: box.l, y: box.t - (tall ? 12 : 10), class: 't-s', fill: C.mute }, svg, yLabel);
  const boxClip = el('clipPath', { id: 'plot-box' }, defs);
  el('rect', { x: box.l, y: box.t, width: box.r - box.l, height: box.b - box.t }, boxClip);
  return { box, xs, ys, defs, xA };
}

function buildSpeed() {
  const svg = $('speed'), tall = small(), H = tall ? 520 : 368;
  const { box, xs, ys, defs, xA } = graphFrame(svg, tall, H, [0, 1.65], [0, 0.5, 1, 1.5], '팽창 속도 (지금 = 1)');
  const pts = OURS_HISTORY.filter((p, i) => p.t <= T_MAX + 1 && i % 3 === 0).map((p) => [xs(p.t), ys(p.v)]);
  const yc = ys(1), y0 = ys(0), xL = pts.at(-1)[0];
  // 등속과의 차이: 느린 구간(분홍) · 빠른 구간(파랑)
  const gapPoly = pathOf([...pts, [xL, yc], [xs(0), yc]]) + 'Z';
  const mkClip = (id, y, h) => { const c = el('clipPath', { id }, defs); return el('rect', { x: 0, y, width: 640, height: h }, c); };
  mkClip('below', yc, box.b - yc); mkClip('above', box.t, yc - box.t);
  el('path', { d: gapPoly, fill: C.slow, opacity: 0.35, 'clip-path': 'url(#below)' }, svg);
  el('path', { d: gapPoly, fill: C.fast, opacity: 0.35, 'clip-path': 'url(#above)' }, svg);
  // 넓이 = 팽창 속도 × 시간 = 우주가 커진 양 (빛이 출발한 때부터 지금 순간까지, 프레임마다 x 범위를 바꿈)
  const hatch = el('pattern', { id: 'hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 9, stroke: C.coast, 'stroke-width': 3, opacity: 0.55 }, hatch);
  const cO = el('clipPath', { id: 'area-ours' }, defs), rO = el('rect', { x: 0, y: 0, width: 0, height: H }, cO);
  el('path', { d: pathOf([...pts, [xL, y0], [xs(0), y0]]) + 'Z', fill: C.ours, opacity: 0.28, 'clip-path': 'url(#area-ours)' }, svg);
  const rC = el('rect', { y: yc, height: y0 - yc, width: 0, fill: 'url(#hatch)', stroke: C.coast, 'stroke-width': 1.5, 'stroke-dasharray': '4 3' }, svg);
  // 선
  el('line', { x1: box.l, x2: box.r, y1: yc, y2: yc, stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, svg);
  el('path', { d: pathOf(pts), stroke: C.ours, 'stroke-width': 3, fill: 'none', 'clip-path': 'url(#plot-box)' }, svg);
  el('text', { x: xs(126) + 10, y: ys(1.58), class: 't-m', fill: C.ours }, svg, '우리 우주');
  el('text', { x: xs(58), y: yc - 10, 'text-anchor': 'middle', class: 't-s', fill: C.coast }, svg, '등속 팽창 = 늘 1');
  el('text', { x: xs(34), y: ys(1.13), 'text-anchor': 'middle', class: 't-s', fill: C.slow }, svg, tall ? '↓ 등속보다 느림' : '↓ 분홍 = 등속보다 느림');
  el('text', { x: xs(113), y: ys(1.38), class: 't-s', fill: C.fast }, svg, tall ? '← 빠름' : '← 파랑 = 등속보다 빠름');
  el('circle', { cx: xA, cy: ys(speedAtTime(T_ACC)), r: 4.5, fill: '#fff' }, svg);
  el('circle', { cx: xs(T_EQV), cy: yc, r: 4.5, fill: '#fff' }, svg);
  // 넓이 설명
  el('text', { x: (box.l + box.r) / 2, y: ys(0.5), 'text-anchor': 'middle', class: 't-m', fill: '#fff' }, svg, tall ? '넓이 = 속도 × 시간' : '넓이 = 팽창 속도 × 시간 = 우주가 커진 양');
  const areaTxt = el('text', { x: (box.l + box.r) / 2, y: ys(0.5) + (tall ? 34 : 24), 'text-anchor': 'middle', class: 't-s', fill: C.gold }, svg, '');
  // 움직이는 것
  const eO = el('line', { y1: box.t, y2: box.b, stroke: C.ours, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
  const eC = el('line', { y1: box.t, y2: box.b, stroke: C.coast, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
  const dO = el('circle', { r: 7, fill: C.ours, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const dC = el('circle', { r: 7, fill: C.coast, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  G = { view: 'speed', xs, ys, box, rO, rC, areaTxt, eO, eC, dO, dC };
}

function buildSize() {
  const svg = $('speed'), tall = small(), H = tall ? 520 : 368;
  const { box, xs, ys } = graphFrame(svg, tall, H, [0, 1.06], [0, 0.25, 0.5, 0.75, 1], '우주 크기 (지금 = 1)');
  const ae = 1 / (1 + K.z), tO = 10 * K.ours.emit.lookbackGyr, tC = 10 * K.coast.emit.lookbackGyr;
  const ours = OURS_HISTORY.filter((p, i) => p.t <= T_MAX + 1 && i % 3 === 0).map((p) => [xs(p.t), ys(1 / (1 + p.z))]);
  el('path', { d: pathOf([[xs(T_MAX), ys(1 - T_MAX / HT)], [xs(0), ys(1)]]), stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '7 5', fill: 'none' }, svg);
  el('path', { d: pathOf(ours), stroke: C.ours, 'stroke-width': 3, fill: 'none', 'clip-path': 'url(#plot-box)' }, svg);
  const lx = box.l + 10, ly = ys(0.97), gap = tall ? 30 : 22;
  el('line', { x1: lx, x2: lx + 26, y1: ly - 5, y2: ly - 5, stroke: C.ours, 'stroke-width': 3 }, svg);
  el('text', { x: lx + 32, y: ly, class: 't-s', fill: C.ours }, svg, '우리 우주');
  el('line', { x1: lx, x2: lx + 26, y1: ly + gap - 5, y2: ly + gap - 5, stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '6 4' }, svg);
  el('text', { x: lx + 32, y: ly + gap, class: 't-s', fill: C.coast }, svg, '등속 팽창 (곧은 선)');
  el('text', { x: lx, y: ly + 2 * gap, class: 't-s', fill: '#fff' }, svg, '기울기 = 팽창 속도');
  // 빛이 출발할 때의 크기 (두 우주 같음)
  const ya = ys(ae);
  el('line', { x1: box.l, x2: box.r, y1: ya, y2: ya, stroke: C.gold, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);
  el('text', { x: xs(8), y: ya - 8, 'text-anchor': 'end', class: 't-s', fill: C.gold }, svg, tall ? `출발할 때 크기 ${ae.toFixed(2)}` : `빛이 출발할 때 크기 = 지금의 ${ae.toFixed(2)}배 (두 우주 같음)`);
  // 같은 높이만큼 커짐 = 같은 적색 편이
  const xr = xs(2);
  el('line', { x1: xr, x2: xr, y1: ya, y2: ys(1), stroke: C.gold, 'stroke-width': 3 }, svg);
  el('text', { x: xr, y: ys(1) - 10, 'text-anchor': 'end', class: 't-s', fill: C.gold }, svg, tall ? '↕ 같은 높이' : '↕ 같은 만큼 커짐 = 같은 적색 편이');
  // 출발점과 걸린 시간 (가로 길이)
  [[tO, C.ours, ys(0.12), `우리 우주 ${tO.toFixed(1)}억 년`], [tC, C.coast, ys(0.24), `등속 ${tC.toFixed(1)}억 년`]].forEach(([t, color, yb, label]) => {
    if (t > T_MAX) return;
    el('circle', { cx: xs(t), cy: ya, r: 6, fill: color, stroke: '#0b1326', 'stroke-width': 2 }, svg);
    el('line', { x1: xs(t), x2: xs(t), y1: ya, y2: yb, stroke: color, 'stroke-width': 1.5, 'stroke-dasharray': '3 3' }, svg);
    el('line', { x1: xs(t), x2: xs(0), y1: yb, y2: yb, stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
    const right = xs(t) > (box.l + box.r) / 2;
    el('text', { x: right ? xs(t) - 8 : xs(t) + 6, y: right ? yb + 5 : yb - 8, 'text-anchor': right ? 'end' : 'start', class: 't-s', fill: color }, svg, `${tall ? '' : '가로 길이 = 걸린 시간: '}${label}`);
  });
  const dO = el('circle', { r: 7, fill: C.ours, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const dC = el('circle', { r: 7, fill: C.coast, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  G = { view: 'size', xs, ys, box, dO, dC };
}
const buildGraph = () => (st.view === 'size' ? buildSize() : buildSpeed());

// ── 시점 (멈춰서 보는 순간) ───────────────────────────────
// 먼저 빛을 내는 쪽 ① → 나중에 빛을 내는 쪽 ② → 오늘 같은 파장으로 동시에 도착 ③
const NUM = ['①', '②', '③', '④'];
const NAME = { ours: '우리 우주', coast: '등속 팽창 우주' };
const EPS = 1e-9;
const dist = (key) => K[key].emit.properMpc * MPC_TO_100MLY;   // 빛을 낸 순간 지구까지 (억 광년)
function makeCps() {
  const emits = ['ours', 'coast'].map((key) => ({ kind: 'emit', key, T: K[key].emit.lookbackGyr })).sort((a, b) => b.T - a.T);
  CPS = [...emits, { kind: 'arrive', T: 0 }];
  $('cps').innerHTML = CPS.map((c, i) => `<button type="button" class="cp" data-i="${i}">${cpTitle(i, true)}</button>`).join('');
}
function cpTitle(i, short, narrow) {
  const c = CPS[i];
  if (narrow) return c.kind === 'arrive' ? `${NUM[i]} 오늘 · 같은 파장으로 동시에 도착` : `${NUM[i]} ${(10 * c.T).toFixed(1)}억 년 전 · ${c.key === 'ours' ? '우리 우주' : '등속 우주'}가 빛을 냄`;
  if (c.kind === 'arrive') return short ? `${NUM[i]} 오늘 도착` : `${NUM[i]} 오늘 · 두 빛이 같은 파장으로 동시에 도착`;
  return short ? `${NUM[i]} ${c.key === 'ours' ? '우리 우주' : '등속 우주'} 빛을 낸 순간 <small>${(10 * c.T).toFixed(0)}억 년 전</small>`
    : `${NUM[i]} 약 ${(10 * c.T).toFixed(1)}억 년 전 · ${NAME[c.key]}의 초신성이 빛을 낸 순간`;
}
const cpAt = () => CPS.findIndex((c) => Math.abs(c.T - st.T) < EPS);
const nextCp = () => CPS.findIndex((c) => c.T < st.T - EPS);
const prevCp = () => CPS.reduce((k, c, i) => (c.T > st.T + EPS ? i : k), -1);

// ── 오른쪽: 같은 파장으로 도착하는 두 빛 ────────────────────
function buildRace() {
  const svg = $('race'); clear(svg);
  const tall = small(), H = tall ? 540 : 390;
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const xE = 596, x0 = 40, rE = tall ? 18 : 15;
  const chiMax = Math.max(K.ours.emit.comovingMpc, K.coast.emit.comovingMpc);
  const S = (xE - x0 - 20) / chiMax;
  const defs = el('defs', {}, svg);
  const mkImg = (id, href, crop) => {
    const p = el('pattern', { id, width: 1, height: 1, patternContentUnits: 'objectBoundingBox' }, defs);
    el('image', { href, x: -crop, y: -crop, width: 1 + 2 * crop, height: 1 + 2 * crop, preserveAspectRatio: 'xMidYMid slice' }, p);
  };
  mkImg('img-sn', './assets/tycho.webp', 0.2); mkImg('img-earth', './assets/earth.webp', 0);
  const lanes = [['coast', '등속 팽창 우주', C.coast, tall ? 120 : 96], ['ours', '우리 우주 (감속 → 가속)', C.ours, tall ? 306 : 240]].map(([key, name, color, y]) => {
    const j = K[key];
    el('text', { x: 14, y: y - (tall ? 62 : 52), class: 't-m', fill: color }, svg, name);
    const tTxt = el('text', { x: 626, y: y - (tall ? 62 : 52), 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, '');
    // 공간 눈금: 공간에 붙어 함께 벌어진다
    const tg = el('g', {}, svg), step = chiMax / 10;
    for (let k = 0; k <= 30; k++) el('line', { x1: xE - S * k * step, x2: xE - S * k * step, y1: y - 26, y2: y + 26, stroke: '#2b3d58', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, tg);
    el('line', { x1: x0 - 30, x2: xE, y1: y, y2: y, stroke: '#2b3d58' }, svg);
    // 빛을 낸 곳 + 그 순간 지구까지 거리 (빛을 낸 뒤에 나타난다)
    const startX = xE - S * j.emit.properMpc, xR = xE - rE - 5, yb = y + (tall ? 42 : 36);
    const emitG = el('g', { opacity: 0 }, svg);
    el('line', { x1: startX, x2: startX, y1: y - 30, y2: yb, stroke: color, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, emitG);
    el('line', { x1: startX, x2: xR, y1: yb, y2: yb, stroke: color, 'stroke-width': 2.5 }, emitG);
    for (const x of [startX, xR]) el('line', { x1: x, x2: x, y1: yb - 7, y2: yb + 7, stroke: color, 'stroke-width': 2.5 }, emitG);
    const label = `빛을 낸 순간 지구까지 ${dist(key).toFixed(1)}억 광년`, fit = xR - startX > label.length * (tall ? 22 : 15);
    const bTxt = el('text', { x: fit ? (startX + xR) / 2 : xR, y: yb + (tall ? 28 : 21), 'text-anchor': fit ? 'middle' : 'end', class: 't-s', fill: color }, emitG, label);
    const trail = el('line', { y1: y, y2: y, stroke: color, 'stroke-width': 3, opacity: 0.5 }, svg);
    const flash = el('circle', { cy: y, r: tall ? 30 : 25, fill: 'none', stroke: C.gold, 'stroke-width': 3, opacity: 0 }, svg);
    const sn = el('circle', { cy: y, r: tall ? 16 : 13, fill: 'url(#img-sn)', stroke: '#e3aaf8', 'stroke-width': 1.5 }, svg);
    el('circle', { cx: xE, cy: y, r: rE, fill: 'url(#img-earth)', stroke: '#82d6ff', 'stroke-width': 1.5 }, svg);
    const wave = el('path', { d: '', 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' }, svg);
    const wTxt = el('text', { y: y - (tall ? 36 : 31), 'text-anchor': 'middle', class: 't-s', fill: C.gold }, svg, '');
    return { key, j, y, color, tTxt, tg, trail, flash, sn, wave, wTxt, startX, emitG, bTxt };
  });
  // 아래 자: 빛을 낸 순간 지구까지 거리. 차이가 작아도 보이도록 두 점 사이만 늘려 그린다 (배율 표시)
  const [c, o] = lanes, pct = (K.distanceRatio - 1) * 100, diff = Math.abs(dist('ours') - dist('coast'));
  const gapPx = Math.abs(o.startX - c.startX), mid = (o.startX + c.startX) / 2;
  const zoom = gapPx >= 120 ? 1 : [2, 5, 10, 20, 50, 100, 200].find((m) => gapPx * m >= 120) || 200;
  const yZ = H - (tall ? 22 : 16), cx = 320;
  el('text', { x: 14, y: yZ - (tall ? 72 : 28), class: 't-s', fill: C.mute }, svg, `빛을 낸 순간 지구까지 거리${zoom > 1 ? ` (×${zoom} 확대)` : ''}`);
  const diffTxt = el('text', { x: tall ? 14 : 626, y: yZ - (tall ? 40 : 28), 'text-anchor': tall ? 'start' : 'end', class: 't-s', fill: C.gold, opacity: 0 }, svg,
    diff < 0.05 ? '거의 같은 거리' : `우리 우주가 ${diff.toFixed(1)}억 광년 (${Math.abs(pct).toFixed(1)}%) ${pct > 0 ? '더 멀리서' : '더 가까이서'}`);
  el('line', { x1: 40, x2: 600, y1: yZ, y2: yZ, stroke: '#2b3d58', 'stroke-width': 2 }, svg);
  const zx = (x) => clamp(cx + zoom * (x - mid), 60, 580);
  const zC = zx(c.startX), zO = zx(o.startX);
  const diffLine = el('line', { x1: Math.min(zC, zO), x2: Math.max(zC, zO), y1: yZ, y2: yZ, stroke: C.gold, 'stroke-width': 4, opacity: 0 }, svg);
  const marks = {};
  [[c, zC, `등속 ${dist('coast').toFixed(1)}억 광년`], [o, zO, `우리 우주 ${dist('ours').toFixed(1)}억 광년`]].forEach(([L, x, label]) => {
    const g = el('g', { opacity: 0 }, svg);
    el('circle', { cx: x, cy: yZ, r: tall ? 9 : 7, fill: L.color, stroke: '#0b1326', 'stroke-width': 2 }, g);
    const left = x === Math.min(zC, zO);
    el('text', { x: left ? x - 14 : x + 14, y: yZ + 5, 'text-anchor': left ? 'end' : 'start', class: 't-s', fill: L.color }, g, label);
    marks[L.key] = g;
  });
  const clock = el('text', { x: 320, y: tall ? 30 : 22, 'text-anchor': 'middle', class: 't-m', fill: '#fff' }, svg, '');
  R = { lanes, xE, S, clock, marks, diffTxt, diffLine };
}

// ── 매 프레임 ───────────────────────────────────────────
function update() {
  // 공통 시계 T: 팽창이 평균적으로 느린 우주의 빛이 먼저 출발한다 (같은 만큼 커지는 데 시간이 더 걸리므로)
  const T = st.T, tall = small(), ae = 1 / (1 + K.z), at = cpAt(), cp = at >= 0 ? CPS[at] : null;
  const live = {};
  R.lanes.forEach((L) => {
    const te = L.j.emit.lookbackGyr, now = journeyAtTime(L.j, T);
    const flying = now.phase !== 'waiting';
    L.tg.setAttribute('transform', `translate(${R.xE} 0) scale(${now.a} 1) translate(${-R.xE} 0)`);
    const xS = R.xE - R.S * now.sourceMpc, xP = R.xE - R.S * now.photonMpc;
    L.sn.setAttribute('cx', xS);
    L.flash.setAttribute('cx', xS);
    L.flash.setAttribute('opacity', flying ? clamp(1 - now.elapsedGyr / 0.3, 0, 1) : 0);
    L.trail.setAttribute('x1', xS); L.trail.setAttribute('x2', flying ? xP : xS);
    const lam = (tall ? 12 : 10) * now.stretch, len = Math.min(3 * lam, Math.max(0, xP - xS)), pts = [];
    for (let i = 0; i <= 60; i++) { const q = i / 60 * len; pts.push([xP - q, L.y - 12 * Math.sin(2 * Math.PI * q / lam)]); }
    L.wave.setAttribute('d', flying && len > 1 ? pathOf(pts) : '');
    L.wave.setAttribute('stroke', waveColor(400 * now.stretch));
    L.wTxt.setAttribute('x', clamp(xP - lam * 1.5, 90, 560));
    L.wTxt.textContent = flying ? `파장 ${Math.round(400 * now.stretch)} nm` : '';
    L.emitG.setAttribute('opacity', flying ? 1 : 0);
    L.bTxt.setAttribute('class', cp && cp.key === L.key ? 't-m' : 't-s');
    R.marks[L.key].setAttribute('opacity', flying ? 1 : 0);
    L.tTxt.textContent = !flying ? `${(10 * (T - te)).toFixed(1)}억 년 뒤 빛을 냄`
      : now.phase === 'arrived' ? `${(10 * te).toFixed(1)}억 년 걸려 도착` : now.elapsedGyr < EPS ? '지금 빛을 낸다!' : `빛을 낸 뒤 ${(10 * now.elapsedGyr).toFixed(1)}억 년`;
    // 왼쪽 그래프: 같은 시계라 두 점은 같은 가로 위치(시각)에 있다. 빛을 내기 전에는 빛을 낼 곳에서 기다린다.
    const tStart = 10 * te, tNow = flying ? 10 * T : tStart;
    const dot = L.key === 'ours' ? G.dO : G.dC;
    dot.setAttribute('cx', G.xs(Math.min(tNow, T_MAX)));
    if (G.view === 'size') {
      dot.setAttribute('cy', G.ys(flying ? now.a : ae));
    } else {
      const line = L.key === 'ours' ? G.eO : G.eC;
      line.setAttribute('x1', G.xs(Math.min(tStart, T_MAX))); line.setAttribute('x2', G.xs(Math.min(tStart, T_MAX)));
      line.setAttribute('opacity', flying ? 1 : 0.35);
      dot.setAttribute('cy', G.ys(L.key === 'ours' ? speedAtTime(tNow) : 1));
      const r = L.key === 'ours' ? G.rO : G.rC, x0 = G.xs(Math.min(tStart, T_MAX)), x1 = G.xs(tNow);
      r.setAttribute('x', x0); r.setAttribute('width', flying ? Math.max(0, x1 - x0) : 0);
    }
    live[L.key] = { elapsed: flying ? 10 * now.elapsedGyr : 0, grown: flying ? now.a - ae : 0, waiting: !flying, stretch: now.stretch, wait: 10 * (T - te) };
  });
  const both = !live.ours.waiting && !live.coast.waiting;
  R.diffTxt.setAttribute('opacity', both ? 1 : 0); R.diffLine.setAttribute('opacity', both ? 1 : 0);
  if (G.view === 'speed') {
    G.areaTxt.textContent = T <= 0 ? `우리 우주 ${live.ours.grown.toFixed(2)} = 등속 ${live.coast.grown.toFixed(2)} (도착하면 같은 넓이)`
      : live.ours.grown + live.coast.grown < 1e-4 ? '빛을 낸 순간부터 넓이가 칠해집니다'
      : `지금까지 넓이: 우리 우주 ${live.ours.grown.toFixed(2)} · 등속 ${live.coast.grown.toFixed(2)} → 도착하면 같아짐`;
  }
  R.clock.textContent = cp ? cpTitle(at, false, tall) : `공통 시계: 약 ${(10 * T).toFixed(0)}억 년 전`;
  // 설명
  $('result').innerHTML = table(live) + `<div class="explain">${explain(live, at)}</div>`;
  $('t-out').textContent = `약 ${Math.round(st.t)}억 년 전 (z = ${K.z.toFixed(2)})`;
  $('t').value = Math.round(st.t);
  // 시점 단추
  const nx = nextCp();
  $('play').textContent = st.play ? '❚❚ 멈춤' : nx < 0 ? '↺ 처음부터' : at >= 0 ? `▶ 다음 시점 ${NUM[nx]}` : '▶ 계속';
  $('prev').disabled = prevCp() < 0 && !st.play;
  $('stop').disabled = at === 0 && !st.play;
  document.querySelectorAll('#cps .cp').forEach((b) => {
    const i = +b.dataset.i;
    b.classList.toggle('past', CPS[i].T > T + EPS);
    if (i === at) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
  });
  document.querySelectorAll('#presets [data-z]').forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.z - K.z) < 0.02)));
}

// 두 우주 각각의 거리와 시간 (빛의 속력 × 시간 = 빛이 달린 거리)
function table(live) {
  const done = st.T <= 0;
  const row = (key, name, color) => {
    const j = K[key].emit, L = live[key];
    if (L.waiting) return `<tr><th style="color:${color}">${name}</th><td colspan="4" class="wait">아직 빛을 내기 전 (${L.wait.toFixed(1)}억 년 뒤)</td></tr>`;
    const t = done ? 10 * j.lookbackGyr : L.elapsed, grown = done ? 1 - 1 / (1 + K.z) : L.grown;
    return `<tr><th style="color:${color}">${name}</th><td class="key"><b>${dist(key).toFixed(1)}</b>억 광년</td><td><b>${t.toFixed(1)}</b>억 년</td><td><b>${t.toFixed(1)}</b>억 광년</td>`
      + `<td><b>${grown.toFixed(2)}</b></td></tr>`;
  };
  return `<div><table class="tbl"><tr><th></th><th>빛을 낸 순간 지구까지</th><th>${done ? '걸린 시간' : '빛을 낸 뒤 흐른 시간'}</th><th>빛이 달린 거리<small>빛의 속력 × 시간</small></th><th>우주가 커진 양<small>속도 × 시간 (지금 크기 = 1)</small></th></tr>`
    + row('ours', '우리 우주', C.ours) + row('coast', '등속 팽창', C.coast)
    + `</table><p class="tbl-note">빛이 달린 거리가 빛을 낸 순간 거리보다 긴 까닭: 빛이 오는 동안에도 공간이 계속 늘어났기 때문입니다.</p></div>`;
}

// 보충 자료와 연결: 밝기로 비교한 결과 한 줄
function handoutLine() {
  const d = K.deltaMag, pctB = Math.round(Math.abs(K.fluxRatio - 1) * 100);
  const sign = (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d).toFixed(2);
  const verdict = Math.abs(d) < 0.005 ? '예상과 같은 밝기 (보충 자료 그래프의 0선)'
    : d > 0 ? `예상보다 ${pctB}% 어둡다 → <b>멀게</b>` : `예상보다 ${pctB}% 밝다 → <b>가깝게</b>`;
  let why = '';
  if (d < 0 && K.distanceRatio > 1) {
    why = ` 빛을 낸 곳은 아직 ${((K.distanceRatio - 1) * 100).toFixed(1)}% 더 멀지만, 보충 자료의 등속 팽창 기준은 물질이 없는 텅 빈 우주라 공간이 살짝 휘어 빛이 더 넓게 퍼지므로 원래 더 어둡게 예상됩니다. 그래서 밝기로는 약 ${Math.round(T_EQB)}억 년 전부터 이미 '가깝게' 찍힙니다.`;
  } else if (d > 0) {
    why = ` 밝기로는 약 ${Math.round(T_EQB)}억 년 전보다 오래된 빛부터 '가깝게'로 바뀝니다.`;
  }
  return `<span class="handout">보충 자료처럼 <b>밝기</b>로 비교하면: 거리 지수 차이 <b>${sign}등급</b> → ${verdict}.${why}</span>`;
}

function explain(live, at) {
  const c = at >= 0 ? CPS[at] : null;
  if (!c) return explainTravel(live);
  if (c.kind === 'arrive') return explainArrive() + handoutLine();
  return at === 0 ? explainFirst(c) : explainSecond(c);
}
// ① 먼저 빛을 내는 순간
function explainFirst(c) {
  const other = c.key === 'ours' ? 'coast' : 'ours', wait = 10 * (c.T - K[other].emit.lookbackGyr);
  const why = c.key === 'ours'
    ? `우리 우주는 그 뒤로 평균적으로 등속보다 <b class="slow">느리게</b> 커지므로, 같은 만큼 커지는 데(= 같은 파장이 되는 데) 시간이 더 걸려 더 일찍 빛을 내야 하기 때문입니다.`
    : `우리 우주는 그 뒤로 평균적으로 등속보다 <b class="fast">빠르게</b> 커지므로, 같은 만큼 커지는 데(= 같은 파장이 되는 데) 시간이 덜 걸리기 때문입니다.`;
  return `<b>${NUM[0]} ${NAME[c.key]}의 초신성이 빛을 내는 순간</b>(약 ${(10 * c.T).toFixed(1)}억 년 전)입니다. 이때 초신성은 지구에서 <b>${dist(c.key).toFixed(1)}억 광년</b> 떨어져 있습니다(오른쪽 괄호). `
    + `같은 시계로 보면 ${NAME[other]}의 초신성은 아직 빛을 내지 않았고, <b>${wait.toFixed(1)}억 년 뒤</b>에 빛을 냅니다. ${why} <span class="dim">▶ 다음 시점을 눌러 보세요.</span>`;
}
// ② 나중에 빛을 내는 순간: 빛을 낸 순간끼리 지구까지 거리를 비교 → 밝기 짐작
function explainSecond(c) {
  const pct = (K.distanceRatio - 1) * 100, diff = Math.abs(dist('ours') - dist('coast'));
  const run = 10 * (CPS[0].T - c.T);
  const head = `<b>${NUM[1]} ${NAME[c.key]}의 초신성이 빛을 내는 순간</b>(약 ${(10 * c.T).toFixed(1)}억 년 전)입니다. 이때 지구까지 <b>${dist(c.key).toFixed(1)}억 광년</b>. 먼저 출발한 빛은 ${run.toFixed(1)}억 년째 달리는 중입니다.<br>`;
  if (Math.abs(pct) < 0.5) return head + `빛을 낸 순간끼리 비교하면(아래 자) 두 초신성이 <b>거의 같은 거리</b>에서 빛을 냈습니다 → 밝기도 거의 같게 보일 것입니다.`;
  const far = pct > 0;
  return head + `빛을 낸 순간끼리 비교하면(아래 자) 우리 우주의 초신성이 <b>${diff.toFixed(1)}억 광년(${Math.abs(pct).toFixed(1)}%) ${far ? '더 멀리서' : '더 가까이서'}</b> 빛을 냈습니다. `
    + `같은 적색 편이라면 멀리서 낸 빛일수록 지구에 올 때까지 더 넓게 퍼져 어두워지므로 → 같은 초신성이라도 우리 우주 쪽이 <b>${far ? '더 어둡게' : '더 밝게'}</b> 보일 것 = 예상보다 <b>${far ? '멀게' : '가깝게'}</b>. `
    + `<span class="dim">(보충 자료처럼 밝기로 비교한 결과는 ${NUM[2]} 도착에서)</span>`;
}
// 시점 사이 (재생 중 / 멈춤)
function explainTravel(live) {
  const nm = Math.round(400 * (1 + K.z));
  const w = (L) => (L.waiting ? '아직 빛을 내기 전' : `${Math.round(400 * L.stretch)} nm`);
  return `<b>같은 시계</b>로 시간이 흐릅니다(약 ${(10 * st.T).toFixed(0)}억 년 전). 지금 파장: 우리 우주 <b>${w(live.ours)}</b> · 등속 <b>${w(live.coast)}</b> → 오늘 둘 다 <b>${nm} nm</b>로 동시에 도착합니다.`
    + (st.play ? '' : ` <span class="dim">▶ 계속을 누르면 다음 시점까지 갑니다.</span>`);
}
// ③ 오늘 도착
function explainArrive() {
  const o = K.ours.emit, c = K.coast.emit, pct = (K.distanceRatio - 1) * 100;
  const tO = (10 * o.lookbackGyr).toFixed(1), tC = (10 * c.lookbackGyr).toFixed(1), nm = Math.round(400 * (1 + K.z));
  const head = `<b>${NUM[2]} 오늘 도착.</b> 두 빛 모두 <b>400 → ${nm} nm</b> = 우주가 같은 양만큼 커짐 → 속도 그래프의 <b>넓이가 같다</b>. 평균 높이(팽창 속도)가 낮은 우리 우주는 가로(시간)가 더 길어야 같은 넓이 → 빛이 <b>${tO}억 년</b> 동안 <b>${tO}억 광년</b>을 달려옴(등속 ${tC}).<br>`;
  if (st.t < T_ACC) return head + `<b style="color:${C.accel}">가속 팽창 시기</b>에 빛을 낸 초신성입니다. 이 시기 우리 우주는 등속 팽창보다 <b style="color:${C.slow}">느리게</b> 커졌습니다(분홍) → 같은 배율이 되는 데 오래 걸림 → <b>${pct.toFixed(1)}% 더 멀리서</b> 빛을 냄 → 예상보다 어둡다 = <b>멀게</b>. <span class="dim">(보충 자료 ②, 최근 가속 팽창)</span>`;
  if (st.t < T_EQV) return head + `<b style="color:${C.decel}">감속 팽창 시기</b>에 빛을 낸 초신성입니다. 이 시기에도 등속보다는 느렸지만, 과거로 갈수록 팽창이 다시 <b>빨라져</b> 등속에 가까워졌습니다(분홍 영역이 좁아짐) → '더 멀리서'의 차이(${pct.toFixed(1)}%)가 <b>더 커지지 않고</b>, 더 먼 초신성에서는 줄어듭니다. <span class="dim">(보충 자료 ③, 꺾임 = 과거 감속)</span>`;
  if (st.t < T_EQD) return head + `감속 시기 중에서도 등속보다 <b style="color:${C.fast}">빨랐던</b> 때(파랑, 약 ${Math.round(T_EQV)}억 년 전보다 과거)에 빛을 낸 초신성입니다. 그 구간에서는 같은 배율이 되는 데 시간이 덜 걸려, '더 멀리서'의 차이가 <b>빠르게 줄어듭니다</b>(${pct.toFixed(1)}%).`;
  return head + `등속보다 <b style="color:${C.fast}">빨랐던</b> 구간(파랑)의 효과가 느렸던 구간(분홍)보다 커져서, 이 초신성은 등속 팽창 우주보다 <b>${Math.abs(pct).toFixed(1)}% 더 가까이서</b> 빛을 냈습니다 → <b>가깝게</b>. <span class="dim">(보충 자료 ④의 원리)</span>`;
}

// ── 조작: 시점마다 멈춘다 ─────────────────────────────────
const DURATION = 20000, MIN_STEP = 4000;   // '보통' 속도: 처음(①)부터 오늘(③)까지 20초, 시점 사이는 적어도 4초 (ms)
function rebuild() { buildGraph(); buildRace(); update(); }
function choose(t, keep) {
  const at = keep ? Math.max(0, cpAt()) : 0;
  st.play = null; setZFromTime(t); makeCps(); st.T = CPS[Math.min(at, CPS.length - 1)].T;
}
function jump(i) { if (i < 0) return; st.play = null; st.T = CPS[i].T; update(); }
function next() {
  if (st.play) { st.play = null; update(); return; }          // 재생 중 → 멈춤 (그 자리에서)
  const i = nextCp();
  if (i < 0) { jump(0); return; }                               // 오늘 도착 → 처음부터
  const p = { from: st.T, to: CPS[i].T, t0: performance.now() };
  p.dur = st.speed * clamp(DURATION * (p.from - p.to) / CPS[0].T, MIN_STEP, DURATION);
  st.play = p; update();
  const step = (now) => {
    if (st.play !== p) return;
    const k = clamp((now - p.t0) / p.dur, 0, 1);
    st.T = k >= 1 ? p.to : p.from + (p.to - p.from) * k;
    if (k >= 1) st.play = null;
    update();
    if (st.play === p) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
$('play').addEventListener('click', next);
document.querySelectorAll('#speedsel [data-k]').forEach((b) => b.addEventListener('click', () => {   // 재생 속도 (재생 중이면 그 자리에서 새 속도로 이어 감)
  st.speed = +b.dataset.k;
  document.querySelectorAll('#speedsel [data-k]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (st.play) { st.play = null; next(); }
}));
$('prev').addEventListener('click', () => jump(prevCp()));
$('stop').addEventListener('click', () => jump(0));
$('cps').addEventListener('click', (e) => { const b = e.target.closest('.cp'); if (b) jump(+b.dataset.i); });
$('t').addEventListener('input', (e) => { choose(+e.target.value, true); if (st.view === 'size') buildGraph(); buildRace(); update(); });
document.addEventListener('keydown', (e) => {            // 스페이스·→: 다음 시점 / 멈춤, ←: 이전 시점
  if (/INPUT|BUTTON|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  if (e.code === 'Space' || e.key === 'ArrowRight') { e.preventDefault(); next(); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); jump(prevCp()); }
});
document.querySelectorAll('#view [data-view]').forEach((b) => b.addEventListener('click', () => {
  st.view = b.dataset.view;
  document.querySelectorAll('#view [data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.view === st.view)));
  $('graph-title').textContent = st.view === 'size' ? '우주 크기 — 같은 높이를 오르는 데 걸린 시간' : '팽창 속도 — 넓이 = 속도 × 시간 = 우주가 커진 양';
  buildGraph(); update();
}));
document.querySelectorAll('#presets [data-z]').forEach((b) => b.addEventListener('click', () => { choose(timeOfZ(+b.dataset.z), false); rebuild(); }));
let wasSmall = small(), timer;
window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (small() !== wasSmall) { wasSmall = small(); rebuild(); } }, 150); });

choose(timeOfZ(0.5), false);
rebuild();
