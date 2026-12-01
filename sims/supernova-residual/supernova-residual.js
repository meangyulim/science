/* Ia형 초신성 그래프 다시 읽기 — 네 실험이 같은 모형(supernova-residual-model.js)을 쓴다. */
(() => {
  'use strict';
  const M = window.SNResidualModel, $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const OURS = M.MODELS.ours, COAST = M.MODELS.coast;
  const C = {accel: '#d6336c', decel: '#5f8a0c', coast: '#8a96a3', mine: '#0b7f9a', orange: '#c2581c', ink: '#14283a',
             accelSoft: '#fbeef2', decelSoft: '#f0f4e6'};
  const Z_MAX = 1.6;

  // ── 작은 도구들 ─────────────────────────────────────────────
  function el(tag, attrs, parent, text) {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs || {}) if (attrs[k] !== undefined && attrs[k] !== null) n.setAttribute(k, attrs[k]);
    if (text !== undefined) n.textContent = text;
    if (parent) parent.appendChild(n);
    return n;
  }
  const clear = n => { while (n.firstChild) n.removeChild(n.firstChild); };
  function lin(d0, d1, r0, r1) {
    const f = v => r0 + (v - d0) * (r1 - r0) / (d1 - d0);
    f.inv = p => d0 + (p - r0) * (d1 - d0) / (r1 - r0);
    return f;
  }
  function niceStep(span, n) {
    const raw = span / n, p = 10 ** Math.floor(Math.log10(raw)), e = raw / p;
    return (e >= 7.5 ? 10 : e >= 3.5 ? 5 : e >= 1.5 ? 2 : 1) * p;
  }
  function ticks(lo, hi, n) {
    const s = niceStep(hi - lo, n), out = [];
    for (let v = Math.ceil(lo / s - 1e-9) * s; v <= hi + 1e-9; v += s) out.push(+v.toFixed(10));
    return {list: out, step: s};
  }
  // 음수는 수학 기호 −로. -0.00 같은 표기는 피한다.
  function num(v, d = 2) {
    const s = Math.abs(v).toFixed(d);
    return (v < 0 && +s !== 0 ? '−' : '') + s;
  }
  const signed = (v, d = 2) => (v > 0 && +Math.abs(v).toFixed(d) !== 0 ? '+' : '') + num(v, d);
  const ago = t => `약 ${Math.round(t)}억 년 전`;
  const small = () => window.innerWidth < 640;
  const pathOf = pts => pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('');
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  function svgPoint(svg, evt) {
    const pt = svg.createSVGPoint();
    pt.x = evt.clientX; pt.y = evt.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }
  // 그래프 위를 누르고 끄는 동작. 세로 스크롤은 브라우저에 맡긴다(touch-action: pan-y).
  function onDrag(svg, handler) {
    let active = false;
    svg.addEventListener('pointerdown', e => {
      active = true;
      try { svg.setPointerCapture(e.pointerId); } catch (_) {}
      handler(svgPoint(svg, e));
    });
    svg.addEventListener('pointermove', e => { if (active) handler(svgPoint(svg, e)); });
    const end = () => { active = false; };
    svg.addEventListener('pointerup', end);
    svg.addEventListener('pointercancel', end);
  }
  function setPressed(container, attr, value) {
    container.querySelectorAll(`[${attr}]`).forEach(b => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === value)));
  }

  // ── 미리 계산해 두는 표 (애니메이션 중에 적분을 되풀이하지 않도록) ──
  const ZS = Array.from({length: 161}, (_, i) => 0.01 + (Z_MAX - 0.01) * i / 160);
  const cache = new Map();
  function table(om, ol) {
    const key = om.toFixed(3) + ',' + ol.toFixed(3);
    if (!cache.has(key)) {
      cache.set(key, {
        mu: ZS.map(z => M.distModulus(z, om, ol, M.H0_DATA)),
        d: ZS.map(z => M.dmu(z, om, ol)),
        speed: ZS.map(z => M.speed(z, om, ol)),
        rows: M.history(om, ol, 3, 600),
        marks: M.landmarks(om, ol)
      });
    }
    return cache.get(key);
  }
  const coastMu = ZS.map(z => M.distModulus(z, 0, 0, M.H0_DATA));
  const DATA = M.dataResiduals();
  const oursT = table(OURS.om, OURS.ol);
  const L = oursT.marks; // 우리 우주의 꼭대기 · 전환 · 0선

  // ── 그래프 틀 ──────────────────────────────────────────────
  // H: 데스크톱 viewBox 높이. 휴대폰에서는 글자가 커지므로 더 길게 만든다.
  function setup(svg, H, top, W = 640) {
    clear(svg);
    const tall = small(), h = tall ? Math.round(H * 1.5) : H;
    svg.setAttribute('viewBox', `0 0 ${W} ${h}`);
    const box = {l: tall ? 100 : 64, r: W - 18, t: top ? (tall ? 74 : 48) : (tall ? 22 : 14), b: h - (tall ? 74 : 50)};
    const id = svg.id + '-clip';
    const defs = el('defs', {}, svg), cp = el('clipPath', {id}, defs);
    el('rect', {x: box.l, y: box.t, width: box.r - box.l, height: box.b - box.t}, cp);
    box.clip = `url(#${id})`;
    return box;
  }
  function axes(svg, box, xs, ys, o) {
    const g = el('g', {class: 'axis'}, svg), tall = small();
    if (o.y) {
      const tk = ticks(o.y[0], o.y[1], tall ? 4 : 6), d = Math.max(0, -Math.floor(Math.log10(tk.step) + 1e-9));
      tk.list.forEach(v => {
        el('line', {x1: box.l, x2: box.r, y1: ys(v), y2: ys(v), class: 'grid-line'}, g);
        el('text', {x: box.l - 8, y: ys(v) + 4, 'text-anchor': 'end', class: 'tick'}, g, o.ySign ? signed(v, d) : num(v, d));
      });
    }
    (o.x || []).forEach(t => {
      el('line', {x1: xs(t.v), x2: xs(t.v), y1: box.t, y2: box.b, class: 'grid-line'}, g);
      el('text', {x: xs(t.v), y: box.b + (tall ? 28 : 18), 'text-anchor': 'middle', class: 'tick'}, g, t.label);
    });
    el('line', {x1: box.l, x2: box.l, y1: box.t, y2: box.b, 'stroke-width': 1.2}, g);
    el('line', {x1: box.l, x2: box.r, y1: box.b, y2: box.b, 'stroke-width': 1.2}, g);
    if (o.xLabel) el('text', {x: (box.l + box.r) / 2, y: box.b + (tall ? 62 : 40), 'text-anchor': 'middle', class: 'axis-label'}, g, o.xLabel);
    if (o.yLabel) {
      const cy = (box.t + box.b) / 2;
      el('text', {x: 16, y: cy, transform: `rotate(-90 16 ${cy})`, 'text-anchor': 'middle', class: 'axis-label'}, g, o.yLabel);
    }
  }
  const zTicks = () => [0, 0.2, 0.4, 0.6, 0.8, 1.0, 1.2, 1.4, 1.6].filter((v, i) => !small() || i % 2 === 0).map(v => ({v, label: num(v, 1)}));
  // 위쪽 눈금: 그 초신성의 빛이 출발한 때 (우리 우주)
  function topAxis(svg, box, xs, rows) {
    const g = el('g', {}, svg), tall = small();
    const times = tall ? [20, 40, 60, 80] : [10, 20, 30, 40, 50, 60, 70, 80, 90];
    times.forEach(t => {
      const z = M.zAtLookback(rows, t);
      if (z === null || z > Z_MAX) return;
      const x = xs(z);
      el('line', {x1: x, x2: x, y1: box.t - 5, y2: box.t, stroke: '#9aa9b5'}, g);
      el('text', {x, y: box.t - 9, 'text-anchor': 'middle', class: 'tick'}, g, `${t}억`);
    });
    el('text', {x: box.l, y: box.t - (tall ? 46 : 30), class: 'tick', 'font-weight': 700}, g, '그 초신성의 빛이 출발한 때 (몇 억 년 전) ↓');
  }
  // 가속 시기 / 감속 시기 배경
  function eraBands(svg, box, xs, zAcc, label) {
    if (zAcc === null || !isFinite(zAcc)) return;
    const xa = xs(Math.min(zAcc, Z_MAX));
    el('rect', {x: box.l, y: box.t, width: xa - box.l, height: box.b - box.t, fill: C.accelSoft}, svg);
    if (zAcc < Z_MAX) el('rect', {x: xa, y: box.t, width: box.r - xa, height: box.b - box.t, fill: C.decelSoft}, svg);
    if (zAcc < Z_MAX) el('line', {x1: xa, x2: xa, y1: box.t, y2: box.b, stroke: '#4d7f99', 'stroke-width': 1.5, 'stroke-dasharray': '5 4'}, svg);
    if (label) {
      const tall = small();
      el('text', {x: (box.l + xa) / 2, y: box.t + (tall ? 26 : 17), 'text-anchor': 'middle', class: 'annot', fill: C.accel}, svg, tall ? '가속 시기' : '가속 팽창 시기에 출발한 빛');
      if (zAcc < Z_MAX) el('text', {x: (xa + box.r) / 2, y: box.t + (tall ? 26 : 17), 'text-anchor': 'middle', class: 'annot', fill: C.decel}, svg, tall ? '감속 시기' : '감속 팽창 시기에 출발한 빛');
    }
  }
  // 표 값으로 곡선 그리기. upto 보다 먼 부분은 흐리게(빛이 아직 그곳까지 가지 않았다).
  function curve(svg, box, xs, ys, vals, style, upto) {
    const g = el('g', {'clip-path': box.clip}, svg);
    const solid = [], faint = [];
    ZS.forEach((z, i) => {
      const p = [xs(z), ys(vals[i])];
      if (upto === undefined || z <= upto) solid.push(p);
      if (upto !== undefined && z >= upto - 0.011) faint.push(p);
    });
    const base = {fill: 'none', stroke: style.color, 'stroke-width': style.width || 3, 'stroke-dasharray': style.dash, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'};
    if (faint.length > 1) el('path', Object.assign({}, base, {d: pathOf(faint), opacity: 0.18}), g);
    if (solid.length > 1) el('path', Object.assign({}, base, {d: pathOf(solid), opacity: style.opacity}), g);
    return g;
  }
  function zeroLine(svg, box, ys, label) {
    const y = ys(0);
    el('line', {x1: box.l, x2: box.r, y1: y, y2: y, stroke: C.coast, 'stroke-width': 2.2, 'stroke-dasharray': '2 5', 'stroke-linecap': 'round'}, svg);
    if (label) el('text', {x: box.l + 8, y: y + (small() ? 26 : 17), class: 'annot halo', fill: '#5f7282'}, svg, label);
  }
  function badge(svg, x, y, n, color) {
    const r = small() ? 14 : 10;
    el('circle', {cx: x, cy: y, r, fill: color, stroke: '#fff', 'stroke-width': 2}, svg);
    el('text', {x, y: y + r * 0.38, 'text-anchor': 'middle', 'font-size': r * 1.1, 'font-weight': 800, fill: '#fff'}, svg, n);
  }
  function cursorLine(svg, box, x, label) {
    el('line', {x1: x, x2: x, y1: box.t, y2: box.b, stroke: C.orange, 'stroke-width': 2, 'stroke-dasharray': '6 4'}, svg);
    if (label) el('text', {x: clamp(x + 6, box.l + 4, box.r - 70), y: box.b - 8, class: 'annot halo', fill: C.orange}, svg, label);
  }
  function legend(box, items) {
    box.innerHTML = items.map(it => `<span><i${it.dot ? ' class="dot"' : ''} style="${it.dot ? '' : `border-top-color:${it.color};border-top-style:${it.dash ? 'dotted' : 'solid'};border-top-width:${it.w || 2.5}px`}"></i>${it.label}</span>`).join('');
  }

  // ── 실험 전환 ──────────────────────────────────────────────
  const stations = {};
  const ORDER = ['race', 'read', 'recent', 'past', 'check'];
  let current = 'race';
  function show(name) {
    if (/^s[1-5]$/.test(name)) name = ORDER[+name[1] - 1];
    if (!stations[name]) name = 'race';
    current = name;
    setPressed(document.querySelector('.stations'), 'data-station', name);
    document.querySelectorAll('.station').forEach(s => { s.hidden = s.id !== 'station-' + name; });
    stations[name].render();
  }
  document.querySelectorAll('.stations button').forEach(b => b.addEventListener('click', () => {
    show(b.dataset.station);
    history.replaceState(null, '', '#' + b.dataset.station);
    document.querySelector('.stations').scrollIntoView({block: 'nearest'});
  }));

  // 하나의 애니메이션 고리. 지금 실험의 tick 만 돌린다.
  const anims = {};
  let rafOn = false;
  function kick() {
    if (rafOn) return;
    rafOn = true;
    requestAnimationFrame(function loop(now) {
      const f = anims[current];
      if (f && !document.hidden && f(now)) requestAnimationFrame(loop);
      else rafOn = false;
    });
  }

  // ═════════════ 01 빛의 여행 ═════════════
  // 보충 자료 순서대로: 빛이 지나온 시기(감속/가속) → 망원경에서 등속 예상과 밝기 비교 → 그래프에 점 찍기.
  // 매 프레임에는 빛·표시점·글자 몇 개의 속성만 바꾼다(장면은 z 를 바꿀 때 한 번만 만든다).
  stations.race = (() => {
    const scene = $('race-scene'), scope = $('race-scope'), graph = $('race-graph'), eff = $('effects-chart');
    const st = {z: 0.3, tau: null, play: null, obs: [], curve: false};
    const T_MAX = 100, rows = oursT.rows, tAcc = L.accel.t;
    // 빛의 파장(nm)에 따른 색
    function waveColor(nm) {
      let r = 0, g = 0, b = 0;
      if (nm < 380) return 'rgb(150,120,230)';
      if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
      else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
      else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
      else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
      else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
      else if (nm <= 750) r = 1;
      else return 'rgb(170,50,50)';
      const f = nm < 420 ? 0.45 + 0.55 * (nm - 380) / 40 : nm > 700 ? 0.45 + 0.55 * (750 - nm) / 50 : 1;
      const c = v => Math.round(255 * Math.pow(v * f, 0.8));
      return `rgb(${c(r)},${c(g)},${c(b)})`;
    }
    const zAt = t => M.zAtLookback(rows, Math.max(0, t)) || 0;
    const info = z => {
      const te = M.lookback(z, OURS.om, OURS.ol), d = M.dmu(z, OURS.om, OURS.ol);
      return {z, te, d, dLo: M.lumDistance(z, OURS.om, OURS.ol) * M.MPC_TO_100MLY, dLc: M.lumDistance(z, 0, 0) * M.MPC_TO_100MLY,
        region: z < L.accel.z ? 2 : z < L.cross.z ? 3 : 4};
    };
    let I = info(st.z), G = null;

    // ── 1 빛의 여행 (z 를 바꿀 때 한 번 만든다) ──
    function buildScene() {
      clear(scene);
      const tall = small(), H = tall ? 540 : 360;
      scene.setAttribute('viewBox', `0 0 640 ${H}`);
      const xs = lin(T_MAX, 0, tall ? 40 : 44, 600);
      const sTop = tall ? 96 : 62, sBot = tall ? 270 : 170, yL = tall ? 410 : 262, bottom = H - (tall ? 50 : 34);
      const ys = lin(0.8, 1.1, sBot, sTop);
      // 시기 배경
      el('rect', {x: xs(T_MAX), y: sTop - 30, width: xs(tAcc) - xs(T_MAX), height: bottom - sTop + 30, fill: '#6b9a10', opacity: 0.17}, scene);
      el('rect', {x: xs(tAcc), y: sTop - 30, width: xs(0) - xs(tAcc), height: bottom - sTop + 30, fill: '#d6336c', opacity: 0.17}, scene);
      el('text', {x: (xs(T_MAX) + xs(tAcc)) / 2, y: sTop - 10, 'text-anchor': 'middle', class: 'annot', fill: '#b5e06a'}, scene, '감속 팽창 시기');
      el('text', {x: (xs(tAcc) + xs(0)) / 2, y: sTop - 10, 'text-anchor': 'middle', class: 'annot', fill: '#ff9cc0'}, scene, '가속 팽창 시기');
      el('line', {x1: xs(tAcc), x2: xs(tAcc), y1: sTop - 30, y2: bottom, stroke: '#9fd3ea', 'stroke-width': 1.5, 'stroke-dasharray': '5 4'}, scene);
      // 시간 눈금
      (tall ? [100, 50, 0] : [100, 80, 60, 40, 20, 0]).forEach(t => {
        el('line', {x1: xs(t), x2: xs(t), y1: bottom, y2: bottom + 6, stroke: '#9fb3c4'}, scene);
        el('text', {x: xs(t), y: bottom + (tall ? 30 : 20), 'text-anchor': t === 100 ? 'start' : t === 0 ? 'end' : 'middle', class: 'tick', fill: '#9fb3c4'}, scene, t ? `${t}억 년 전` : '지금');
      });
      // 팽창 속도 그래프
      el('text', {x: xs(T_MAX) + 6, y: sTop + (tall ? 22 : 14), class: 'tick', fill: '#dfe9f1'}, scene, '팽창 속도 (지금 = 1)');
      el('line', {x1: xs(T_MAX), x2: xs(0), y1: ys(1), y2: ys(1), stroke: '#8a96a3', 'stroke-width': 1.5, 'stroke-dasharray': '3 5'}, scene);
      el('text', {x: xs(30), y: ys(1) - 8, 'text-anchor': 'middle', class: 'tick', fill: '#9fb3c4'}, scene, '등속 팽창이면 늘 1');
      const sp = rows.filter(r => r.t <= T_MAX + 1).map(r => [xs(r.t), ys(r.speed)]);
      el('path', {d: pathOf(sp), stroke: '#fff', 'stroke-width': 3, fill: 'none'}, scene);
      const ya = ys(M.speed(L.accel.z, OURS.om, OURS.ol));
      el('circle', {cx: xs(tAcc), cy: ya, r: 5, fill: '#9fd3ea'}, scene);
      el('text', {x: xs(tAcc), y: ya + (tall ? 30 : 20), 'text-anchor': 'middle', class: 'tick', fill: '#9fd3ea'}, scene, `가장 느렸던 때 = 전환 (${ago(tAcc)})`);
      if (!tall) {
        el('text', {x: xs(84), y: ys(0.86), 'text-anchor': 'middle', class: 'tick', fill: '#b5e06a'}, scene, '← 과거일수록 빨랐다');
        el('text', {x: xs(22), y: ys(0.86), 'text-anchor': 'middle', class: 'tick', fill: '#ff9cc0'}, scene, '점점 빨라진다 →');
      }
      // 빛의 길
      const xS = xs(I.te), xE = xs(0);
      el('line', {x1: xS, x2: xE, y1: yL, y2: yL, stroke: '#2f4d6a', 'stroke-width': 6, 'stroke-linecap': 'round'}, scene);
      const cid = 'race-trail-clip', defs = el('defs', {}, scene), cp = el('clipPath', {id: cid}, defs);
      const clipR = el('rect', {x: xS - 4, y: yL - 10, width: 0, height: 20}, cp);
      const tr = el('g', {'clip-path': `url(#${cid})`}, scene);
      if (I.te > tAcc) el('line', {x1: xS, x2: xs(tAcc), y1: yL, y2: yL, stroke: '#8fc23a', 'stroke-width': 6, 'stroke-linecap': 'round'}, tr);
      el('line', {x1: Math.max(xS, xs(tAcc)), x2: xE, y1: yL, y2: yL, stroke: '#e0457b', 'stroke-width': 6, 'stroke-linecap': 'round'}, tr);
      // 초신성과 지구
      el('circle', {cx: xS, cy: yL, r: 16, fill: '#ffe08a', opacity: 0.25}, scene);
      el('circle', {cx: xS, cy: yL, r: 6, fill: '#fff7d6'}, scene);
      el('text', {x: xS, y: yL + (tall ? 44 : 34), 'text-anchor': 'middle', class: 'tick', fill: '#ffe08a'}, scene, `초신성 (z = ${num(I.z, 2)})`);
      el('circle', {cx: xE, cy: yL, r: 10, fill: '#4aa3ff', stroke: '#cfe6ff', 'stroke-width': 2}, scene);
      el('text', {x: xE, y: yL + (tall ? 44 : 34), 'text-anchor': 'end', class: 'tick', fill: '#9ccbff'}, scene, '지구');
      // 움직이는 것들
      const guide = el('line', {x1: xS, x2: xS, y1: sTop, y2: yL, stroke: '#ffe08a', 'stroke-width': 1.2, 'stroke-dasharray': '3 4', opacity: 0.7}, scene);
      const dot = el('circle', {cx: xS, cy: ys(1), r: 7, fill: '#ffe08a', stroke: '#0f2235', 'stroke-width': 2}, scene);
      const wave = el('path', {d: '', 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round'}, scene);
      const lab = el('text', {x: xS, y: yL - (tall ? 40 : 30), 'text-anchor': 'middle', class: 'annot', fill: '#ffe08a'}, scene, '');
      G = {xs, ys, yL, xS, xE, clipR, guide, dot, wave, lab, tall};
    }
    function updateScene() {
      const tau = st.tau === null ? 0 : st.tau, tNow = Math.max(0, I.te - tau), x = G.xs(tNow);
      const zNow = zAt(tNow), stretch = (1 + I.z) / (1 + zNow);
      G.clipR.setAttribute('width', Math.max(0, x - G.xS + 4));
      G.guide.setAttribute('x1', x); G.guide.setAttribute('x2', x);
      G.dot.setAttribute('cx', x); G.dot.setAttribute('cy', G.ys(M.speed(zNow, OURS.om, OURS.ol)));
      const sent = st.tau !== null, lam = 10 * stretch, len = Math.min(3 * lam, Math.max(0, x - G.xS)), pts = [];
      for (let i = 0; i <= 60; i++) { const s = i / 60 * len; pts.push([x - s, G.yL - 13 * Math.sin(2 * Math.PI * s / lam)]); }
      G.wave.setAttribute('d', sent && len > 1 ? pathOf(pts) : '');
      G.wave.setAttribute('stroke', waveColor(420 * stretch));
      G.lab.setAttribute('x', clamp(x - lam, G.xS + 40, G.xE - 60));
      G.lab.textContent = sent ? `파장 ×${num(stretch, 2)}` : '';
      // 위 안내
      const era = tNow > tAcc ? '<b class="decel-t">감속 팽창 시기</b> — 과거일수록 팽창이 빨랐던 때' : '<b class="accel-t">가속 팽창 시기</b> — 팽창이 점점 빨라지는 때';
      $('race-caption').innerHTML = !sent
        ? `z = ${num(I.z, 2)}인 초신성의 빛은 <b>${ago(I.te)}</b>에 출발했습니다${I.te > tAcc ? ' — <b class="decel-t">감속 팽창 시기</b>' : ' — <b class="accel-t">가속 팽창 시기</b>'}. ▶ 빛 보내기를 눌러 보세요.`
        : tau < I.te ? `빛이 지금 <b>${ago(tNow)}</b> 지점을 지나는 중: ${era}. 지나온 길 색: <b class="decel-t">초록 = 감속 시기</b>, <b class="accel-t">분홍 = 가속 시기</b>.`
        : `<b>도착!</b> 이 빛은 ${I.te > tAcc ? '<b class="decel-t">감속 시기</b>에 출발해 그 시기와 <b class="accel-t">가속 시기</b>를 모두 지나왔습니다' : '<b class="accel-t">가속 시기</b>에 출발해 가속 시기만 지나왔습니다'}. 아래 망원경으로 밝기를 비교해 보세요.`;
    }

    // ── 2 망원경 ──
    function star(svg, cx, cy, b, label, sub, color) {
      el('circle', {cx, cy, r: 70, fill: '#050c16', stroke: '#5d7a96', 'stroke-width': 3}, svg);
      const r = 18 * Math.sqrt(b);
      el('circle', {cx, cy, r: r * 2.6, fill: '#fff4c2', opacity: 0.12 * b}, svg);
      el('circle', {cx, cy, r: r * 1.5, fill: '#fff4c2', opacity: 0.3 * b}, svg);
      el('circle', {cx, cy, r, fill: '#fffbe8', opacity: Math.min(1, 0.55 + 0.4 * b)}, svg);
      el('text', {x: cx, y: cy - 84, 'text-anchor': 'middle', class: 'annot', fill: color}, svg, label);
      el('text', {x: cx, y: cy + 98, 'text-anchor': 'middle', class: 'tick', fill: '#dfe9f1'}, svg, sub);
    }
    function drawScope() {
      clear(scope);
      const tall = small(), H = tall ? 330 : 260;
      scope.setAttribute('viewBox', `0 0 640 ${H}`);
      const cy = tall ? 150 : 120, arrived = st.tau !== null && st.tau >= I.te;
      if (!arrived) {
        el('text', {x: 320, y: cy, 'text-anchor': 'middle', class: 'annot', fill: '#9fb3c4'}, scope, '빛이 도착하면 밝기를 비교합니다');
        $('race-verdict').className = 'verdict-box'; $('race-verdict').innerHTML = '같은 Ia형 초신성(최대 밝기가 같은 표준 광원)이라면, 실제로 보이는 밝기가 예상보다 <b>어두우면 멀고</b>, <b>밝으면 가깝습니다</b>.';
        return;
      }
      const f = M.brightnessFraction(I.d), EX = 5;            // 실제 밝기 ÷ 예상 밝기, 그림은 차이를 5배 과장
      const show = clamp(1 + EX * (f - 1), 0.15, 2.2);
      star(scope, 170, cy, 1, '등속 팽창이었다면', '예상 밝기 100', '#c3ccd5');
      star(scope, 470, cy, show, '실제로 보이는 밝기', `실제 밝기 ${Math.round(f * 100)}`, I.d >= 0 ? '#ff9cc0' : '#b5e06a');
      el('text', {x: 320, y: cy + 12, 'text-anchor': 'middle', fill: '#ffe08a', style: 'font-size:40px;font-weight:800'}, scope, I.d >= 0 ? '>' : '<');
      el('text', {x: 320, y: H - 8, 'text-anchor': 'middle', class: 'tick', fill: '#7f93a6'}, scope, '그림은 밝기 차이를 5배 과장했습니다');
      const vb = $('race-verdict'), far = I.d >= 0;
      vb.className = 'verdict-box ' + (far ? 'up' : 'down');
      const pct = Math.round(Math.abs(M.distanceRatio(I.d) - 1) * 100);
      vb.innerHTML = `<strong>${far ? '예상보다 어둡다 → 예상보다 멀다' : '예상보다 밝다 → 예상보다 가깝다'} (${signed(I.d)}등급)</strong>
        밝기로 잰 거리 약 ${Math.round(I.dLo)}억 광년 · 등속 팽창 예상 약 ${Math.round(I.dLc)}억 광년 (${pct}% ${far ? '더 멂' : '덜 멂'})<br>${regionText(I)}`;
    }
    function regionText(i) {
      if (i.region === 2) return `<b>② 올라가는 구간 · 최근 가속</b> 가까운 초신성은 같은 적색 편이에서 예상보다 어둡다 → 예상보다 멀다 → 최근 수십억 년 동안 우주의 팽창이 점점 빨라졌다는 뜻 → <b>가속 팽창</b>.`;
      if (i.region === 3) return `<b>③ 꺾여 내려오는 구간 · 과거 감속</b> 이 빛은 감속 시기에 출발해 그 시기도 지나왔습니다(초록 길). 감속 시기에는 과거로 갈수록 팽창이 빨랐으므로 '예상보다 멂'이 줄어듭니다(꼭대기 ${signed(L.peak.value)} → 지금 ${signed(i.d)}등급) → 곡선이 꺾인다 = <b>과거 감속의 증거</b>.`;
      return `<b>④ 0선 아래 · 먼 초신성이 '가깝게'</b> ${ago(L.cross.t)}보다 오래된 빛은 감속 시기의 영향이 더 커서, 등속 팽창 예상보다 오히려 <b>밝게, 즉 가깝게</b> 보입니다.`;
    }

    // ── 3 그래프에 찍기 ──
    let geo = null;
    function drawGraph() {
      const box = setup(graph, 340, true), yr = [-0.15, 0.3];
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
      geo = {box, xs};
      eraBands(graph, box, xs, L.accel.z, false);
      axes(graph, box, xs, ys, {y: yr, ySign: true, x: zTicks(), xLabel: '적색 편이 z (클수록 먼 과거 →)', yLabel: small() ? '예상과의 차이' : '등속 예상과의 차이 (등급)'});
      topAxis(graph, box, xs, rows);
      zeroLine(graph, box, ys, '0선 = 등속 팽창으로 예상한 밝기');
      const tall = small(), ty = box.t + (tall ? 26 : 17);
      [['② 올라감', (0 + L.accel.z) / 2, C.accel], ['③ 꺾여 내려옴', (L.accel.z + L.cross.z) / 2, C.decel], ['④ 0선 아래', (L.cross.z + Z_MAX) / 2, C.decel]]
        .forEach(([t, z, c]) => el('text', {x: xs(z), y: ty, 'text-anchor': 'middle', class: 'annot', fill: c}, graph, t));
      curve(graph, box, xs, ys, oursT.d, {color: C.accel, width: st.curve ? 3.5 : 2.5, opacity: st.curve ? 1 : 0.22, dash: st.curve ? undefined : '4 5'});
      st.obs.forEach(z => {
        const d = M.dmu(z, OURS.om, OURS.ol), x = xs(z), y = ys(d), now = Math.abs(z - st.z) < 0.005;
        el('line', {x1: x, x2: x, y1: ys(0), y2: y, stroke: d >= 0 ? C.accel : C.decel, 'stroke-width': 3, opacity: 0.6}, graph);
        el('circle', {cx: x, cy: y, r: now ? 9 : 7, fill: d >= 0 ? C.accel : C.decel, stroke: '#fff', 'stroke-width': 2}, graph);
        el('text', {x, y: d >= 0 ? y - 14 : y + 24, 'text-anchor': 'middle', class: 'annot halo', fill: d >= 0 ? C.accel : C.decel}, graph, d >= 0 ? '멀게' : '가깝게');
      });
      cursorLine(graph, box, xs(st.z));
      const n = new Set(st.obs.map(z => info(z).region)).size;
      $('race-hint').innerHTML = st.obs.length === 0 ? '초신성을 골라 빛을 보내면 결과가 여기에 점으로 찍힙니다. 그래프를 눌러 고를 수도 있어요.'
        : n < 3 ? `가까운 초신성부터 먼 초신성까지 여러 개 보내 보세요 (②③④ 구간 중 ${n}곳을 찍었습니다).`
        : '<b>정리</b> 가까운 초신성이 예상보다 어둡다(멀다) → <b class="accel-t">최근 가속 팽창</b> · 먼 초신성에서 그 차이가 다시 줄어든다(꺾임) → <b class="decel-t">과거 감속 팽창</b>';
    }

    // ── 교사용: 길이 효과 + 퍼짐 효과 ──
    function drawEffects() {
      const box = setup(eff, 340, true), yr = [-0.3, 0.3];
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
      eraBands(eff, box, xs, L.accel.z, false);
      axes(eff, box, xs, ys, {y: yr, ySign: true, x: zTicks(), xLabel: '적색 편이 z', yLabel: '등속 예상과의 차이 (등급)'});
      zeroLine(eff, box, ys);
      const E3 = ZS.map(z => M.effects(z, OURS.om, OURS.ol));
      curve(eff, box, xs, ys, E3.map(e => e.path), {color: '#e08a1e', width: 2.6, dash: '7 5'});
      curve(eff, box, xs, ys, E3.map(e => e.spread), {color: '#3f7fc0', width: 2.6, dash: '7 5'});
      curve(eff, box, xs, ys, oursT.d, {color: C.accel, width: 4});
    }
    legend($('effects-legend'), [
      {label: '빛이 지나온 길이 더 김 (+, 어둡게)', color: '#e08a1e'},
      {label: '등속(텅 빈) 우주가 더 퍼짐 (−, 상대적으로 밝게)', color: '#3f7fc0'},
      {label: '합 = 보충 자료 그래프', color: C.accel, w: 4}
    ]);
    let effDrawn = false;
    $('race-more').addEventListener('toggle', e => { if (e.target.open && !effDrawn) { drawEffects(); effDrawn = true; } });

    // ── 0 같은 적색 편이: 우리 우주(감속 → 가속) vs 등속 팽창 우주 ──
    // 두 우주를 같은 배율로 늘리며 빛을 보내고, 밝기를 정하는 두 효과를 줄다리기로 보여 준다.
    //   A(분홍): 우리 우주의 빛이 더 오래 걸려 더 먼 길을 옴 → 어둡게(멀게)
    //   B(파랑): 등속 팽창(텅 빈) 우주는 공간이 휘어 빛이 더 넓게 퍼짐 → 등속 예상이 어두워짐 → 우리 우주가 상대적으로 밝게(가깝게)
    // 프레임마다 속성 몇 개만 바꾼다(공간 눈금은 묶음째 늘인다).
    const band = (() => {
      const svg = $('band-scene');
      const U = [
        {name: '등속 팽창 우주', sub: '늘 같은 빠르기 — 예상의 기준', om: 0, ol: 0, color: '#c3ccd5'},
        {name: '우리 우주', sub: '감속하다가 약 61억 년 전부터 가속', om: OURS.om, ol: OURS.ol, color: '#ff9cc0', era: true}];
      const bs = {z: 0.3, u: 0, play: null};
      const CLOCK = 100; // 시계 한 바퀴 = 100억 년
      const PINK = '#ff8fb5', BLUE = '#7fb2ff', LIME = '#b5e06a';
      let N = null;
      function build() {
        clear(svg);
        const tall = small(), laneH = tall ? 168 : 128, top0 = tall ? 64 : 44, tugH = tall ? 320 : 190, H = top0 + 2 * laneH + tugH;
        svg.setAttribute('viewBox', `0 0 640 ${H}`);
        const x0 = tall ? 118 : 150, xE = 606, js = U.map(u => M.journey(bs.z, u.om, u.ol));
        const maxChi = Math.max(...js.map(j => j.chi)), S = (xE - x0 - 24) / maxChi, step = maxChi / 12, ae = 1 / (1 + bs.z);
        el('text', {x: 14, y: top0 - (tall ? 26 : 18), class: 'annot', fill: '#dfe9f1'}, svg, '두 우주의 크기 (늘 같음)');
        const gx = tall ? 300 : 220, gw = tall ? 200 : 260, gy = top0 - (tall ? 38 : 28);
        el('rect', {x: gx, y: gy, width: gw, height: 12, rx: 6, fill: '#1d3550'}, svg);
        const gBar = el('rect', {x: gx, y: gy, width: 12, height: 12, rx: 6, fill: '#7fd6ea'}, svg);
        const gTxt = el('text', {x: gx + gw + 10, y: gy + 11, class: 'annot', fill: '#7fd6ea'}, svg, '');
        const defs = el('defs', {}, svg), cp = el('clipPath', {id: 'band-clip'}, defs);
        el('rect', {x: x0 - 6, y: 0, width: xE - x0 + 30, height: H}, cp);
        const aAcc = 1 / (1 + L.accel.z);
        const lanes = U.map((u, i) => {
          const j = js[i], top = top0 + i * laneH, y = top + laneH * 0.58, cx = tall ? 54 : 72, r = tall ? 34 : 34, cy = top + (tall ? 84 : 62);
          if (i) el('line', {x1: 10, x2: 630, y1: top, y2: top, stroke: '#2b4866'}, svg);
          el('text', {x: tall ? 14 : x0, y: top + (tall ? 28 : 20), class: 'annot', fill: u.color}, svg, tall ? u.name : `${u.name} · ${u.sub}`);
          el('circle', {cx, cy, r, fill: '#0c1a2a', stroke: '#5d7a96', 'stroke-width': 2}, svg);
          for (let k = 0; k < 10; k++) { const a = k / 10 * 2 * Math.PI; el('line', {x1: cx + (r - 5) * Math.sin(a), y1: cy - (r - 5) * Math.cos(a), x2: cx + r * Math.sin(a), y2: cy - r * Math.cos(a), stroke: '#9fb3c4', 'stroke-width': 1.3}, svg); }
          const arc = el('path', {d: '', fill: u.color, opacity: 0.35}, svg);
          const hand = el('line', {x1: cx, y1: cy, x2: cx, y2: cy - r + 7, stroke: u.color, 'stroke-width': 4, 'stroke-linecap': 'round'}, svg);
          const tTxt = el('text', {x: cx, y: cy + r + (tall ? 28 : 18), 'text-anchor': 'middle', class: 'annot', fill: '#fff'}, svg, '');
          const lg = el('g', {'clip-path': 'url(#band-clip)'}, svg), tg = el('g', {}, lg);
          const kMax = Math.ceil((xE - x0) / (S * ae * step)) + 1;
          for (let k = 0; k <= kMax; k++) el('line', {x1: xE - S * k * step, x2: xE - S * k * step, y1: y - 24, y2: y + 24, stroke: '#3a5a78', 'stroke-width': 1.2, 'vector-effect': 'non-scaling-stroke'}, tg);
          el('line', {x1: x0, x2: xE, y1: y, y2: y, stroke: '#2b4866'}, lg);
          // 지나온 길: 우리 우주는 감속 시기(연두)·가속 시기(분홍)로 나눠 색칠
          const tr1 = el('line', {x1: xE, x2: xE, y1: y, y2: y, stroke: u.era ? LIME : u.color, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.9}, lg);
          const tr2 = u.era ? el('line', {x1: xE, x2: xE, y1: y, y2: y, stroke: '#e0457b', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.9}, lg) : null;
          const chiAcc = u.era && aAcc > j.ae ? M.journeyAt(j, aAcc).chi : null;
          const sn = el('circle', {cx: xE, cy: y, r: 7, fill: '#fff7d6', stroke: '#ffe08a', 'stroke-width': 3}, lg);
          const wave = el('path', {d: '', 'stroke-width': 3, fill: 'none', 'stroke-linecap': 'round'}, lg);
          el('circle', {cx: xE, cy: y, r: 9, fill: '#4aa3ff', stroke: '#cfe6ff', 'stroke-width': 2}, svg);
          const sTxt = el('text', {x: xE, y: top + (tall ? 28 : 20), 'text-anchor': 'end', class: 'tick', fill: '#c7d5e2'}, svg, '');
          return {u, j, y, cx, cy, r, arc, hand, tTxt, tg, tr1, tr2, chiAcc, sn, wave, sTxt, aAcc};
        });
        // 아래: 밝기 줄다리기
        const tTop = top0 + 2 * laneH, mid = 330, K = tall ? 520 : 560; // 1등급 = K px
        el('line', {x1: 10, x2: 630, y1: tTop, y2: tTop, stroke: '#2b4866'}, svg);
        el('text', {x: 14, y: tTop + (tall ? 30 : 22), class: 'annot', fill: '#ffe08a'}, svg, '밝기 줄다리기 — 등속 팽창 예상과 비교');
        const yA = tTop + (tall ? 104 : 60), yB = yA + (tall ? 58 : 38), yR = yB + (tall ? 70 : 46);
        el('line', {x1: mid, x2: mid, y1: yA - (tall ? 30 : 22), y2: yB + 14, stroke: '#dfe9f1', 'stroke-width': 2, 'stroke-dasharray': '4 4'}, svg);
        el('line', {x1: mid, x2: mid, y1: yR - 9, y2: yR + 9, stroke: '#dfe9f1', 'stroke-width': 2}, svg);
        el('text', {x: mid, y: yA - (tall ? 36 : 26), 'text-anchor': 'middle', class: 'tick', fill: '#dfe9f1'}, svg, '등속 예상 밝기');
        el('text', {x: mid - 12, y: yR + (tall ? 50 : 34), 'text-anchor': 'end', class: 'tick', fill: LIME}, svg, '← 예상보다 밝다 = 가깝게');
        el('text', {x: mid + 12, y: yR + (tall ? 50 : 34), class: 'tick', fill: PINK}, svg, '예상보다 어둡다 = 멀게 →');
        const barA = el('rect', {x: mid, y: yA - 9, width: 0, height: 18, rx: 4, fill: PINK}, svg);
        const barB = el('rect', {x: mid, y: yB - 9, width: 0, height: 18, rx: 4, fill: BLUE}, svg);
        const labA = el('text', {x: mid - 12, y: yA + 5, 'text-anchor': 'end', class: 'tick', fill: PINK}, svg, tall ? 'A 더 먼 길' : 'A 빛이 더 오래, 더 먼 길을 옴');
        const labB = el('text', {x: mid + 12, y: yB + 5, class: 'tick', fill: BLUE}, svg, tall ? 'B 등속 우주는 더 퍼짐' : 'B 등속 우주는 빛이 더 넓게 퍼짐');
        const valA = el('text', {x: mid, y: yA + 5, class: 'tick', fill: PINK}, svg, '');
        const valB = el('text', {x: mid, y: yB + 5, 'text-anchor': 'end', class: 'tick', fill: BLUE}, svg, '');
        const knot = el('circle', {cx: mid, cy: yR, r: 10, fill: '#fff', stroke: '#ffe08a', 'stroke-width': 3}, svg);
        const res = el('text', {x: mid, y: yR - 16, 'text-anchor': 'middle', class: 'annot', fill: '#fff'}, svg, '');
        el('line', {x1: mid - K * 0.32, x2: mid + K * 0.32, y1: yR, y2: yR, stroke: '#3a5a78', 'stroke-width': 3}, svg);
        svg.appendChild(knot); svg.appendChild(res);
        N = {tall, x0, xE, S, ae, gx, gw, gBar, gTxt, lanes, mid, K, barA, barB, valA, valB, knot, res, labA, labB, js};
      }
      function update() {
        const u = bs.u, a = Math.exp(Math.log(N.ae) * (1 - u)), stretch = a / N.ae;
        N.gBar.setAttribute('width', Math.max(12, N.gw * u));
        N.gTxt.textContent = `×${num(stretch, 2)}`;
        const nows = N.lanes.map(L1 => {
          const now = M.journeyAt(L1.j, a), xS = N.xE - N.S * a * L1.j.chi, xL = N.xE - N.S * a * (L1.j.chi - now.chi);
          L1.tg.setAttribute('transform', `translate(${N.xE} 0) scale(${a} 1) translate(${-N.xE} 0)`);
          L1.sn.setAttribute('cx', xS);
          if (L1.tr2) {
            const xT = L1.chiAcc === null ? xS : N.xE - N.S * a * (L1.j.chi - L1.chiAcc);
            const split = a < L1.aAcc ? xL : xT;
            L1.tr1.setAttribute('x1', xS); L1.tr1.setAttribute('x2', split);
            L1.tr2.setAttribute('x1', split); L1.tr2.setAttribute('x2', Math.max(split, xL));
          } else { L1.tr1.setAttribute('x1', xS); L1.tr1.setAttribute('x2', xL); }
          const lam = 9 * stretch, len = Math.min(3 * lam, Math.max(0, xL - xS)), pts = [];
          for (let i = 0; i <= 48; i++) { const s = i / 48 * len; pts.push([xL - s, L1.y - 11 * Math.sin(2 * Math.PI * s / lam)]); }
          L1.wave.setAttribute('d', u > 0 && len > 1 ? pathOf(pts) : '');
          L1.wave.setAttribute('stroke', `hsl(${Math.round(250 - 250 * Math.min(1, (stretch - 1) / 1.5))},90%,65%)`);
          const ang = Math.min(now.t / CLOCK, 0.9999) * 2 * Math.PI, {cx, cy, r} = L1;
          L1.hand.setAttribute('x2', cx + (r - 7) * Math.sin(ang)); L1.hand.setAttribute('y2', cy - (r - 7) * Math.cos(ang));
          L1.arc.setAttribute('d', ang > 0.01 ? `M${cx} ${cy}L${cx} ${cy - r}A${r} ${r} 0 ${ang > Math.PI ? 1 : 0} 1 ${(cx + r * Math.sin(ang)).toFixed(1)} ${(cy - r * Math.cos(ang)).toFixed(1)}Z` : '');
          L1.tTxt.textContent = `${num(now.t, 1)}억 년`;
          const sp = M.speed(1 / a - 1, L1.u.om, L1.u.ol);
          L1.sTxt.textContent = N.tall ? `속도 ${num(sp, 2)}` : `지금 팽창 속도 ${num(sp, 2)} (도착 때 = 1)`;
          return now;
        });
        // 줄다리기: 지금까지 온 빛으로 계산한 두 효과 (도착하면 보충 자료 그래프의 값)
        const cC = nows[0].chi, cL = nows[1].chi;
        const A = cC > 1e-6 ? 5 * Math.log10(cL / cC) : 0, B = cC > 1e-6 ? -5 * Math.log10(Math.sinh(cC) / cC) : 0, T = A + B;
        N.barA.setAttribute('width', N.K * A);
        N.barB.setAttribute('x', N.mid + N.K * B); N.barB.setAttribute('width', -N.K * B);
        N.valA.setAttribute('x', N.mid + N.K * A + 8); N.valA.textContent = u > 0 ? signed(A, 2) : '';
        N.valB.setAttribute('x', N.mid + N.K * B - 8); N.valB.textContent = u > 0 ? signed(B, 2) : '';
        N.labA.setAttribute('x', N.mid - 12);
        N.labB.setAttribute('x', N.mid + 12);
        N.knot.setAttribute('cx', N.mid + N.K * T);
        N.knot.setAttribute('fill', u <= 0 ? '#fff' : T >= 0 ? PINK : LIME);
        N.res.setAttribute('x', N.mid + N.K * T);
        const done = u >= 0.999;
        N.res.textContent = u <= 0 ? '' : done ? `${T >= 0 ? '예상보다 멀게' : '예상보다 가깝게'} (${signed(T, 2)}등급)` : `A + B = ${signed(T, 2)}`;
        const tL = N.js[1].t, tC = N.js[0].t, reg = bs.z < L.accel.z ? 2 : bs.z < L.cross.z ? 3 : 4;
        $('band-caption').innerHTML = u <= 0.001
          ? `<b>① 출발</b> 두 초신성 모두 우주가 지금의 <b>${num(N.ae, 2)}배</b>일 때 터졌습니다. 두 빛 모두 우주가 <b>${num(1 + bs.z, 2)}배</b> 커지는 동안 오므로 도착하면 둘 다 <b>z = ${num(bs.z, 1)}</b>. ▶를 눌러 보세요.`
          : !done ? `<b>② 오는 중</b> 두 우주의 크기는 늘 같습니다. 그런데 우리 우주는 팽창이 지금보다 느려서(속도 &lt; 1) 같은 만큼 커지는 데 <b>시간이 더 걸립니다</b> → A(분홍)가 자랍니다. 동시에 B(파랑)도 자랍니다.`
          : `<b>③ 도착</b> ${reg === 2 ? `<b class="accel-t">A가 이겼다 → 예상보다 멀게.</b> 최근 가속 팽창 때문에 같은 만큼 커지는 데 ${num(tL - tC, 1)}억 년 더 걸려 빛이 더 먼 길을 왔습니다. (보충 자료 ②)`
            : reg === 3 ? `<b class="accel-t">아직 A가 이기지만 차이가 줄었다.</b> 이 빛은 감속 시기(연두 길)를 지나왔습니다. 감속 시기에는 팽창이 그보다 빨라서 A가 거의 자라지 않는 사이 B는 계속 커졌습니다 → 곡선이 꺾인다. (보충 자료 ③)`
            : `<b class="decel-t">B가 이겼다 → 예상보다 가깝게.</b> 감속 시기 때문에 A가 더 자라지 못하는 사이 B가 더 커졌습니다. 약 86억 년 전보다 오래된 빛은 등속 예상보다 밝게 보입니다. (보충 자료 ④)`}`;
        $('band-play').textContent = bs.play ? '빛이 오는 중…' : done ? '↺ 다시 보내기' : '▶ 두 우주에서 동시에 빛 보내기';
      }
      function render() {
        $('band-z-out').textContent = `${num(bs.z, 1)} (빛이 출발한 때 ${ago(M.lookback(bs.z, OURS.om, OURS.ol))})`;
        $('band-z').value = bs.z;
        setPressed($('band-presets'), 'data-bz', [0.3, 0.9, 1.5].includes(bs.z) ? String(bs.z) : '');
        $('band-insight').innerHTML = `적색 편이 z는 <b>빛이 오는 동안 우주가 몇 배 커졌는지</b>(1 + z)만 알려 줍니다. 같은 z여도 밝기는 두 가지로 달라집니다.
          <b style="color:#d6336c">A</b> 우리 우주는 최근 가속 때문에 과거에는 지금보다 느리게 커졌습니다. 그래서 같은 배율만큼 커지는 데 시간이 더 걸리고 빛이 더 먼 길을 옵니다(어둡게). 이 효과는 가속 시기에 많이 자라고, 감속 시기에는 거의 자라지 않습니다.
          <b style="color:#3f7fc0">B</b> 기준인 등속 팽창 우주는 물질이 없는 텅 빈 우주라 공간이 살짝 휘어 있어, 빛이 더 넓게 퍼져 원래 더 어둡게 예상됩니다. 멀수록 커집니다.
          가까운 초신성은 A가 이겨 <b>멀게</b>, 먼 초신성은 감속 시기 때문에 A가 멈춘 사이 B가 이겨 <b>가깝게</b> 찍힙니다.`;
        build(); update();
      }
      $('band-z').addEventListener('input', e => { bs.z = +e.target.value; bs.u = 0; bs.play = null; render(); });
      const start = () => { bs.u = 0; bs.play = {t0: performance.now()}; update(); kick(); };
      $('band-play').addEventListener('click', () => { if (!bs.play) start(); });
      $('band-presets').querySelectorAll('[data-bz]').forEach(b => b.addEventListener('click', () => { bs.z = +b.dataset.bz; render(); start(); }));
      function tick(now) {
        if (!bs.play) return false;
        const k = clamp((now - bs.play.t0) / 9000, 0, 1);
        bs.u = k;
        if (k >= 1) bs.play = null;
        update();
        return !!bs.play;
      }
      return {render, tick};
    })();

    // ── 조작 ──
    function choose(z, go) {
      st.z = Math.round(z * 100) / 100; I = info(st.z); st.tau = null; st.play = null;
      render();
      if (go) send();
    }
    function send() {
      st.tau = 0; st.play = {t0: performance.now(), dur: clamp(I.te / 11, 2.5, 9) * 1000};
      $('race-play').textContent = '빛이 오는 중…';
      drawScope(); kick();
    }
    function arrive() {
      st.play = null; st.tau = I.te;
      if (!st.obs.some(z => Math.abs(z - st.z) < 0.005)) st.obs.push(st.z);
      $('race-play').textContent = '↺ 다시 보내기';
      updateScene(); drawScope(); drawGraph();
    }
    function render() {
      $('race-z-out').textContent = `${num(st.z, 2)} (빛이 출발한 때 ${ago(I.te)})`;
      $('race-z').value = st.z;
      setPressed($('race-presets'), 'data-z', [0.3, 0.9, 1.5].includes(st.z) ? String(st.z) : '');
      if (!st.play) $('race-play').textContent = st.tau !== null && st.tau >= I.te ? '↺ 다시 보내기' : '▶ 빛 보내기';
      band.render();
      buildScene(); updateScene(); drawScope(); drawGraph();
      if (effDrawn) drawEffects();
      $('race-doppler').innerHTML = `z = ${num(st.z, 2)}에 v = cz를 그대로 쓰면 빛의 ${num(st.z, 2)}배 속도${st.z >= 1 ? '로, 빛보다 빨라져 말이 안 됩니다' : '입니다'}.`;
    }
    $('race-z').addEventListener('input', e => choose(+e.target.value, false));
    $('race-presets').querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => choose(+b.dataset.z, true)));
    $('race-play').addEventListener('click', () => { if (!st.play) send(); });
    $('race-curve').addEventListener('change', e => { st.curve = e.target.checked; drawGraph(); });
    graph.addEventListener('pointerdown', e => {
      if (!geo) return;
      const p = svgPoint(graph, e);
      if (p.x < geo.box.l - 12 || p.x > geo.box.r + 12) return;
      choose(clamp(geo.xs.inv(p.x), 0.05, Z_MAX), true);
    });
    anims.race = now => {
      const b = band.tick(now);
      if (!st.play) return b;
      const k = clamp((now - st.play.t0) / st.play.dur, 0, 1);
      st.tau = I.te * k;
      if (k >= 1) { arrive(); return b; }
      updateScene();
      return true;
    };
    return {render};
  })();

  // ═════════════ 02 그래프 읽는 법 ═════════════
  stations.read = (() => {
    const svg = $('read-chart'), dist = $('read-dist');
    const st = {t: 0, z: 0.45, data: true, play: null};
    let geo = null;
    legend($('read-legend'), [
      {label: '우리 우주 (감속 → 가속)', color: C.accel, w: 3.5},
      {label: '등속 팽창으로 예상', color: C.coast, dash: true},
      {label: '활동지 Ia형 초신성 관측', dot: true}
    ]);
    // 펴는 정도 t 에 따른 세로축 범위: 거리 지수 → 차이
    const range = t => {
      const r0 = [33, 46.5], r1 = st.data ? [-0.3, 0.42] : [-0.15, 0.3];
      return [r0[0] + (r1[0] - r0[0]) * t, r0[1] + (r1[1] - r0[1]) * t];
    };
    const valueAt = (z, om, ol) => M.distModulus(z, om, ol, M.H0_DATA) - st.t * M.distModulus(z, 0, 0, M.H0_DATA);
    function draw() {
      const box = setup(svg, 400, true), t = st.t, yr = range(t);
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
      geo = {box, xs};
      if (t > 0.5) eraBands(svg, box, xs, L.accel.z, false);
      axes(svg, box, xs, ys, {y: yr, ySign: t > 0.9, x: zTicks(), xLabel: '적색 편이 z (클수록 먼 과거 →)',
        yLabel: t > 0.9 ? (small() ? '예상과의 차이 (등급)' : '등속 팽창 예상과의 차이 (등급)') : t < 0.1 ? '거리 지수 m − M' : '거리 지수 − 펴기 × 등속 예상'});
      topAxis(svg, box, xs, oursT.rows);
      // 곡선: (1 − t)·μ + t·Δμ
      curve(svg, box, xs, ys, coastMu.map(v => v * (1 - t)), {color: C.coast, width: 2.6, dash: '2 6'});
      curve(svg, box, xs, ys, oursT.mu.map((v, i) => v - t * coastMu[i]), {color: C.accel, width: 3.6});
      if (st.data) {
        const g = el('g', {'clip-path': box.clip}, svg);
        DATA.forEach(p => el('circle', {cx: xs(p.z), cy: ys(p.mu - t * (p.mu - p.d)), r: small() ? 6 : 4, fill: C.ink, stroke: '#fff', 'stroke-width': 1, opacity: 0.75}, g));
      }
      if (t > 0.9) {
        const a = (t - 0.9) / 0.1, tall = small();
        zeroLine(svg, box, ys, '0선 = 등속 팽창으로 예상한 밝기');
        const g = el('g', {opacity: a}, svg);
        el('text', {x: box.l + 10, y: ys(yr[1]) + (tall ? 50 : 34), class: 'annot halo', fill: C.accel}, g, '↑ 위로 갈수록 예상보다 어둡다 = 멀다');
        el('text', {x: box.r - 8, y: box.b - (tall ? 40 : 26), 'text-anchor': 'end', class: 'annot halo', fill: C.decel}, g, '↓ 아래로 갈수록 예상보다 밝다 = 가깝다');
      }
      // 같은 z 에서의 차이
      const x = xs(st.z), yA = ys(valueAt(st.z, OURS.om, OURS.ol)), yC = ys(valueAt(st.z, 0, 0));
      cursorLine(svg, box, x);
      el('line', {x1: x, x2: x, y1: yC, y2: yA, stroke: C.orange, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.85}, svg);
      el('circle', {cx: x, cy: yC, r: 6, fill: '#fff', stroke: C.coast, 'stroke-width': 3}, svg);
      el('circle', {cx: x, cy: yA, r: 6, fill: '#fff', stroke: C.accel, 'stroke-width': 3}, svg);
      const d = M.dmu(st.z, OURS.om, OURS.ol), lab = t < 0.4 ? `차이 ${signed(d)}등급 — 너무 작아 안 보인다!` : `차이 ${signed(d)}등급`;
      const right = x < (box.l + box.r) / 2;
      el('text', {x: right ? x + 10 : x - 10, y: Math.min(yA, yC) - 12, 'text-anchor': right ? 'start' : 'end', class: 'annot halo', fill: C.orange}, svg, lab);
      $('read-chart-title').textContent = t < 0.1 ? '거리 지수 그래프 (교과서)' : t > 0.9 ? '등속 팽창 예상과의 차이 (보충 자료 그래프)' : '펴는 중…';
      $('read-t-out').textContent = Math.round(t * 100) + '%';
      $('read-t').value = t;
      $('read-play').textContent = st.play ? '펴는 중…' : t > 0.5 ? '↺ 거리 지수 그래프로 되돌리기' : '▶ 등속 예상선을 0으로 펴기';
    }
    function drawDist() {
      const box = setup(dist, small() ? 260 : 190, false, small() ? 640 : 400);
      box.l = small() ? 92 : 56; box.b = dist.viewBox.baseVal.height - (small() ? 56 : 36);
      const cr = dist.querySelector('clipPath rect');
      cr.setAttribute('x', box.l); cr.setAttribute('width', box.r - box.l); cr.setAttribute('height', box.b - box.t);
      const toLy = mpc => mpc * M.MPC_TO_100MLY;
      const dA = ZS.map(z => toLy(M.lumDistance(z, OURS.om, OURS.ol))), dC = ZS.map(z => toLy(M.lumDistance(z, 0, 0)));
      const yMax = Math.ceil(Math.max(...dA, ...dC) / 100) * 100;
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(0, yMax, box.b, box.t);
      axes(dist, box, xs, ys, {y: [0, yMax], x: [0, 0.4, 0.8, 1.2, 1.6].map(v => ({v, label: num(v, 1)}))});
      el('text', {x: box.l + 6, y: box.t + (small() ? 54 : 32), class: 'tick'}, dist, '(억 광년)');
      curve(dist, box, xs, ys, dC, {color: C.coast, width: 2, dash: '2 5'});
      curve(dist, box, xs, ys, dA, {color: C.accel, width: 3});
      const x = xs(st.z), y = ys(toLy(M.lumDistance(st.z, OURS.om, OURS.ol)));
      el('line', {x1: x, x2: x, y1: box.t, y2: box.b, stroke: C.orange, 'stroke-width': 1.5, 'stroke-dasharray': '4 3'}, dist);
      el('circle', {cx: x, cy: y, r: 5, fill: '#fff', stroke: C.accel, 'stroke-width': 3}, dist);
      el('text', {x: box.l + 6, y: box.t + 14, class: 'tick'}, dist, 'z가 커지면 계속 위로 ↗');
    }
    function side() {
      const z = st.z, d = M.dmu(z, OURS.om, OURS.ol), muA = M.distModulus(z, OURS.om, OURS.ol, M.H0_DATA), muC = M.distModulus(z, 0, 0, M.H0_DATA);
      const frac = M.brightnessFraction(d), ratio = M.distanceRatio(d), up = d >= 0;
      const vb = $('read-verdict');
      vb.className = 'verdict-box ' + (up ? 'up' : 'down');
      vb.innerHTML = up
        ? `<strong>0선보다 위 (${signed(d)}등급)</strong>예상보다 <b>어둡다</b> → 예상보다 <b>멀다</b> (약 ${Math.round((ratio - 1) * 100)}% 더 멂)`
        : `<strong>0선보다 아래 (${signed(d)}등급)</strong>예상보다 <b>밝다</b> → 예상보다 <b>가깝다</b> (약 ${Math.round((1 - ratio) * 100)}% 덜 멂)`;
      $('read-facts').innerHTML = `
        <dt>적색 편이 z</dt><dd>${num(z, 2)}</dd>
        <dt>빛이 출발한 때</dt><dd>${ago(M.lookback(z, OURS.om, OURS.ol))}</dd>
        <dt>등속 예상 거리 지수</dt><dd>${num(muC, 2)}</dd>
        <dt>우리 우주 거리 지수</dt><dd>${num(muA, 2)}</dd>
        <dt>밝기</dt><dd>등속 예상의 ${Math.round(frac * 100)}%</dd>
        <dt>밝기로 잰 거리</dt><dd>약 ${Math.round(M.lumDistance(z, OURS.om, OURS.ol) * M.MPC_TO_100MLY)}억 광년</dd>`;
    }
    function render() { draw(); drawDist(); side(); }
    onDrag(svg, p => {
      if (!geo || p.x < geo.box.l - 12 || p.x > geo.box.r + 12) return;
      st.z = clamp(geo.xs.inv(p.x), 0.03, Z_MAX);
      render();
    });
    $('read-t').addEventListener('input', e => { st.t = +e.target.value; st.play = null; draw(); });
    $('read-data').addEventListener('change', e => { st.data = e.target.checked; draw(); });
    $('read-play').addEventListener('click', () => {
      st.play = {t0: performance.now(), from: st.t, to: st.t > 0.5 ? 0 : 1};
      kick();
    });
    let lastRead = 0;
    anims.read = now => {
      if (!st.play) return false;
      const k = clamp((now - st.play.t0) / 2600, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
      if (k < 1 && now - lastRead < 40) return true;   // 큰 그래프는 1초에 25번쯤만 다시 그린다
      lastRead = now;
      st.t = st.play.from + (st.play.to - st.play.from) * e;
      if (k >= 1) st.play = null;
      draw();
      return !!st.play;
    };
    return {render, set: o => { Object.assign(st, o); st.play = null; }};
  })();

  // ═════════════ 03 올라가는 구간 · 최근 가속 ═════════════
  stations.recent = (() => {
    const sc = $('recent-scale'), rs = $('recent-res');
    const st = {z: 0.35};
    let geoRes = null;
    const T_MAX = 56; // 억 년 전
    function drawScale() {
      const box = setup(sc, 380, false), tall = small();
      const xs = lin(T_MAX, 0, box.l, box.r), ys = lin(0.6, 1.02, box.b, box.t);
      axes(sc, box, xs, ys, {y: [0.6, 1.0], x: [50, 40, 30, 20, 10, 0].filter((v, i) => !tall || i % 2 === 1 || v === 0).map(v => ({v, label: v ? (tall ? `${v}억` : `${v}억 년 전`) : '지금'})),
        xLabel: '시간 (← 과거 · 지금 →)', yLabel: '우주의 크기 (지금 = 1)'});
      const g = el('g', {'clip-path': box.clip}, sc);
      // 등속 팽창: 곧은 선 (지금의 기울기 그대로)
      el('path', {d: pathOf([[xs(T_MAX), ys(1 - T_MAX / M.HUBBLE_TIME)], [xs(0), ys(1)]]), stroke: C.coast, 'stroke-width': 2.6, 'stroke-dasharray': '2 6', 'stroke-linecap': 'round', fill: 'none'}, g);
      const pts = oursT.rows.filter(r => r.t <= T_MAX + 3).map(r => [xs(r.t), ys(r.a)]);
      el('path', {d: pathOf(pts), stroke: C.accel, 'stroke-width': 3.6, fill: 'none'}, g);
      el('text', {x: xs(24), y: ys(1 - 24 / M.HUBBLE_TIME) + (tall ? 34 : 22), class: 'annot halo', fill: '#6c7a87'}, sc, '등속 팽창 (곧은 선)');
      el('text', {x: xs(53), y: ys(oursT.rows.find(r => r.t >= 53).a) - 12, class: 'annot halo', fill: C.accel}, sc, '우리 우주 (곡선)');
      // 빛이 떠날 때의 우주 크기
      const ae = 1 / (1 + st.z), tL = M.lookback(st.z, OURS.om, OURS.ol), tC = M.coastLookback(st.z), y = ys(ae);
      el('line', {x1: box.l, x2: box.r, y1: y, y2: y, stroke: C.orange, 'stroke-width': 2, 'stroke-dasharray': '6 4'}, sc);
      el('text', {x: box.r - 6, y: y - 8, 'text-anchor': 'end', class: 'annot halo', fill: C.orange}, sc, `빛이 출발할 때 우주 크기 = 지금의 1/${num(1 + st.z, 2)}`);
      [[tC, C.coast], [tL, C.accel]].forEach(([t, c]) => {
        el('line', {x1: xs(t), x2: xs(t), y1: y, y2: box.b, stroke: c, 'stroke-width': 1.6, 'stroke-dasharray': '3 3'}, sc);
        el('circle', {cx: xs(t), cy: y, r: 6, fill: '#fff', stroke: c, 'stroke-width': 3}, sc);
      });
      // 더 오래 걸린 시간
      const yb = box.b - (tall ? 22 : 14);
      el('line', {x1: xs(tL), x2: xs(tC), y1: yb, y2: yb, stroke: C.accel, 'stroke-width': 5, 'stroke-linecap': 'round'}, sc);
      el('text', {x: (xs(tL) + xs(tC)) / 2, y: yb - 10, 'text-anchor': 'middle', class: 'annot halo', fill: C.accel}, sc, `+${num(tL - tC, 1)}억 년`);
      // 지금: 두 우주의 기울기(팽창 속도)가 같다
      el('text', {x: box.r - 8, y: box.b - (tall ? 60 : 40), 'text-anchor': 'end', class: 'tick halo'}, sc, tall ? '지금 두 선의 기울기는 같다' : '오른쪽 끝(지금)에서 두 선의 기울기');
      if (!tall) el('text', {x: box.r - 8, y: box.b - 24, 'text-anchor': 'end', class: 'tick halo'}, sc, '= 지금 팽창 속도는 같다');
    }
    function drawRes() {
      const box = setup(rs, 380, true);
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(-0.15, 0.3, box.b, box.t);
      geoRes = {box, xs};
      el('rect', {x: box.l, y: box.t, width: xs(L.peak.z) - box.l, height: box.b - box.t, fill: C.accelSoft}, rs);
      el('text', {x: (box.l + xs(L.peak.z)) / 2, y: box.t + (small() ? 26 : 17), 'text-anchor': 'middle', class: 'annot', fill: C.accel}, rs, '② 올라가는 구간');
      axes(rs, box, xs, ys, {y: [-0.15, 0.3], ySign: true, x: zTicks(), xLabel: '적색 편이 z', yLabel: small() ? '예상과의 차이 (등급)' : '등속 팽창 예상과의 차이 (등급)'});
      topAxis(rs, box, xs, oursT.rows);
      zeroLine(rs, box, ys, '0선 = 등속 팽창 예상');
      curve(rs, box, xs, ys, oursT.d, {color: C.accel, width: 3.6}, st.z);
      const x = xs(st.z), y = ys(M.dmu(st.z, OURS.om, OURS.ol));
      cursorLine(rs, box, x);
      el('line', {x1: x, x2: x, y1: ys(0), y2: y, stroke: C.orange, 'stroke-width': 6, 'stroke-linecap': 'round', opacity: 0.85}, rs);
      el('circle', {cx: x, cy: y, r: 7, fill: '#fff', stroke: C.accel, 'stroke-width': 3}, rs);
      el('text', {x: x + 10, y: y - 10, class: 'annot halo', fill: C.orange}, rs, `${signed(M.dmu(st.z, OURS.om, OURS.ol))}등급`);
    }
    function texts() {
      const tL = M.lookback(st.z, OURS.om, OURS.ol), tC = M.coastLookback(st.z), d = M.dmu(st.z, OURS.om, OURS.ol);
      const max = 55;
      $('recent-travel').innerHTML = `<p class="mini-title">빛이 오는 데 걸린 시간 (z = ${num(st.z, 2)})</p>` +
        [['등속 팽창', tC, C.coast], ['우리 우주', tL, C.accel]].map(([n, t, c]) =>
          `<div class="row"><span>${n}</span><div class="bar"><span style="width:${(100 * t / max).toFixed(1)}%;background:${c}"></span></div><strong>${num(t, 1)}억 년</strong></div>`).join('');
      $('recent-z-out').textContent = num(st.z, 2);
      $('recent-insight').innerHTML = `같은 z = ${num(st.z, 2)}: 빛이 오는 동안 우주가 똑같이 <b>${num(1 + st.z, 2)}배</b> 커졌습니다.
        우리 우주는 <b>최근에 팽창이 점점 빨라진(가속)</b> 우주라서, 과거로 거슬러 가면 지금보다 <b>느리게</b> 커지고 있었습니다(왼쪽 그래프에서 곡선이 곧은 선보다 완만).
        느리게 커졌으니 ${num(1 + st.z, 2)}배 커지는 데 <b>${num(tL - tC, 1)}억 년 더</b> 걸렸고, 그동안 빛은 더 먼 길을 달려왔습니다.
        → 예상보다 <b>멀다</b> → 예상보다 <b>어둡다</b>(${signed(d)}등급) → 0선보다 <b>위</b>. 가까운 초신성이 예상보다 어둡다는 것이 곧 <b>최근 가속 팽창</b>의 증거입니다.`;
    }
    function render() { drawScale(); drawRes(); texts(); }
    $('recent-z').addEventListener('input', e => { st.z = +e.target.value; render(); });
    onDrag(rs, p => {
      if (!geoRes || p.x < geoRes.box.l - 12 || p.x > geoRes.box.r + 12) return;
      st.z = Math.round(clamp(geoRes.xs.inv(p.x), 0.05, 0.5) * 100) / 100;
      $('recent-z').value = st.z;
      render();
    });
    return {render, set: o => { Object.assign(st, o); $('recent-z').value = st.z; }};
  })();

  // ═════════════ 04 꺾임과 0선 아래 · 과거 감속 ═════════════
  stations.past = (() => {
    const sp = $('past-speed'), rs = $('past-res');
    const st = {z: Z_MAX, cmp: {accel: false, decel: false}, play: null};
    const accT = table(M.MODELS.accel.om, M.MODELS.accel.ol), decT = table(M.MODELS.decel.om, M.MODELS.decel.ol);
    const geo = {};
    const anyCmp = () => st.cmp.accel || st.cmp.decel;
    function drawSpeed() {
      const box = setup(sp, 260, true), yr = anyCmp() ? [0.35, 1.7] : [0.82, 1.12];
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
      geo.sp = {box, xs};
      eraBands(sp, box, xs, L.accel.z, true);
      axes(sp, box, xs, ys, {y: yr, x: zTicks(), yLabel: '팽창 속도'});
      topAxis(sp, box, xs, oursT.rows);
      const g = el('g', {'clip-path': box.clip}, sp);
      el('line', {x1: box.l, x2: box.r, y1: ys(1), y2: ys(1), stroke: C.coast, 'stroke-width': 2.2, 'stroke-dasharray': '2 5'}, g);
      el('text', {x: box.r - 6, y: ys(1) + (small() ? 26 : 17), 'text-anchor': 'end', class: 'annot halo', fill: '#5f7282'}, sp, small() ? '등속 = 늘 같은 빠르기' : '등속 팽창 = 늘 지금과 같은 빠르기');
      if (st.cmp.accel) curve(sp, box, xs, ys, accT.speed, {color: C.accel, width: 2.4, dash: '8 5', opacity: 0.8}, st.z);
      if (st.cmp.decel) curve(sp, box, xs, ys, decT.speed, {color: C.decel, width: 2.4, dash: '8 5', opacity: 0.9}, st.z);
      curve(sp, box, xs, ys, oursT.speed, {color: C.ink, width: 3.4}, st.z);
      // 가장 느렸던 때 = 전환
      const xa = xs(L.accel.z), ya = ys(M.speed(L.accel.z, OURS.om, OURS.ol));
      el('circle', {cx: xa, cy: ya, r: 6, fill: '#fff', stroke: C.ink, 'stroke-width': 3}, sp);
      el('text', {x: xa, y: ya + (small() ? 34 : 22), 'text-anchor': 'middle', class: 'annot halo'}, sp, `가장 느렸던 때 = 전환 (${ago(L.accel.t)})`);
      if (!anyCmp() && !small()) {
        el('text', {x: box.l + 8, y: box.t + 38, class: 'tick halo'}, sp, '← 지금 쪽으로 점점 빨라짐(가속)');
        el('text', {x: box.r - 8, y: box.t + 38, 'text-anchor': 'end', class: 'tick halo'}, sp, '과거로 갈수록 빨랐음(감속) →');
      }
      cursorLine(sp, box, xs(st.z));
    }
    function drawRes() {
      const box = setup(rs, 340, false), big = anyCmp(), yr = big ? [-0.45, 0.45] : [-0.15, 0.3];
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
      geo.rs = {box, xs};
      eraBands(rs, box, xs, L.accel.z, false);
      axes(rs, box, xs, ys, {y: yr, ySign: true, x: zTicks(), xLabel: '적색 편이 z (클수록 먼 과거 →)', yLabel: small() ? '예상과의 차이' : '등속 예상과의 차이 (등급)'});
      zeroLine(rs, box, ys, '0선 = 등속 팽창 예상');
      if (st.cmp.accel) {
        curve(rs, box, xs, ys, accT.d, {color: C.accel, width: 2.4, dash: '8 5', opacity: 0.85}, st.z);
        if (st.z > 0.8) el('text', {x: xs(0.75), y: box.t + 16, class: 'annot halo', fill: C.accel}, rs, '가속만: 꺾이지 않고 계속 올라감 ↗');
      }
      if (st.cmp.decel) {
        curve(rs, box, xs, ys, decT.d, {color: C.decel, width: 2.4, dash: '8 5', opacity: 0.9}, st.z);
        if (st.z > 0.8) el('text', {x: xs(0.75), y: box.b - 10, class: 'annot halo', fill: C.decel}, rs, '감속만: 처음부터 0선 아래 ↘');
      }
      curve(rs, box, xs, ys, oursT.d, {color: C.accel, width: 3.8}, st.z);
      // 세 지점
      const k = small() ? 1.5 : 1;
      if (st.z >= L.peak.z) {
        const x = xs(L.peak.z), y = ys(L.peak.value);
        badge(rs, x, y - 20 * k, '①', C.accel);
      }
      if (st.z >= L.cross.z) {
        const x = xs(L.cross.z), y = ys(0);
        el('circle', {cx: x, cy: y, r: 6, fill: '#fff', stroke: C.accel, 'stroke-width': 3}, rs);
        badge(rs, x, y + 24 * k, '③', C.ink);
      }
      if (st.z >= L.accel.z) badge(rs, xs(L.accel.z), box.b - 16 * k, '②', '#4d7f99');
      const x = xs(st.z), y = ys(M.dmu(st.z, OURS.om, OURS.ol));
      cursorLine(rs, box, x);
      el('circle', {cx: x, cy: y, r: 7, fill: '#fff', stroke: C.orange, 'stroke-width': 3}, rs);
    }
    function marks() {
      const it = (on, ic, color, title, v) => `<div class="mark${on ? '' : ' off'}"><span class="ic" style="background:${color}">${ic}</span><div><b>${title}</b><div class="v">${v}</div></div></div>`;
      $('past-marks').innerHTML =
        it(st.z >= L.peak.z, '①', C.accel, '곡선의 꼭대기', `z ≈ ${num(L.peak.z, 2)} · ${ago(L.peak.t)} · ${signed(L.peak.value)}등급`) +
        it(st.z >= L.accel.z, '②', '#4d7f99', '감속 → 가속 전환 = 팽창이 가장 느렸던 때', `z ≈ ${num(L.accel.z, 2)} · ${ago(L.accel.t)} (세로 점선)`) +
        it(st.z >= L.cross.z, '③', C.ink, '0선을 지나는 곳', `z ≈ ${num(L.cross.z, 2)} · ${ago(L.cross.t)}`) +
        `<p class="micro">세 지점은 모두 다른 때입니다. 꼭대기도, 0선도 '가속이 시작된 때'가 아닙니다.</p>`;
      const z = st.z, d = M.dmu(z, OURS.om, OURS.ol);
      let s;
      if (z < L.peak.z) s = `<b>올라가는 구간</b> (${ago(M.lookback(z, OURS.om, OURS.ol))}에 출발한 빛): 가속 시기 안에서 출발한 빛입니다. 멀수록 '예상보다 멂'이 커집니다(${signed(d)}등급). 슬라이더를 더 오른쪽으로 옮겨 보세요.`;
      else if (z < L.accel.z) s = `<b>꼭대기를 지났습니다.</b> 그런데 아직 가속 시기(분홍)에 출발한 빛이에요. 꼭대기(${ago(L.peak.t)}) ≠ 전환(${ago(L.accel.t)}). 곡선의 높이는 빛이 지나온 시기 전체가 함께 정하기 때문에, 꼭대기가 곧 전환 시점은 아닙니다.`;
      else if (z < L.cross.z) s = `<b>꺾여 내려오는 구간</b>: 이 빛은 <b>감속 시기</b>(초록)에 출발해 그 시기를 지나왔습니다. 위 그래프처럼 감속 시기에는 과거로 갈수록 팽창이 <b>빨랐으므로</b>, '예상보다 멂'이 점점 줄어듭니다(지금 ${signed(d)}등급). → 곡선이 꺾인다 = <b>과거 감속의 증거</b>.`;
      else s = `<b>0선 아래</b>: ${ago(L.cross.t)}보다 오래된 빛은 감속 시기 때문에 '더 긴 길' 효과가 줄어든 사이, 텅 빈 등속 우주에서 빛이 더 넓게 퍼지는 효과(01 더 알아보기)가 더 커져서, 등속 예상보다 오히려 <b>밝게</b>(${signed(d)}등급), 즉 <b>가깝게</b> 보입니다. 그래도 z가 크면 실제 거리는 계속 더 멉니다 — 내려간다 = 예상과의 차이가 줄었다.`;
      if (st.cmp.accel) s += `<br><span style="color:${C.accel}">● 가속만 한 우주는 감속 시기가 없어서 <b>꺾이지 않고</b> 계속 올라갑니다. → 꺾임은 감속 시기가 있었다는 증거.</span>`;
      if (st.cmp.decel) s += `<br><span style="color:${C.decel}">● 감속만 한 우주는 가까운 초신성부터 <b>0선 아래</b>(예상보다 밝다)입니다. → 가까운 초신성이 0선 위라는 것은 최근 가속의 증거.</span>`;
      $('past-insight').innerHTML = s;
      $('past-z-out').textContent = `${num(z, 2)} (${ago(M.lookback(z, OURS.om, OURS.ol))})`;
      $('past-z').value = z;
      $('past-play').textContent = st.play ? '빛이 가는 중…' : '▶ 빛을 먼 과거로';
    }
    function render() { drawSpeed(); drawRes(); marks(); }
    $('past-z').addEventListener('input', e => { st.z = +e.target.value; st.play = null; render(); });
    const drag = key => p => {
      const g = geo[key];
      if (!g || p.x < g.box.l - 12 || p.x > g.box.r + 12) return;
      st.z = Math.round(clamp(g.xs.inv(p.x), 0.02, Z_MAX) * 100) / 100; st.play = null; render();
    };
    onDrag(sp, drag('sp')); onDrag(rs, drag('rs'));
    document.querySelectorAll('#past-compare [data-cmp]').forEach(b => b.addEventListener('click', () => {
      st.cmp[b.dataset.cmp] = !st.cmp[b.dataset.cmp];
      b.setAttribute('aria-pressed', String(st.cmp[b.dataset.cmp]));
      render();
    }));
    $('past-play').addEventListener('click', () => { st.play = {t0: performance.now()}; kick(); });
    let lastPast = 0;
    anims.past = now => {
      if (!st.play) return false;
      const k = clamp((now - st.play.t0) / 9000, 0, 1);
      if (k < 1 && now - lastPast < 40) return true;   // 1초에 25번쯤만 다시 그린다
      lastPast = now;
      st.z = 0.02 + (Z_MAX - 0.02) * k;
      if (k >= 1) st.play = null;
      render();
      return !!st.play;
    };
    return {render, set: o => {
      st.play = null;
      if (o.z !== undefined) st.z = o.z;
      if (o.cmp) { st.cmp = Object.assign({accel: false, decel: false}, o.cmp); document.querySelectorAll('#past-compare [data-cmp]').forEach(b => b.setAttribute('aria-pressed', String(st.cmp[b.dataset.cmp]))); }
    }};
  })();

  // ═════════════ 05 우주 바꿔 보기 + 확인 ═════════════
  stations.check = (() => {
    const sp = $('check-speed'), rs = $('check-res');
    const st = {ol: 0.7};
    const mine = () => ({om: +(1 - st.ol).toFixed(3), ol: +st.ol.toFixed(3)});
    function draw() {
      const m = mine(), T = table(m.om, m.ol), Lm = T.marks;
      // 팽창 속도
      let box = setup(sp, 240, true), xs = lin(0, Z_MAX, box.l, box.r), ys = lin(0.35, 1.7, box.b, box.t);
      if (Lm.accel.z === null || !isFinite(Lm.accel.z)) {
        const always = Lm.accel.z === null ? ['늘 감속 팽창', C.decelSoft, C.decel] : ['늘 가속 팽창', C.accelSoft, C.accel];
        el('rect', {x: box.l, y: box.t, width: box.r - box.l, height: box.b - box.t, fill: always[1]}, sp);
        el('text', {x: (box.l + box.r) / 2, y: box.t + (small() ? 26 : 17), 'text-anchor': 'middle', class: 'annot', fill: always[2]}, sp, always[0]);
      } else eraBands(sp, box, xs, Lm.accel.z, true);
      axes(sp, box, xs, ys, {y: [0.4, 1.6], x: zTicks(), yLabel: '팽창 속도'});
      topAxis(sp, box, xs, T.rows);
      el('line', {x1: box.l, x2: box.r, y1: ys(1), y2: ys(1), stroke: C.coast, 'stroke-width': 2, 'stroke-dasharray': '2 5'}, sp);
      if (Math.abs(st.ol - OURS.ol) > 0.005) curve(sp, box, xs, ys, oursT.speed, {color: C.accel, width: 2, dash: '6 4', opacity: 0.6});
      curve(sp, box, xs, ys, T.speed, {color: C.mine, width: 3.6});
      if (Lm.accel.z !== null && isFinite(Lm.accel.z) && Lm.accel.z <= Z_MAX) {
        const x = xs(Lm.accel.z), y = ys(M.speed(Lm.accel.z, m.om, m.ol));
        el('circle', {cx: x, cy: y, r: 6, fill: '#fff', stroke: C.mine, 'stroke-width': 3}, sp);
        el('text', {x, y: y + (small() ? 34 : 22), 'text-anchor': 'middle', class: 'annot halo', fill: C.mine}, sp, '가장 느린 때');
      }
      // 차이 그래프
      box = setup(rs, 330, false); xs = lin(0, Z_MAX, box.l, box.r); ys = lin(-0.5, 0.5, box.b, box.t);
      axes(rs, box, xs, ys, {y: [-0.5, 0.5], ySign: true, x: zTicks(), xLabel: '적색 편이 z', yLabel: small() ? '예상과의 차이' : '등속 예상과의 차이 (등급)'});
      zeroLine(rs, box, ys, '0선 = 등속 팽창 예상');
      const g = el('g', {'clip-path': box.clip}, rs);
      DATA.forEach(p => el('circle', {cx: xs(p.z), cy: ys(p.d), r: small() ? 6 : 4, fill: C.ink, opacity: 0.55}, g));
      if (Math.abs(st.ol - OURS.ol) > 0.005) curve(rs, box, xs, ys, oursT.d, {color: C.accel, width: 2, dash: '6 4', opacity: 0.6});
      curve(rs, box, xs, ys, T.d, {color: C.mine, width: 3.8});
      if (Lm.accel.z !== null && isFinite(Lm.accel.z) && Lm.accel.z <= Z_MAX) {
        const x = xs(Lm.accel.z);
        el('line', {x1: x, x2: x, y1: box.t, y2: box.b, stroke: '#4d7f99', 'stroke-width': 1.5, 'stroke-dasharray': '5 4'}, rs);
        badge(rs, x, box.b - (small() ? 24 : 16), '②', '#4d7f99');
      }
      if (Lm.peak.exists && Lm.peak.z <= Z_MAX) badge(rs, xs(Lm.peak.z), ys(Lm.peak.value) - (small() ? 30 : 20), '①', C.mine);
      if (Lm.cross.z !== null && Lm.cross.z <= Z_MAX) {
        el('circle', {cx: xs(Lm.cross.z), cy: ys(0), r: 6, fill: '#fff', stroke: C.mine, 'stroke-width': 3}, rs);
        badge(rs, xs(Lm.cross.z), ys(0) + (small() ? 34 : 24), '③', C.ink);
      }
      // 숫자들
      const inRange = z => z !== null && isFinite(z) && z <= Z_MAX;
      const acc = Lm.accel.z === null ? '없음 — 늘 감속' : !isFinite(Lm.accel.z) ? '없음 — 늘 가속' :
        `z ≈ ${num(Lm.accel.z, 2)} · ${ago(Lm.accel.t)}${inRange(Lm.accel.z) ? '' : ' (그래프 밖)'}`;
      const peak = !Lm.peak.exists ? (st.ol < 0.35 ? '없음 — 처음부터 내려감' : '없음 — 계속 올라감') :
        `z ≈ ${num(Lm.peak.z, 2)} · ${signed(Lm.peak.value)}등급${inRange(Lm.peak.z) ? '' : ' (그래프 밖)'}`;
      const cross = Lm.cross.z === null ? (st.ol < 0.35 ? '처음부터 0선 아래' : '0선 아래로 안 내려감') :
        `z ≈ ${num(Lm.cross.z, 2)} · ${ago(Lm.cross.t)}${inRange(Lm.cross.z) ? '' : ' (그래프 밖)'}`;
      const it = (ic, color, title, v) => `<div class="mark"><span class="ic" style="background:${color}">${ic}</span><div><b>${title}</b><div class="v">${v}</div></div></div>`;
      $('check-marks').innerHTML = it('②', '#4d7f99', '감속 → 가속 전환', acc) + it('①', C.mine, '꼭대기', peak) + it('③', C.ink, '0선을 지나는 곳', cross);
      const f = M.fit(m.om, m.ol), worst = M.fit(1, 0).rms;
      $('check-fit').innerHTML = `관측 자료와의 차이 <strong>${num(f.rms, 3)}</strong>등급 <span class="micro">(작을수록 잘 맞음)</span><div class="bar"><span style="width:${(100 * clamp(1 - (f.rms - 0.12) / (worst - 0.12), 0.03, 1)).toFixed(0)}%"></span></div>`;
      $('ol-out').textContent = `${num(st.ol, 2)} (물질 ${num(1 - st.ol, 2)})`;
      $('ol').value = st.ol;
      setPressed($('ol-presets'), 'data-ol', String(+st.ol.toFixed(2)));
    }
    $('ol').addEventListener('input', e => { st.ol = +e.target.value; draw(); });
    $('ol-presets').querySelectorAll('[data-ol]').forEach(b => b.addEventListener('click', () => { st.ol = +b.dataset.ol; draw(); }));

    // ○ / × 확인 문제
    const Q = [
      {s: '먼 과거로 갈수록 우주의 팽창은 계속 느렸다.', a: false,
       why: `점점 느려지다가(감속) ${ago(L.accel.t)}부터 점점 빨라졌습니다(가속). 그러니 그보다 더 먼 과거(감속 시기)에는 오히려 빨랐어요. 가장 느렸던 때가 바로 전환 시점입니다.`,
       go: () => { stations.past.set({z: Z_MAX, cmp: {}}); show('past'); }, goLabel: '04 팽창 속도 그래프에서 확인'},
      {s: '곡선이 내려가면 초신성이 실제로 가까워진다.', a: false,
       why: `세로축은 '등속 예상과의 차이'입니다. z가 클수록 초신성은 실제로 계속 더 멉니다. 내려간다 = 예상과의 차이가 줄어든다는 뜻이에요.`,
       go: () => { stations.read.set({t: 1, z: 1.4}); show('read'); }, goLabel: '02 실제 거리 그래프에서 확인'},
      {s: '곡선이 0선 아래로 내려가는 곳이 가속이 시작된 때다.', a: false,
       why: `가속이 시작된 때는 ${ago(L.accel.t)}(z ≈ ${num(L.accel.z, 2)})이고, 0선을 지나는 곳은 ${ago(L.cross.t)}(z ≈ ${num(L.cross.z, 2)})입니다. 핵심은 곡선이 '꺾인다'는 것.`,
       go: () => { stations.past.set({z: Z_MAX, cmp: {}}); show('past'); }, goLabel: '04 세 지점 비교하기'},
      {s: '곡선의 꼭대기가 가속이 시작된 때다.', a: false,
       why: `꼭대기는 z ≈ ${num(L.peak.z, 2)}(${ago(L.peak.t)}), 전환은 z ≈ ${num(L.accel.z, 2)}(${ago(L.accel.t)})로 서로 다릅니다. 곡선의 높이는 빛이 지나온 시기 전체가 함께 정합니다.`,
       go: () => { stations.past.set({z: 0.7, cmp: {}}); show('past'); }, goLabel: '04 꼭대기와 전환 비교하기'},
      {s: '가까운 초신성이 등속 팽창 예상보다 어둡게 보이는 것은 최근 가속 팽창의 증거다.', a: true,
       why: '예상보다 어둡다 → 예상보다 멀다 → 같은 비율로 커지는 데 시간이 더 걸렸다 → 과거에는 지금보다 느렸다 → 최근 팽창이 빨라졌다(가속).',
       go: () => { show('recent'); }, goLabel: '03 우주 크기 그래프에서 확인'},
      {s: '곡선이 꺾여 다시 내려오는 것은 과거에 감속 팽창한 시기가 있었다는 증거다.', a: true,
       why: '감속 시기가 없는(가속만 한) 우주에서는 곡선이 꺾이지 않고 계속 올라갑니다. 꺾임은 감속 시기가 남긴 흔적이에요(01 빛의 여행의 초록 길).',
       go: () => { stations.past.set({z: Z_MAX, cmp: {accel: true}}); show('past'); }, goLabel: '04 가속만 한 우주와 비교'}
    ];
    const quiz = $('quiz');
    quiz.innerHTML = Q.map((q, i) => `<div class="q" data-i="${i}"><p class="stmt">${i + 1}. ${q.s}</p>
      <div class="ox"><button type="button" data-ans="1" aria-label="맞다">○</button><button type="button" data-ans="0" aria-label="틀리다">×</button></div>
      <div class="why" hidden></div></div>`).join('');
    quiz.querySelectorAll('.q').forEach(box => {
      const q = Q[+box.dataset.i], why = box.querySelector('.why');
      box.querySelectorAll('[data-ans]').forEach(b => b.addEventListener('click', () => {
        const pick = b.dataset.ans === '1', ok = pick === q.a;
        box.querySelectorAll('[data-ans]').forEach(x => x.classList.remove('picked', 'right', 'wrong'));
        b.classList.add('picked', ok ? 'right' : 'wrong');
        why.hidden = false;
        why.innerHTML = `<b>${ok ? '맞았어요!' : '다시 보세요.'}</b> 정답은 <b>${q.a ? '○' : '×'}</b> — ${q.why}<br><button type="button" class="go compact">${q.goLabel} →</button>`;
        why.querySelector('.go').addEventListener('click', () => { q.go(); history.replaceState(null, '', '#' + current); document.querySelector('.stations').scrollIntoView({block: 'start'}); });
      }));
    });
    return {render: draw};
  })();

  show((location.hash || '').slice(1) || 'race');
  let resizeTimer;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(() => stations[current].render(), 150); });
  window.addEventListener('hashchange', () => { const h = location.hash.slice(1); if (h && h !== current) show(h); });
})();
