/* Ia형 초신성 · 가까우면 '멀게', 멀면 '가깝게' — 한 장면 시뮬레이션
 *
 * 한 화면에서 보충 자료의 내용을 모두 본다(그래프 없음).
 *   위: 우주의 역사 — 우주 크기(네모), 팽창 속도(화살표), 감속·가속 시기, 초신성의 빛이 지나온 길
 *   아래: 망원경(등속 팽창 예상 밝기 vs 실제 밝기) → 예상보다 멀게/가깝게 → 밝기로 잰 거리
 * 장면은 한 번만 만들고, 프레임마다 몇 개 요소의 속성만 바꾼다(느린 기기에서도 끊기지 않게).
 */
(() => {
  'use strict';
  const M = window.SNResidualModel, $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const {om, ol} = M.MODELS.ours;
  const ROWS = M.history(om, ol, 3, 600);
  const T_ACC = M.lookback(M.accelZ(om, ol), om, ol);        // 감속 → 가속 전환 (약 61억 년 전)
  const T_CROSS = M.lookback(M.crossZ(om, ol), om, ol);      // 등속 예상과 같아지는 곳 (약 86억 년 전)
  const PEAK = M.peakZ(om, ol);                              // 예상보다 가장 멀게 보이는 곳
  const C = {accel: '#ff7eaa', accelD: '#e0457b', decel: '#a6d45a', ink: '#e8f1f8', mute: '#9fb3c4', gold: '#ffe08a', cyan: '#7fd6ea', blue: '#4aa3ff'};

  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  const clear = n => { while (n.firstChild) n.removeChild(n.firstChild); };
  const lin = (d0, d1, r0, r1) => v => r0 + (v - d0) * (r1 - r0) / (d1 - d0);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d = 2) => { const s = Math.abs(v).toFixed(d); return (v < 0 && +s !== 0 ? '−' : '') + s; };
  const signed = (v, d = 2) => (v > 0 && +Math.abs(v).toFixed(d) !== 0 ? '+' : '') + num(v, d);
  const small = () => window.innerWidth < 640;
  const pathOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const zAt = t => t <= 0 ? 0 : M.zAtLookback(ROWS, t);
  const speedAt = t => M.speed(zAt(t), om, ol);
  function waveColor(nm) {
    let r = 0, g = 0, b = 0;
    if (nm < 380) return 'rgb(150,120,230)';
    if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
    else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
    else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
    else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
    else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
    else if (nm <= 750) r = 1;
    else return 'rgb(180,60,60)';
    const f = nm < 420 ? 0.45 + 0.55 * (nm - 380) / 40 : nm > 700 ? 0.45 + 0.55 * (750 - nm) / 50 : 1;
    const c = v => Math.round(255 * Math.pow(v * f, 0.8));
    return `rgb(${c(r)},${c(g)},${c(b)})`;
  }

  // 지금 고른 초신성
  function info(t) {
    const z = zAt(t), d = M.dmu(z, om, ol);
    return {t, z, d, f: M.brightnessFraction(d), dLo: M.lumDistance(z, om, ol) * M.MPC_TO_100MLY, dLc: M.lumDistance(z, 0, 0) * M.MPC_TO_100MLY};
  }
  // phase: 'ready'(빛을 아직 안 보냄) · 'travel'(오는 중) · 'arrived'(도착)
  const st = {t: 30, phase: 'ready', tau: 0, play: null, sweep: null};
  let I = info(st.t), N = null;
  const svg = $('scene');

  // ── 장면 만들기 (화면 크기가 바뀔 때만) ─────────────────────
  function build() {
    clear(svg);
    const tall = small(), W = tall ? 640 : 1000;
    const P = tall
      ? {H: 1225, bx0: 150, bx1: 612, bTop: 110, bBot: 470, ySize: 192, ySpeed: 292, yLight: 400, yAxis: 512,
         sTop: 566, scope: [[170, 700], [470, 700]], sR: 70, mTop: 904, mx0: 40, mx1: 600, mY: 978, dTop: 1090, dx0: 40, dx1: 600}
      : {H: 660, bx0: 160, bx1: 930, bTop: 44, bBot: 300, ySize: 105, ySpeed: 180, yLight: 262, yAxis: 322,
         sTop: 360, scope: [[140, 470], [370, 470]], sR: 60, mTop: 360, mx0: 530, mx1: 970, mY: 440, dTop: 520, dx0: 530, dx1: 960};
    svg.setAttribute('viewBox', `0 0 ${W} ${P.H}`);
    const xs = lin(100, 0, P.bx0, P.bx1), xA = xs(T_ACC), xX = xs(T_CROSS);
    const txt = (x, y, s, cls, fill, anchor, parent) => el('text', {x, y, class: cls, fill, 'text-anchor': anchor}, parent || svg, s);

    // 우주의 역사 띠: 감속 시기(왼쪽) · 가속 시기(오른쪽)
    el('rect', {x: P.bx0, y: P.bTop, width: xA - P.bx0, height: P.bBot - P.bTop, fill: '#6b9a10', opacity: 0.2, rx: 6}, svg);
    el('rect', {x: xA, y: P.bTop, width: P.bx1 - xA, height: P.bBot - P.bTop, fill: '#d6336c', opacity: 0.2, rx: 6}, svg);
    txt((P.bx0 + xA) / 2, P.bTop + (tall ? 34 : 24), tall ? '감속 시기' : '감속 팽창 시기', 't-m', C.decel, 'middle');
    txt((xA + P.bx1) / 2, P.bTop + (tall ? 34 : 24), tall ? '가속 시기' : '가속 팽창 시기', 't-m', C.accel, 'middle');
    // 왼쪽 줄 이름
    txt(tall ? 8 : 14, P.ySize + 6, '우주 크기', 't-m', C.ink);
    txt(tall ? 8 : 14, P.ySpeed + 6, '팽창 속도', 't-m', C.ink);
    txt(tall ? 8 : 14, P.yLight + 6, tall ? '빛' : '초신성의 빛', 't-m', C.ink);
    // 시간 눈금
    (tall ? [100, 50, 0] : [100, 80, 60, 40, 20, 0]).forEach(t => {
      el('line', {x1: xs(t), x2: xs(t), y1: P.bBot, y2: P.bBot + 8, stroke: C.mute}, svg);
      txt(xs(t), P.yAxis, t ? `${t}억 년 전` : '지금', 't-s', C.mute, t === 100 ? 'start' : t === 0 ? 'end' : 'middle');
    });

    // 우주 크기(네모)와 팽창 속도(화살표): 10억 년마다
    const sizeG = el('g', {}, svg), speedG = el('g', {}, svg);
    const defs = el('defs', {}, svg);
    ['d', 'a'].forEach(k => {
      const m = el('marker', {id: 'ah-' + k, viewBox: '0 0 10 10', refX: 8, refY: 5, markerUnits: 'userSpaceOnUse', markerWidth: tall ? 16 : 12, markerHeight: tall ? 16 : 12, orient: 'auto-start-reverse'}, defs);
      el('path', {d: 'M0 0L10 5L0 10z', fill: k === 'd' ? C.decel : C.accel}, m);
    });
    for (let t = 100; t >= 0; t -= tall ? 20 : 10) {
      const x = xs(t), z = zAt(t), a = 1 / (1 + z), s = (tall ? 46 : 40) * a, sp = speedAt(t), k = t > T_ACC ? 'd' : 'a';
      el('rect', {x: x - s / 2, y: P.ySize - s / 2, width: s, height: s, rx: 3, fill: C.cyan, opacity: 0.18 + 0.5 * a, stroke: C.cyan, 'stroke-width': 1}, sizeG);
      const len = (tall ? 34 : 32) + (sp - 0.85) * (tall ? 280 : 270);
      el('line', {x1: x - len / 2, x2: x + len / 2, y1: P.ySpeed, y2: P.ySpeed, stroke: k === 'd' ? C.decel : C.accel, 'stroke-width': tall ? 5 : 4, 'marker-start': `url(#ah-${k})`, 'marker-end': `url(#ah-${k})`}, speedG);
    }
    txt(xs(98), P.ySpeed + (tall ? 50 : 34), '빠름', 't-s', C.decel, 'start', speedG);
    txt(xA, P.ySpeed + (tall ? 50 : 34), tall ? '가장 느림' : '가장 느림 = 감속 → 가속 전환', 't-s', C.ink, 'middle', speedG);
    txt(xs(2), P.ySpeed + (tall ? 50 : 34), '빠름', 't-s', C.accel, 'end', speedG);
    if (!tall) {
      txt(xs(80), P.ySpeed - 26, '← 과거로 갈수록 빨랐다', 't-s', C.decel, 'middle', speedG);
      txt(xs(30), P.ySpeed - 26, '점점 빨라진다 →', 't-s', C.accel, 'middle', speedG);
    }
    if (!tall) txt(P.bx1 - 4, P.ySize - 30, '우주가 커진다 →', 't-s', C.cyan, 'end', sizeG);

    // 두 시점: 전환(약 61억 년 전) · 등속 예상과 같아지는 곳(약 86억 년 전)
    const markG = el('g', {}, svg);
    el('line', {x1: xA, x2: xA, y1: P.bTop - 4, y2: P.bBot + 4, stroke: '#9fd3ea', 'stroke-width': 2, 'stroke-dasharray': '6 4'}, markG);
    txt(xA, P.bTop - 10, `${Math.round(T_ACC)}억 년 전 · 가속 시작`, 't-s', '#9fd3ea', 'middle', markG);
    el('line', {x1: xX, x2: xX, y1: P.bTop - 4, y2: P.bBot + 4, stroke: '#ffffff', 'stroke-width': 1.6, 'stroke-dasharray': '2 5', opacity: 0.8}, markG);
    txt(tall ? xX - 70 : xX, P.bTop - (tall ? 52 : 10), `${Math.round(T_CROSS)}억 년 전 · 예상과 같아지는 곳`, 't-s', '#ffffff', tall ? 'start' : 'middle', markG);

    // 빛의 길
    el('line', {x1: P.bx0, x2: P.bx1, y1: P.yLight, y2: P.yLight, stroke: '#2f4d6a', 'stroke-width': 6, 'stroke-linecap': 'round'}, svg);
    const clip = el('clipPath', {id: 'trail-clip'}, defs), clipR = el('rect', {x: 0, y: P.yLight - 12, width: 0, height: 24}, clip);
    const trailG = el('g', {'clip-path': 'url(#trail-clip)'}, svg);
    el('line', {x1: P.bx0, x2: xA, y1: P.yLight, y2: P.yLight, stroke: C.decel, 'stroke-width': 6, 'stroke-linecap': 'round'}, trailG);
    el('line', {x1: xA, x2: P.bx1, y1: P.yLight, y2: P.yLight, stroke: C.accelD, 'stroke-width': 6, 'stroke-linecap': 'round'}, trailG);
    el('circle', {cx: P.bx1, cy: P.yLight, r: tall ? 13 : 10, fill: C.blue, stroke: '#cfe6ff', 'stroke-width': 2}, svg);
    txt(P.bx1, P.yLight + (tall ? 44 : 32), '지구', 't-s', '#9ccbff', 'end');
    const snG = el('g', {}, svg);
    el('circle', {cx: 0, cy: 0, r: tall ? 22 : 17, fill: C.gold, opacity: 0.25}, snG);
    el('circle', {cx: 0, cy: 0, r: tall ? 8 : 6, fill: '#fff7d6'}, snG);
    const snTxt = txt(0, -(tall ? 30 : 24), '', 't-s', C.gold, 'middle', snG);
    const wave = el('path', {d: '', 'stroke-width': tall ? 4 : 3.5, fill: 'none', 'stroke-linecap': 'round'}, svg);
    const waveTxt = txt(0, P.yLight + (tall ? 44 : 32), '', 't-s', C.gold, 'middle');

    // 망원경 두 개
    const scopeG = el('g', {}, svg);
    txt(tall ? 20 : 30, P.sTop, tall ? '망원경으로 보면 — 같은 Ia형 초신성' : '망원경으로 보면 — 같은 Ia형 초신성(본래 밝기가 같음)', 't-m', C.gold, 'start', scopeG);
    const stars = P.scope.map(([cx, cy], i) => {
      txt(cx, cy - P.sR - (tall ? 22 : 16), i ? '실제 (우리 우주)' : '등속 팽창이었다면', 't-s', i ? C.ink : C.mute, 'middle', scopeG);
      el('circle', {cx, cy, r: P.sR, fill: '#050c16', stroke: '#5d7a96', 'stroke-width': 3}, scopeG);
      const glow = el('circle', {cx, cy, r: 30, fill: '#fff4c2', opacity: 0.15}, scopeG);
      const core = el('circle', {cx, cy, r: 14, fill: '#fffbe8'}, scopeG);
      const q = txt(cx, cy + 12, '?', 't-l', C.mute, 'middle', scopeG);
      const lab = txt(cx, cy + P.sR + (tall ? 36 : 24), '', 't-m', i ? C.ink : C.mute, 'middle', scopeG);
      return {glow, core, q, lab};
    });
    const cmp = el('text', {x: (P.scope[0][0] + P.scope[1][0]) / 2, y: P.scope[0][1] + 14, 'text-anchor': 'middle', fill: C.gold, style: `font-size:${tall ? 56 : 42}px;font-weight:800`}, scopeG, '');
    const scopeNote = txt((P.scope[0][0] + P.scope[1][0]) / 2, P.scope[0][1] + P.sR + (tall ? 84 : 58), '', 't-m', C.mute, 'middle', scopeG);

    // 비교 막대: 예상보다 가깝게 ← · → 예상보다 멀게
    const meterG = el('g', {}, svg), mid = (P.mx0 + P.mx1) / 2, K = (P.mx1 - P.mx0) / 2 / 0.15; // ±0.15등급
    txt(P.mx0, P.mTop, '등속 팽창 예상과 비교하면', 't-m', C.gold, 'start', meterG);
    el('rect', {x: P.mx0, y: P.mY - 8, width: mid - P.mx0, height: 16, rx: 8, fill: '#6b9a10', opacity: 0.45}, meterG);
    el('rect', {x: mid, y: P.mY - 8, width: P.mx1 - mid, height: 16, rx: 8, fill: '#d6336c', opacity: 0.45}, meterG);
    el('line', {x1: mid, x2: mid, y1: P.mY - 20, y2: P.mY + 20, stroke: '#fff', 'stroke-width': 2}, meterG);
    txt(mid, P.mY + (tall ? 50 : 36), '예상과 같음', 't-s', '#fff', 'middle', meterG);
    txt(P.mx0, P.mY + (tall ? 50 : 36), '← 가깝게 (밝다)', 't-s', C.decel, 'start', meterG);
    txt(P.mx1, P.mY + (tall ? 50 : 36), '멀게 (어둡다) →', 't-s', C.accel, 'end', meterG);
    const needle = el('path', {d: '', fill: C.gold, stroke: '#0f2235', 'stroke-width': 2}, meterG);
    const needleTxt = txt(mid, P.mY - (tall ? 38 : 28), '', 't-m', C.gold, 'middle', meterG);

    // 밝기로 잰 거리
    const distG = el('g', {}, svg), dMax = 420, x0d = P.dx0 + (tall ? 120 : 76), DK = (P.dx1 - x0d - (tall ? 150 : 100)) / dMax;
    txt(P.dx0, P.dTop, tall ? '밝기로 잰 거리 (z가 클수록 계속 멀다)' : '밝기로 잰 거리 — z가 클수록 실제로는 계속 멀다', 't-m', C.gold, 'start', distG);
    const rowsD = [['등속 예상', '#aab6c2'], ['실제', C.accel]].map(([n, col], i) => {
      const y = P.dTop + (tall ? 50 : 32) + i * (tall ? 50 : 34);
      txt(P.dx0, y + 6, n, 't-s', col, 'start', distG);
      const bar = el('rect', {x: x0d, y: y - 8, width: 0, height: 16, rx: 8, fill: col}, distG);
      const val = txt(x0d, y + 6, '', 't-s', col, 'start', distG);
      return {bar, val, x0: x0d};
    });

    N = {tall, P, xs, clipR, snG, snTxt, wave, waveTxt, stars, cmp, scopeNote, needle, needleTxt, mid, K, rowsD, DK, speedG, markG, distG};
  }

  // ── 매 프레임 갱신 ──────────────────────────────────────
  function update() {
    const {P, xs, tall} = N, t = st.t, xS = xs(t);
    const tNow = st.phase === 'travel' ? Math.max(0, t - st.tau) : 0, xL = xs(tNow);
    const arrived = st.phase === 'arrived', sent = st.phase !== 'ready';
    N.snG.setAttribute('transform', `translate(${xS} ${P.yLight})`);
    N.snTxt.textContent = `초신성 z = ${num(I.z, 2)}`;
    N.snTxt.setAttribute('text-anchor', xS < P.bx0 + 70 ? 'start' : 'middle');
    // 빛이 지나온 길과 파동
    N.clipR.setAttribute('x', xS); N.clipR.setAttribute('width', sent ? Math.max(0, xL - xS) : 0);
    const stretch = (1 + I.z) / (1 + zAt(tNow)), lam = (tall ? 12 : 10) * stretch;
    const len = Math.min(3 * lam, Math.max(0, xL - xS)), pts = [];
    for (let i = 0; i <= 60; i++) { const s = i / 60 * len; pts.push([xL - s, P.yLight - (tall ? 15 : 12) * Math.sin(2 * Math.PI * s / lam)]); }
    N.wave.setAttribute('d', sent && len > 1 ? pathOf(pts) : '');
    N.wave.setAttribute('stroke', waveColor(420 * stretch));
    N.waveTxt.setAttribute('x', clamp(xL - lam * 1.5, P.bx0 + 50, P.bx1 - (tall ? 150 : 90)));
    N.waveTxt.textContent = sent ? `파장 ×${num(stretch, 2)}` : '';
    // 망원경
    const show = arrived ? clamp(1 + 5 * (I.f - 1), 0.2, 2.2) : 0;
    N.stars.forEach((s, i) => {
      const b = i ? show : (arrived ? 1 : 0), r = (tall ? 18 : 14) * Math.sqrt(b);
      s.core.setAttribute('r', r); s.glow.setAttribute('r', r * 2.4); s.glow.setAttribute('opacity', 0.1 + 0.1 * b);
      s.q.textContent = arrived ? '' : '?';
      s.lab.textContent = arrived ? `밝기 ${i ? Math.round(I.f * 100) : 100}` : '';
    });
    N.cmp.textContent = arrived ? (I.d >= 0 ? '>' : '<') : '';
    N.scopeNote.textContent = arrived ? (I.d >= 0 ? '실제가 더 어둡다 → 예상보다 멀다' : '실제가 더 밝다 → 예상보다 가깝다') : '빛이 도착하면 보입니다';
    N.scopeNote.setAttribute('fill', arrived ? (I.d >= 0 ? C.accel : C.decel) : C.mute);
    // 비교 막대
    const x = N.mid + N.K * clamp(I.d, -0.15, 0.15), y = P.mY - 10, w = tall ? 14 : 11;
    N.needle.setAttribute('d', arrived ? `M${x} ${y + 10}L${x - w} ${y - w - 6}L${x + w} ${y - w - 6}Z` : '');
    N.needle.setAttribute('fill', I.d >= 0 ? C.accel : C.decel);
    N.needleTxt.setAttribute('x', clamp(x, P.mx0 + 60, P.mx1 - 60));
    N.needleTxt.textContent = arrived ? `${signed(I.d)}등급` : '';
    // 거리 막대
    [I.dLc, I.dLo].forEach((dv, i) => {
      const R = N.rowsD[i], wv = arrived ? dv * N.DK : 0;
      R.bar.setAttribute('width', wv); R.bar.setAttribute('fill', i ? (I.d >= 0 ? C.accel : C.decel) : '#aab6c2');
      R.val.setAttribute('x', R.x0 + wv + 8); R.val.textContent = arrived ? `${Math.round(dv)}억 광년` : '';
    });
    caption(tNow);
    $('t-out').textContent = `약 ${Math.round(t)}억 년 전 (z = ${num(I.z, 2)})`;
    $('t').value = Math.round(t);
    $('send').textContent = st.phase === 'travel' ? '빛이 오는 중…' : arrived ? '↺ 다시 보내기' : '▶ 빛 보내기';
    $('sweep').textContent = st.sweep ? '■ 멈추기' : '▶ 점점 먼 초신성으로';
    document.querySelectorAll('#presets [data-z]').forEach(b => b.setAttribute('aria-pressed', String(Math.abs(+b.dataset.z - I.z) < 0.02)));
  }

  function caption(tNow) {
    const c = $('caption'), z1 = num(1 + I.z, 2);
    if (st.phase === 'ready') {
      c.innerHTML = `이 초신성의 빛은 <b>약 ${Math.round(st.t)}억 년 전</b>, ${st.t > T_ACC ? '<span class="tagD">감속 팽창 시기</span>' : '<span class="tagA">가속 팽창 시기</span>'}에 출발했습니다. <b>▶ 빛 보내기</b>를 눌러 보세요.`;
      return;
    }
    if (st.phase === 'travel') {
      c.innerHTML = `빛이 지금 <b>약 ${Math.round(tNow)}억 년 전</b> 지점을 지나는 중 — ${tNow > T_ACC ? '<span class="tagD">감속 시기</span>: 과거일수록 팽창이 빨랐던 때' : '<span class="tagA">가속 시기</span>: 팽창이 점점 빨라지는 때'}.
        우주가 커지는 만큼 빛의 파장도 늘어납니다(지금 ×${num((1 + I.z) / (1 + zAt(tNow)), 2)}, 도착하면 ×${z1} = 적색 편이 z ${num(I.z, 2)}).`;
      return;
    }
    if (Math.abs(I.d) < 0.006) {
      c.innerHTML = `<b>예상과 거의 같은 밝기</b> (${signed(I.d)}등급) — 약 ${Math.round(T_CROSS)}억 년 전에 출발한 빛. 여기보다 가까우면 예상보다 멀게, 더 먼 과거면 예상보다 가깝게 찍힙니다.
        주의: 가속이 시작된 때는 약 ${Math.round(T_ACC)}억 년 전으로, 이 시점과 <b>다릅니다</b>(위 띠의 두 세로선).`;
    } else if (st.t < T_ACC) {
      c.innerHTML = `<b>예상보다 어둡다 → 예상보다 멀다</b> (${signed(I.d)}등급) — <span class="tagA">최근 가속 팽창</span>의 증거.
        같은 적색 편이 = 우주가 같은 배율(×${z1})로 커지는 동안 온 빛입니다. 최근 우주는 지금보다 <b>느리게</b> 커졌으므로(가운데 화살표가 짧다) 그만큼 커지는 데 시간이 더 걸렸고, 빛이 <b>더 먼 길</b>을 왔습니다.`;
    } else if (st.t < T_CROSS) {
      c.innerHTML = `<b>아직 예상보다 멀지만, 그 차이가 줄었다</b> (${signed(I.d)}등급, 가장 클 때 ${signed(PEAK.value)}등급) — <span class="tagD">과거 감속 팽창</span>의 증거.
        이 빛은 감속 시기(연두 길)에 출발해 그 시기도 지나왔습니다. 감속 시기에는 과거로 갈수록 팽창이 <b>빨랐으므로</b>(왼쪽 화살표가 다시 길다) '예상보다 멂'이 점점 줄어듭니다.`;
    } else {
      c.innerHTML = `<b>예상보다 밝다 → 예상보다 가깝게</b> (${signed(I.d)}등급).
        약 ${Math.round(T_CROSS)}억 년 전보다 오래된 빛은 <span class="tagD">감속 시기</span>의 영향이 더 커서, 등속 팽창 예상보다 오히려 밝게 보입니다. 그래도 <b>실제 거리는 더 멉니다</b>(아래 거리 막대) — '가깝게'는 예상과 비교한 말이에요.`;
    }
  }

  // ── 조작 ────────────────────────────────────────────────
  function setT(t, phase) {
    st.t = clamp(t, 5, 95); I = info(st.t); st.phase = phase; st.tau = 0; st.play = null;
    update();
  }
  function send() {
    st.sweep = null; st.phase = 'travel'; st.tau = 0;
    st.play = {t0: performance.now(), dur: clamp(st.t / 11, 2.5, 8.5) * 1000};
    update(); kick();
  }
  let raf = false;
  function kick() {
    if (raf) return;
    raf = true;
    requestAnimationFrame(function loop(now) {
      let more = false;
      if (st.play) {
        const k = clamp((now - st.play.t0) / st.play.dur, 0, 1);
        st.tau = st.t * k;
        if (k >= 1) { st.play = null; st.phase = 'arrived'; } else more = true;
        update();
      } else if (st.sweep) {
        const k = clamp((now - st.sweep.t0) / 12000, 0, 1);
        st.t = 5 + 90 * k; I = info(st.t); st.phase = 'arrived';
        if (k >= 1) st.sweep = null; else more = true;
        update();
      }
      if (more) requestAnimationFrame(loop); else raf = false;
    });
  }
  $('t').addEventListener('input', e => { st.sweep = null; setT(+e.target.value, 'arrived'); });
  $('send').addEventListener('click', () => { if (st.phase !== 'travel') send(); });
  $('sweep').addEventListener('click', () => {
    if (st.sweep) { st.sweep = null; update(); return; }
    st.play = null; st.sweep = {t0: performance.now()}; kick();
  });
  document.querySelectorAll('#presets [data-z]').forEach(b => b.addEventListener('click', () => {
    st.sweep = null; setT(M.lookback(+b.dataset.z, om, ol), 'ready'); send();
  }));
  // 헷갈리기 쉬운 세 가지: 장면을 그 상태로 맞추고 해당 부분을 깜빡인다
  function flash(g) { g.classList.remove('flash'); void g.getBBox(); g.classList.add('flash'); }
  document.querySelectorAll('#cards [data-check]').forEach(b => b.addEventListener('click', () => {
    st.sweep = null;
    const k = b.dataset.check;
    if (k === 'slow') { setT(93, 'arrived'); flash(N.speedG); }
    if (k === 'near') { setT(93, 'arrived'); flash(N.distG); }
    if (k === 'cross') { setT(T_CROSS, 'arrived'); flash(N.markG); }
    svg.scrollIntoView({behavior: 'smooth', block: 'center'});
  }));
  let resizeTimer, wasSmall = small();
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (small() !== wasSmall) { wasSmall = small(); build(); update(); } }, 150);
  });

  build();
  update();
})();
