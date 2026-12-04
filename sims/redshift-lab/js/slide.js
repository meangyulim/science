// 두 우주에서 같은 적색편이로 도착하는 빛의 그래프와 이동을 그린다.
import {
  aAtTime, compare, journeyAtTime, OURS_HISTORY, speedAtTime, zAtTime, timeOfZ,
  TRANSITION_Z, EQUAL_SPEED_Z, EQUAL_BRIGHTNESS_Z, STEP_LOG, UNIVERSES,
} from './journey.js?v=20261205';
import {
  drawOptics, EMITTED_NM, emitDistance, emitTime, GAP_STOP, handoutInfo, HANDOUT_STOPS, LESSON_Z,
  lessonResult, nm, SCENES, springScale, stepInfo, STEP_STOPS, STEPS, TRANSITION_TIME, ZERO_TIME,
} from './lesson.js?v=20261205';
import { createSpringScene } from './spring-scene.js';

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


const T_ACC = timeOfZ(TRANSITION_Z);
const T_EQV = timeOfZ(EQUAL_SPEED_Z);
const T_MAX = 130;
const LESSON_T_MAX = 80;               // 수업의 우주 크기 그래프: 최근 80억 년만 크게
const SPRING_REST = 4, SPRING_STRETCH = 6;   // 고리 간격 4 cm → 6 cm (1.5배)
const EPS = 1e-9;
const MODELS = Object.keys(UNIVERSES);
const st = { mode: 'lesson', scene: 0, t: 50, T: 0, play: null, view: 'speed', speed: 1 };
const scene = () => SCENES[st.scene];
const isLesson = () => st.mode === 'lesson';
const showDistances = () => !isLesson() || scene().id === 'distance';
let explorerState;
let CPS = [];
let K, G, R, HG, HS;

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

