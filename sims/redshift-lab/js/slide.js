// 두 우주에서 같은 적색편이로 도착하는 빛의 그래프와 이동을 그린다.
import {
  aAtTime, compare, journeyAtTime, OURS_HISTORY, speedAtTime, zAtTime, timeOfZ,
  TRANSITION_Z, EQUAL_SPEED_Z, EQUAL_DISTANCE_Z, UNIVERSES,
} from './journey.js?v=20261203';
import { drawOptics, EMITTED_NM, emitDistance, emitTime, lessonResult, nm, SCENES, springScale } from './lesson.js?v=20261204a';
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
const EPS = 1e-9;
const MODELS = Object.keys(UNIVERSES);
const st = { mode: 'lesson', scene: 0, t: 50, T: 0, play: null, view: 'speed', speed: 1 };
const scene = () => SCENES[st.scene];
const isLesson = () => st.mode === 'lesson';
const showDistances = () => !isLesson() || ['distance', 'brightness'].includes(scene().id);
let explorerState;
let CPS = [];
let K, G, R;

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

function graphFrame(svg, tall, H, yr, yTicks, yLabel) {
  clear(svg);
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const box = tall ? { l: 86, r: 620, t: 84, b: 430 } : { l: 58, r: 622, t: 47, b: 212 };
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
    el('text', { x: xs(t), y: box.b + (tall ? 30 : 15), 'text-anchor': t === 0 ? 'end' : 'middle', class: 't-s', fill: C.mute }, svg, t ? `${t}억 년 전` : '지금');
  }
  el('text', { x: box.l, y: box.t - (tall ? 12 : 10), class: 't-s', fill: C.mute }, svg, yLabel);
  const boxClip = el('clipPath', { id: 'plot-box' }, defs);
  el('rect', { x: box.l, y: box.t, width: box.r - box.l, height: box.b - box.t }, boxClip);
  return { box, xs, ys, defs, xA };
}


