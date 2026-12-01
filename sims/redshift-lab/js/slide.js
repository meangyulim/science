// 적색 편이 실험실 — 한 장면
// 왼쪽: 팽창 속도 그래프(우리 우주 vs 등속 팽창). 등속보다 느린 구간(분홍)·빠른 구간(파랑).
// 오른쪽: 두 우주를 같은 배율로 늘리며 보낸 빛 — 늘 같은 파장, 출발한 곳만 다르다.
// 장면은 z 를 바꿀 때 한 번만 만들고, 프레임마다 몇 개 요소의 속성만 바꾼다.
import {
  compare, journeyAt, OURS_HISTORY, speedAtTime, zAtTime, timeOfZ,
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

const st = { t: 50, phase: 'ready', u: 0, play: null };
let K = null;                 // 비교 결과 (compare)
let G = null, R = null;       // 그래프·경주 장면의 움직이는 요소

function setZFromTime(t) {
  st.t = clamp(t, 10, 128);
  K = compare(zAtTime(st.t));
}

// ── 왼쪽: 팽창 속도 그래프 ─────────────────────────────────
function buildSpeed() {
  const svg = $('speed'); clear(svg);
  const tall = small(), H = tall ? 520 : 400;
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const box = tall ? { l: 86, r: 620, t: 84, b: 430 } : { l: 58, r: 622, t: 58, b: 330 };
  const xs = lin(T_MAX, 0, box.l, box.r), ys = lin(0.8, 1.7, box.b, box.t);
  const defs = el('defs', {}, svg);
  // 시기 띠
  const xA = xs(T_ACC);
  el('rect', { x: box.l, y: box.t, width: xA - box.l, height: box.b - box.t, fill: '#6b9a10', opacity: 0.1 }, svg);
  el('rect', { x: xA, y: box.t, width: box.r - xA, height: box.b - box.t, fill: '#d6336c', opacity: 0.1 }, svg);
  el('text', { x: (box.l + xA) / 2, y: box.t - (tall ? 46 : 32), 'text-anchor': 'middle', class: 't-m', fill: C.decel }, svg, '감속 팽창 시기');
  el('text', { x: (xA + box.r) / 2, y: box.t - (tall ? 46 : 32), 'text-anchor': 'middle', class: 't-m', fill: C.accel }, svg, '가속 팽창 시기');
  // 눈금
  for (const v of [0.8, 1.0, 1.2, 1.4, 1.6]) {
    el('line', { x1: box.l, x2: box.r, y1: ys(v), y2: ys(v), stroke: '#29334a' }, svg);
    el('text', { x: box.l - 8, y: ys(v) + 5, 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, v.toFixed(1));
  }
  for (const t of tall ? [120, 80, 40, 0] : [120, 100, 80, 60, 40, 20, 0]) {
    el('line', { x1: xs(t), x2: xs(t), y1: box.b, y2: box.b + 6, stroke: C.mute }, svg);
    el('text', { x: xs(t), y: box.b + (tall ? 30 : 22), 'text-anchor': t === 0 ? 'end' : 'middle', class: 't-s', fill: C.mute }, svg, t ? `${t}억 년 전` : '지금');
  }
  el('text', { x: box.l, y: box.t - (tall ? 12 : 10), class: 't-s', fill: C.mute }, svg, '팽창 속도 (지금 = 1)');
  // 우리 우주 곡선과 등속(=1) 사이: 느린 구간(분홍) · 빠른 구간(파랑)
  const pts = OURS_HISTORY.filter((p, i) => p.t <= T_MAX + 1 && i % 3 === 0).map((p) => [xs(p.t), ys(p.v)]);
  // pts 는 지금(t = 0, 오른쪽)부터 과거(왼쪽)로 간다 → 왼쪽 끝에서 1로 내려와 오른쪽으로 닫는다
  const poly = pathOf([...pts, [pts.at(-1)[0], ys(1)], [xs(0), ys(1)]]) + 'Z';
  const boxClip = el('clipPath', { id: 'plot-box' }, defs);
  el('rect', { x: box.l, y: box.t, width: box.r - box.l, height: box.b - box.t }, boxClip);
  const yc = ys(1);
  const mkClip = (id, y, h) => { const c = el('clipPath', { id }, defs); return el('rect', { x: 0, y, width: 640, height: h }, c); };
  mkClip('below', yc, box.b - yc); mkClip('above', box.t, yc - box.t);
  el('path', { d: poly, fill: C.slow, opacity: 0.22, 'clip-path': 'url(#below)' }, svg);
  el('path', { d: poly, fill: C.fast, opacity: 0.22, 'clip-path': 'url(#above)' }, svg);
  // 이 빛이 지나온 구간은 진하게 (x 범위를 프레임마다 바꿈)
  const xc = el('clipPath', { id: 'journey-x' }, defs), xRect = el('rect', { x: 0, y: 0, width: 0, height: H }, xc);
  const jg = el('g', { 'clip-path': 'url(#journey-x)' }, svg);
  el('path', { d: poly, fill: C.slow, opacity: 0.55, 'clip-path': 'url(#below)' }, jg);
  el('path', { d: poly, fill: C.fast, opacity: 0.55, 'clip-path': 'url(#above)' }, jg);
  // 선
  el('line', { x1: box.l, x2: box.r, y1: yc, y2: yc, stroke: C.coast, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' }, svg);
  el('path', { d: pathOf(pts), stroke: C.ours, 'stroke-width': 3, fill: 'none', 'clip-path': 'url(#plot-box)' }, svg);
  el('text', { x: xs(30), y: yc - 10, 'text-anchor': 'middle', class: 't-s', fill: C.coast }, svg, '등속 팽창 = 늘 1');
  el('text', { x: xs(126) + 10, y: ys(1.62), class: 't-m', fill: C.ours }, svg, '우리 우주');
  // 구간 이름
  el('text', { x: xs(34), y: ys(tall ? 0.955 : 0.948), 'text-anchor': 'middle', class: 't-m', fill: C.slow }, svg, tall ? '느림 → 더 멀리서' : '등속보다 느림 → 더 멀리서');
  el('text', { x: xs(113), y: ys(1.32), class: 't-m', fill: C.fast }, svg, tall ? '← 빠름 → 더 가까이서' : '← 등속보다 빠름 → 더 가까이서');
  // 두 시점
  el('circle', { cx: xA, cy: ys(speedAtTime(T_ACC)), r: 5, fill: '#fff' }, svg);
  el('text', { x: xA, y: ys(0.812), 'text-anchor': 'middle', class: 't-s', fill: '#fff' }, svg, tall ? '가장 느림 (61억 년 전)' : `가장 느림 = 감속 → 가속 전환 (약 ${Math.round(T_ACC)}억 년 전)`);
  el('circle', { cx: xs(T_EQV), cy: yc, r: 5, fill: '#fff' }, svg);
  el('text', { x: xs(T_EQV), y: yc - 12, 'text-anchor': 'middle', class: 't-s', fill: '#fff' }, svg, tall ? '같은 빠르기 (104억 년 전)' : `등속과 같은 빠르기 (약 ${Math.round(T_EQV)}억 년 전)`);
  // 움직이는 것
  const eO = el('line', { y1: box.t, y2: box.b, stroke: C.ours, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
  const eC = el('line', { y1: box.t, y2: box.b, stroke: C.coast, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
  const dO = el('circle', { r: 7, fill: C.ours, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  const dC = el('circle', { r: 7, fill: C.coast, stroke: '#0b1326', 'stroke-width': 2 }, svg);
  G = { xs, ys, box, xRect, eO, eC, dO, dC };
}

// ── 오른쪽: 같은 파장으로 도착하는 두 빛 ────────────────────
function buildRace() {
  const svg = $('race'); clear(svg);
  const tall = small(), H = tall ? 470 : 400;
  svg.setAttribute('viewBox', `0 0 640 ${H}`);
  const xE = 596, x0 = 40;
  const chiMax = Math.max(K.ours.emit.comovingMpc, K.coast.emit.comovingMpc);
  const S = (xE - x0 - 20) / chiMax;
  const defs = el('defs', {}, svg);
  const mkImg = (id, href, crop) => {
    const p = el('pattern', { id, width: 1, height: 1, patternContentUnits: 'objectBoundingBox' }, defs);
    el('image', { href, x: -crop, y: -crop, width: 1 + 2 * crop, height: 1 + 2 * crop, preserveAspectRatio: 'xMidYMid slice' }, p);
  };
  mkImg('img-sn', './assets/tycho.webp', 0.2); mkImg('img-earth', './assets/earth.webp', 0);
  const lanes = [['coast', '등속 팽창 우주', C.coast, tall ? 120 : 112], ['ours', '우리 우주 (감속 → 가속)', C.ours, tall ? 310 : 272]].map(([key, name, color, y]) => {
    const j = K[key];
    el('text', { x: 14, y: y - (tall ? 62 : 52), class: 't-m', fill: color }, svg, name);
    const tTxt = el('text', { x: 626, y: y - (tall ? 62 : 52), 'text-anchor': 'end', class: 't-s', fill: C.mute }, svg, '');
    // 공간 눈금: 공간에 붙어 함께 벌어진다
    const tg = el('g', {}, svg), step = chiMax / 10;
    for (let k = 0; k <= 30; k++) el('line', { x1: xE - S * k * step, x2: xE - S * k * step, y1: y - 26, y2: y + 26, stroke: '#2b3d58', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' }, tg);
    el('line', { x1: x0 - 30, x2: xE, y1: y, y2: y, stroke: '#2b3d58' }, svg);
    // 출발한 곳 (고정)
    const startX = xE - S * j.emit.properMpc;
    el('line', { x1: startX, x2: startX, y1: y - 30, y2: y + 30, stroke: color, 'stroke-width': 2, 'stroke-dasharray': '3 3' }, svg);
    el('text', { x: startX, y: y + (tall ? 58 : 46), 'text-anchor': 'middle', class: 't-s', fill: color }, svg, `출발한 곳 ${(j.emit.properMpc * MPC_TO_100MLY).toFixed(1)}억 광년`);
    const trail = el('line', { y1: y, y2: y, stroke: color, 'stroke-width': 3, opacity: 0.5 }, svg);
    const sn = el('circle', { cy: y, r: tall ? 16 : 13, fill: 'url(#img-sn)', stroke: '#e3aaf8', 'stroke-width': 1.5 }, svg);
    el('circle', { cx: xE, cy: y, r: tall ? 18 : 15, fill: 'url(#img-earth)', stroke: '#82d6ff', 'stroke-width': 1.5 }, svg);
    const wave = el('path', { d: '', 'stroke-width': 3.2, fill: 'none', 'stroke-linecap': 'round' }, svg);
    const wTxt = el('text', { y: y - 22, 'text-anchor': 'middle', class: 't-s', fill: C.gold }, svg, '');
    return { key, j, y, color, tTxt, tg, trail, sn, wave, wTxt, startX };
  });
  // 두 출발한 곳 비교 (가운데)
  const [c, o] = lanes, yM = (c.y + o.y) / 2;
  const gap = el('line', { x1: c.startX, x2: o.startX, y1: yM, y2: yM, stroke: C.gold, 'stroke-width': 3, 'marker-end': 'none' }, svg);
  el('line', { x1: c.startX, x2: c.startX, y1: c.y + 30, y2: yM + 4, stroke: C.coast, 'stroke-dasharray': '2 4', opacity: 0.6 }, svg);
  el('line', { x1: o.startX, x2: o.startX, y1: yM - 4, y2: o.y - 30, stroke: C.ours, 'stroke-dasharray': '2 4', opacity: 0.6 }, svg);
  const pct = (K.distanceRatio - 1) * 100;
  el('text', { x: clamp((c.startX + o.startX) / 2, 150, 490), y: yM - 8, 'text-anchor': 'middle', class: 't-m', fill: C.gold }, svg,
    Math.abs(pct) < 0.5 ? '출발한 곳이 거의 같다' : `우리 우주가 ${Math.abs(pct).toFixed(1)}% ${pct > 0 ? '더 멀리서' : '더 가까이서'}`);
  const legend = el('text', { x: 14, y: H - 12, class: 't-s', fill: C.mute }, svg, '세로 눈금 = 공간에 찍힌 눈금 (우주가 커지면 사이가 벌어짐)');
  R = { lanes, xE, S, gap, legend };
}

// ── 매 프레임 ───────────────────────────────────────────
function update() {
  const ae = 1 / (1 + K.z), a = Math.exp(Math.log(ae) * (1 - st.u));
  const sent = st.phase !== 'ready';
  const tall = small();
  // 오른쪽
  let stretch = 1;
  R.lanes.forEach((L) => {
    const now = journeyAt(L.j, a);
    stretch = now.stretch;
    L.tg.setAttribute('transform', `translate(${R.xE} 0) scale(${a} 1) translate(${-R.xE} 0)`);
    const xS = R.xE - R.S * now.sourceMpc, xP = R.xE - R.S * now.photonMpc;
    L.sn.setAttribute('cx', xS);
    L.trail.setAttribute('x1', xS); L.trail.setAttribute('x2', sent ? xP : xS);
    const lam = (tall ? 12 : 10) * now.stretch, len = Math.min(3 * lam, Math.max(0, xP - xS)), pts = [];
    for (let i = 0; i <= 60; i++) { const s = i / 60 * len; pts.push([xP - s, L.y - 12 * Math.sin(2 * Math.PI * s / lam)]); }
    L.wave.setAttribute('d', sent && len > 1 ? pathOf(pts) : '');
    L.wave.setAttribute('stroke', waveColor(400 * now.stretch));
    L.wTxt.setAttribute('x', clamp(xP - lam * 1.5, 90, 560));
    L.wTxt.textContent = sent ? `파장 ${Math.round(400 * now.stretch)} nm` : '';
    L.tTxt.textContent = sent ? `출발 뒤 ${(10 * now.elapsedGyr).toFixed(1)}억 년` : `출발: 약 ${Math.round(10 * L.j.emit.lookbackGyr)}억 년 전`;
    // 왼쪽 그래프의 점
    const tStart = 10 * L.j.emit.lookbackGyr, tNow = sent ? tStart - 10 * now.elapsedGyr : tStart;
    const line = L.key === 'ours' ? G.eO : G.eC, dot = L.key === 'ours' ? G.dO : G.dC;
    line.setAttribute('x1', G.xs(tStart)); line.setAttribute('x2', G.xs(tStart));
    dot.setAttribute('cx', G.xs(tNow)); dot.setAttribute('cy', G.ys(L.key === 'ours' ? speedAtTime(tNow) : 1));
    if (L.key === 'ours') { G.xRect.setAttribute('x', G.xs(tStart)); G.xRect.setAttribute('width', Math.max(0, G.xs(tNow) - G.xs(tStart))); }
  });
  R.gap.setAttribute('opacity', st.phase === 'arrived' ? 1 : 0.35);
  // 설명
  $('result').innerHTML = explain(stretch);
  $('t-out').textContent = `약 ${Math.round(st.t)}억 년 전 (z = ${K.z.toFixed(2)})`;
  $('t').value = Math.round(st.t);
  $('play').textContent = st.phase === 'travel' ? '빛이 오는 중…' : st.phase === 'arrived' ? '↺ 다시 보내기' : '▶ 두 우주에서 빛 보내기';
  document.querySelectorAll('#presets [data-z]').forEach((b) => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.z - K.z) < 0.02)));
}

// 보충 자료와 연결: 밝기로 비교한 결과 한 줄
function handoutLine() {
  const d = K.deltaMag, pctB = Math.round(Math.abs(K.fluxRatio - 1) * 100);
  const sign = (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d).toFixed(2);
  const verdict = Math.abs(d) < 0.005 ? '예상과 같은 밝기 (보충 자료 그래프의 0선)'
    : d > 0 ? `예상보다 ${pctB}% 어둡다 → <b>멀게</b>` : `예상보다 ${pctB}% 밝다 → <b>가깝게</b>`;
  let why = '';
  if (d < 0 && K.distanceRatio > 1) {
    why = ` 출발한 곳은 아직 ${((K.distanceRatio - 1) * 100).toFixed(1)}% 더 멀지만, 보충 자료의 등속 팽창 기준은 물질이 없는 텅 빈 우주라 공간이 살짝 휘어 빛이 더 넓게 퍼지므로 원래 더 어둡게 예상됩니다. 그래서 밝기로는 약 ${Math.round(T_EQB)}억 년 전부터 이미 '가깝게' 찍힙니다.`;
  } else if (d > 0) {
    why = ` 밝기로는 약 ${Math.round(T_EQB)}억 년 전보다 오래된 빛부터 '가깝게'로 바뀝니다.`;
  }
  return `<span class="handout">보충 자료처럼 <b>밝기</b>로 비교하면: 거리 지수 차이 <b>${sign}등급</b> → ${verdict}.${why}</span>`;
}

function explain(stretch) {
  return explainMain(stretch) + (st.phase === 'arrived' ? handoutLine() : '');
}
function explainMain(stretch) {
  const o = K.ours.emit, c = K.coast.emit, pct = (K.distanceRatio - 1) * 100;
  const dO = (o.properMpc * MPC_TO_100MLY).toFixed(1), dC = (c.properMpc * MPC_TO_100MLY).toFixed(1);
  const tO = (10 * o.lookbackGyr).toFixed(1), tC = (10 * c.lookbackGyr).toFixed(1), nm = Math.round(400 * (1 + K.z));
  if (st.phase === 'ready') return `우리 우주에서 <b>약 ${Math.round(st.t)}억 년 전</b>에 출발한 빛(z = ${K.z.toFixed(2)})과, 등속 팽창 우주에서 <b>같은 파장</b>으로 도착하는 빛을 비교합니다. ▶ <b>두 우주에서 빛 보내기</b>를 눌러 보세요.`;
  if (st.phase === 'travel') return `두 우주는 늘 같은 크기로 커지게 맞춰 두었습니다 → 두 빛의 파장은 <b>늘 같습니다</b>(지금 ${Math.round(400 * stretch)} nm). 왼쪽 그래프의 두 점을 보세요. 우리 우주는 <span style="color:${C.slow}">등속보다 느린 구간</span>을 지나는 동안 같은 만큼 커지는 데 <b>시간이 더 걸립니다</b>.`;
  const head = `두 빛 모두 <b>400 → ${nm} nm</b>(×${(1 + K.z).toFixed(2)})로 같은 파장. 걸린 시간 우리 우주 <b>${tO}억 년</b> · 등속 <b>${tC}억 년</b>, 출발한 곳 우리 우주 <b>${dO}억 광년</b> · 등속 <b>${dC}억 광년</b>.<br>`;
  if (st.t < T_ACC) return head + `<b style="color:${C.accel}">가속 팽창 시기</b>에 출발한 빛입니다. 이 시기 우리 우주는 등속 팽창보다 <b style="color:${C.slow}">느리게</b> 커졌습니다(분홍) → 같은 배율이 되는 데 오래 걸림 → <b>${pct.toFixed(1)}% 더 멀리서</b> 출발 → 예상보다 어둡다 = <b>멀게</b>. <span class="dim">(보충 자료 ②, 최근 가속 팽창)</span>`;
  if (st.t < T_EQV) return head + `<b style="color:${C.decel}">감속 팽창 시기</b>에 출발한 빛입니다. 이 시기에도 등속보다는 느렸지만, 과거로 갈수록 팽창이 다시 <b>빨라져</b> 등속에 가까워졌습니다(분홍 영역이 좁아짐) → '더 멀리서'의 차이(${pct.toFixed(1)}%)가 <b>더 커지지 않고</b>, 더 먼 초신성에서는 줄어듭니다. <span class="dim">(보충 자료 ③, 꺾임 = 과거 감속)</span>`;
  if (st.t < T_EQD) return head + `감속 시기 중에서도 등속보다 <b style="color:${C.fast}">빨랐던</b> 때(파랑, 약 ${Math.round(T_EQV)}억 년 전보다 과거)에 출발한 빛입니다. 그 구간에서는 같은 배율이 되는 데 시간이 덜 걸려, '더 멀리서'의 차이가 <b>빠르게 줄어듭니다</b>(${pct.toFixed(1)}%).`;
  return head + `등속보다 <b style="color:${C.fast}">빨랐던</b> 구간(파랑)의 효과가 느렸던 구간(분홍)보다 커져서, 이 빛은 등속 팽창 우주보다 <b>${Math.abs(pct).toFixed(1)}% 더 가까이서</b> 출발했습니다 → <b>가깝게</b>. <span class="dim">(보충 자료 ④의 원리)</span>`;
}

// ── 조작 ────────────────────────────────────────────────
function rebuild() { buildSpeed(); buildRace(); update(); }
function choose(t, go) { setZFromTime(t); st.phase = 'ready'; st.u = 0; st.play = null; buildRace(); update(); if (go) send(); }
function send() { st.phase = 'travel'; st.u = 0; st.play = { t0: performance.now() }; update(); requestAnimationFrame(loop); }
function loop(now) {
  if (!st.play) return;
  const k = clamp((now - st.play.t0) / 8000, 0, 1);
  st.u = k;
  if (k >= 1) { st.play = null; st.phase = 'arrived'; }
  update();
  if (st.play) requestAnimationFrame(loop);
}
$('t').addEventListener('input', (e) => { setZFromTime(+e.target.value); st.phase = 'arrived'; st.u = 1; st.play = null; buildRace(); update(); });
$('play').addEventListener('click', () => { if (st.phase !== 'travel') send(); });
document.querySelectorAll('#presets [data-z]').forEach((b) => b.addEventListener('click', () => choose(timeOfZ(+b.dataset.z), true)));
let wasSmall = small(), timer;
window.addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (small() !== wasSmall) { wasSmall = small(); rebuild(); } }, 150); });

setZFromTime(timeOfZ(0.5));
rebuild();