function graphFrame(svg, tall, H, { tMax, yr, yTicks, yLabel }) {
  clear(svg);
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const box = tall ? { l: 86, r: 620, t: 84, b: 430 } : { l: 58, r: 622, t: 47, b: 212 };
  const xs = lin(tMax, 0, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
  const defs = el('defs', {}, svg);
  const xA = xs(T_ACC), yEra = box.t - (tall ? 46 : 32);
  const roomy = xA - box.l > 7.4 * (tall ? 22 : 15);
  el('rect', { x: box.l, y: box.t, width: xA - box.l, height: box.b - box.t, fill: '#6b9a10', opacity: 0.1 }, svg);
  el('rect', { x: xA, y: box.t, width: box.r - xA, height: box.b - box.t, fill: '#d6336c', opacity: 0.1 }, svg);
  el('text', { x: (box.l + xA) / 2, y: yEra, 'text-anchor': 'middle', class: 't-m', fill: C.decel }, svg, roomy ? '감속 팽창 시기' : '감속');
  el('text', { x: (xA + box.r) / 2, y: yEra, 'text-anchor': 'middle', class: 't-m', fill: C.accel }, svg, '가속 팽창 시기');
  for (const v of yTicks) {
    el('line', { x1: box.l, x2: box.r, y1: ys(v), y2: ys(v), stroke: '#29334a' }, svg);
    el('text', { x: box.l - 8, y: ys(v) + 5, 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, String(v));
  }
  const ticks = tMax > 100 ? (tall ? [120, 80, 40, 0] : [120, 100, 80, 60, 40, 20, 0]) : [80, 60, 40, 20, 0];
  for (const t of ticks) {
    el('line', { x1: xs(t), x2: xs(t), y1: box.b, y2: box.b + 6, stroke: C.mute }, svg);
    el('text', { x: xs(t), y: box.b + (tall ? 30 : 15), 'text-anchor': t === 0 ? 'end' : 'middle', class: 't-s', fill: C.mute }, svg, t ? `${t}억 년 전` : '지금');
  }
  el('text', { x: box.l, y: box.t - (tall ? 12 : 10), class: 't-s', fill: C.mute }, svg, yLabel);
  const boxClip = el('clipPath', { id: 'plot-box' }, defs);
  el('rect', { x: box.l, y: box.t, width: box.r - box.l, height: box.b - box.t }, boxClip);
  return { box, xs, ys, defs, xA };
}


function buildSpeed() {
  const svg = $('speed'), tall = small(), H = tall ? 508 : 248;
  const { box, xs, ys, defs, xA } = graphFrame(svg, tall, H, { tMax: T_MAX, yr: [0, 1.8], yTicks: [0, 0.5, 1, 1.5], yLabel: '팽창 속도 (현재 = 1)' });
  const pts = OURS_HISTORY.filter((p, i) => p.t < T_MAX && i % 3 === 0).map((p) => [xs(p.t), ys(p.v)]);
  pts.push([xs(T_MAX), ys(speedAtTime(T_MAX))]);
  const yc = ys(1), y0 = ys(0);
  const plot = el('g', { 'clip-path': 'url(#plot-box)' }, svg);
  const gap = pathOf([...pts, [box.l, yc], [box.r, yc]]) + 'Z';
  const above = el('clipPath', { id: 'above' }, defs);
  const below = el('clipPath', { id: 'below' }, defs);
  el('rect', { x: box.l, y: box.t, width: box.r - box.l, height: yc - box.t }, above);
  el('rect', { x: box.l, y: yc, width: box.r - box.l, height: box.b - yc }, below);
  el('path', { d: gap, fill: C.slow, opacity: 0.35, 'clip-path': 'url(#below)' }, plot);
  el('path', { d: gap, fill: C.fast, opacity: 0.35, 'clip-path': 'url(#above)' }, plot);

  const hatch = el('pattern', { id: 'hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
  el('line', { x1: 0, y1: 0, x2: 0, y2: 9, stroke: C.coast, 'stroke-width': 3, opacity: 0.6 }, hatch);
  const clipArea = el('clipPath', { id: 'area-ours' }, defs);
  const rO = el('rect', { y: box.t, width: 0, height: box.b - box.t }, clipArea);
  el('path', { d: pathOf([...pts, [box.l, y0], [box.r, y0]]) + 'Z', fill: C.ours, opacity: 0.26, 'clip-path': 'url(#area-ours)' }, plot);
  const rC = el('rect', { y: yc, height: y0 - yc, width: 0, fill: 'url(#hatch)', stroke: C.coast, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }, plot);
  const eO = el('line', { y1: box.t, y2: box.b, stroke: C.ours, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, plot);
  const eC = el('line', { y1: box.t, y2: box.b, stroke: C.coast, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, plot);

  el('line', { x1: box.l, x2: box.r, y1: yc, y2: yc, stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, plot);
  el('path', { d: pathOf(pts), stroke: C.ours, 'stroke-width': 3, fill: 'none' }, plot);
  el('circle', { cx: xA, cy: ys(speedAtTime(T_ACC)), r: 4, fill: '#fff' }, plot);
  el('circle', { cx: xs(T_EQV), cy: yc, r: 4, fill: '#fff' }, plot);
  const dO = el('circle', { r: 6, fill: C.ours, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const dC = el('circle', { r: 6, fill: C.coast, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  G = { xs, ys, rO, rC, eO, eC, dO, dC };
}

function buildSize() {
  const svg = $('speed'), tall = small(), H = tall ? 508 : 248;
  const lesson = isLesson(), tMax = lesson ? LESSON_T_MAX : T_MAX;
  const { box, xs, ys } = graphFrame(svg, tall, H, lesson
    ? { tMax, yr: [0.4, 1.06], yTicks: [0.5, 0.75, 1], yLabel: '우주 크기 (오늘 = 1)' }
    : { tMax, yr: [0, 1.08], yTicks: [0, 0.25, 0.5, 0.75, 1], yLabel: '우주 크기 (오늘 = 1)' });
  const a = K.ours.emit.scale;
  const pts = OURS_HISTORY.filter((p, i) => p.t < tMax && i % 3 === 0).map((p) => [xs(p.t), ys(1 / (1 + p.z))]);
  pts.push([xs(tMax), ys(aAtTime('ours', tMax / 10))]);
  el('line', { x1: box.l, y1: ys(aAtTime('coast', tMax / 10)), x2: box.r, y2: ys(1),
    stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '7 5', 'clip-path': 'url(#plot-box)' }, svg);
  el('path', { d: pathOf(pts), stroke: C.ours, 'stroke-width': 3, fill: 'none', 'clip-path': 'url(#plot-box)' }, svg);

  // 금색: 빛이 출발할 때의 크기 → 오늘의 크기 1 (파장도 같은 배율로 늘어난다)
  const y = ys(a), y1 = ys(1);
  el('line', { x1: box.l, x2: box.r, y1: y, y2: y, stroke: C.gold, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);
  // 자유 탐구: 오른쪽은 곡선이 금색 선 위에 있으므로, 공간이 있으면 선 아래에 적는다
  const under = a > 0.3;
  el('text', lesson ? { x: box.l + 8, y: y - 9, class: 't-m', fill: C.gold }
    : { x: box.r - 8, y: under ? y + (tall ? 30 : 20) : y - 9, 'text-anchor': 'end', class: 't-m', fill: C.gold },
    svg, `출발할 때 크기 ${a.toFixed(2)}`);
  el('circle', { cx: box.r, cy: y1, r: 5, fill: C.gold }, svg);
  el('text', { x: box.r - 7, y: y1 - 11, 'text-anchor': 'end', class: 't-s', fill: C.gold }, svg, '오늘 1');
  if (lesson) {
    const xb = box.r - (tall ? 14 : 10);
    el('path', { d: `M ${xb} ${y} V ${y1 + 9} M ${xb - 5} ${y1 + 15} L ${xb} ${y1 + 6} L ${xb + 5} ${y1 + 15}`, stroke: C.gold, 'stroke-width': 2, fill: 'none' }, svg);
    el('text', { x: xb - 8, y: (y + y1) / 2 + 6, 'text-anchor': 'end', class: 't-m', fill: C.gold }, svg, `${(1 + K.z).toFixed(1)}배`);
  }

  // 수업: 걸린 시간 막대가 빛이 출발한 때부터 지금까지 자란다. 자유 탐구: 출발한 때만 표시
  // 자유 탐구는 곡선이 지나지 않는 위쪽에 출발한 때를 적는다. 글자를 점선 왼쪽에 쓸 때는 오른쪽 점선(나중에 출발)을
  // 윗줄에 두어 글자가 다른 점선을 가로지르지 않게 한다.
  const bars = [], leftLabels = xs(emitTime(K.ours)) - box.l > (tall ? 170 : 110);
  MODELS.forEach((key, i) => {
    const t = emitTime(K[key]), x = xs(t), color = C[key];
    const row = leftLabels ? MODELS.length - 1 - i : i;
    const yb = lesson ? box.b - (tall ? 24 + i * 50 : 16 + i * 29) : box.t + (tall ? 28 + row * 34 : 18 + row * 22);
    el('circle', { cx: x, cy: y, r: 5.5, fill: color }, svg);
    el('path', { d: `M ${x} ${y} V ${yb}`, stroke: color, 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: 0.8 }, svg);
    if (!lesson) {
      el('text', { x: leftLabels ? x - 8 : x + 8, y: yb, 'text-anchor': leftLabels ? 'end' : 'start', class: 't-s', fill: color }, svg, `${t.toFixed(1)}억 년 전`);
      return;
    }
    const line = el('line', { x1: x, x2: x, y1: yb, y2: yb, stroke: color, 'stroke-width': tall ? 6 : 4, 'stroke-linecap': 'round' }, svg);
    const text = el('text', { x: x + 8, y: yb - (tall ? 12 : 8), class: 't-s', fill: color }, svg, '');
    bars.push({ key, t, x, line, text });
  });
  const dO = el('circle', { r: 6, fill: C.ours, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const dC = el('circle', { r: 6, fill: C.coast, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  G = { xs, ys, dO, dC, bars };
}

function buildGraph() {
  const size = st.view === 'size';
  $('graph-title').textContent = size ? '시간에 따른 우주 크기' : '시간에 따른 팽창 속도';
  $('speed').setAttribute('aria-label', size
    ? '두 우주의 크기가 시간에 따라 커지는 그래프. 빛이 출발할 때의 크기에서 오늘의 크기 1이 될 때까지 걸린 시간을 비교합니다.'
    : '우리 우주는 청록색 곡선, 등속 팽창은 주황색 가로선으로 표시한 팽창 속도 그래프');
  document.querySelectorAll('#view [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === st.view)));
  if (size) buildSize();
  else buildSpeed();
}

function makeCps() {
  const emits = MODELS.map((key) => ({ key, T: K[key].emit.lookbackGyr })).sort((a, b) => b.T - a.T);
  CPS = [...emits, { T: 0 }];
  $('cps').innerHTML = CPS.map((c, i) => {
    const text = c.key ? `${i === 0 ? '①' : '②'} ${UNIVERSES[c.key].name} 빛 출발` : '③ 오늘 도착';
    const time = c.key ? ` <small>${(10 * c.T).toFixed(1)}억 년 전</small>` : '';
    return `<button type="button" class="cp" data-i="${i}">${text}${time}</button>`;
  }).join('');
}

function dist(key) { return emitDistance(K[key]); }
const cpAt = () => CPS.find((c) => Math.abs(c.T - st.T) < EPS);
const nextCp = () => CPS.find((c) => c.T < st.T - EPS);
const prevCp = () => CPS.findLast((c) => c.T > st.T + EPS);

function buildRace() {
  const svg = $('race'); clear(svg);
  const tall = small(), distances = showDistances(), ruler = distances && !isLesson();
  const H = ruler ? (tall ? 540 : 262) : (tall ? 440 : 226);
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const xE = 596, x0 = 40, rE = tall ? 18 : 12;
  const chiMax = Math.max(K.ours.emit.comovingMpc, K.coast.emit.comovingMpc);
  const S = (xE - x0 - 20) / chiMax;
  const defs = el('defs', {}, svg);
  const mkImg = (id, href, crop) => {
    const p = el('pattern', { id, width: 1, height: 1, patternContentUnits: 'objectBoundingBox' }, defs);
    el('image', { href, x: -crop, y: -crop, width: 1 + 2 * crop, height: 1 + 2 * crop, preserveAspectRatio: 'xMidYMid slice' }, p);
  };
  mkImg('img-sn', './assets/tycho.webp', 0.2); mkImg('img-earth', './assets/earth.webp', 0);
  for (const [id, color] of [['supernova-halo', '#c38df7'], ['earth-halo', '#75bbff']]) {
    const halo = el('radialGradient', { id }, defs);
    for (const [offset, opacity] of [[0, 0.4], [0.55, 0.24], [1, 0]]) {
      el('stop', { offset, 'stop-color': color, 'stop-opacity': opacity }, halo);
    }
  }
  const lanes = [['coast', tall ? 120 : 68], ['ours', tall ? 306 : 165]].map(([key, y]) => {
    const j = K[key], color = C[key];
    el('text', { x: 14, y: y - (tall ? 62 : 35), class: 't-m', fill: color }, svg, UNIVERSES[key].name);
    const tTxt = el('text', { x: 626, y: y - (tall ? 62 : 35), 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, '');
    // 공간 눈금: 공간에 붙어 함께 벌어진다
    const tg = el('g', {}, svg), step = chiMax / 10;
    for (let k = 0; k <= 30; k++) el('line', { x1: xE - S * k * step, x2: xE - S * k * step, y1: y - (tall ? 26 : 17), y2: y + (tall ? 26 : 17), stroke: '#2b3d58', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, tg);
    const right = xE - 4 * S * step, left = right - S * step;
    const tickTop = y - (tall ? 25 : 16), tickBottom = y + (tall ? 25 : 16);
    const linkedRuler = el('g', { class: 'linked-ruler' }, tg);
    el('rect', { x: left, y: tickTop, width: right - left, height: tickBottom - tickTop }, linkedRuler);
    el('path', { d: `M ${left} ${tickTop} V ${tickBottom} M ${right} ${tickTop} V ${tickBottom}` }, linkedRuler);
    el('title', {}, linkedRuler, '공간이 팽창하며 늘어나는 눈금 한 칸');
    el('line', { x1: x0 - 30, x2: xE, y1: y, y2: y, stroke: '#2b3d58' }, svg);
    // 빛을 낸 곳 + 그 순간 지구까지 거리 (빛을 낸 뒤에 나타난다)
    const startX = xE - S * j.emit.properMpc, xR = xE - rE - 5, yb = y + (tall ? 42 : 20);
    const emitG = el('g', { opacity: 0 }, svg);
    el('line', { x1: startX, x2: startX, y1: y - (tall ? 30 : 20), y2: yb, stroke: color, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, emitG);
    el('line', { x1: startX, x2: xR, y1: yb, y2: yb, stroke: color, 'stroke-width': 2.5 }, emitG);
    for (const x of [startX, xR]) el('line', { x1: x, x2: x, y1: yb - 7, y2: yb + 7, stroke: color, 'stroke-width': 2.5 }, emitG);
    const label = `빛을 낸 순간 지구까지 ${dist(key).toFixed(1)}억 광년`, fit = xR - startX > label.length * (tall ? 22 : 15);
    const bTxt = el('text', { x: fit ? (startX + xR) / 2 : xR, y: yb + (tall ? 28 : 16), 'text-anchor': fit ? 'middle' : 'end', class: 't-s', fill: color }, emitG, label);
    const trail = el('line', { y1: y, y2: y, stroke: color, 'stroke-width': 3, opacity: 0.5 }, svg);
    const flash = el('circle', { cy: y, r: tall ? 30 : 25, fill: 'none', stroke: C.gold, 'stroke-width': 3, opacity: 0 }, svg);
    const snHalo = el('circle', { cy: y, r: tall ? 29 : 22, fill: 'url(#supernova-halo)' }, svg);
    const sn = el('circle', { cy: y, r: tall ? 16 : 11, fill: 'url(#img-sn)', stroke: '#e3aaf8', 'stroke-width': 1.5 }, svg);
    el('circle', { cx: xE, cy: y, r: 2.05 * rE, fill: 'url(#earth-halo)' }, svg);
    el('circle', { cx: xE, cy: y, r: rE, fill: 'url(#img-earth)', stroke: '#82d6ff', 'stroke-width': 1.5 }, svg);
    const waveHalo = el('path', { d: '', 'stroke-width': 8, opacity: 0.18, fill: 'none', 'stroke-linecap': 'round' }, svg);
    const wave = el('path', { d: '', 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' }, svg);
    const wTxt = el('text', { y: y - (tall ? 36 : 18), 'text-anchor': 'middle', class: 't-s', fill: C.gold }, svg, '');
    return { key, j, y, color, tTxt, tg, trail, flash, snHalo, sn, waveHalo, wave, wTxt, startX, emitG, bTxt };
  });
  const clock = el('text', { x: 320, y: tall ? 30 : 15, 'text-anchor': 'middle', class: 't-m', fill: '#fff' }, svg, '');
  R = { lanes, xE, S, clock, marks: {} };
  if (!ruler) return;
  // 아래 자(자유 탐구): 빛을 낸 순간 지구까지 거리. 차이가 작아도 보이도록 두 점 사이만 늘려 그린다 (배율 표시)
  const [c, o] = lanes, pct = (K.distanceRatio - 1) * 100, diff = Math.abs(dist('ours') - dist('coast'));
  const gapPx = Math.abs(o.startX - c.startX), mid = (o.startX + c.startX) / 2;
  const zoom = gapPx >= 120 ? 1 : [2, 5, 10, 20, 50, 100, 200].find((m) => gapPx * m >= 120) || 200;
  const yZ = H - (tall ? 22 : 16), cx = 320;
  el('text', { x: 14, y: yZ - (tall ? 72 : 23), class: 't-s', fill: C.mute }, svg, `빛을 낸 순간 지구까지 거리${zoom > 1 ? ` (×${zoom} 확대)` : ''}`);
  const diffTxt = el('text', { x: tall ? 14 : 626, y: yZ - (tall ? 40 : 23), 'text-anchor': tall ? 'start' : 'end', class: 't-s', fill: C.gold, opacity: 0 }, svg,
    diff < 0.05 ? '거의 같은 거리' : `우리 우주가 ${diff.toFixed(1)}억 광년 (${Math.abs(pct).toFixed(1)}%) ${pct > 0 ? '더 멀리서' : '더 가까이서'}`);
  el('line', { x1: 40, x2: 600, y1: yZ, y2: yZ, stroke: '#2b3d58', 'stroke-width': 2 }, svg);
  const zx = (x) => clamp(cx + zoom * (x - mid), 60, 580);
  const zC = zx(c.startX), zO = zx(o.startX);
  const diffLine = el('line', { x1: Math.min(zC, zO), x2: Math.max(zC, zO), y1: yZ, y2: yZ, stroke: C.gold, 'stroke-width': 4, opacity: 0 }, svg);
  const marks = {};
  [[c, zC, `등속 ${dist('coast').toFixed(1)}억 광년`], [o, zO, `우리 우주 ${dist('ours').toFixed(1)}억 광년`]].forEach(([L, x, label]) => {
    const g = el('g', { opacity: 0 }, svg);
    el('circle', { cx: x, cy: yZ, r: tall ? 9 : 7, fill: L.color, stroke: '#0b1326', 'stroke-width': 2 }, g);
    const left = L.key === (zC <= zO ? 'coast' : 'ours');
    el('text', { x: left ? x - 14 : x + 14, y: yZ + 5, 'text-anchor': left ? 'end' : 'start', class: 't-s', fill: L.color }, g, label);
    marks[L.key] = g;
  });
  Object.assign(R, { marks, diffTxt, diffLine });
}

function updateBars(live) {
  const t = 10 * st.T;
  for (const bar of G.bars) {
    const now = live[bar.key], name = UNIVERSES[bar.key].name;
    const waiting = now.phase === 'waiting', elapsed = bar.t - t;
    bar.line.setAttribute('x2', waiting ? bar.x : G.xs(Math.max(0, t)));
    bar.line.setAttribute('opacity', waiting ? 0 : 1);
    bar.text.textContent = waiting ? ''
      : now.phase === 'arrived' ? `${name} ${bar.t.toFixed(1)}억 년 걸림`
      : elapsed < 0.05 ? `${name} 빛 출발 (${bar.t.toFixed(1)}억 년 전)`
      : `${name} ${elapsed.toFixed(1)}억 년째`;
  }
}

function updateGraph(live) {
  const speed = st.view === 'speed', t = 10 * st.T;
  const increases = {};

  for (const key of MODELS) {
    const j = K[key], now = live[key], waiting = now.phase === 'waiting';
    const dot = key === 'ours' ? G.dO : G.dC;
    dot.setAttribute('cx', G.xs(t));
    dot.setAttribute('cy', G.ys(speed ? (key === 'ours' ? speedAtTime(t) : 1) : now.a));
    dot.setAttribute('opacity', waiting || (!speed && t === 0) ? 0 : 1);

    if (speed) {
      const startX = G.xs(10 * j.emit.lookbackGyr);
      const rect = key === 'ours' ? G.rO : G.rC;
      const line = key === 'ours' ? G.eO : G.eC;
      rect.setAttribute('x', startX);
      rect.setAttribute('width', Math.max(0, G.xs(t) - startX));
      line.setAttribute('x1', startX);
      line.setAttribute('x2', startX);
      increases[key] = Math.max(0, now.a - j.emit.scale);
    }
  }

  if (!speed) updateBars(live);
  $('graph-note').textContent = speed
    ? `색칠한 넓이 = 빛이 출발한 뒤 우주가 커진 양 · 우리 우주 ${increases.ours.toFixed(2)} · 등속 팽창 ${increases.coast.toFixed(2)}`
    : '곡선의 기울기가 우주가 커지는 빠르기입니다. 오늘(오른쪽 끝)은 두 우주의 빠르기가 같습니다.';
}

function updateRace(live) {
  const at = cpAt(), tall = small(), distances = showDistances();
  for (const lane of R.lanes) {
    const now = live[lane.key], te = lane.j.emit.lookbackGyr;
    const waiting = now.phase === 'waiting';
    lane.tg.setAttribute('transform', `translate(${R.xE} 0) scale(${now.a} 1) translate(${-R.xE} 0)`);
    const xS = R.xE - R.S * now.sourceMpc, xP = R.xE - R.S * now.photonMpc;
    lane.sn.setAttribute('cx', xS);
    lane.snHalo.setAttribute('cx', xS);
    lane.flash.setAttribute('cx', xS);
    lane.flash.setAttribute('opacity', waiting ? 0 : clamp(1 - now.elapsedGyr / 0.3, 0, 1));
    lane.trail.setAttribute('x1', xS);
    lane.trail.setAttribute('x2', waiting ? xS : xP);
    const lam = (tall ? 12 : 10) * now.stretch;
    const len = Math.min(3 * lam, Math.max(0, xP - xS));
    const wavelength = EMITTED_NM * now.stretch;
    if (!waiting && len > 1) {
      const pts = Array.from({ length: 61 }, (_, i) => {
        const q = i * len / 60;
        return [xP - q, lane.y - 12 * Math.sin(2 * Math.PI * q / lam)];
      });
      const d = pathOf(pts);
      const glowing = waveColor(wavelength);
      lane.waveHalo.setAttribute('d', d);
      lane.waveHalo.setAttribute('stroke', glowing);
      lane.wave.setAttribute('d', d);
      lane.wave.setAttribute('stroke', glowing);
      lane.wave.setAttribute('stroke-dasharray', wavelength >= 780 ? '5 3' : '');
    } else {
      lane.waveHalo.setAttribute('d', '');
      lane.wave.setAttribute('d', '');
    }
    lane.wTxt.setAttribute('x', clamp(xP - lam * 1.5, 135, 540));
    lane.wTxt.textContent = waiting ? '' : `파장 ${nm(wavelength)} nm${wavelength >= 780 ? ' · 적외선' : ''}`;
    lane.emitG.setAttribute('opacity', distances && !waiting ? 1 : 0);
    lane.bTxt.setAttribute('class', at?.key === lane.key ? 't-m' : 't-s');
    R.marks[lane.key]?.setAttribute('opacity', waiting ? 0 : 1);

    if (waiting) lane.tTxt.textContent = `${(10 * (st.T - te)).toFixed(1)}억 년 뒤 빛 출발`;
    else if (now.phase === 'arrived') lane.tTxt.textContent = `${(10 * te).toFixed(1)}억 년 걸려 도착`;
    else if (now.elapsedGyr < EPS) lane.tTxt.textContent = '빛을 내는 순간';
    else lane.tTxt.textContent = `출발 뒤 ${(10 * now.elapsedGyr).toFixed(1)}억 년`;
  }
  const both = MODELS.every((key) => live[key].phase !== 'waiting');
  R.diffTxt?.setAttribute('opacity', both ? 1 : 0);
  R.diffLine?.setAttribute('opacity', both ? 1 : 0);
  const stop = CPS.indexOf(at);
  R.clock.textContent = st.T === 0 ? '오늘 · 같은 파장으로 도착'
    : stop >= 0 ? `${stop === 0 ? '첫 번째 빛 출발' : '두 번째 빛 출발'} · ${(10 * st.T).toFixed(1)}억 년 전`
    : `같은 시계 · 약 ${(10 * st.T).toFixed(1)}억 년 전`;
}

function updateExplore(live) {
  const table = `<table class="tbl">
    <thead><tr><th scope="col">우주 모형</th><th scope="col">빛을 낸 순간 지구까지</th><th scope="col">출발 뒤 흐른 시간</th>
    <th scope="col">빛의 속력 × 시간</th><th scope="col">파장</th></tr></thead>
    <tbody>${MODELS.map((key) => {
      const now = live[key];
      const t = (10 * now.elapsedGyr).toFixed(1);
      const cells = now.phase === 'waiting'
        ? '<td class="wait" colspan="4">아직 빛을 내기 전</td>'
        : `<td><b>${dist(key).toFixed(1)}</b>억 광년</td><td>${t}억 년</td><td>${t}억 광년</td><td>${nm(EMITTED_NM * now.stretch)} nm</td>`;
      return `<tr><th scope="row" class="model-${key}">${UNIVERSES[key].name}</th>${cells}</tr>`;
    }).join('')}</tbody>
  </table>`;
  let explanation = '시점을 차례로 눌러 두 모형의 빛이 출발하고 도착하는 모습을 확인해 보세요.';
  if (st.T === 0) {
    const distance = (100 * Math.abs(K.distanceRatio - 1)).toFixed(1);
    const brightness = (100 * Math.abs(K.fluxRatio - 1)).toFixed(1);
    const far = K.distanceRatio > 1, dimmer = K.fluxRatio < 1;
    let result = Math.abs(K.distanceRatio - 1) < 0.0005
      ? '두 모형에서 빛을 낸 곳까지의 거리가 거의 같습니다.'
      : `우리 우주에서는 초신성이 약 <b>${distance}% ${far ? '더 멀리서' : '더 가까이서'}</b> 빛을 냈습니다.`;
    result += Math.abs(K.deltaMag) < 0.005
      ? ' 오늘 보이는 밝기는 등속 팽창으로 예상한 밝기와 거의 같습니다.'
      : ` 같은 밝기로 빛을 냈다면 오늘 등속 팽창 예상보다 <b>${K.fluxRatio >= 1.5 ? `약 ${K.fluxRatio.toFixed(1)}배 밝게` : `약 ${brightness}% ${dimmer ? '더 어둡게' : '더 밝게'}`}</b> 보입니다.`;
    if (far && !dimmer) result += ' <span class="dim">(빛을 낸 곳은 더 멀지만, 기준인 텅 빈 우주는 공간이 휘어 있어 빛이 더 넓게 퍼지므로 우리 우주 쪽이 더 밝습니다.)</span>';
    explanation = `오늘 두 빛은 <b>${nm(EMITTED_NM * (1 + K.z))} nm</b>로 도착합니다. ${result}`;
  }
  $('result').innerHTML = `<div>${table}</div><p class="explain">${explanation}</p>`;
  $('t-out').textContent = `약 ${Math.round(st.t)}억 년 전 (z = ${K.z.toFixed(2)})`;
  $('t').value = Math.round(st.t);
  document.querySelectorAll('#presets [data-z]').forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.z - K.z) < 0.02)));
}

function updatePlayback() {
  const index = CPS.indexOf(cpAt());
  const next = nextCp();
  $('lesson-play').textContent = st.T === 0 ? '처음 출발로' : '다음 시점 →';
  $('play').textContent = st.play ? '잠깐 멈춤' : !next ? '처음부터 ↻' : index < 0 ? '계속 →' : '다음 시점 →';
  $('prev').disabled = !prevCp() && !st.play;
  $('stop').disabled = index === 0 && !st.play;
  document.querySelectorAll('#cps [data-i]').forEach((b, i) => {
    if (i === index) b.setAttribute('aria-current', 'step');
    else b.removeAttribute('aria-current');
  });
}

function update() {
  const live = Object.fromEntries(MODELS.map((key) => [key, journeyAtTime(K[key], st.T)]));
  updateGraph(live);
  if (!$('race-card').hidden) updateRace(live);
  if (!isLesson()) updateExplore(live);
  if (isLesson() && CUES[cueIndex].stop !== undefined) {
    const panel = $('lesson-result');
    const reveal = st.T <= EPS;
    if (reveal && panel.hidden) {
      panel.hidden = false;
      enterPanel(panel, 15);
    } else panel.hidden = !reveal;
  }
  updatePlayback();
}

function redraw() {
  buildGraph();
  if (!$('race-card').hidden) buildRace();
  update();
}

function setCase(z, displayTime) {
  st.play = null;
  K = compare(z);
  st.t = emitTime(K.ours);
  makeCps();
  st.T = displayTime ?? CPS[0].T;
  $('comparison-z').textContent = `z = ${K.z.toFixed(2)}`;
  if (isLesson()) $('lesson-result').innerHTML = lessonResult(scene().id, K);
  redraw();
}

// ── 4장면: 같은 비율로 커지는 단계마다 더 걸린 시간 (막대)과 그 평균 ─────────
let stepsK = 0;

function buildSteps() {
  const svg = $('steps-graph'); clear(svg);
  const tall = small(), H = tall ? 540 : 336;
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const box = tall ? { l: 84, r: 612, t: 112, b: 432 } : { l: 60, r: 616, t: 74, b: 270 };
  const n = STEPS.length, w = (box.r - box.l) / n, pad = w * 0.14;
  const ys = lin(0, 0.18, box.b, box.t), y0 = ys(0);
  const xT = box.l + w * Math.log(1 + TRANSITION_Z) / STEP_LOG;

  el('rect', { x: box.l, y: box.t, width: xT - box.l, height: box.b - box.t, fill: '#d6336c', opacity: 0.1 }, svg);
  el('rect', { x: xT, y: box.t, width: box.r - xT, height: box.b - box.t, fill: '#6b9a10', opacity: 0.1 }, svg);
  el('line', { x1: xT, x2: xT, y1: box.t - 4, y2: box.b, stroke: '#8792a8', 'stroke-dasharray': '3 4' }, svg);
  const yEra = box.t - (tall ? 14 : 10);
  el('text', { x: (box.l + xT) / 2, y: yEra, 'text-anchor': 'middle', class: 't-m', fill: C.accel }, svg, tall ? '가속 시기' : '가속 팽창 시기');
  el('text', { x: (xT + box.r) / 2, y: yEra, 'text-anchor': 'middle', class: 't-m', fill: C.decel }, svg, tall ? '감속 시기' : '감속 팽창 시기');
  el('text', { x: box.l - 4, y: box.t - (tall ? 62 : 42), class: 't-s', fill: '#c9d3e6' }, svg, '그 단계에서 등속 팽창보다 더 걸린 시간');

  for (const v of [0.05, 0.1, 0.15]) el('line', { x1: box.l, x2: box.r, y1: ys(v), y2: ys(v), stroke: '#29334a' }, svg);
  for (const v of [0, 0.05, 0.1, 0.15]) {
    el('text', { x: box.l - 8, y: ys(v) + 5, 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, v ? `+${Math.round(100 * v)}%` : '0');
  }
  el('line', { x1: box.l, x2: box.r, y1: y0, y2: y0, stroke: C.coast, 'stroke-width': 2, 'stroke-dasharray': '7 5' }, svg);

  const bars = STEPS.map((step, i) => {
    const x = box.l + i * w + pad, width = w - 2 * pad, top = ys(step.extra);
    el('rect', { x, y: top, width, height: y0 - top, fill: 'none', stroke: '#51627c', 'stroke-dasharray': '3 3', opacity: 0.55 }, svg);
    const rect = el('rect', { x, y: y0, width, height: 0, rx: 2, fill: C.ours, opacity: 0.88 }, svg);
    const text = el('text', { x: x + width / 2, y: top - (tall ? 9 : 6), 'text-anchor': 'middle', class: 't-s', fill: C.ours, opacity: 0 },
      svg, tall ? `+${Math.round(100 * step.extra)}` : `+${(100 * step.extra).toFixed(1)}`);
    const xr = box.l + (i + 1) * w;
    el('line', { x1: xr, x2: xr, y1: box.b, y2: box.b + 6, stroke: C.mute }, svg);
    el('text', { x: xr, y: box.b + (tall ? 30 : 20), 'text-anchor': 'middle', class: 't-s', fill: C.mute }, svg, String(Math.round(step.time)));
    return { rect, text, top };
  });
  el('text', { x: box.l, y: box.b + (tall ? 30 : 20), 'text-anchor': 'middle', class: 't-s', fill: C.mute }, svg, '지금');
  el('text', { x: (box.l + box.r) / 2, y: box.b + (tall ? 66 : 44), 'text-anchor': 'middle', class: 't-s', fill: '#c9d3e6' }, svg,
    tall ? '빛이 출발한 때 (억 년 전) · 오른쪽 = 과거' : '빛이 출발한 때 (억 년 전) · 한 칸 = 우주가 약 11% 커지는 단계 · 오른쪽으로 갈수록 과거');

  const avg = el('path', { d: '', stroke: C.gold, 'stroke-width': tall ? 5 : 3.5, fill: 'none', 'stroke-linejoin': 'round' }, svg);
  const dot = el('circle', { r: tall ? 9 : 6, fill: C.gold, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const label = el('text', { class: 't-m', fill: C.gold, stroke: '#101524', 'stroke-width': 5, 'paint-order': 'stroke' }, svg, '');
  HS = { box, w, ys, y0, bars, avg, dot, label, tall };
}

function placeSteps(k) {
  stepsK = k;
  const { box, w, ys, y0, bars, tall } = HS;
  const full = Math.floor(k + 1e-9), part = k - full;
  const pts = [];
  bars.forEach((bar, i) => {
    const f = i < full ? 1 : i === full ? part : 0;
    bar.rect.setAttribute('y', y0 - f * (y0 - bar.top));
    bar.rect.setAttribute('height', f * (y0 - bar.top));
    bar.text.setAttribute('opacity', f >= 1 ? 1 : 0);
    if (f > 0) {
      const before = i ? STEPS[i - 1].average : STEPS[0].extra;
      const y = ys(before + (STEPS[i].average - before) * f);
      pts.push([box.l + i * w, y], [box.l + (i + f) * w, y]);
    }
  });
  HS.avg.setAttribute('d', pts.length ? pathOf(pts) : '');
  const end = pts.at(-1);
  HS.dot.setAttribute('opacity', end ? 1 : 0);
  HS.label.textContent = '';
  if (!end) return;
  HS.dot.setAttribute('cx', end[0]);
  HS.dot.setAttribute('cy', end[1]);
  const average = full >= 1 && part < 1e-6 ? STEPS[full - 1].average : null;
  if (average === null) return;
  const room = end[0] + (tall ? 190 : 130) < box.r;
  // 오른쪽에 자리가 없으면 막대 위의 빈 곳(오른쪽 위)에 둔다
  HS.label.setAttribute('x', room ? end[0] + 10 : box.r - 4);
  HS.label.setAttribute('y', room ? end[1] + 6 : ys(0.165));
  HS.label.setAttribute('text-anchor', room ? 'start' : 'end');
  HS.label.textContent = `평균 ${(100 * average).toFixed(1)}%`;
}

function showSteps(index, animate, fromZero) {
  const target = STEP_STOPS[index].count, from = fromZero ? 0 : stepsK;
  $('steps-info').innerHTML = stepInfo(index);
  if (animate) enterPanel($('steps-info'), 15);
  const draw = (k) => placeSteps(k === 1 ? target : from + (target - from) * k);
  if (animate && Math.abs(target - from) > 1e-6) runCue(250 + 520 * Math.abs(target - from), draw);
  else draw(1);
}

// ── 5장면: 보충 자료 그래프 (등속 팽창 예상과의 밝기 차이) ─────────────
let handoutCurve, handoutZ = 0;

// [z, 밝기 차이(등급), 출발한 곳 차이만 따진 등급 차이]
function curveAt(z) {
  handoutCurve ??= [[0, 0, 0], ...Array.from({ length: 80 }, (_, i) => {
    const zi = 0.02 * (i + 1), c = compare(zi);
    return [zi, c.deltaMag, c.distanceMag];
  })];
  const k = clamp(z / 0.02, 0, handoutCurve.length - 1), i = Math.min(Math.floor(k), handoutCurve.length - 2), w = k - i;
  const a = handoutCurve[i], b = handoutCurve[i + 1];
  return [z, a[1] + (b[1] - a[1]) * w, a[2] + (b[2] - a[2]) * w];
}
const deltaAt = (z) => curveAt(z)[1];

function buildHandout() {
  const svg = $('handout-graph'); clear(svg);
  curveAt(0);
  const tall = small(), H = tall ? 566 : 372;
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const box = tall ? { l: 84, r: 612, t: 112, b: 474 } : { l: 62, r: 616, t: 74, b: 318 };
  const xs = lin(0, 1.6, box.l, box.r), ys = lin(-0.1, 0.3, box.b, box.t);
  const xT = xs(TRANSITION_Z), y0 = ys(0), xZero = xs(EQUAL_BRIGHTNESS_Z);
  const line = (tall ? 30 : 20);

  // 빛이 출발한 시기: 가속(분홍) · 감속(초록)
  el('rect', { x: box.l, y: box.t, width: xT - box.l, height: box.b - box.t, fill: '#d6336c', opacity: 0.11 }, svg);
  el('rect', { x: xT, y: box.t, width: box.r - xT, height: box.b - box.t, fill: '#6b9a10', opacity: 0.11 }, svg);
  el('line', { x1: xT, x2: xT, y1: box.t, y2: box.b, stroke: '#8792a8', 'stroke-dasharray': '3 4' }, svg);
  el('text', { x: (box.l + xT) / 2, y: box.t + line, 'text-anchor': 'middle', class: 't-s era-label', fill: C.accel }, svg, tall ? '가속 시기 출발' : '가속 팽창 시기에 출발한 빛');
  el('text', { x: (xT + box.r) / 2, y: box.t + line, 'text-anchor': 'middle', class: 't-s era-label', fill: C.decel }, svg, tall ? '감속 시기 출발' : '감속 팽창 시기에 출발한 빛');
  el('text', { x: xT + 6, y: box.b - (tall ? 12 : 8), class: 't-s', fill: C.mute }, svg, tall ? `전환 약 ${Math.round(TRANSITION_TIME)}억 년 전` : `감속 → 가속 전환 약 ${Math.round(TRANSITION_TIME)}억 년 전`);

  // 축
  for (const v of [-0.1, 0.1, 0.2, 0.3]) {
    el('line', { x1: box.l, x2: box.r, y1: ys(v), y2: ys(v), stroke: '#29334a' }, svg);
  }
  for (const v of [-0.1, 0, 0.1, 0.2, 0.3]) {
    el('text', { x: box.l - 8, y: ys(v) + 5, 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, v === 0 ? '0' : `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1)}`);
  }
  el('text', { transform: `translate(${tall ? 22 : 16} ${(box.t + box.b) / 2}) rotate(-90)`, 'text-anchor': 'middle', class: 't-s', fill: '#c9d3e6' }, svg, '등속 팽창 예상과의 차이 (등급)');
  for (let k = 0; k <= 8; k += tall ? 2 : 1) {
    const z = 0.2 * k, x = xs(z);
    el('line', { x1: x, x2: x, y1: box.b, y2: box.b + 6, stroke: C.mute }, svg);
    el('text', { x, y: box.b + (tall ? 30 : 20), 'text-anchor': 'middle', class: 't-s', fill: C.mute }, svg, z.toFixed(1));
  }
  el('text', { x: (box.l + box.r) / 2, y: box.b + (tall ? 64 : 42), 'text-anchor': 'middle', class: 't-s', fill: '#c9d3e6' }, svg, '적색편이 z (클수록 먼 과거 →)');
  for (const z of tall ? [0.5, 1.0, 1.5] : [0.1, 0.3, 0.5, 0.7, 1.0, 1.3, 1.5]) {
    const x = xs(z);
    el('line', { x1: x, x2: x, y1: box.t - 6, y2: box.t, stroke: C.mute }, svg);
    el('text', { x, y: box.t - (tall ? 14 : 10), 'text-anchor': 'middle', class: 't-s', fill: C.mute }, svg, `${Math.round(timeOfZ(z))}억 년 전`);
  }
  el('text', { x: (box.l + box.r) / 2, y: box.t - (tall ? 52 : 34), 'text-anchor': 'middle', class: 't-s', fill: '#c9d3e6' }, svg, '그 초신성의 빛이 출발한 때');

  // 출발한 곳 차이만 따질 때(점선)와 실제 곡선 사이 = 기준 우주(텅 빈 우주)가 먼 빛을 더 퍼뜨린 효과
  const gap = el('g', { class: 'handout-gap' }, svg);
  const band = el('path', { d: '', fill: '#b9a2ff', opacity: 0.2 }, gap);
  el('path', { d: pathOf(handoutCurve.map(([z, , d]) => [xs(z), ys(d)])), stroke: '#d9ccff', 'stroke-width': 2, 'stroke-dasharray': '3 5', fill: 'none' }, gap);
  el('text', { x: box.r - 6, y: ys(0.235) + (tall ? 32 : 21), 'text-anchor': 'end', class: 't-s', fill: '#d9ccff' }, gap, tall ? '점선: 출발한 곳 차이만' : '↑ 점선: 출발한 곳 차이만 따질 때');
  const bandText = el('text', { x: xs(1.12), y: ys(0.15), 'text-anchor': 'middle', class: 't-s', fill: '#e6dcff' }, gap, '기준 우주 효과');

  // 0선과 읽는 법
  el('line', { x1: box.l, x2: box.r, y1: y0, y2: y0, stroke: C.coast, 'stroke-width': 2, 'stroke-dasharray': '7 5' }, svg);
  el('text', { x: box.l + 10, y: y0 + (tall ? 28 : 18), class: 't-s', fill: C.coast }, svg, '0선 = 등속 팽창으로 예상한 밝기');
  el('text', { x: box.l + 10, y: y0 + (tall ? 54 : 38), class: 't-s', fill: '#9fc4ff' }, svg, '↓ 아래로 갈수록 예상보다 밝다 = 가깝다');
  el('text', { x: box.l + 10, y: box.t + (tall ? 68 : 46), class: 't-s', fill: '#ffb3cd', stroke: '#1a1424', 'stroke-width': 4, 'paint-order': 'stroke' }, svg, '↑ 위로 갈수록 예상보다 어둡다 = 멀다');

  // 곡선: 전체(흐리게) + 지금까지 따라온 부분(밝게)
  const all = handoutCurve.map(([z, d]) => [xs(z), ys(d)]);
  el('path', { d: pathOf(all), stroke: C.ours, 'stroke-width': 2, opacity: 0.32, fill: 'none' }, svg);
  const trace = el('path', { d: '', stroke: C.ours, 'stroke-width': tall ? 5 : 3.5, fill: 'none', 'stroke-linecap': 'round' }, svg);
  el('circle', { cx: xZero, cy: y0, r: tall ? 8 : 6, fill: '#0b1326', stroke: '#fff', 'stroke-width': 2 }, svg);
  el('text', { x: xZero + (tall ? 12 : 9), y: y0 - (tall ? 14 : 10), class: 't-s', fill: '#fff' }, svg, `약 ${Math.round(ZERO_TIME)}억 년 전`);

  // 보충 자료의 번호
  const marks = HANDOUT_STOPS.map((stop) => {
    if (stop.z === null) return null;
    const x = xs(stop.z), y = ys(deltaAt(stop.z));
    const g = el('g', { class: 'handout-mark' }, svg);
    el('circle', { cx: x, cy: y, r: tall ? 7 : 5, fill: C.ours }, g);
    const below = stop.z > EQUAL_BRIGHTNESS_Z, origin = stop.z === 0;
    el('text', { x: origin ? x + (tall ? 12 : 9) : x, y: origin ? y - (tall ? 12 : 9) : below ? y + (tall ? 34 : 24) : y - (tall ? 16 : 12),
      'text-anchor': origin ? 'start' : 'middle', class: 't-m', fill: '#fff' }, g, stop.mark);
    return g;
  });

  const dev = el('line', { stroke: C.gold, 'stroke-width': tall ? 4 : 3, 'stroke-linecap': 'round' }, svg);
  const dot = el('circle', { r: tall ? 11 : 8, fill: C.gold, stroke: '#0b1326', 'stroke-width': 2.5 }, svg);
  HG = { xs, ys, y0, trace, dev, dot, marks, gap, band, bandText };
}

function placeHandout(z) {
  handoutZ = z;
  const d = deltaAt(z), x = HG.xs(z), y = HG.ys(d);
  const upto = handoutCurve.filter(([zi]) => zi < z);
  HG.trace.setAttribute('d', z > 0 ? pathOf([...upto.map(([zi, di]) => [HG.xs(zi), HG.ys(di)]), [x, y]]) : '');
  const end = curveAt(z);
  HG.band.setAttribute('d', z > 0 ? pathOf([
    ...upto.map(([zi, , gi]) => [HG.xs(zi), HG.ys(gi)]), [x, HG.ys(end[2])], [x, y],
    ...upto.slice().reverse().map(([zi, di]) => [HG.xs(zi), HG.ys(di)]),
  ]) + 'Z' : '');
  HG.bandText.setAttribute('opacity', z > 1.2 ? 1 : 0);
  HG.dot.setAttribute('cx', x);
  HG.dot.setAttribute('cy', y);
  for (const [k, v] of Object.entries({ x1: x, x2: x, y1: HG.y0, y2: y })) HG.dev.setAttribute(k, v);
  HG.dev.setAttribute('opacity', Math.abs(d) > 0.004 ? 1 : 0);
}

function markHandout(index) {
  HG.marks.forEach((mark, i) => mark?.classList.toggle('is-current', i === index));
  HG.gap.classList.toggle('is-shown', index >= GAP_STOP);
}

function showHandout(index, animate) {
  const stop = HANDOUT_STOPS[index];
  const target = stop.z ?? EQUAL_BRIGHTNESS_Z, from = handoutZ;
  $('handout-info').innerHTML = handoutInfo(index, target > 0 ? compare(target) : null);
  markHandout(index);
  if (animate) enterPanel($('handout-info'), 15);
  const draw = (k) => placeHandout(k === 1 ? target : from + (target - from) * eased(k));
  if (animate && Math.abs(target - from) > 1e-6) runCue(700 + 900 * Math.abs(target - from), draw);
  else draw(1);
}

let springScene, stretchFrame = 0, stretchTarget;

function setViewButtons(view) {
  document.querySelectorAll('#spring-view [data-view]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  });
}

const stretched = (gap) => Math.abs(gap - SPRING_STRETCH) < 0.05;

function showSpring() {
  const gap = +$('spring-gap').value;
  springScene ??= createSpringScene($('spring-surface'), setViewButtons);
  springScene.setGap(gap);
  $('spring-gap-value').textContent = `${gap.toFixed(1)} cm`;
  $('spring-factor').textContent = `${springScale(gap)}배`;
  $('spring-toggle').textContent = stretched(stretchFrame ? stretchTarget : gap) ? '원래 길이로' : '처음의 1.5배로';
  drawOptics($('spring-diagram'), gap);
}

function stopStretch() {
  cancelAnimationFrame(stretchFrame);
  stretchFrame = 0;
}

function toggleStretch() {
  const input = $('spring-gap');
  const from = +input.value;
  const to = stretched(stretchFrame ? stretchTarget : from) ? SPRING_REST : SPRING_STRETCH;
  stopStretch();
  if (reducedMotion()) {
    input.value = to;
    showSpring();
    return;
  }

  stretchTarget = to;
  const start = performance.now();
  function advance(now) {
    const fraction = clamp((now - start) / 720, 0, 1);
    const easing = fraction * fraction * (3 - 2 * fraction);
    input.value = (from + (to - from) * easing).toFixed(1);
    stretchFrame = fraction < 1 ? requestAnimationFrame(advance) : 0;
    showSpring();
  }
  stretchFrame = requestAnimationFrame(advance);
  showSpring();
}

function showPanels() {
  const lesson = isLesson(), id = scene().id;
  const spring = lesson && id === 'spring', handout = lesson && id === 'handout', graphOnly = lesson && id === 'time';
  const steps = lesson && id === 'steps', card = handout || steps;
  $('lesson-nav').hidden = $('lesson-head').hidden = !lesson;
  document.querySelector('.slide').dataset.lesson = String(lesson);
  $('spring').hidden = !spring;
  $('handout-card').hidden = !handout;
  $('steps-card').hidden = !steps;
  $('stage').hidden = spring || card;
  $('stage').classList.toggle('stage-single', graphOnly);
  $('race-card').hidden = spring || card || graphOnly;
  $('transport').hidden = spring || card;
  $('lesson-play').hidden = !lesson;
  $('explore-controls').hidden = $('explore-playback').hidden = $('speedsel').hidden = $('view').hidden = $('result').hidden = lesson;
  $('lesson-result').hidden = !lesson || spring || card;
  document.querySelectorAll('#mode [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode)));
}

function emissionCues(scene, z, finalHint) {
  return [
    { scene, z, stop: 0, hint: '두 번째 초신성의 빛이 출발하는 순간까지 이동합니다.' },
    { scene, z, stop: 1, hint: '두 빛을 오늘까지 이동시켜 결과를 비교합니다.' },
    { scene, z, stop: 2, hint: finalHint },
  ];
}

const CUES = [
  { scene: 0, id: 'spring-rest', hint: '용수철과 파장을 1.5배로 늘립니다.' },
  { scene: 0, id: 'spring-stretch', hint: '1.5배로 커지는 데 걸린 시간을 그래프로 봅니다.' },
  ...emissionCues(1, LESSON_Z, '같은 빛이 어디서 출발했는지 봅니다.'),
  ...emissionCues(2, LESSON_Z, '과거로 더 가면 어떻게 되는지 단계별로 봅니다.'),
  ...STEP_STOPS.map((stop, steps) => ({ scene: 3, steps, hint: stop.hint })),
  ...HANDOUT_STOPS.map((stop, handout) => ({ scene: 4, handout, hint: stop.hint })),
];
let cueIndex = 0, cueFrame = 0;

const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
let chapterTransition;
const reducedMotion = () => !isLesson() && systemMotion.matches;

const eased = (value) => value * value * (3 - 2 * value);

function refreshCueControls() {
  const cue = CUES[cueIndex], last = cueIndex === CUES.length - 1;
  $('lesson-prev').disabled = cueIndex === 0;
  $('lesson-next').disabled = last;
  $('lesson-next').setAttribute('aria-disabled', String(Boolean(cueFrame || chapterTransition || last)));
  $('cue-hint').textContent = last ? cue.hint : `다음 · ${cue.hint}`;
  $('cue-progress').max = CUES.length;
  $('cue-progress').value = cueIndex + 1;
  document.querySelectorAll('#lesson-tabs [data-i]').forEach((button) => {
    if (+button.dataset.i === cue.scene) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}

function cancelCueMotion() {
  cancelAnimationFrame(cueFrame);
  cueFrame = 0;
}

function runCue(duration, render) {
  if (reducedMotion()) {
    render(1);
    return;
  }
  const start = performance.now();
  function frame(now) {
    const k = clamp((now - start) / duration, 0, 1);
    render(k);
    cueFrame = k < 1 ? requestAnimationFrame(frame) : 0;
    if (!cueFrame) refreshCueControls();
  }
  cueFrame = requestAnimationFrame(frame);
}

function enterPanel(element, from = 32) {
  if (reducedMotion() || element.hidden) return;
  element.getAnimations().forEach((motion) => motion.cancel());
  element.animate([{ opacity: 0.12, transform: `translateX(${from}px)` }, { opacity: 1, transform: 'translateX(0)' }],
    { duration: 530, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

function cueTime(cue, previousTime, animate) {
  const target = CPS[cue.stop].T;
  const from = Math.max(target, Math.min(previousTime, CPS[Math.max(0, cue.stop - 1)].T));
  const draw = (k) => {
    st.T = k === 1 ? target : from + (target - from) * eased(k);
    update();
  };
  if (animate && from > target && cue.stop > 0) {
    draw(0);
    runCue(cue.stop === 1 ? 1450 : 2450, draw);
  } else draw(1);
}

function goToCue(index, animate = true, force = false) {
  if (index < 0 || index >= CUES.length || (!force && index === cueIndex)) return;
  const former = CUES[cueIndex], cue = CUES[index];
  const previousTime = st.T;
  const changeScene = force || former.scene !== cue.scene;
  const changeCase = changeScene || former.z !== cue.z;
  cancelCueMotion();
  stopStretch();
  st.play = null;
  cueIndex = index;
  st.scene = cue.scene;

  if (changeScene) {
    showPanels();
    $('scene-title').textContent = scene().title;
    $('scene-description').textContent = scene().description;
  }
  if (cue.scene === 0) {
    const target = cue.id === 'spring-rest' ? SPRING_REST : SPRING_STRETCH, from = +$('spring-gap').value;
    const draw = (k) => {
      $('spring-gap').value = (from + (target - from) * eased(k)).toFixed(1);
      showSpring();
    };
    if (animate && from !== target) runCue(830, draw);
    else draw(1);
  } else if (cue.steps !== undefined) {
    if (changeScene) buildSteps();
    showSteps(cue.steps, animate || (changeScene && cue.steps === 0), changeScene && cue.steps === 0);
  } else if (cue.handout !== undefined) {
    if (changeScene) buildHandout();
    showHandout(cue.handout, animate && !changeScene);
    if (changeScene && animate) enterPanel($('handout-card'), -44);
  } else {
    if (changeCase) {
      st.view = scene().view;
      setCase(cue.z ?? scene().z, cue.stop === 0 ? undefined : 0);
      if (animate) {
        enterPanel($('stage').querySelector('.graph-card'), -44);
        if (!$('race-card').hidden) enterPanel($('race-card'), 36);
      }
    }
    cueTime(cue, previousTime, animate && !changeCase);
  }
  refreshCueControls();
}

function alignPresentation(smooth) {
  if (!matchMedia('(max-width: 560px) and (max-height: 650px)').matches) return;
  const header = document.querySelector('.slide > .head');
  const top = window.scrollY + header.getBoundingClientRect().bottom + 2;
  if (Math.abs(window.scrollY - top) > 6) {
    window.scrollTo({ top, behavior: smooth && !reducedMotion() ? 'smooth' : 'instant' });
  }
}

function cancelChapterTransition() {
  const transition = chapterTransition;
  chapterTransition = undefined;
  transition?.skipTransition();
}

function fadeChapterOut(index, force) {
  const id = scene().id;
  const panels = id === 'spring' ? [document.querySelector('.spring-object')]
    : id === 'handout' ? [$('handout-card')]
    : id === 'steps' ? [$('steps-card')]
    : [$('stage').querySelector('.graph-card'), $('race-card')].filter((panel) => !panel.hidden);
  const exits = panels.map((panel) => panel.animate([
    { opacity: 1, transform: 'translateX(0)' },
    { opacity: .18, transform: 'translateX(-28px)' },
  ], { duration: 240, easing: 'ease-in', fill: 'forwards' }));
  const transition = { skipTransition: () => exits.forEach((exit) => exit.cancel()) };
  chapterTransition = transition;
  refreshCueControls();
  Promise.allSettled(exits.map((exit) => exit.finished)).then(() => {
    if (chapterTransition !== transition) return;
    chapterTransition = undefined;
    transition.skipTransition();
    goToCue(index, true, force);
  });
}

function navigateCue(index, animate = true, force = false) {
  if (!CUES[index] || chapterTransition) return;
  const changesChapter = CUES[index].scene !== st.scene || CUES[index].z !== CUES[cueIndex].z;
  alignPresentation(!changesChapter);
  if (!animate || reducedMotion() || !changesChapter) {
    goToCue(index, animate, force);
    return;
  }
  cancelCueMotion();
  stopStretch();
  st.play = null;
  if (typeof document.startViewTransition !== 'function') {
    fadeChapterOut(index, force);
    return;
  }
  const transition = document.startViewTransition(() => {
    if (chapterTransition === transition) goToCue(index, false, force);
  });
  chapterTransition = transition;
  refreshCueControls();
  const finish = () => {
    if (chapterTransition !== transition) return;
    chapterTransition = undefined;
    refreshCueControls();
  };
  transition.ready.catch(() => {});
  transition.finished.then(finish, finish);
}

function advanceCue() {
  if (!cueFrame) navigateCue(cueIndex + 1);
}

function openLessonScene(index) {
  navigateCue(CUES.findIndex((cue) => cue.scene === index), true, true);
}


function setMode(mode) {
  if (mode === st.mode) return;
  cancelChapterTransition();
  st.play = null;
  if (!isLesson()) explorerState = { z: K.z, T: st.T, view: st.view };
  st.mode = mode;
  if (isLesson()) {
    goToCue(cueIndex, false, true);
  } else {
    cancelCueMotion();
    stopStretch();
    showPanels();
    st.view = explorerState?.view ?? 'speed';
    setCase(explorerState?.z ?? 0.5, explorerState?.T);
  }
}

function jump(to) {
  if (!to) return;
  st.play = null;
  st.T = to.T;
  update();
}

function animateTo(target, duration) {
  if (reducedMotion()) {
    jump({ T: target });
    return;
  }
  const playback = { from: st.T, t0: performance.now() };
  st.play = playback;
  update();
  function frame(time) {
    if (st.play !== playback) return;
    const k = clamp((time - playback.t0) / duration, 0, 1);
    st.T = k === 1 ? target : playback.from + (target - playback.from) * k;
    if (k === 1) st.play = null;
    update();
    if (st.play === playback) requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

function playExplore() {
  if (st.play) {
    st.play = null;
    update();
    return;
  }
  const next = nextCp();
  if (!next) {
    jump(CPS[0]);
    return;
  }
  animateTo(next.T, st.speed * Math.max(4000, 20000 * (st.T - next.T) / CPS[0].T));
}

$('lesson-tabs').innerHTML = SCENES.map((s, i) => `<button type="button" class="lesson-tab" data-i="${i}"><span>${i + 1}</span>${s.label}</button>`).join('');
$('lesson-tabs').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (b) openLessonScene(+b.dataset.i);
});
$('lesson-next').addEventListener('click', advanceCue);
$('lesson-prev').addEventListener('click', () => navigateCue(cueIndex - 1));
$('lesson-reset').addEventListener('click', () => {
  cancelChapterTransition();
  stopStretch();
  $('spring-gap').value = SPRING_REST;
  springScene?.setView('orbit');
  handoutZ = 0;
  stepsK = 0;
  goToCue(0, false, true);
});
$('spring-gap').addEventListener('input', () => {
  cancelCueMotion();
  stopStretch();
  showSpring();
  refreshCueControls();
});
$('spring-toggle').addEventListener('click', () => {
  cancelCueMotion();
  toggleStretch();
  refreshCueControls();
});
document.querySelectorAll('#spring-view [data-view]').forEach((button) => {
  button.addEventListener('click', () => springScene?.setView(button.dataset.view));
});
$('lesson-play').addEventListener('click', () => {
  if (cueFrame || chapterTransition) return;
  if (CUES[cueIndex].stop === 2) goToCue(cueIndex - 2, false);
  else advanceCue();
});
document.querySelectorAll('#mode [data-mode]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));
$('play').addEventListener('click', playExplore);
$('prev').addEventListener('click', () => jump(prevCp()));
$('stop').addEventListener('click', () => jump(CPS[0]));
$('cps').addEventListener('click', (e) => {
  const b = e.target.closest('[data-i]');
  if (b) {
    const index = +b.dataset.i;
    if (isLesson()) {
      const { scene, z } = CUES[cueIndex];
      if (chapterTransition) return;
      const target = CUES.findIndex((cue) => cue.scene === scene && cue.z === z && cue.stop === index);
      goToCue(target, false, target === cueIndex);
    } else jump(CPS[index]);
  }
});
$('t').addEventListener('input', (e) => {
  const checkpoint = CPS.indexOf(cpAt());
  const z = zAtTime(+e.target.value);
  setCase(z, checkpoint === 2 ? 0 : undefined);
  if (checkpoint === 1) jump(CPS[1]);
});
document.querySelectorAll('#presets [data-z]').forEach((b) => b.addEventListener('click', () => setCase(+b.dataset.z)));
document.querySelectorAll('#speedsel [data-k]').forEach((b) => b.addEventListener('click', () => {
  st.speed = +b.dataset.k;
  document.querySelectorAll('#speedsel [data-k]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  if (st.play) {
    st.play = null;
    playExplore();
  }
}));
document.querySelectorAll('#view [data-view]').forEach((b) => b.addEventListener('click', () => {
  st.view = b.dataset.view;
  buildGraph();
  update();
}));

document.addEventListener('keydown', (e) => {
  if (!(e.target instanceof Element) || e.altKey || e.ctrlKey || e.metaKey || e.target.closest('input, select, textarea, [contenteditable]')) return;
  if (isLesson()) {
    const forward = ['ArrowRight', 'PageDown'].includes(e.key) || (e.code === 'Space' && !e.target.closest('button, a'));
    const backward = ['ArrowLeft', 'PageUp'].includes(e.key);
    if (forward || backward) {
      e.preventDefault();
      if (e.repeat) return;
      if (forward) advanceCue();
      else navigateCue(cueIndex - 1);
    }
  } else if (e.key === 'ArrowRight' || (e.code === 'Space' && !e.target.closest('button, a'))) {
    e.preventDefault();
    playExplore();
  } else if (e.key === 'ArrowLeft') {
    e.preventDefault();
    jump(prevCp());
  }
});

window.matchMedia('(max-width: 639px)').addEventListener('change', () => {
  if (!$('stage').hidden) {
    redraw();
    if (isLesson()) refreshCueControls();
  }
  if (!$('handout-card').hidden) {
    buildHandout();
    placeHandout(handoutZ);
    markHandout(CUES[cueIndex].handout);
  }
  if (!$('steps-card').hidden) {
    buildSteps();
    placeSteps(stepsK);
  }
});
goToCue(0, false, true);