function buildSpeed() {
  const svg = $('speed'), tall = small(), H = tall ? 508 : 248;
  const { box, xs, ys, defs, xA } = graphFrame(svg, tall, H, [0, 1.8], [0, 0.5, 1, 1.5], '팽창 속도 (현재 = 1)');
  const pts = OURS_HISTORY.filter((p, i) => p.t < T_MAX && i % 3 === 0).map((p) => [xs(p.t), ys(p.v)]);
  pts.push([xs(T_MAX), ys(speedAtTime(T_MAX))]);
  const yc = ys(1), y0 = ys(0);
  const plot = el('g', { 'clip-path': 'url(#plot-box)' }, svg);
  const common = isLesson() && scene().id === 'common-time';
  const fillArea = !isLesson() || common || scene().id === 'duration';
  if (showDistances()) {
    const gap = pathOf([...pts, [box.l, yc], [box.r, yc]]) + 'Z';
    const above = el('clipPath', { id: 'above' }, defs);
    const below = el('clipPath', { id: 'below' }, defs);
    el('rect', { x: box.l, y: box.t, width: box.r - box.l, height: yc - box.t }, above);
    el('rect', { x: box.l, y: yc, width: box.r - box.l, height: box.b - yc }, below);
    el('path', { d: gap, fill: C.slow, opacity: 0.35, 'clip-path': 'url(#below)' }, plot);
    el('path', { d: gap, fill: C.fast, opacity: 0.35, 'clip-path': 'url(#above)' }, plot);
  }

  let rO, rC, eO, eC;
  if (fillArea) {
    const hatch = el('pattern', { id: 'hatch', width: 9, height: 9, patternUnits: 'userSpaceOnUse', patternTransform: 'rotate(45)' }, defs);
    el('line', { x1: 0, y1: 0, x2: 0, y2: 9, stroke: C.coast, 'stroke-width': 3, opacity: 0.6 }, hatch);
    const clipArea = el('clipPath', { id: 'area-ours' }, defs);
    rO = el('rect', { y: box.t, width: 0, height: box.b - box.t }, clipArea);
    el('path', { d: pathOf([...pts, [box.l, y0], [box.r, y0]]) + 'Z', fill: C.ours, opacity: 0.26, 'clip-path': 'url(#area-ours)' }, plot);
    rC = el('rect', { y: yc, height: y0 - yc, width: 0, fill: 'url(#hatch)', stroke: C.coast, 'stroke-width': 1.2, 'stroke-dasharray': '4 3' }, plot);
    eO = el('line', { y1: box.t, y2: box.b, stroke: common ? C.gold : C.ours, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, plot);
    if (!common) eC = el('line', { y1: box.t, y2: box.b, stroke: C.coast, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, plot);
  }

  el('line', { x1: box.l, x2: box.r, y1: yc, y2: yc, stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, plot);
  el('path', { d: pathOf(pts), stroke: C.ours, 'stroke-width': 3, fill: 'none' }, plot);
  el('circle', { cx: xA, cy: ys(speedAtTime(T_ACC)), r: 4, fill: '#fff' }, plot);
  el('circle', { cx: xs(T_EQV), cy: yc, r: 4, fill: '#fff' }, plot);
  const dO = el('circle', { r: 6, fill: C.ours, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const dC = el('circle', { r: 6, fill: C.coast, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  G = { xs, ys, common, fillArea, rO, rC, eO, eC, dO, dC };
}

function buildSize() {
  const svg = $('speed'), tall = small(), H = tall ? 508 : 248;
  const { box, xs, ys } = graphFrame(svg, tall, H, [0, 1.08], [0, 0.25, 0.5, 0.75, 1], '거리 눈금 (오늘 = 1)');
  const a = K.ours.emit.scale;
  const pts = OURS_HISTORY.filter((p, i) => p.t < T_MAX && i % 3 === 0).map((p) => [xs(p.t), ys(1 / (1 + p.z))]);
  pts.push([xs(T_MAX), ys(aAtTime('ours', T_MAX / 10))]);
  el('line', { x1: box.l, y1: ys(aAtTime('coast', T_MAX / 10)), x2: box.r, y2: ys(1),
    stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, svg);
  el('path', { d: pathOf(pts), stroke: C.ours, 'stroke-width': 3, fill: 'none', 'clip-path': 'url(#plot-box)' }, svg);

  const y = ys(a);
  el('line', { x1: box.l, x2: box.r, y1: y, y2: y, stroke: C.gold, 'stroke-width': 1.5, 'stroke-dasharray': '5 4' }, svg);
  el('text', { x: box.r - 8, y: y - 9, 'text-anchor': 'end', class: 't-m', fill: C.gold }, svg, `방출할 때의 눈금 ${a.toFixed(2)}`);
  el('circle', { cx: box.r, cy: ys(1), r: 5, fill: C.gold }, svg);
  el('text', { x: box.r - 7, y: ys(1) - 11, 'text-anchor': 'end', class: 't-s', fill: C.gold }, svg, '오늘 1.00');

  MODELS.forEach((key, i) => {
    const t = emitTime(K[key]), x = xs(t), color = C[key];
    const labelY = box.b - (tall ? 16 + i * 30 : 14 + i * 22);
    el('circle', { cx: x, cy: y, r: 5.5, fill: color }, svg);
    el('path', { d: `M ${x} ${y} V ${labelY}`, stroke: color, 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: 0.8 }, svg);
    el('text', { x: x + 8, y: labelY, class: 't-s', fill: color }, svg, `${t.toFixed(1)}억 년 전`);
  });
  const dO = el('circle', { r: 6, fill: C.ours, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const dC = el('circle', { r: 6, fill: C.coast, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  G = { xs, ys, dO, dC };
}

function buildGraph() {
  const size = st.view === 'size';
  $('graph-title').textContent = size ? '시간에 따른 우주 크기' : '시간에 따른 팽창 속도';
  $('speed').setAttribute('aria-label', size
    ? '두 모형이 각각의 방출 시각에 같은 거리 눈금에서 시작하여 오늘의 눈금 1에 도달하는 그래프'
    : '우리 우주는 청록색 곡선, 평탄한 등속 팽창은 주황색 가로선으로 표시한 팽창 속도 그래프');
  document.querySelectorAll('#view [data-view]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.view === st.view)));
  if (size) buildSize();
  else buildSpeed();
}

function makeCps() {
  const emits = MODELS.map((key) => ({ key, T: K[key].emit.lookbackGyr })).sort((a, b) => b.T - a.T);
  CPS = [...emits, { T: 0 }];
  $('cps').innerHTML = CPS.map((c, i) => {
    const text = c.key ? `${i === 0 ? '①' : '②'} ${c.key === 'ours' ? '우리 우주' : '평탄한 등속'} 방출` : '③ 오늘 도착';
    const time = c.key ? ` <small>${(10 * c.T).toFixed(1)}억 년 전</small>` : '';
    return `<button type="button" class="cp" data-i="${i}">${text}${time}</button>`;
  }).join('');
}

function dist(key) { return emitDistance(K[key]); }
const cpAt = () => CPS.find((c) => Math.abs(c.T - st.T) < EPS);
const nextCp = () => CPS.find((c) => c.T < st.T - EPS);
const prevCp = () => CPS.findLast((c) => c.T > st.T + EPS);

function showEmissionZoom() {
  return isLesson() && showDistances() && K.z === 7;
}

function buildEmissionZoom() {
  cancelZoomMotion();
  const panel = $('emission-zoom');
  panel.hidden = !showEmissionZoom();
  if (panel.hidden) return;
  const low = Math.floor(Math.min(...MODELS.map(dist)) * 2) / 2;
  const high = Math.ceil(Math.max(...MODELS.map(dist)) * 2) / 2;
  const percent = (distance) => 10 + 80 * (high - distance) / (high - low);
  const ticks = Array.from({ length: Math.round((high - low) * 2) + 1 }, (_, i) => high - i / 2);

  const track = $('zoom-track');
  track.innerHTML = '<span class="zoom-axis" id="zoom-axis"></span>' + ticks.map((distance) =>
    `<span class="zoom-tick">${distance.toFixed(1)}</span>`
  ).join('') + MODELS.map((key) =>
    `<span class="zoom-marker model-${key}" data-zoom-key="${key}" hidden></span>`
  ).join('');
  R.zoom = {
    expanded: undefined,
    markers: Object.fromEntries(MODELS.map((key) => [key, {
      element: track.querySelector(`[data-zoom-key="${key}"]`),
      target: percent(dist(key)),
    }])),
    ticks: Array.from(track.querySelectorAll('.zoom-tick'), (element, i) => ({ element, target: percent(ticks[i]) })),
  };
  $('zoom-readings').innerHTML = MODELS.slice().sort((a, b) => dist(b) - dist(a)).map((key) => {
    const farther = dist(key) > dist(key === 'ours' ? 'coast' : 'ours');
    return `<div class="zoom-reading model-${key}" data-zoom-label="${key}">
      <span>${UNIVERSES[key].name}</span><strong>${dist(key).toFixed(1)}<small>억 광년</small></strong>
      <span class="zoom-order">${farther ? '지구에서 더 멀리' : '지구에 더 가까이'}</span>
    </div>`;
  }).join('');
  $('zoom-status').textContent = '';
}

let zoomMotion;

function cancelZoomMotion() {
  const motion = zoomMotion;
  zoomMotion = undefined;
  motion?.forEach((animation) => animation.cancel());
}

function placeEmissionZoom(expanded) {
  const zoom = R.zoom;
  if (zoom.expanded === expanded) return;
  const wasCompressed = zoom.expanded === false;
  zoom.expanded = expanded;
  cancelZoomMotion();

  const track = $('zoom-track');
  const span = Math.abs(R.lanes[0].startX - R.lanes[1].startX) * $('race').getBoundingClientRect().width / 640;
  const targetGap = Math.abs(zoom.markers.ours.target - zoom.markers.coast.target) / 100 * track.clientWidth;
  const scale = targetGap ? Math.min(1, span / targetGap) : 1;
  const compressed = (left) => 50 + (left - 50) * scale;
  const items = [...Object.values(zoom.markers), ...zoom.ticks];
  const axis = $('zoom-axis');
  axis.style.transform = expanded ? 'scaleX(1)' : `scaleX(${scale})`;
  for (const { element, target } of items) {
    element.style.left = `${expanded ? target : compressed(target)}%`;
  }
  track.classList.toggle('is-expanded', expanded);
  if (!expanded || !wasCompressed) return;

  const options = { duration: 1050, easing: 'cubic-bezier(.26,.68,.25,1)' };
  const motion = items.map(({ element, target }) => element.animate([
    { left: `${compressed(target)}%` },
    { left: `${target}%` },
  ], options));
  motion.push(axis.animate([{ transform: `scaleX(${scale})` }, { transform: 'scaleX(1)' }], options));
  zoomMotion = motion;
  refreshCueControls();
  Promise.allSettled(motion.map((animation) => animation.finished)).then(() => {
    if (zoomMotion !== motion) return;
    zoomMotion = undefined;
    update();
    refreshCueControls();
  });
}

function updateEmissionZoom(live, at) {
  if ($('emission-zoom').hidden) return;
  const waiting = MODELS.filter((key) => live[key].phase === 'waiting');
  placeEmissionZoom(waiting.length === 0);
  for (const key of MODELS) {
    const pending = waiting.includes(key);
    const marker = $('zoom-track').querySelector(`[data-zoom-key="${key}"]`);
    const label = $('zoom-readings').querySelector(`[data-zoom-label="${key}"]`);
    marker.hidden = pending;
    marker.classList.toggle('is-live', at?.key === key);
    label.classList.toggle('is-waiting', pending);
    label.classList.toggle('is-live', at?.key === key);
    label.querySelector('strong').hidden = pending;
    label.querySelector('.zoom-order').hidden = pending || waiting.length > 0 || Boolean(zoomMotion);
  }
  const difference = Math.abs(dist('coast') - dist('ours')).toFixed(1);
  const message = waiting.length
    ? `${UNIVERSES[waiting[0]].name}의 초신성이 방출하면 두 번째 위치도 표시됩니다.`
    : zoomMotion ? '방출 위치 사이의 간격을 확대하는 중입니다.' : `두 방출 위치의 거리 차이는 약 ${difference}억 광년입니다.`;
  if ($('zoom-status').textContent !== message) $('zoom-status').textContent = message;
}

function buildRace() {
  const svg = $('race'); clear(svg);
  const tall = small(), distances = showDistances();
  const H = showEmissionZoom() ? (tall ? 415 : 215) : distances ? (tall ? 540 : 262) : (tall ? 440 : 226);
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
  const lanes = [['coast', '평탄한 등속 팽창', C.coast, tall ? 120 : 68], ['ours', '우리 우주', C.ours, tall ? 306 : 165]].map(([key, name, color, y]) => {
    const j = K[key];
    el('text', { x: 14, y: y - (tall ? 62 : 35), class: 't-m', fill: color }, svg, name);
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
  // 아래 자: 빛을 낸 순간 지구까지 거리. 차이가 작아도 보이도록 두 점 사이만 늘려 그린다 (배율 표시)
  const clock = el('text', { x: 320, y: tall ? 30 : 15, 'text-anchor': 'middle', class: 't-m', fill: '#fff' }, svg, '');
  R = { lanes, xE, S, clock, marks: {} };
  buildEmissionZoom();
  if (!distances || showEmissionZoom()) return;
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

function updateGraph(live) {
  const speed = st.view === 'speed';
  const commonStart = K.ours.emit.lookbackGyr;
  const increases = {};

  for (const key of MODELS) {
    const j = K[key], now = live[key], waiting = now.phase === 'waiting';
    const dot = key === 'ours' ? G.dO : G.dC;
    const t = 10 * st.T;
    dot.setAttribute('cx', G.xs(t));
    dot.setAttribute('cy', G.ys(speed ? (key === 'ours' ? speedAtTime(t) : 1) : now.a));
    dot.setAttribute('opacity', waiting || (!speed && t === 0) ? 0 : 1);

    if (speed && G.fillArea) {
      const start = G.common ? commonStart : j.emit.lookbackGyr;
      const startX = G.xs(10 * start);
      const rect = key === 'ours' ? G.rO : G.rC;
      const line = key === 'ours' ? G.eO : G.eC;
      rect.setAttribute('x', startX);
      rect.setAttribute('width', Math.max(0, G.xs(t) - startX));
      if (line) {
        line.setAttribute('x1', startX);
        line.setAttribute('x2', startX);
      }
      const initialScale = G.common ? aAtTime(key, start) : j.emit.scale;
      increases[key] = Math.max(0, now.a - initialScale);
    }
  }

  const label = $('graph-note');
  if (!speed) {
    label.textContent = '곡선이 가파를수록 거리 눈금이 더 빠르게 늘어납니다.';
  } else if (G.common) {
    label.textContent = '곡선 아래 넓이는 거리 눈금의 증가량에 비례합니다.';
    $('area-time').value = Math.round((1 - st.T / commonStart) * 1000);
    $('area-time-label').textContent = st.T < EPS ? '오늘' : `${(10 * st.T).toFixed(1)}억 년 전까지`;
    const gap = clamp(10 * live.ours.a, 4, 10);
    $('spring-factor').textContent = `${springScale(gap)}배`;
    drawOptics($('spring-diagram'), gap);
    $('area-range').textContent = `${(10 * commonStart).toFixed(1)}억 년 전부터 오늘까지`;
    $('area-values').innerHTML = MODELS.map((key) => {
      const before = aAtTime(key, commonStart).toFixed(2);
      return `<div><dt class="model-${key}">${UNIVERSES[key].name}<span class="area-scale-caption">거리 눈금 ${before} → ${live[key].a.toFixed(2)}</span></dt>
        <dd class="model-${key}">${increases[key].toFixed(2)}</dd></div>`;
    }).join('');
  } else if (G.fillArea) {
    label.textContent = `거리 눈금 증가량 · 우리 우주 ${increases.ours.toFixed(2)} · 평탄한 등속 ${increases.coast.toFixed(2)}`;
  } else {
    label.textContent = '분홍은 우리 우주가 등속보다 느린 구간, 파랑은 더 빠른 구간입니다.';
  }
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

    if (waiting) lane.tTxt.textContent = `${(10 * (st.T - te)).toFixed(1)}억 년 뒤 방출`;
    else if (now.phase === 'arrived') lane.tTxt.textContent = `${(10 * te).toFixed(1)}억 년 걸려 도착`;
    else if (now.elapsedGyr < EPS) lane.tTxt.textContent = '빛을 내는 순간';
    else lane.tTxt.textContent = `방출 뒤 ${(10 * now.elapsedGyr).toFixed(1)}억 년`;
  }
  const both = MODELS.every((key) => live[key].phase !== 'waiting');
  R.diffTxt?.setAttribute('opacity', both ? 1 : 0);
  R.diffLine?.setAttribute('opacity', both ? 1 : 0);
  updateEmissionZoom(live, at);
  const stop = CPS.indexOf(at);
  R.clock.textContent = st.T === 0 ? '오늘 · 같은 파장으로 도착'
    : stop >= 0 ? `${stop === 0 ? '첫 방출' : '두 번째 방출'} · ${(10 * st.T).toFixed(1)}억 년 전`
    : `공통 시계 · 약 ${(10 * st.T).toFixed(1)}억 년 전`;
}

function updateExplore(live) {
  const table = `<table class="tbl">
    <thead><tr><th scope="col">우주 모형</th><th scope="col">빛을 낸 순간 지구까지</th><th scope="col">방출 뒤 흐른 시간</th>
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
  let explanation = '시점을 차례로 눌러 두 모형의 방출과 도착을 확인해 보세요.';
  if (st.T === 0) {
    const distance = (100 * Math.abs(K.distanceRatio - 1)).toFixed(1);
    const brightness = (100 * Math.abs(K.fluxRatio - 1)).toFixed(1);
    const far = K.distanceRatio > 1;
    const result = Math.abs(K.distanceRatio - 1) < 0.0005
      ? '두 모형의 방출 거리와 예상 밝기가 거의 같습니다.'
      : `우리 우주에서는 초신성이 약 <b>${distance}% ${far ? '더 멀리서' : '더 가까이서'}</b> 빛을 냅니다. 같은 밝기로 빛을 냈다면 오늘 약 <b>${brightness}% ${far ? '더 어둡게' : '더 밝게'}</b> 보입니다.`;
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
  $('lesson-play').textContent = st.T === 0 ? '첫 방출로' : '다음 시점 →';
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
  if (isLesson()) {
    $('lesson-result').innerHTML = lessonResult(scene().id, K);
    document.querySelectorAll('#lesson-cases [data-z]').forEach((button) => {
      button.setAttribute('aria-pressed', String(+button.dataset.z === z));
    });
  }
  redraw();
}

let springScene, stretchFrame = 0, stretchTarget;

function setViewButtons(view) {
  document.querySelectorAll('#spring-view [data-view]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.view === view));
  });
}

function showSpring() {
  const gap = +$('spring-gap').value;
  springScene ??= createSpringScene($('spring-surface'), setViewButtons);
  springScene.setGap(gap);
  $('spring-gap-value').textContent = `${gap.toFixed(1)} cm`;
  $('spring-factor').textContent = `${springScale(gap)}배`;
  $('spring-toggle').textContent = (stretchFrame ? stretchTarget : gap) === 10 ? '원래 길이로' : '처음의 2.5배로';
  drawOptics($('spring-diagram'), gap);
}

function stopStretch() {
  cancelAnimationFrame(stretchFrame);
  stretchFrame = 0;
}

function toggleStretch() {
  const input = $('spring-gap');
  const from = +input.value;
  const to = (stretchFrame ? stretchTarget : from) === 10 ? 4 : 10;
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
  const lesson = isLesson(), active = scene(), spring = lesson && active.id === 'spring';
  const common = lesson && active.id === 'common-time';
  $('lesson-nav').hidden = $('lesson-head').hidden = !lesson;
  document.querySelector('.slide').dataset.lesson = String(lesson);
  $('lesson-cases').hidden = !lesson || active.id !== 'brightness';
  $('spring').hidden = !spring;
  const boundary = lesson && active.id === 'boundary';
  $('boundary').hidden = !boundary;
  $('stage').hidden = spring || boundary;
  $('race-card').hidden = spring || common;
  $('area-card').hidden = !common;
  $('transport').hidden = spring || common || boundary;
  $('lesson-play').hidden = !lesson;
  $('explore-controls').hidden = $('explore-playback').hidden = $('speedsel').hidden = $('view').hidden = $('result').hidden = lesson;
  $('lesson-result').hidden = !lesson || spring || common || boundary;
  $('stage').classList.toggle('stage-with-area', common);
  const optics = $('shared-optics');
  const slot = common ? $('area-optics-slot') : document.querySelector('.spring-experiment');
  if (optics.parentElement !== slot) slot.append(optics);
  optics.querySelector('h3').textContent = common ? '우리 우주에서 변하는 파장' : '공간 눈금과 빛의 파장';
  document.querySelectorAll('#mode [data-mode]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.mode === st.mode)));
}

function emissionCues(scene, z, finalHint) {
  return [
    { scene, z, stop: 0, hint: '두 번째 초신성이 빛을 내는 순간까지 이동합니다.' },
    { scene, z, stop: 1, hint: '두 빛을 오늘까지 이동시켜 결과를 비교합니다.' },
    { scene, z, stop: 2, hint: finalHint },
  ];
}

const CUES = [
  { scene: 0, id: 'spring-rest', hint: '용수철과 파장을 2.5배로 늘립니다.' },
  { scene: 0, id: 'spring-stretch', hint: '이 파장을 이어 보며 팽창 속도 그래프를 엽니다.' },
  { scene: 1, id: 'area-entry', hint: '그래프의 색칠을 되감았다가 다시 채우며 파장 변화를 봅니다.' },
  { scene: 1, id: 'area-motion', hint: '첫 번째 빛이 방출되는 순간을 봅니다.' },
  ...emissionCues(2, 1.5, '속도 그래프로 바꿔 방출부터 도착까지의 넓이를 비교합니다.'),
  ...emissionCues(3, 1.5, '아주 먼 초신성으로 바꿔 방출 위치를 확대합니다.'),
  ...emissionCues(4, 7, '최근에 방출된 초신성의 거리와 밝기를 봅니다.'),
  ...emissionCues(5, 0.5, '초기 방출 사례의 첫 방출 시점으로 이동합니다.'),
  ...emissionCues(5, 7, '두 별의 출발 거리를 같은 자로 재어 봅니다.'),
  { scene: 6, snapshot: 3, hint: '두 별이 같은 거리에서 빛을 낸 사례를 봅니다.' },
  { scene: 6, snapshot: EQUAL_DISTANCE_Z, hint: '더 오래전에 빛을 낸 별의 위치를 비교합니다.' },
  { scene: 6, snapshot: 7, hint: '이전 버튼으로 세 사진을 다시 비교할 수 있습니다.' },
];
let cueIndex = 0, cueFrame = 0, areaEntryTime = 0;

const systemMotion = matchMedia('(prefers-reduced-motion: reduce)');
let chapterTransition;
const reducedMotion = () => !isLesson() && systemMotion.matches;

const eased = (value) => value * value * (3 - 2 * value);

function refreshCueControls() {
  const cue = CUES[cueIndex], last = cueIndex === CUES.length - 1;
  $('lesson-prev').disabled = cueIndex === 0;
  $('lesson-next').disabled = last;
  $('lesson-next').setAttribute('aria-disabled', String(Boolean(cueFrame || chapterTransition || zoomMotion || last)));
  $('cue-hint').textContent = zoomMotion ? '지금 시각을 유지한 채 방출 위치를 확대합니다.' : last ? cue.hint : `다음 · ${cue.hint}`;
  $('cue-progress').max = CUES.length;
  $('cue-progress').value = cueIndex + 1;
  document.querySelectorAll('#lesson-tabs [data-i]').forEach((button) => {
    if (+button.dataset.i === cue.scene) button.setAttribute('aria-current', 'step');
    else button.removeAttribute('aria-current');
  });
}

function cancelCueMotion() {
  cancelZoomMotion();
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

function keepOpticsInView(previous) {
  if (!previous || reducedMotion()) return;
  const element = $('shared-optics');
  const current = element.getBoundingClientRect();
  if (!previous.width || !current.width) return;
  element.getAnimations().forEach((motion) => motion.cancel());
  element.animate([
    { transform: `translate(${previous.left - current.left}px, ${previous.top - current.top}px) scale(${previous.width / current.width})` },
    { transform: 'none' },
  ], { duration: 570, easing: 'cubic-bezier(.2,.8,.2,1)' });
}

function cueTime(cue, previousTime, animate) {
  switch (cue.id) {
    case 'area-entry': st.T = areaEntryTime; break;

    case 'area-motion': {
      const start = K.ours.emit.lookbackGyr, from = clamp(previousTime, 0, start);
      const turn = from < start - EPS ? 0.44 : 0;
      const draw = (k) => {
        st.T = k < turn ? from + (start - from) * eased(k / turn) : start * (1 - eased((k - turn) / (1 - turn)));
        update();
      };
      if (animate) runCue(2650, draw);
      else draw(1);
      return;
    }
    default: {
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
      return;
    }
  }
  update();
}

function showBoundary(z) {
  const pair = compare(z);
  const equal = z === EQUAL_DISTANCE_Z;
  $('boundary-title').textContent = `우리 우주에서 약 ${emitTime(pair.ours).toFixed(1)}억 년 전 · 적색편이 ${z.toFixed(2)}`;
  const bars = $('boundary-bars');
  if (!bars.childElementCount) {
    bars.innerHTML = MODELS.map(key => `<div class="model-${key}"><p>${UNIVERSES[key].name} <b></b></p><div class="distance-ruler"><i></i></div></div>`).join('');
  }
  MODELS.forEach(key => {
    const row = bars.querySelector('.model-' + key);
    const distance = emitDistance(pair[key]);
    row.querySelector('b').textContent = distance.toFixed(1) + '억 광년';
    row.querySelector('i').style.width = (100 * distance / 60) + '%';
  });
  $('boundary-answer').textContent = equal
    ? '두 막대가 겹치는 길이예요. 두 별 모두 약 40.1억 광년 떨어진 곳에서 빛을 냈습니다.'
    : pair.distanceRatio > 1 ? '우리 우주의 막대가 더 깁니다. 이때 우리 우주의 별은 더 멀리서 빛을 냈어요.'
    : '이제 우리 우주의 막대가 더 짧습니다. 더 먼저 빛을 냈어도 출발할 때는 지구에 더 가까웠어요.';
}

function goToCue(index, animate = true, force = false) {
  if (index < 0 || index >= CUES.length || (!force && index === cueIndex)) return;
  const former = CUES[cueIndex], cue = CUES[index];
  const previousTime = st.T;
  const changeScene = force || former.scene !== cue.scene;
  const changeCase = changeScene || former.z !== cue.z;
  const optics = changeScene && former.scene === 0 && cue.scene === 1 ? $('shared-optics').getBoundingClientRect() : null;
  $('shared-optics').getAnimations().forEach((motion) => motion.cancel());
  cancelCueMotion();
  stopStretch();
  st.play = null;
  if (optics?.width) areaEntryTime = timeOfZ(10 / +$('spring-gap').value - 1) / 10;
  cueIndex = index;
  st.scene = cue.scene;

  if (changeScene) {
    showPanels();
    $('scene-title').textContent = scene().title;
    $('scene-description').textContent = scene().description;
  }
  if (cue.snapshot !== undefined) {
    showBoundary(cue.snapshot);
  } else if (cue.scene === 0) {
    const target = cue.id === 'spring-rest' ? 4 : 10, from = +$('spring-gap').value;
    const draw = (k) => {
      $('spring-gap').value = (from + (target - from) * eased(k)).toFixed(1);
      showSpring();
    };
    if (animate && from !== target) runCue(830, draw);
    else draw(1);
  } else {
    if (changeCase) {
      st.view = scene().view;
      setCase(cue.z ?? scene().z, cue.stop === 0 ? undefined : 0);
      if (animate) {
        enterPanel($('stage').querySelector('.graph-card'), -44);
        if (cue.scene !== 1) enterPanel($('race-card'), 36);
        if (optics) keepOpticsInView(optics);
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
  const panels = scene().id === 'spring'
    ? [document.querySelector('.spring-object')]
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
  if (!cueFrame && !zoomMotion) navigateCue(cueIndex + 1);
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
  $('spring-gap').value = 4;
  springScene?.setView('orbit');

  areaEntryTime = 0;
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
$('area-time').addEventListener('input', (event) => {
  cancelCueMotion();
  st.T = K.ours.emit.lookbackGyr * (1 - Number(event.target.value) / 1000);
  update();
  refreshCueControls();
});
document.querySelectorAll('#spring-view [data-view]').forEach((button) => {
  button.addEventListener('click', () => springScene?.setView(button.dataset.view));
});
$('lesson-play').addEventListener('click', () => {
  if (cueFrame || chapterTransition || zoomMotion) return;
  if (CUES[cueIndex].stop === 2) goToCue(cueIndex - 2, false);
  else advanceCue();
});
document.querySelectorAll('#lesson-cases [data-z]').forEach((b) => b.addEventListener('click', () => {
  navigateCue(CUES.findIndex((cue) => cue.scene === 5 && cue.z === +b.dataset.z && cue.stop === 0));
}));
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
});
goToCue(0, false, true);
