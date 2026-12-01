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

  // ═════════════ 01 빛의 경주 ═════════════
  stations.race = (() => {
    const scene = $('race-scene'), spread = $('spread-scene'), eff = $('effects-chart');
    const st = {z: 1.0, u: 1, play: null, mode: 'z'};
    let J = null; // {L, C, zAcc, zc}
    // 빛의 파장(nm)에 따른 색. 380~750 nm 는 무지개색, 그 밖은 눈에 보이지 않는 빛.
    function waveColor(nm) {
      let r = 0, g = 0, b = 0;
      if (nm < 380) return 'rgb(150,120,230)';
      if (nm < 440) { r = -(nm - 440) / 60; b = 1; }
      else if (nm < 490) { g = (nm - 440) / 50; b = 1; }
      else if (nm < 510) { g = 1; b = -(nm - 510) / 20; }
      else if (nm < 580) { r = (nm - 510) / 70; g = 1; }
      else if (nm < 645) { r = 1; g = -(nm - 645) / 65; }
      else if (nm <= 750) r = 1;
      else return 'rgb(150,40,40)';
      const f = nm < 420 ? 0.45 + 0.55 * (nm - 380) / 40 : nm > 700 ? 0.45 + 0.55 * (750 - nm) / 50 : 1;
      const c = v => Math.round(255 * Math.pow(v * f, 0.8));
      return `rgb(${c(r)},${c(g)},${c(b)})`;
    }
    const LAMBDA0 = 420; // 초신성에서 나올 때 파장 (nm) — 보라빛 파란 빛
    const toLy = chi => chi * M.C_KMS / M.H0 * M.MPC_TO_100MLY; // c/H0 단위 → 억 광년
    // 두 가지 출발: 'z' = 같은 적색 편이의 초신성 / 'd' = 지금 같은 거리에 있는 초신성
    function prepare() {
      const Lj = M.journey(st.z, OURS.om, OURS.ol);
      // 등속(텅 빈) 우주에서 빛이 지나온 길 = ln(1 + z) 이므로, 같은 거리면 z = e^길 − 1
      const zc = st.mode === 'z' ? st.z : Math.exp(Lj.chi) - 1;
      J = {L: Lj, C: M.journey(zc, 0, 0), zAcc: L.accel.z, zc};
      J.aAcc = 1 / (1 + J.zAcc);
    }
    // 진행 u (0 → 1): 각 우주의 크기를 출발 때 → 지금으로 같은 비율씩 늘린다
    const aOf = (j, u) => Math.exp(Math.log(j.ae) * (1 - u));
    const speedOf = (j, a) => j === J.C ? 1 : M.speed(1 / a - 1, OURS.om, OURS.ol);
    const CLOCK_FULL = 100; // 시계 한 바퀴 = 100억 년

    function clock(svg, cx, cy, r, t, color) {
      el('circle', {cx, cy, r, fill: '#0c1a2a', stroke: '#5d7a96', 'stroke-width': 2}, svg);
      const f = Math.min(t / CLOCK_FULL, 0.9999), ang = f * 2 * Math.PI;
      if (f > 0.001) {
        const x = cx + r * Math.sin(ang), y = cy - r * Math.cos(ang);
        el('path', {d: `M${cx} ${cy}L${cx} ${cy - r}A${r} ${r} 0 ${f > 0.5 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}Z`, fill: color, opacity: 0.35}, svg);
      }
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * 2 * Math.PI;
        el('line', {x1: cx + (r - 6) * Math.sin(a), y1: cy - (r - 6) * Math.cos(a), x2: cx + r * Math.sin(a), y2: cy - r * Math.cos(a), stroke: '#9fb3c4', 'stroke-width': 1.5}, svg);
      }
      el('line', {x1: cx, y1: cy, x2: cx + (r - 8) * Math.sin(ang), y2: cy - (r - 8) * Math.cos(ang), stroke: color, 'stroke-width': 4, 'stroke-linecap': 'round'}, svg);
      el('circle', {cx, cy, r: 4, fill: color}, svg);
    }
    function gauge(svg, x, y, w, frac, color, label, tall) {
      el('rect', {x, y, width: w, height: 10, rx: 5, fill: '#1d3550'}, svg);
      el('rect', {x, y, width: Math.max(10, w * clamp(frac, 0, 1)), height: 10, rx: 5, fill: color}, svg);
      el('text', {x, y: y - 6, class: 'tick', fill: '#c7d5e2'}, svg, label);
    }
    // 한 우주의 줄: 공간 눈금, 지나온 빛줄기, 빛(파동), 초신성, 지구, 시계와 게이지
    function lane(svg, o) {
      const {top, j, u, S, xE, x0, tall} = o, a = aOf(j, u), now = M.journeyAt(j, a), rest = j.chi - now.chi;
      const y = top + (tall ? 92 : 96);
      el('text', {x: 14, y: top + (tall ? 26 : 22), class: 'annot', fill: o.color, 'font-size': tall ? 24 : 15}, svg, o.name);
      // 공간 눈금: 공간에 붙어 있어서 우주가 커지면 사이가 벌어진다
      const step = o.step;
      for (let k = 0; ; k++) {
        const x = xE - S * a * k * step;
        if (x < x0) break;
        el('line', {x1: x, x2: x, y1: y - 30, y2: y + 30, stroke: '#3a5a78', 'stroke-width': 1.2}, svg);
      }
      el('line', {x1: x0, x2: xE, y1: y, y2: y, stroke: '#2b4866', 'stroke-width': 1}, svg);
      // 지나온 길 (우리 우주: 그 길을 지난 때가 가속 시기면 분홍, 감속 시기면 초록)
      const rows = j.rows.filter(r => r.a <= a);
      for (let i = 1; i < rows.length; i++) {
        const r0 = rows[i - 1], r1 = rows[i];
        const col = o.era ? (r1.a < J.aAcc ? '#8fc23a' : C.accel) : '#aab6c2';
        el('line', {x1: xE - S * a * (j.chi - r0.chi), x2: xE - S * a * (j.chi - r1.chi), y1: y, y2: y, stroke: col, 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.8}, svg);
      }
      // 초신성 은하 (공간에 붙어 함께 멀어진다)
      const xS = xE - S * a * j.chi;
      el('ellipse', {cx: xS, cy: y, rx: 15, ry: 7, fill: '#c9b8ff', opacity: 0.55}, svg);
      el('circle', {cx: xS, cy: y, r: 3.5, fill: '#fff'}, svg);
      if (u < 0.04) {
        const k = 1 - u / 0.04;
        el('circle', {cx: xS, cy: y, r: 10 + 22 * (1 - k), fill: '#ffe08a', opacity: 0.55 * k}, svg);
      }
      el('text', {x: xS, y: y + (tall ? 58 : 48), 'text-anchor': 'middle', class: 'tick', fill: '#c9b8ff'}, svg, '초신성');
      el('circle', {cx: xE, cy: y, r: 9, fill: '#4aa3ff', stroke: '#cfe6ff', 'stroke-width': 2}, svg);
      el('text', {x: xE, y: y + (tall ? 58 : 48), 'text-anchor': 'middle', class: 'tick', fill: '#9ccbff'}, svg, '지구');
      // 빛: 파장 = 출발 때 파장 × (지금 우주 크기 ÷ 출발 때 우주 크기)
      const stretch = a / j.ae, lam = o.lam0 * stretch, nm = LAMBDA0 * stretch, xP = xE - S * a * rest;
      {
        const arrived = rest <= 1e-6, xF = arrived ? xE - 14 : xP;
        const pts = [], len = Math.min(3 * lam, xF - xS);
        for (let i = 0; i <= 100; i++) { const s = i / 100 * len; pts.push([xF - s, y - 14 * Math.sin(2 * Math.PI * s / lam)]); }
        el('path', {d: pathOf(pts), stroke: waveColor(nm), 'stroke-width': 3.5, fill: 'none', 'stroke-linecap': 'round'}, svg);
        // 한 파장 자
        el('line', {x1: xF - lam, x2: xF, y1: y - 24, y2: y - 24, stroke: '#ffe08a', 'stroke-width': 2}, svg);
        [xF - lam, xF].forEach(x => el('line', {x1: x, x2: x, y1: y - 28, y2: y - 20, stroke: '#ffe08a', 'stroke-width': 2}, svg));
        el('text', {x: arrived ? xF : xF - lam / 2, y: y - 32, 'text-anchor': arrived ? 'end' : 'middle', class: arrived ? 'annot' : 'tick', fill: '#ffe08a'}, svg,
          arrived ? `도착 파장 ×${num(stretch, 2)} → z = ${num(stretch - 1, 2)}` : `파장 ×${num(stretch, 2)}`);
      }
      // 시계와 게이지
      const sp = speedOf(j, a);
      if (tall) {
        const cy = top + 196;
        clock(svg, 58, cy, 36, now.t, o.color);
        el('text', {x: 112, y: cy - 14, class: 'annot', fill: '#fff', 'font-size': 22}, svg, `출발 뒤 ${num(now.t, 1)}억 년`);
        el('text', {x: 112, y: cy + 22, class: 'tick', fill: '#c7d5e2'}, svg, `우주 크기 ×${num(stretch, 2)} · 팽창 속도 ${num(sp, 2)}`);
      } else {
        clock(svg, 70, top + 96, 40, now.t, o.color);
        el('text', {x: 70, y: top + 158, 'text-anchor': 'middle', class: 'annot', fill: '#fff'}, svg, `출발 뒤 ${num(now.t, 1)}억 년`);
        gauge(svg, 14, top + 186, 112, (stretch - 1) / (Math.min(J.L.ae, J.C.ae) ** -1 - 1 || 1), '#7fd6ea', `우주 크기 ×${num(stretch, 2)}`);
        gauge(svg, 14, top + 222, 112, sp / 1.5, sp < 0.995 ? '#ffb86b' : '#aab6c2', `팽창 속도 ${num(sp, 2)} (지금 = 1)`);
      }
      return {a, now, xS, stretch, sp};
    }
    function drawScene() {
      clear(scene);
      const tall = small(), blockH = tall ? 250 : 236, H = 2 * blockH + (tall ? 130 : 96);
      scene.setAttribute('viewBox', `0 0 640 ${H}`);
      const x0 = tall ? 14 : 150, xE = tall ? 596 : 620, maxChi = Math.max(J.L.chi, J.C.chi), S = (xE - x0 - 30) / maxChi;
      const lam0 = tall ? 13 : 11, step = maxChi / 10, u = st.u;
      const c = lane(scene, {top: 6, j: J.C, u, S, xE, x0, tall, step, lam0, color: '#c3ccd5', name: `등속 팽창 우주 (텅 빈 우주) · z = ${num(J.zc, 2)}`, era: false});
      el('line', {x1: 10, x2: 630, y1: blockH + 4, y2: blockH + 4, stroke: '#2b4866'}, scene);
      const l = lane(scene, {top: blockH + 8, j: J.L, u, S, xE, x0, tall, step, lam0, color: '#ff8fb5', name: `우리 우주 (감속 → 가속) · z = ${num(st.z, 2)}`, era: true});
      // 아래: 지금 두 초신성까지의 거리 자
      const yR = 2 * blockH + (tall ? 40 : 30), toX = chi => xE - S * chi;
      el('text', {x: 14, y: yR, class: 'annot', fill: '#ffe08a'}, scene, st.mode === 'z' ? '빛이 지나온 길 (지금 눈금으로)' : '지금 두 초신성까지의 거리');
      [[c.now.chi, '#aab6c2', yR + (tall ? 26 : 20)], [l.now.chi, '#ff8fb5', yR + (tall ? 56 : 42)]].forEach(([chi, col, yy]) => {
        el('line', {x1: toX(chi), x2: xE, y1: yy, y2: yy, stroke: col, 'stroke-width': 8, 'stroke-linecap': 'round'}, scene);
        el('text', {x: toX(chi) - 8, y: yy + 5, 'text-anchor': 'end', class: 'tick', fill: col}, scene, `${Math.round(toLy(chi))}억 광년`);
      });
      if (u >= 0.999 && st.mode === 'z') {
        el('text', {x: xE, y: yR, 'text-anchor': 'end', class: 'annot', fill: '#ffe08a'}, scene, `우리 우주가 ${num((J.L.chi / J.C.chi - 1) * 100, 0)}% 더 길다`);
      }
      $('race-scale').textContent = `가로 1칸 = 약 ${Math.round(toLy(step))}억 광년 (지금 눈금)`;
      $('race-u-out').textContent = `${Math.round(u * 100)}%`;
      $('race-u').value = u;
      return {c, l};
    }
    function raceTable(s) {
      const row = (cls, name, j, r) => `<tr class="${cls}"><td>${name}</td><td><b>${num(r.now.t, 1)}</b>억 년</td><td><b>${num(r.sp, 2)}</b></td><td>×<b>${num(r.stretch, 2)}</b></td><td><b>${Math.round(toLy(r.now.chi))}</b>억 광년</td></tr>`;
      $('race-table').innerHTML = `<table><tr><th></th><th>출발 뒤 흐른 시간</th><th>지금 팽창 속도 (지금 = 1)</th><th>우주 크기 = 파장</th><th>빛이 지나온 길</th></tr>
        ${row('coast', '등속 팽창', J.C, s.c)}${row('ours', '우리 우주', J.L, s.l)}</table>`;
      const u = st.u, done = u >= 0.999, dt = J.L.t - J.C.t, pct = (J.L.chi / J.C.chi - 1) * 100;
      let cap, ins;
      if (st.mode === 'z') {
        cap = u <= 0.001 ? `<b>① 출발</b> 두 초신성 모두 우주가 지금의 <b>${num(J.L.ae, 2)}배</b>였을 때 터졌습니다. 그래서 두 빛 모두 우주가 <b>${num(1 + st.z, 2)}배</b> 커지는 동안 오게 됩니다.`
          : !done ? `<b>② 오는 중</b> 공간이 늘어나면 눈금 사이도, 빛의 파장도 <b>같은 비율</b>로 늘어납니다. 두 우주의 크기가 늘 같으니 <b>파장도 늘 같아요</b>. 대신 <b>시계</b>를 보세요 — 우리 우주는 팽창이 지금보다 느려서(속도 ${num(s.l.sp, 2)}) 같은 만큼 커지는 데 시간이 더 걸립니다.`
          : `<b>③ 도착</b> 파장은 둘 다 <b>×${num(1 + st.z, 2)}</b> → 같은 적색 편이. 그런데 우리 우주의 빛은 <b>${num(dt, 1)}억 년 더</b> 걸려 <b>${num(pct, 0)}% 더 긴 길</b>을 왔습니다 → 등속 예상보다 <b>멀다</b>.`;
        ins = `적색 편이는 거리나 시간이 아니라 <b>빛이 오는 동안 우주가 몇 배 커졌는지</b>(1 + z = 도착 때 크기 ÷ 출발 때 크기)로 정해집니다. 그래서 출발 위치가 달라도 파장은 같을 수 있습니다.
          팽창 속도는 그 배율만큼 커지는 데 <b>얼마나 오래 걸리는지</b>를 정하고, 걸린 시간이 곧 빛이 달린 거리입니다.
          ${J.zAcc < st.z ? `빛줄기의 <span style="color:#8fc23a;font-weight:800">초록 부분</span>은 감속 시기(팽창이 지금과 비슷하게 빨랐던 때)에 지난 길이라 시간을 덜 벌었습니다 → 먼 초신성일수록 '더 긴 비율'이 다시 줄어듭니다(꺾임).` : ''}
          길이만 보면 언제나 더 멀고 더 어둡습니다. 먼 초신성이 '가깝게' 찍히는 까닭은 아래 B에서.`;
      } else {
        cap = u <= 0.001 ? `<b>① 출발</b> 이번에는 두 초신성이 <b>지금 같은 거리</b>(약 ${Math.round(toLy(J.L.chi))}억 광년)에 있도록 놓았습니다. 출발할 때 두 우주의 크기는 <b>서로 다릅니다</b>(${num(J.C.ae, 2)} vs ${num(J.L.ae, 2)}).`
          : !done ? `<b>② 오는 중</b> 각 우주가 자기 출발 크기에서 지금 크기까지 커지는 동안 파장도 그만큼 늘어납니다.`
          : `<b>③ 도착</b> 같은 거리에서 왔는데 파장은 <b>등속 우주 ×${num(1 + J.zc, 2)}</b>, <b>우리 우주 ×${num(1 + st.z, 2)}</b>로 <b>다릅니다</b> → 적색 편이를 정하는 것은 거리가 아니라 우주가 늘어난 배율입니다.`;
        ins = `같은 거리라도 우주의 팽창 역사가 다르면 적색 편이가 다르게 나옵니다. 거꾸로 말하면, <b>같은 적색 편이라면 우리 우주의 초신성이 더 멀리</b> 있습니다(등속 우주에서 z = ${num(J.zc, 2)}인 거리가 우리 우주에서는 z = ${num(st.z, 2)}). 관측은 z를 먼저 재므로, 위의 '같은 적색 편이' 비교가 보충 자료 그래프의 비교입니다.`;
      }
      $('race-caption').innerHTML = cap;
      $('race-insight').innerHTML = ins;
      const v = st.z * M.C_KMS;
      $('race-doppler').innerHTML = `z = ${num(st.z, 2)}에 도플러 식 v = cz를 그대로 쓰면 v = ${Math.round(v).toLocaleString('ko-KR')} km/s = <b>빛의 ${num(st.z, 2)}배</b>${st.z >= 1 ? ' — 빛보다 빠른 속도가 되어 말이 안 됩니다' : ''}.`;
    }
    // 주름진 원: 반지름 R, 둘레가 평평한 원의 ratio 배가 되도록 주름을 넣는다 (그림 비유)
    function ruffled(cx, cy, R, ratio, k = 22) {
      const perim = A => { let s = 0, p0 = null; for (let i = 0; i <= 720; i++) { const th = i / 720 * 2 * Math.PI, r = R * (1 + A * Math.sin(k * th)), p = [cx + r * Math.cos(th), cy + r * Math.sin(th)]; if (p0) s += Math.hypot(p[0] - p0[0], p[1] - p0[1]); p0 = p; } return s; };
      let lo = 0, hi = 0.2, want = 2 * Math.PI * R * ratio;
      for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (perim(m) < want) lo = m; else hi = m; }
      const A = (lo + hi) / 2, pts = [];
      for (let i = 0; i <= 360; i++) { const th = i / 360 * 2 * Math.PI, r = R * (1 + A * Math.sin(k * th)); pts.push([cx + r * Math.cos(th), cy + r * Math.sin(th)]); }
      return pathOf(pts) + 'Z';
    }
    function drawSpread() {
      clear(spread);
      const tall = small(), H = tall ? 460 : 300;
      spread.setAttribute('viewBox', `0 0 640 ${H}`);
      const e = M.effects(st.z, OURS.om, OURS.ol), Rmax = tall ? 120 : 92, S = Rmax / Math.max(e.chi, e.chiCoast * e.spreadRatio);
      const cy = tall ? 210 : 150, items = [
        {cx: 165, R: S * e.chi, ratio: 1, name: '우리 우주 — 평평한 공간', color: '#ff8fb5'},
        {cx: 475, R: S * e.chiCoast, ratio: e.spreadRatio, name: '등속 팽창 우주 — 휜 공간', color: '#c3ccd5'}];
      items.forEach(it => {
        const d = it.ratio > 1.0005 ? ruffled(it.cx, cy, it.R, it.ratio) : null;
        if (d) el('path', {d, fill: 'rgba(255,224,138,0.10)', stroke: '#ffe08a', 'stroke-width': 1.6}, spread);
        else el('circle', {cx: it.cx, cy, r: it.R, fill: 'rgba(255,224,138,0.10)', stroke: '#ffe08a', 'stroke-width': 1.6}, spread);
        el('line', {x1: it.cx, x2: it.cx + it.R, y1: cy, y2: cy, stroke: it.color, 'stroke-width': 3}, spread);
        el('circle', {cx: it.cx, cy, r: 4, fill: '#fff'}, spread);
        el('circle', {cx: it.cx + it.R, cy, r: 6, fill: '#4aa3ff', stroke: '#cfe6ff', 'stroke-width': 2}, spread);
        el('text', {x: it.cx, y: tall ? 34 : 24, 'text-anchor': 'middle', class: 'annot', fill: it.color}, spread, it.name);
        if (tall) {
          el('text', {x: it.cx, y: H - 50, 'text-anchor': 'middle', class: 'tick', fill: '#dfe9f1'}, spread, `지나온 길 ${Math.round(toLy(it.R / S))}억 광년`);
          el('text', {x: it.cx, y: H - 18, 'text-anchor': 'middle', class: 'tick', fill: '#ffe08a'}, spread, `껍질 넓이 ×${num(it.ratio ** 2, 2)}`);
        } else el('text', {x: it.cx, y: H - 14, 'text-anchor': 'middle', class: 'tick', fill: '#dfe9f1'}, spread,
          `반지름(지나온 길) ${Math.round(toLy(it.R / S))}억 광년 · 껍질 넓이 ×${num(it.ratio ** 2, 2)}`);
      });
      const bLen = (e.chi / e.chiCoast), bArea = e.spreadRatio ** 2;
      // 밝기 = 1 / 넓이. 넓이 ∝ (길 × 퍼짐)²  (두 우주 모두 (1+z)² 로 어두워지는 몫은 같아서 뺐다)
      const relB = (e.chiCoast * e.spreadRatio / e.chi) ** 2; // 우리 우주 초신성의 밝기 ÷ 등속 우주 초신성의 밝기
      $('spread-table').innerHTML = `<table><tr><th></th><th>우리 우주 ÷ 등속 팽창 우주</th><th>밝기에 주는 효과</th></tr>
        <tr><td>A 빛이 지나온 길</td><td><b>×${num(bLen, 3)}</b> (더 김)</td><td style="color:${C.accel}">더 어둡게 ${signed(e.path, 3)}등급</td></tr>
        <tr><td>B 같은 길일 때 껍질 넓이</td><td><b>×${num(1 / bArea, 3)}</b> (더 좁음)</td><td style="color:${C.decel}">더 밝게 ${signed(e.spread, 3)}등급</td></tr>
        <tr class="result"><td><b>합: 밝기</b></td><td><b>${Math.round(relB * 100)}%</b></td><td><b style="color:${e.total >= 0 ? C.accel : C.decel}">${signed(e.total, 3)}등급 → 예상보다 ${e.total >= 0 ? '어둡다 = 멀다' : '밝다 = 가깝다'}</b></td></tr></table>`;
    }
    function drawEffects() {
      const box = setup(eff, 340, true), yr = [-0.3, 0.3];
      const xs = lin(0, Z_MAX, box.l, box.r), ys = lin(yr[0], yr[1], box.b, box.t);
      eraBands(eff, box, xs, L.accel.z, false);
      axes(eff, box, xs, ys, {y: yr, ySign: true, x: zTicks(), xLabel: '적색 편이 z (클수록 먼 과거 →)', yLabel: small() ? '예상과의 차이' : '등속 예상과의 차이 (등급)'});
      topAxis(eff, box, xs, oursT.rows);
      zeroLine(eff, box, ys);
      const E3 = ZS.map(z => M.effects(z, OURS.om, OURS.ol));
      curve(eff, box, xs, ys, E3.map(e => e.path), {color: '#e08a1e', width: 2.6, dash: '7 5'});
      curve(eff, box, xs, ys, E3.map(e => e.spread), {color: '#3f7fc0', width: 2.6, dash: '7 5'});
      curve(eff, box, xs, ys, oursT.d, {color: C.accel, width: 4});
      const e = M.effects(st.z, OURS.om, OURS.ol), x = xs(st.z);
      cursorLine(eff, box, x);
      [[e.path, '#e08a1e'], [e.spread, '#3f7fc0'], [e.total, C.accel]].forEach(([v, c]) => el('circle', {cx: x, cy: ys(v), r: 6, fill: '#fff', stroke: c, 'stroke-width': 3}, eff));
      const xc = xs(L.cross.z);
      el('circle', {cx: xc, cy: ys(0), r: 5, fill: C.ink}, eff);
      el('text', {x: xc, y: ys(0) - 12, 'text-anchor': 'middle', class: 'annot halo'}, eff, `0선 (z ≈ ${num(L.cross.z, 2)})`);
      $('effects-insight').innerHTML = `<b style="color:#e08a1e">A 길이 효과</b>는 언제나 +(더 어둡게)입니다. 가속 시기에 쌓이고, 감속 시기를 지나는 먼 초신성에서는 다시 줄어듭니다(꺾임).
        <b style="color:#3f7fc0">B 퍼짐 효과</b>는 기준인 텅 빈 우주가 휘어 있어서 생기고, 멀수록 커집니다.
        둘을 더한 <b style="color:${C.accel}">분홍 곡선이 보충 자료의 그래프</b>입니다. 가까운 초신성은 A가 이겨서 0선 위(멀게), 약 ${Math.round(L.cross.t)}억 년 전(z ≈ ${num(L.cross.z, 2)})보다 먼 초신성은 B가 이겨서 0선 아래(가깝게)로 찍힙니다.`;
    }
    legend($('effects-legend'), [
      {label: 'A 길이 효과 (더 긴 길 → 어둡게)', color: '#e08a1e'},
      {label: 'B 퍼짐 효과 (등속 우주가 더 퍼짐 → 상대적으로 밝게)', color: '#3f7fc0'},
      {label: 'A + B = 보충 자료 그래프', color: C.accel, w: 4}
    ]);
    function frame() { const s = drawScene(); raceTable(s); }
    function render() {
      prepare();
      $('race-z-out').textContent = `${num(st.z, 2)} (빛이 출발한 때 ${ago(M.lookback(st.z, OURS.om, OURS.ol))})`;
      $('race-z').value = st.z;
      setPressed($('race-presets'), 'data-z', [0.5, 1, 1.5].includes(st.z) ? st.z.toFixed(1) : '');
      setPressed($('race-mode'), 'data-mode', st.mode);
      $('race-play').textContent = st.play ? '빛이 오는 중…' : '▶ 두 우주에서 동시에 빛 보내기';
      frame(); drawSpread(); drawEffects();
    }
    $('race-z').addEventListener('input', e => { st.z = +e.target.value; st.play = null; st.u = 1; render(); });
    $('race-u').addEventListener('input', e => { st.u = +e.target.value; st.play = null; $('race-play').textContent = '▶ 두 우주에서 동시에 빛 보내기'; frame(); });
    $('race-presets').querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => {
      st.z = +b.dataset.z; st.u = 0; render(); st.play = {t0: performance.now()}; kick();
    }));
    $('race-mode').querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => {
      st.mode = b.dataset.mode; st.u = 0; render(); st.play = {t0: performance.now()}; kick();
    }));
    $('race-play').addEventListener('click', () => { st.u = 0; st.play = {t0: performance.now()}; $('race-play').textContent = '빛이 오는 중…'; kick(); });
    onDrag(eff, p => {
      const x0 = small() ? 100 : 64;
      if (p.x < x0 - 12 || p.x > 634) return;
      st.z = Math.round(clamp(lin(0, Z_MAX, x0, 622).inv(p.x), 0.1, Z_MAX) * 100) / 100; st.u = 1; st.play = null; render();
    });
    anims.race = now => {
      if (!st.play) return false;
      const k = clamp((now - st.play.t0) / 10000, 0, 1);
      st.u = k;
      if (k >= 1) { st.play = null; $('race-play').textContent = '↺ 다시 보내기'; }
      frame();
      return !!st.play;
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
    anims.read = now => {
      if (!st.play) return false;
      const k = clamp((now - st.play.t0) / 2600, 0, 1), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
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
      else s = `<b>0선 아래</b>: ${ago(L.cross.t)}보다 오래된 빛은 감속 시기 때문에 '더 긴 길' 효과가 줄어든 사이, 텅 빈 등속 우주에서 빛이 더 넓게 퍼지는 효과(01 빛의 경주 B)가 더 커져서, 등속 예상보다 오히려 <b>밝게</b>(${signed(d)}등급), 즉 <b>가깝게</b> 보입니다. 그래도 z가 크면 실제 거리는 계속 더 멉니다 — 내려간다 = 예상과의 차이가 줄었다.`;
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
    anims.past = now => {
      if (!st.play) return false;
      const k = clamp((now - st.play.t0) / 9000, 0, 1);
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
       why: '감속 시기가 없는(가속만 한) 우주에서는 곡선이 꺾이지 않고 계속 올라갑니다. 꺾임은 감속 시기가 남긴 흔적이에요(01 빛의 경주의 초록 구간).',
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
