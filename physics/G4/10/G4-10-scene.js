/* G4-10 무한 퍼텐셜 상자: 바이스 턱 사이에 가둔 전자의 물결과 에너지 계단, 그리고 계단을 내려오며 내는 빛.
   벽은 절대 넘을 수 없다고 본 모형이다. 계산은 G4-10-model.js, 빛의 색은 kit/photon.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_10, light = Flow.light;
  const {min, max, abs, round, floor, sqrt, PI, sin, cos, exp} = Math, TAU = PI * 2;
  const NN = C.plum, WID = '#7b5a2e', LAM = C.blue, MOM = C.orange, MOMT = C.orangeT, EN = C.green, GREY = '#77838f', PROB = C.orange, PROBT = C.orangeT;
  const ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#eef2f7', b = '#fdfcfa') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,254,1)'); s.addColorStop(1, 'rgba(253,253,254,0)'); g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 16); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  const card = (g, x, y, w, h, c = '#fff', r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,80,.16)'; g.shadowBlur = 11; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const say = (g, t, x, y, px, o = {}) => pen.text(g, t, x, y, px, {halo: 0, c: C.soft, ...o});
  /* 위첨자가 있는 글: [글, 위첨자, 글 …] */
  const sup = (g, parts, x, y, px, o = {}) => {
    const W = parts.map((t, i) => pen.wide(g, t, i % 2 ? px * .7 : px, o.w || 500)); const T = W.reduce((a, b) => a + b, 0); let X = o.al === 'right' ? x - T : x - T / 2;
    parts.forEach((t, i) => { pen.text(g, t, X, i % 2 ? y - px * .36 : y, i % 2 ? px * .7 : px, {al: 'left', halo: 0, c: o.c || C.soft, w: o.w}); X += W[i]; });
  };
  const elec = (g, x, y, r, a = 1) => { pen.ball(g, x, y, r, '#2f6fd0', a); if (r > 5) { g.save(); g.globalAlpha *= a; pen.text(g, '−', x, y + .5, r * 1.7, {halo: 0, c: '#fff', w: 700}); g.restore(); } };
  const wave = (g, f, a, b, c, wd, n = 160) => pen.line(g, Array.from({length: n + 1}, (_, i) => { const x = mix(a, b, i / n); return [x, f(x)]; }), c, wd);
  const steel = (g, x, y, w, h, dir = 0) => { const s = dir ? g.createLinearGradient(0, y, 0, y + h) : g.createLinearGradient(x, 0, x + w, 0); s.addColorStop(0, '#8d9baa'); s.addColorStop(.35, '#c9d2dc'); s.addColorStop(1, '#75838f'); return s; };
  /* 두 벽 사이에 갇힌 물결. n 은 들어간 혹의 수(정수가 아니어도 된다), sw 는 출렁임 */
  const inside = (g, xa, xb, yc, am, n, sw, small, o = {}) => {
    const f = q => x => yc - am * q * sin(n * PI * (x - xa) / (xb - xa)), c = o.c || LAM, N = max(60, round(n * 30));
    if (o.env !== 0) { const P = []; for (let i = 0; i <= N; i++) { const x = mix(xa, xb, i / N); P.push([x, f(1)(x)]); } for (let i = N; i >= 0; i--) { const x = mix(xa, xb, i / N); P.push([x, f(-1)(x)]); } g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = 'rgba(35,96,196,.1)'; g.fill(); wave(g, f(-1), xa, xb, 'rgba(35,96,196,.25)', small ? 1.2 : 1.8, N); }
    pen.line(g, [[xa, yc], [xb, yc]], 'rgba(120,135,150,.55)', 1.2, [5, 5]); wave(g, f(sw), xa, xb, c, small ? 2.6 : 4.4, N);
  };
  const swing = m => (still ? 1 : cos(m.t * 2.6));
  /* 바이스: 고정 턱과 움직이는 턱 사이가 상자다 */
  const vise = (g, m, x0, xa, xb, x1, yt, yb, o = {}) => {
    const {small} = m, jw = small ? 15 : 34, by = yb + (small ? 5 : 12), bh = small ? 13 : 26;
    g.save(); g.shadowColor = 'rgba(30,40,60,.3)'; g.shadowBlur = 7; g.shadowOffsetY = 3; pen.box(g, x0, by, x1 - x0, bh, 4, '#4c6076'); g.restore(); pen.box(g, x0, by, x1 - x0, bh * .3, 3, '#6d839a');
    const ys = mix(yt, yb, .5), xe = x1 - (small ? 6 : 14); pen.box(g, xb + jw - 2, ys - (small ? 4 : 8), max(4, xe - xb - jw + 2), small ? 8 : 16, 2, steel(g, 0, ys - 8, 1, 16, 1)); for (let x = xb + jw + 5; x < xe - 4; x += small ? 5 : 9) pen.line(g, [[x, ys - (small ? 4 : 8)], [x - (small ? 2 : 4), ys + (small ? 4 : 8)]], 'rgba(60,72,86,.45)', 1.2);
    const hl = small ? 19 : 42; pen.line(g, [[xe, ys - hl], [xe, ys + hl]], '#5d6b79', small ? 4 : 7); for (const q of [-1, 1]) pen.dot(g, xe, ys + q * hl, small ? 4 : 7.5, '#d2453a');
    for (const [x, q] of [[xa - jw, 0], [xb, 1]]) { g.save(); g.shadowColor = 'rgba(30,40,60,.28)'; g.shadowBlur = 6; g.shadowOffsetY = 2; pen.box(g, x, yt, jw, by - yt + 2, small ? 3 : 6, steel(g, x, 0, jw, 0)); g.restore(); const e = q ? x : x + jw - (small ? 4 : 7); pen.box(g, e, yt + 3, small ? 4 : 7, yb - yt - 6, 1, '#5b6875'); for (const k of [.18, .82]) pen.dot(g, x + jw * (q ? .62 : .38), mix(yt, yb, k), small ? 2 : 3.8, '#6d7a87'); }
    if (o.ghost && abs(o.ghost - xb) > 3) pen.line(g, [[o.ghost, yt], [o.ghost, yb]], GREY, small ? 1.8 : 2.8, [5, 5]);
    if (o.k) pen.knob(g, xb + jw / 2, yt - (small ? 1 : 2), WID, 'x', m.hot === 'L' || m.hold === 'L', small ? 10 : 13);
    return {jw, ys};
  };
  /* 자리: 왼쪽 바이스, 오른쪽 에너지 계단 */
  const geo = m => { const {small} = m, R = area(m), lw = R.W * (small ? .37 : .33), gap = small ? 6 : 16, W = R.W - lw - gap, jw = small ? 15 : 34, xa = R.x0 + jw + (small ? 4 : 14), k = (W - jw * 2 - (small ? 30 : 74)) / 2; return {R, W, xa, k, xv: R.x0 + W, yt: R.y0 + (small ? 24 : 58), yb: R.y1 - (small ? 48 : 104), lad: {x: R.x0 + W + gap, y: R.y0, w: lw, h: R.H}}; };
  const top = E => { const p = 10 ** floor(Math.log10(E)), q = E / p; return (q < 1.85 ? 2 : q < 4 ? 5 : q < 8 ? 10 : 20) * p; };
  /* 에너지 계단: levels [[E, 색, 굵기, 글, 흐린지]] */
  const ladder = (g, m, L, list, hi, o = {}) => {
    const {small, w} = m, l = L.x + (small ? 29 : 56), r = L.x + L.w - (small ? 8 : 20), b = L.y + L.h - (small ? 14 : 28), t = L.y + (small ? 26 : 48), Y = e => b - (b - t) * e / hi, px = small ? 13 : 15;
    card(g, L.x, L.y, L.w, L.h); say(g, small ? '에너지 (eV)' : '에너지 (eV)', L.x + (small ? 7 : 16), L.y + (small ? 12 : 22), px, {al: 'left', c: EN, w: 600});
    pen.line(g, [[l, t - 6], [l, b], [r, b]], '#8b97a2', 1.7); for (let i = 0; i <= (o.tk || 4); i++) { const v = o.tk ? i * 2 : hi * i / 4; pen.line(g, [[l - 4, Y(v)], [l, Y(v)]], '#8b97a2', 1.4); if (o.tk || i % 2 === 0) say(g, trim(v, v < 1 ? 2 : 1), l - (small ? 6 : 9), Y(v), px, {al: 'right'}); }
    for (const [e, c, wd, txt, dash] of list) { if (e > hi * 1.04) continue; pen.line(g, [[l + 3, Y(e)], [r, Y(e)]], c, wd, dash); if (txt) pen.chip(g, txt, (l + r) / 2, Y(e) + (Y(e) < t + 14 ? (small ? 14 : 22) : -(small ? 13 : 20)), small ? 13 : 16, {c, W: w}); }
    return {Y, l, r, t, b};
  };
  const eT = v => (v < 9.95 ? trim(v, 2) : num(v, 1));

  /* ── 1-1. 구슬과 전자에게서 에너지 빼앗기 ── */
  const chill = (g, w, h, m, show) => {
    room(g, w, h, m); const {small, fs} = m, R = area(m), gap = small ? 8 : 18, cw = (R.W - gap) / 2, T = 6.5, u = still ? 1 : clamp((m.t % T - .3) / 4, 0, 1), left = (1 - u) ** 1.6;
    [0, 1].forEach(i => {
      const x = R.x0 + i * (cw + gap), y = R.y0, gw = small ? 18 : 36, gx = x + cw - gw - (small ? 12 : 30), xa = x + (small ? 20 : 48), xb = gx - (small ? 26 : 56), yb = y + R.H * (small ? .74 : .72), yt = y + R.H * (small ? .27 : .27), jw = small ? 9 : 18, b0 = y + R.H - (small ? 28 : 56), t0 = y + (small ? 30 : 60);
      card(g, x, y, cw, R.H); say(g, i ? '전자' : '구슬', x + (small ? 9 : 18), y + (small ? 13 : 25), small ? 14 : 18, {al: 'left', w: 600, c: C.ink}); say(g, i ? '너비 1 nm 상자' : '너비 10 cm 상자', (xa + xb) / 2, y + R.H - (small ? 12 : 28), small ? 13 : 16);
      pen.box(g, xa - jw, yb, xb - xa + jw * 2, small ? 7 : 14, 2, '#5d7085'); for (const q of [xa - jw, xb]) pen.box(g, q, yt, jw, yb - yt + 2, 2, steel(g, q, 0, jw, 0));
      const stop = i && show ? .3 : 0, e = i && !show ? 1 : mix(stop, 1, left);
      if (!i) { const r = small ? 8 : 17, D = xb - xa - r * 2, ph = still ? .3 : 3.2 * (1 - (1 - u) ** 1.8), z = ph % 2, bx = xa + r + D * (z < 1 ? z : 2 - z); pen.ball(g, bx, yb - r, r, '#9aa7b4'); if (u > .97) pen.chip(g, '멈췄어요', (xa + xb) / 2, yb - r * 2 - (small ? 14 : 26), fs, {c: C.ink, W: w}); }
      else if (show) { inside(g, xa, xb, (yt + yb) / 2, (yb - yt) * .34 , 1, still ? 1 : cos(m.t * (2.4 + 5 * left)), small); if (left > .02) for (const n of [2, 3]) { g.save(); g.globalAlpha = clamp(left * 1.4 / n * 1.6, 0, .8); wave(g, X => (yt + yb) / 2 - (yb - yt) * .3 * sin(n * PI * (X - xa) / (xb - xa)) * cos(m.t * 4 * n), xa, xb, 'rgba(35,96,196,.55)', small ? 1.6 : 2.6); g.restore(); } if (u > .97) pen.chip(g, small ? '출렁여요' : '아직도 출렁여요', (xa + xb) / 2, yt - (small ? 11 : 20), fs, {c: LAM, W: w}); }
      else { elec(g, (xa + xb) / 2, (yt + yb) / 2, small ? 10 : 19); pen.text(g, '?', (xa + xb) / 2 + (small ? 20 : 40), (yt + yb) / 2 - (small ? 10 : 20), small ? 26 : 44, {halo: 0, w: 700, c: PROBT}); }
      /* 남은 에너지 */
      pen.box(g, gx, t0, gw, b0 - t0, small ? 5 : 9, '#e6ebf1'); const H = (b0 - t0 - 6) * e; if (H > 1) pen.box(g, gx + 3, b0 - 3 - H, gw - 6, H, small ? 3 : 6, EN);
      say(g, small ? '에너지' : '남은 에너지', gx + gw / 2, t0 - (small ? 13 : 20), small ? 13 : 15, {w: 600, c: EN}); const done = u > .97; if (!i || show) pen.text(g, done ? (i ? (small ? '0.38 eV' : '0.376 eV') : '0') : '', gx + gw / 2 - (small && i ? 6 : 0), b0 + (small ? 13 : 23), small ? 13 : 17, {halo: 0, w: 600, c: EN});
      if (!done && (i === 0 || show)) for (let j = 0; j < 3; j++) { const q = (m.t * .9 + j / 3) % 1; g.save(); g.globalAlpha = (1 - q) * .8; pen.arrow(g, gx + gw + 2, b0 - 14 - (b0 - t0) * .2 * j, gx + gw + (small ? 5 : 14) + q * (small ? 4 : 10), b0 - 14 - (b0 - t0) * .2 * j, EN, small ? 1.6 : 3); g.restore(); }
    });
  };

  /* ── 1-2. 벽에서 0 이 되는 물결만 들어맞는다 ── */
  const fit = (g, w, h, m) => {
    room(g, w, h, m); const {small, fs} = m, R = area(m), gap = small ? 6 : 14, h1 = R.H * (small ? .56 : .56), h2 = R.H - h1 - gap, T = 11;
    /* 혹의 수를 천천히 늘리며 정수에서 잠깐 멈춘다 */
    const t = still ? 6.4 : m.t % T, seg = [[.55, 1, 1.3], [1, 1, 1.4], [1, 2, 1.7], [2, 2, 1.4], [2, 3, 1.7], [3, 3, 3.5]]; let q = 3, u = t, got = 3; for (let i = 0; i < seg.length; i++) { const [a, b, d] = seg[i]; if (u <= d) { q = mix(a, b, u / d); got = floor((i + 1) / 2); break; } u -= d; } if (still) got = 3;
    const ok = abs(q - round(q)) < .004, jw = small ? 14 : 30, xa = R.x0 + (small ? 34 : 86), xb = R.x1 - (small ? 34 : 86), yt = R.y0 + (small ? 26 : 50), yb = R.y0 + h1 - (small ? 10 : 22), yc = (yt + yb) / 2, am = (yb - yt) * .36, f = x => yc - am * sin(q * PI * (x - xa) / (xb - xa));
    card(g, R.x0, R.y0, R.W, h1); for (const x of [xa - jw, xb]) { pen.box(g, x, yt, jw, yb - yt, small ? 3 : 6, steel(g, x, 0, jw, 0)); for (const k of [.2, .8]) pen.dot(g, x + jw / 2, mix(yt, yb, k), small ? 2 : 3.8, '#6d7a87'); }
    pen.line(g, [[xa, yc], [xb, yc]], 'rgba(120,135,150,.6)', 1.3, [5, 5]); wave(g, f, xa, xb, ok ? LAM : '#8f9ba8', small ? 2.8 : 5); const e = f(xb);
    if (!ok) { pen.line(g, [[xb, yc], [xb, e]], C.red, small ? 3 : 5); pen.dot(g, xb, e, small ? 4.5 : 8, C.red); } else for (const x of [xa, xb]) pen.dot(g, x, yc, small ? 4.5 : 8, EN);
    pen.chip(g, ok ? (small ? `반 파장이 꼭 ${round(q)}개` : `반 파장이 꼭 ${round(q)}개 들어맞아요`) : (small ? '벽에서 0이 아니에요' : '오른쪽 벽에서 0이 아니라 살아남지 못해요'), (xa + xb) / 2, R.y0 + (small ? 13 : 25), fs, {c: ok ? EN : C.red, W: w});
    const cw = (R.W - gap * 2) / 3; [1, 2, 3].forEach((n, i) => {
      const x = R.x0 + i * (cw + gap), y = R.y0 + h1 + gap, on = n <= got, a = x + (small ? 14 : 34), b = x + cw - (small ? 14 : 34), Y = y + h2 * .42; card(g, x, y, cw, h2, on ? '#fff' : '#f3f5f8');
      for (const k of [a, b]) pen.line(g, [[k, Y - h2 * .27], [k, Y + h2 * .27]], '#8b98a5', small ? 3 : 6);
      if (on) { inside(g, a, b, Y, h2 * .2, n, swing(m), small); pen.text(g, small ? `${trim(2 / n, 2)} nm` : `n = ${n}, 파장 ${trim(2 / n, 2)} nm`, x + cw / 2, y + h2 - (small ? 12 : 23), small ? 14 : 17, {halo: 0, w: 600, c: LAM}); } else pen.text(g, `n = ${n}`, x + cw / 2, y + h2 - (small ? 12 : 23), small ? 13 : 16, {halo: 0, c: C.mute});
    });
  };

  /* ── 1-3. 서로 반대로 가는 두 물결 ── */
  const twoWay = (g, w, h, m) => {
    room(g, w, h, m); const {small, fs, s} = m, R = area(m), gap = small ? 5 : 12, hh = (R.H - gap * 2) / 3, n = round(s.n), xa = R.x0 + (small ? 26 : 70), xb = R.x1 - (small ? 26 : 70), ph = still ? .7 : m.t * 1.7, k = n * PI / (xb - xa), am = hh * .25, pT = `${num(M.mom(n, s.L), 1)}`;
    [['오른쪽으로 가는 물결', x => sin(k * (x - xa) - ph), MOM], ['왼쪽으로 가는 물결', x => sin(k * (x - xa) + ph), '#a8480a'], ['둘을 더하면 제자리에서 출렁여요', x => 2 * sin(k * (x - xa)) * cos(ph), LAM]].forEach(([t, f, c], i) => {
      const y = R.y0 + i * (hh + gap), yc = y + hh * .6; card(g, R.x0, y, R.W, hh); for (const x of [xa, xb]) pen.line(g, [[x, y + hh * .26], [x, y + hh - 6]], i === 2 ? '#7c8a98' : 'rgba(124,138,152,.35)', small ? 4 : 9);
      pen.line(g, [[xa, yc], [xb, yc]], 'rgba(120,135,150,.5)', 1.2, [5, 5]); wave(g, x => yc - am * (i === 2 ? .62 : .8) * f(x), xa, xb, c, small ? 2.4 : 4);
      say(g, t, R.x0 + (small ? 8 : 16), y + (small ? 11 : 20), small ? 13 : 16, {al: 'left', w: 600, c: i === 2 ? LAM : MOMT});
      if (i < 2) { const d = i ? -1 : 1, L = small ? 46 : 104, cx = R.x1 - (small ? 12 : 26) - L / 2; pen.arrow(g, cx - d * L / 2, y + (small ? 11 : 21), cx + d * L / 2, y + (small ? 11 : 21), c, small ? 3.4 : 6); pen.chip(g, `${i ? '−' : '+'}${pT}`, cx - L / 2 - (small ? 7 : 14), y + (small ? 12 : 21), small ? 13 : 16, {al: 'right', c: MOMT, W: w}); }
      else for (const x of [xa, xb]) pen.dot(g, x, yc, small ? 4 : 7, EN);
    });
    return fs;
  };

  /* ── 1-4. n² : 네모 타일로 쌓은 에너지 ── */
  const tiles = (g, w, h, m) => {
    room(g, w, h, m); const {small} = m, R = area(m), gap = small ? 6 : 16, lw = R.W * (small ? .38 : .34), V = [1, 2, 3, 4].map(n => M.energy(n, 1)), L = {x: R.x0, y: R.y0, w: lw, h: R.H};
    const P = ladder(g, m, L, [], 6.4, {tk: 3}), am = (P.b - P.t) * .035;
    [1, 2, 3, 4].forEach((n, i) => { const y = P.Y(V[i]); pen.line(g, [[P.l + 3, y], [P.r, y]], 'rgba(31,127,76,.35)', small ? 1.6 : 2.4); wave(g, x => y - am * (small ? 1.3 : 1.5) * swing(m) * sin(n * PI * (x - P.l - 3) / (P.r - P.l - 3)), P.l + 3, P.r, LAM, small ? 2 : 3.2); pen.text(g, small ? num(V[i], V[i] < 1 ? 2 : 1) : `${num(V[i], V[i] < 1 ? 2 : 1)} eV`, P.r - 2, y - (small ? 11 : 17), small ? 13 : 16, {al: 'right', w: 600, c: EN, halo: 5}); });
    const x = R.x0 + lw + gap, W = R.W - lw - gap; card(g, x, R.y0, W, R.H); const z = min((W - (small ? 32 : 78)) / 10, (R.H - (small ? 62 : 120)) / 4), tot = z * 10 + (W - (small ? 12 : 30) - z * 10) * .8, sp = (tot - z * 10) / 3; let X = x + (W - tot) / 2; const yb = R.y1 - (small ? 32 : 62), on = still ? 30 : m.t * 7; let k = 0;
    [1, 2, 3, 4].forEach(n => { for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { k++; const v = clamp(on - k * .8, 0, 1); if (v <= 0) continue; g.save(); g.globalAlpha = v; const px = X + b * z, py = yb - (a + 1) * z - (1 - v) * 14; pen.box(g, px + 1, py + 1, z - 2, z - 2, small ? 2 : 4, '#3f9a68'); pen.box(g, px + 1, py + 1, z - 2, (z - 2) * .28, small ? 2 : 4, 'rgba(255,255,255,.28)'); g.restore(); } const c = X + n * z / 2; pen.text(g, small ? `${n * n}` : `${n * n}개`, c, yb + (small ? 12 : 21), small ? 15 : 18, {halo: 0, w: 600, c: EN}); say(g, `n = ${n}`, c, yb - n * z - (small ? 10 : 16), small ? 13 : 15, {c: NN, w: 600}); X += n * z + sp; });
    say(g, small ? '타일 하나는 0.376 eV' : '타일 하나가 바닥 에너지 0.376 eV예요', x + W / 2, R.y0 + (small ? 13 : 26), small ? 13 : 16, {w: 600, c: C.ink});
  };

  /* ── 1-6. n = 0 은 왜 없을까 ── */
  const zero = (g, w, h, m) => {
    room(g, w, h, m); const {small, fs} = m, R = area(m), gap = small ? 7 : 16, cw = R.W * .36, bw = R.W - cw - gap, W2 = (x, y, ww, n) => { const a = x + (small ? 16 : 40), b = x + ww - (small ? 16 : 40), yt = y + R.H * .2, yb = y + R.H * (small ? .55 : .56), jw = small ? 7 : 14; for (const q of [a - jw, b]) pen.box(g, q, yt, jw, yb - yt, 2, steel(g, q, 0, jw, 0)); pen.box(g, a - jw, yb, b - a + jw * 2, small ? 5 : 10, 2, '#5d7085'); return {a, b, yc: (yt + yb) / 2, am: (yb - yt) * .36, yb, yt}; };
    card(g, R.x0, R.y0, cw, R.H, '#f8f6f4'); const A = W2(R.x0, R.y0, cw, 0), px = small ? 13 : 16; say(g, 'n = 0이라면', R.x0 + cw / 2, R.y0 + (small ? 13 : 26), small ? 14 : 18, {w: 600, c: C.red}); pen.line(g, [[A.a, A.yc], [A.b, A.yc]], C.red, small ? 2.4 : 4);
    pen.text(g, '높이가 모두 0', R.x0 + cw / 2, R.y0 + R.H * (small ? .69 : .7), px, {halo: 0, w: 600}); (small ? ['찾을 확률도 0', '전자가 없어요'] : ['찾을 확률도 어디서나 0이라', '상자에 전자가 없는 거예요']).forEach((t, i) => say(g, t, R.x0 + cw / 2, R.y0 + R.H * (small ? .79 : .79) + i * (small ? 17 : 26), px));
    const x = R.x0 + cw + gap; card(g, x, R.y0, bw, R.H); const B = W2(x, R.y0, bw, 1), c = (B.a + B.b) / 2, d = (B.b - B.a) * M.dx(1, 1); say(g, small ? '가장 낮은 n = 1' : '전자가 있으려면 적어도 n = 1', x + bw / 2, R.y0 + (small ? 13 : 26), small ? 14 : 18, {w: 600, c: LAM});
    g.fillStyle = 'rgba(160,58,148,.13)'; g.fillRect(c - d, B.yt, d * 2, B.yb - B.yt); inside(g, B.a, B.b, B.yc, B.am, 1, swing(m), small);
    const y1 = R.y0 + R.H * (small ? .69 : .69), y2 = R.y0 + R.H * (small ? .81 : .8), y3 = R.y0 + R.H * (small ? .93 : .92), lx = x + (small ? 10 : 34); say(g, small ? '위치 Δx' : '위치의 퍼짐 Δx', lx, y1, px, {al: 'left', c: NN, w: 600}); pen.span(g, c, y1, c + d, y1, NN, small ? 2.4 : 4, small ? 4 : 7); say(g, '0.18 nm', x + bw - (small ? 8 : 34), y1, px, {al: 'right', w: 600, c: NN});
    say(g, small ? '운동량 Δp' : '운동량의 퍼짐 Δp', lx, y2, px, {al: 'left', c: MOMT, w: 600}); const L = small ? 26 : clamp(bw / 2 - 24 - 182, 22, 74); pen.arrow(g, c, y2, c + L, y2, MOM, small ? 3 : 5); pen.arrow(g, c, y2, c - L, y2, MOM, small ? 3 : 5); if (small) say(g, '±3.3', x + bw - 8, y2, px, {al: 'right', w: 600, c: MOMT}); else sup(g, ['±3.3 × 10', '−25', ' kg·m/s'], x + bw - 24, y2, px, {al: 'right', w: 600, c: MOMT});
    pen.text(g, small ? 'Δx·Δp = 0.57ħ (한계 0.5ħ)' : 'Δx·Δp = 0.57ħ, 한계인 0.5ħ보다 조금 커요', x + bw / 2, y3, small ? 14 : 18, {halo: 0, w: 600, c: EN}); return fs;
  };

  /* ── 바이스와 계단 ── */
  const press = (g, w, h, m) => {
    room(g, w, h, m); const {s, b, ui, small, fs} = m, G = geo(m), n = round(s.n), xb = G.xa + s.L * G.k, yc = (G.yt + G.yb) / 2, am = (G.yb - G.yt) * .34, E = M.energy(n, s.L), E0 = M.energy(round(b.n), b.L), hi = top(max(E, ui.cmp ? E0 : 0) * 1.08);
    vise(g, m, G.R.x0, G.xa, xb, G.xv, G.yt, G.yb, {k: ui.k, ghost: ui.cmp && abs(b.L - s.L) > .02 ? G.xa + b.L * G.k : 0}); inside(g, G.xa, xb, yc, am, n, swing(m), small);
    const ys = G.yb + (small ? 32 : 66); pen.span(g, G.xa, ys, xb, ys, WID, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `${trim(s.L, 1)} nm`, (G.xa + xb) / 2, ys, fs, {c: WID, W: w});
    if (!(ui.goal > 0) || ui.done) pen.chip(g, small ? `n = ${n}` : `n = ${n}, 파장 ${trim(M.lam(n, s.L), 2)} nm`, G.R.x0 + (small ? 2 : 4), G.R.y0 + (small ? 9 : 20), fs, {al: 'left', c: LAM, W: w}); else pen.chip(g, `목표 ${ui.goal} eV`, G.R.x0 + (small ? 2 : 4), G.R.y0 + (small ? 9 : 20), fs, {al: 'left', c: EN, W: w});
    const list = []; for (let i = 1; i <= 6; i++) if (i !== n) list.push([M.energy(i, s.L), 'rgba(31,127,76,.28)', small ? 1.6 : 2.6]); if (ui.cmp && abs(E - E0) / hi > .01) list.push([E0, GREY, small ? 2 : 3, `처음 ${eT(E0)}`, [6, 5]]); if (!ui.goal || ui.done) list.push([E, EN, small ? 3.4 : 6, small ? eT(E) : `${eT(E)} eV`]);
    if (ui.goal && !ui.done) { card(g, G.lad.x, G.lad.y, G.lad.w, G.lad.h); say(g, n > 1 ? '에너지' : '바닥 에너지', G.lad.x + G.lad.w / 2, G.lad.y + G.lad.h * .3, small ? 13 : 17, {w: 600, c: EN}); pen.text(g, '?', G.lad.x + G.lad.w / 2, G.lad.y + G.lad.h * .55, small ? 40 : 76, {halo: 0, w: 700, c: PROBT}); } else ladder(g, m, G.lad, list, hi);
  };
  /* 문제: 1 g 구슬 */
  const bead = (g, w, h, m, show) => {
    room(g, w, h, m, '#f3f0ea', '#fdfcfa'); const {small, fs} = m, R = area(m), xa = R.x0 + R.W * .12, xb = R.x1 - R.W * .12, yb = R.y0 + R.H * (small ? .62 : .62), yt = R.y0 + R.H * .16, jw = small ? 11 : 24, r = small ? 13 : 28, c = (xa + xb) / 2; card(g, R.x0, R.y0, R.W, R.H, 'rgba(255,255,255,.8)');
    pen.box(g, xa - jw, yb, xb - xa + jw * 2, small ? 9 : 18, 3, '#8a6a46'); for (const q of [xa - jw, xb]) { pen.box(g, q, yt, jw, yb - yt + 2, 3, '#a88157'); pen.line(g, [[q + jw * .35, yt + 6], [q + jw * .35, yb - 4]], 'rgba(90,60,30,.3)', 1.6); }
    pen.ball(g, c, yb - r, r, '#9aa7b4'); say(g, '1 g 구슬', c, yb - r * 2 - (small ? 12 : 22), small ? 14 : 18, {w: 600, c: C.ink}); const ys = yb + (small ? 19 : 38); pen.span(g, xa, ys, xb, ys, WID, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, '10 cm', c, ys, fs, {c: WID, W: w});
    if (show) { sup(g, ['가장 느린 속력은 1초에 3.3 × 10', '−30', ' m'], c, R.y1 - (small ? 32 : 58), small ? 14 : 18, {w: 600, c: MOMT}); say(g, small ? '우주의 나이 동안 원자 크기의 100분의 1쯤' : '우주의 나이만큼 기다려도 원자 크기의 100분의 1쯤 움직여요', c, R.y1 - (small ? 13 : 28), small ? 13 : 16); }
  };

  const keep = {
    k: '가두기', nick: '전자를 상자에 가두기', s: {n: 1, L: 1}, b: {n: 1, L: 1}, act: 'L', cols: '.94fr .85fr 1.42fr 1.1fr',
    n: {
      n: {i: 1, at: [0, 0], n: '들어간 혹의 수 n', u: '개', min: 1, max: 5, step: 1, x0: 0, c: NN},
      L: {i: 1, at: [0, 1], n: '상자의 너비 L', u: 'nm', d: 1, fmt: v => trim(v, 1), min: .5, max: 2, step: .1, x0: .4, c: WID},
      w: {at: [1, 0], n: '물결의 파장', u: 'nm', d: 2, fmt: v => trim(v, 2), c: LAM, f: s => M.lam(s.n, s.L), e: s => `2 × ${tint(WID, trim(s.L, 1) + ' nm')} ÷ ${tint(NN, num(s.n))}`},
      p: {at: [2, .5], n: '운동량', u: '×10⁻²⁵ kg·m/s', d: 1, c: MOM, t: MOMT, f: s => M.mom(s.n, s.L), e: s => `h ÷ ${tint(LAM, trim(M.lam(s.n, s.L), 2) + ' nm')}`},
      E: {at: [3, .5], n: '전자의 에너지', u: 'eV', d: 2, fmt: v => (v < 9.95 ? trim(v, 2) : num(v, 1)), c: EN, f: s => M.energy(s.n, s.L), e: () => `${tint(MOMT, '운동량²')} ÷ (2 × 전자 질량)`},
    },
    l: [['n', 'w', '많이 들어갈수록 짧게'], ['L', 'w'], ['w', 'p', '짧을수록 크게'], ['p', 'E', '제곱으로 커져요']],
    steps: [
      {
        k: '예상', h: '에너지를 계속 빼앗으면<br>갇힌 전자도 멈출까요?', p: '상자 속에서 구르는 구슬은 에너지를 잃으면 느려지다가 멈춰요. 아주 좁은 상자에 갇힌 전자에게서도 에너지를 빼앗아 볼 거예요.',
        s: {n: 1, L: 1}, show: [], lit: [], fix: 1, ui: {chill: 1}, ask: ['구슬처럼 멈춘다', '조금은 남아 움직인다', '사라져 버린다'],
        a: {h: '아무리 빼앗아도<br>0.376 eV가 남아요', show: [], ui: {chill: 2}, p: ['구슬이라면 그럴 거예요. 전자에게는 더 내려갈 수 없는 가장 낮은 에너지가 있어요.', '맞아요. 1 nm 상자에 갇힌 전자에게서는 마지막 0.376 eV는 빼앗을 수 없어요.', '전자는 그대로 있어요. 더 내려갈 수 없는 가장 낮은 에너지로 남아요.']},
        go: '왜 남을까요?',
      },
      {
        k: '들어맞기', h: '벽에서 0이 되는 물결만<br>상자에서 살아남아요', p: '벽은 전자가 넘을 수 없는 곳이라 그 자리의 파동 함수가 0이어야 해요. 그래서 반 파장이 1개, 2개, 3개처럼 딱 들어맞는 물결만 남아요. <b>파장 = 2L/n</b>',
        s: {n: 1, L: 1}, show: ['w'], lit: ['n', 'L', 'w'], fix: 1, act: 'n', ui: {fit: 1},
      },
      {
        k: '운동량', h: '파장이 정해지니<br>운동량도 정해져요', p: '갇힌 물결은 오른쪽과 왼쪽으로 가는 물결이 겹친 거예요. 파장이 2 nm이면 운동량은 h ÷ 파장 = 3.3 × 10⁻²⁵ kg·m/s이고, 두 방향이 반반이에요.',
        s: {n: 1, L: 1}, show: ['w', 'p'], lit: ['w', 'p'], fix: 1, ui: {two: 1},
      },
      {
        k: '에너지', h: '혹이 2개, 3개면<br>에너지는 4배, 9배예요', p: '혹이 2개면 파장이 절반이고 운동량은 2배예요. 에너지는 운동량의 제곱이라 4배가 돼요. 그래서 계단이 위로 갈수록 성큼성큼 벌어져요. <b>E = n² × 0.376 eV</b>',
        s: {n: 2, L: 1}, b: {n: 1, L: 1}, act: 'n', fix: 1, ui: {tiles: 1},
      },
      {
        k: '너비', h: '너비를 절반으로 조이면<br>에너지는 4배예요', p: '바이스를 조여 1 nm에서 0.5 nm로 줄였어요. 파장도 절반으로 짧아지니 운동량은 2배, 에너지는 4배예요. 좁게 가둘수록 전자는 더 세게 움직여요.',
        s: {n: 1, L: .5}, b: {n: 1, L: 1}, fix: 1, ui: {press: 1, cmp: 1},
      },
      {
        k: '영점', h: '완전히 멈추려면<br>n이 0이어야 해요', p: 'n이 0이면 물결이 없으니 전자도 없는 셈이에요. 그래서 가장 낮은 에너지는 n = 1일 때이고 <b>영점 에너지</b>라고 해요. 좁은 곳에 있으면 운동량이 퍼져야 한다는 불확정성 원리와도 맞아요.',
        s: {n: 1, L: 1}, lit: ['n', 'E'], fix: 1, act: 'n', ui: {zero: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(s.L, 1)} nm 상자에 혹 ${num(s.n)}개면<br>${eT(M.energy(s.n, s.L))} eV예요`, p: '바이스의 손잡이를 끌어 너비를 바꾸고, 혹의 수도 바꿔 보세요. 회색 점선이 처음 값이에요. <b>E = n²h²/8mL²</b>',
        s: {n: 2, L: 1.2}, b: {n: 1, L: 1}, ui: {press: 1, k: 1, cmp: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '바닥 에너지가 0.17 eV인<br>상자를 만들어 보세요', p: 'n = 1이고, 너비 1 nm일 때는 0.376 eV였어요. 에너지는 너비의 제곱에 반비례해요. 너비를 계산해서 맞추고 확인을 누르세요.',
            s: {n: 1, L: 1}, b: {n: 1, L: 1}, show: [], fix: ['n'], ui: {press: 1, k: 1, goal: .17}, btn: '확인', after: {done: 1},
            ok: ({s}) => abs(s.L - 1.5) < .04, yes: '맞았어요. 1.5 nm예요', yp: '0.376 ÷ 0.17 = 2.2배로 줄여야 하니 너비의 제곱이 2.2배예요. √2.2 = 약 1.5라서 너비는 1.5 nm예요.',
            no: ({s}) => (s.L < 1.5 ? `${trim(s.L, 1)} nm에서는 ${num(M.energy(1, s.L), 2)} eV예요. 더 넓혀 보세요.` : `${trim(s.L, 1)} nm에서는 ${num(M.energy(1, s.L), 2)} eV까지 내려가요. 조금 조여 보세요.`),
          },
          {
            h: '너비 2 nm인 상자에서<br>n = 2인 전자의 에너지는?', p: '너비 1 nm 상자의 바닥 에너지는 0.376 eV예요. 너비와 n을 모두 2배로 했어요.',
            s: {n: 2, L: 2}, b: {n: 1, L: 1}, show: [], lit: [], fix: 1, ui: {press: 1, goal: '?'}, after: {goal: 0, cmp: 1}, ask: ['0.094 eV', '0.376 eV', '1.5 eV'], ok: 1,
            yes: '맞았어요.<br>0.376 eV 그대로예요', yp: '너비가 2배라 에너지는 4분의 1이 되고, n이 2배라 다시 4배가 돼요. 파장으로 보면 2 × 2 ÷ 2 = 2 nm로 처음과 똑같아요.',
            why: ['너비만 2배로 한 값이에요. n도 2배가 됐어요.', '', 'n만 2배로 한 값이에요. 상자도 2배로 넓어졌어요.'],
          },
          {
            h: '구슬도 파동이라는데<br>왜 멈춘 것처럼 보일까요?', p: '영점 에너지는 구슬에도 있어요. 그런데 10 cm 상자 속의 1 g 구슬은 가만히 있는 것처럼 보여요.',
            s: {n: 1, L: 1}, b: {n: 1, L: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {bead: 1}, after: {bead: 2}, ask: ['무겁고 상자가 넓어서', '구슬에는 파동이 없어서', '상자의 벽이 단단해서'], ok: 0,
            yes: '맞았어요.<br>무겁고 상자가 넓어서예요', yp: '가장 느린 속력은 h ÷ (2 × 질량 × 너비)예요. 질량과 너비가 커서 1초에 3.3 × 10⁻³⁰ m밖에 안 돼요. 멈춘 것과 다름없어서 알아챌 수 없어요.',
            why: ['', '모든 물체에 파동의 성질이 있어요. 다만 구슬은 파장이 너무 짧아 티가 나지 않아요.', '벽은 전자의 상자도 단단해요. 식 h²/8mL²에서 무엇이 다른지 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'L', x: G.xa + m.s.L * G.k + (m.small ? 7 : 17), y: G.yt - 1, r: 36}]; },
    pull(m, id, x) { const G = geo(m); m.set({L: clamp(round((x - (m.small ? 7 : 17) - G.xa) / G.k * 10) / 10, .5, 2)}, 'L'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.chill) return chill(g, w, h, m, ui.chill > 1);
      if (ui.fit) return fit(g, w, h, m);
      if (ui.two) return twoWay(g, w, h, m);
      if (ui.tiles) return tiles(g, w, h, m);
      if (ui.zero) return zero(g, w, h, m);
      if (ui.bead) return bead(g, w, h, m, ui.bead > 1);
      press(g, w, h, m);
    },
  };

  /* ── 2. 빛 ── */
  const JUMP = [[2, 1], [3, 2], [4, 3]], dE = s => M.gap(round(s.J) + 1, s.L), wl = s => M.nm(dE(s)), seen = E => E >= 1.65 && E < 3.2;
  const kind = E => (E < 1.65 ? '적외선' : E >= 3.2 ? '자외선' : E >= 3.1 ? '보랏빛' : light.name(E)), ink = E => (seen(E) ? light.dark(min(E, 3.1)) : '#5f6b78'), nm0 = v => (v >= 1000 ? round(v / 10) * 10 : round(v)).toLocaleString('en-US');
  /* 광자: 보이는 빛은 제 색으로, 보이지 않는 빛은 회색 점선으로 */
  const photon = (g, x, y, E, t, small) => {
    if (seen(E)) return light.packet(g, x, y, 0, min(E, 3.1), t, small);
    const L = small ? 34 : 56, k = small ? 8 : 13, p = []; for (let i = 0; i <= 44; i++) { const u = (i / 44 - .5) * L; p.push([x + u, y + sin(u / (E < 1.65 ? k * 1.5 : k * .6) * TAU - t * 14) * (small ? 4 : 7) * exp(-((u / L * 3.1) ** 2))]); } pen.line(g, p, '#8b97a2', small ? 2.2 : 3.2, [4, 3]);
  };
  /* 스펙트럼 띠. 자리는 파장(nm) */
  const band = (g, m, x, y, W, H, a = 300, b = 900, o = {}) => {
    const {small} = m, X = v => x + W * (clamp(v, a, b) - a) / (b - a), s = g.createLinearGradient(x, 0, x + W, 0), px = small ? 13 : 14;
    pen.box(g, x, y, W, H, small ? 3 : 6, '#e3e8ee'); for (let i = 0; i <= 14; i++) { const v = 385 + (min(750, b) - 385) * i / 14; s.addColorStop(clamp((v - a) / (b - a), 0, 1), light.css(light.rgb(M.HC / v), i === 0 || (i === 14 && b > 750) ? .25 : 1)); } g.fillStyle = s; g.fillRect(X(385), y, X(750) - X(385), H);
    if (o.say !== 0) { if (X(385) - x > 46) say(g, '자외선', (x + X(385)) / 2, y + H / 2, px); if (b > 800 && x + W - X(750) > 46) say(g, '적외선', (X(750) + x + W) / 2, y + H / 2, px); }
    if (o.ticks !== 0) for (const v of [400, 500, 600, 700]) { pen.line(g, [[X(v), y + H], [X(v), y + H + (small ? 3 : 5)]], '#8b97a2', 1.4); if (!small || v % 200 === 0) say(g, `${v}`, X(v), y + H + (small ? 12 : 17), px); }
    return X;
  };
  /* 상자와 계단 셋, 떨어지는 전자, 나가는 빛. R 안에 그린다 */
  const drop = (g, m, R, L, j, o = {}) => {
    const {small, w} = m, hi = o.hi || M.energy(4, L) * 1.06, jw = small ? 8 : 16, full = R.w * (o.box || .5), xa = R.x + (small ? 13 : 32), k = (full - jw * 2) / (o.lmax || L), xb = xa + L * k, yb = R.y + R.h - (small ? 12 : 26), yt = R.y + (o.top || (small ? 18 : 34)), Y = e => yb - (small ? 5 : 9) - (yb - yt - (small ? 5 : 9)) * e / hi, E = M.gap(j, L), up = j + 1, T = 3.6, t = still ? 2.2 : m.t % T, y1 = Y(M.energy(up, L)), y0 = Y(M.energy(j, L)), cx = mix(xa, xb, o.at || .5), r = small ? 6 : 11;
    pen.box(g, xa - jw, yb, xb - xa + jw * 2, small ? 5 : 9, 2, '#5d7085'); for (const q of [xa - jw, xb]) pen.box(g, q, yt - 4, jw, yb - yt + 6, 2, steel(g, q, 0, jw, 0));
    for (let n = 1; n <= 4; n++) { const e = M.energy(n, L); if (e > hi) break; const y = Y(e), on = n === up || n === j; pen.line(g, [[xa + 2, y], [xb - 2, y]], on ? EN : 'rgba(31,127,76,.28)', on ? (small ? 2.6 : 4.4) : small ? 1.6 : 2.6); const px = small ? 13 : 16, room1 = min(y - Y(M.energy(n + 1, L)), n > 1 ? Y(M.energy(n - 1, L)) - y : 99); const tight = y0 - y1 < px + 4; if (on ? n === up || !tight : room1 > px + 2) say(g, on && tight ? `${up}→${j}` : `${n}`, xa + (small ? 5 : 10), y - (small ? 8 : 13), px, {al: 'left', w: 600, c: on ? NN : C.mute}); }
    const u = clamp((t - .7) / .5, 0, 1), y = mix(y1, y0, u * u) - r - 1; if (abs(y1 - y0) > r * 2 + 6) pen.arrow(g, cx + r + (small ? 5 : 10), y1 + 3, cx + r + (small ? 5 : 10), y0 - 3, 'rgba(31,127,76,.55)', small ? 2.4 : 4);
    elec(g, cx, y, r); const ym = (y1 + y0) / 2, xo = xb + jw + (small ? 22 : 42), x1 = R.x + R.w * (o.end || .97); if (!o.ask && t > 1.1) photon(g, mix(xo, max(xo, x1 - (small ? 12 : 26)), still ? .35 : clamp((t - 1.1) / 1.9, 0, 1)), ym, E, m.t, small);
    return {xa, xb, Y, ym, E, xo, yb, yt, jw, w};
  };
  /* 빛을 받은 흰 판: 보이는 색 */
  const glow = (g, x, y, r, E) => { const c = seen(E) ? light.rgb(min(E, 3.1)) : null; if (c) { const s = g.createRadialGradient(x, y, r * .1, x, y, r * 1.7); s.addColorStop(0, light.css(c, .55)); s.addColorStop(1, light.css(c, 0)); g.fillStyle = s; g.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4); } pen.dot(g, x, y, r, c ? light.css(c) : '#dde2e8'); pen.dot(g, x - r * .3, y - r * .34, r * .22, 'rgba(255,255,255,.55)'); };

  const widen = (g, w, h, m, show) => {
    room(g, w, h, m); const {small, fs} = m, R = area(m), gap = small ? 6 : 14, hh = (R.H - gap) / 2;
    [.7, .8].forEach((L, i) => { const y = R.y0 + i * (hh + gap), Q = {x: R.x0, y, w: R.W, h: hh}, ask = i && !show, E = M.gap(1, L); card(g, Q.x, Q.y, Q.w, Q.h); const D = drop(g, m, Q, L, 1, {hi: M.energy(2, .7) * 1.24, box: .4, lmax: .8, top: small ? 21 : 40, ask, end: small ? .74 : .78, at: .62});
      say(g, `너비 ${trim(L, 1)} nm`, (D.xa + D.xb) / 2, y + (small ? 11 : 21), small ? 13 : 16, {w: 600, c: WID}); const x = R.x1 - (small ? 44 : 100), r = small ? 17 : 38; if (ask) pen.text(g, '무슨 색?', x, y + hh * .5, small ? 14 : 20, {halo: 0, w: 600, c: PROBT}); else { glow(g, x, y + hh * .42, r, E); pen.text(g, small ? kind(E) : `${kind(E)} ${nm0(M.nm(E))} nm`, x, y + hh * .42 + r + (small ? 14 : 30), small ? 13 : 17, {halo: 0, w: 600, c: ink(E)}); } });
    return fs;
  };
  const emit = (g, w, h, m) => {
    room(g, w, h, m); const {s, b, ui, small, fs} = m, R = area(m), L = s.L, j = round(s.J) + 1, E = M.gap(j, L), gap = small ? 6 : 16, bw = R.W * (small ? .52 : .52), Q = {x: R.x0, y: R.y0, w: bw, h: R.H}, x = R.x0 + bw + gap, W = R.W - bw - gap; card(g, Q.x, Q.y, Q.w, Q.h); card(g, x, R.y0, W, R.H);
    const D = drop(g, m, Q, L, j, {hi: M.energy(j + 1, .6) * 1.06, box: .68, lmax: 1.6, top: small ? 36 : 56, end: .97, at: .58, ask: ui.ask}), Y = D.Y, e1 = M.energy(j, L), e2 = M.energy(j + 1, L); pen.chip(g, `너비 ${trim(L, 2)} nm`, Q.x + (small ? 6 : 14), Q.y + (small ? 12 : 23), small ? 13 : 16, {al: 'left', c: WID, W: w});
    if (!small) { const q = max(0, 30 - Y(e1) + Y(e2)) / 2; for (const [e, d] of [[e2, -q], [e1, q]]) pen.chip(g, `${num(e, 2)} eV`, D.xb + D.jw + 8, Y(e) + d, 15, {al: 'left', c: EN, W: w}); }
    const cx = x + W / 2, r = small ? 21 : 46, cy = R.y0 + R.H * (small ? .27 : .27); if (ui.goal && !ui.done) pen.chip(g, ui.goal, cx, R.y0 + (small ? 14 : 26), fs, {c: ink(2.32), W: w}); else if (!ui.ask) pen.text(g, small ? `${num(E, 2)} eV` : `차이 ${num(E, 2)} eV의 빛`, cx, R.y0 + (small ? 13 : 26), small ? 14 : 18, {halo: 0, w: 600, c: EN});
    if (ui.ask) pen.text(g, '?', cx, cy, small ? 38 : 72, {halo: 0, w: 700, c: PROBT}); else { glow(g, cx, cy, r, E); pen.text(g, kind(E), cx, cy + r + (small ? 14 : 28), small ? 15 : 21, {halo: 0, w: 600, c: ink(E)}); if (!seen(E)) say(g, small ? '안 보여요' : '눈에는 보이지 않아요', cx, cy + r + (small ? 30 : 54), small ? 13 : 16); }
    const yb = R.y0 + R.H * (small ? .77 : .74), bh = small ? 17 : 38, X = band(g, m, x + (small ? 8 : 20), yb, W - (small ? 16 : 40), bh, small ? 350 : 300, small ? 800 : 900, {say: small ? 0 : 1}), v = M.nm(E), vx = X(v); if (!ui.ask) { pen.area(g, [[vx, yb - 2], [vx - (small ? 5 : 9), yb - (small ? 9 : 16)], [vx + (small ? 5 : 9), yb - (small ? 9 : 16)]], C.ink); pen.line(g, [[vx, yb - 2], [vx, yb + bh + 2]], C.ink, small ? 2 : 3); pen.chip(g, `${nm0(v)} nm`, clamp(vx, x + (small ? 34 : 60), x + W - (small ? 34 : 60)), yb - (small ? 18 : 32), fs, {c: ink(E), W: w}); }
    if (!small) say(g, '파장 (nm)', x + W - 20, yb + bh + 36, 14, {al: 'right'});
    for (const k of shine.knobs(m)) pen.knob(g, k.x, k.y, WID, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13); return b;
  };
  /* 있을 확률의 모양 */
  const cloud = (g, x, y, W, H, f, top, c = '35,96,196') => { const n = 110; for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${c},${clamp(f((i + .5) / n) / top, 0, 1) * .85})`; g.fillRect(x + W * i / n, y, W / n + .6, H); } };
  const shape = (g, w, h, m) => {
    room(g, w, h, m); const {small} = m, R = area(m), gap = small ? 6 : 16, cw = (R.W - gap * 2) / 3; [1, 2, 3].forEach((n, i) => {
      const x = R.x0 + i * (cw + gap), a = x + (small ? 12 : 32), b = x + cw - (small ? 12 : 32), y1 = R.y0 + R.H * .32, y2 = R.y0 + R.H * (small ? .68 : .69), y3 = R.y0 + R.H * (small ? .75 : .76), hc = R.H * (small ? .1 : .1), px = small ? 13 : 15, W = b - a, top = 2.05; card(g, x, R.y0, cw, R.H); say(g, `n = ${n}`, x + cw / 2, R.y0 + (small ? 12 : 24), small ? 14 : 18, {w: 600, c: NN});
      for (const q of [a, b]) pen.line(g, [[q, R.y0 + R.H * .14], [q, y3 + hc]], '#93a0ad', small ? 2.4 : 5); inside(g, a, b, y1, R.H * .1, n, 1, small, {env: 0}); const P = Array.from({length: 121}, (_, k) => [a + W * k / 120, y2 - R.H * .2 * M.rho(n, 1, k / 120) / 2]); pen.area(g, [[a, y2], ...P, [b, y2]], 'rgba(217,100,12,.2)'); pen.line(g, P, PROB, small ? 2.4 : 4); pen.line(g, [[a, y2], [b, y2]], '#8b97a2', 1.5);
      cloud(g, a, y3, W, hc, v => M.rho(n, 1, v), top); if (!small && i === 0) { say(g, 'ψ', a + 14, y1 - R.H * .13, 16, {c: LAM, w: 600}); say(g, 'ψ²', a + 16, y2 - R.H * .22, 16, {c: PROBT, w: 600}); }
      if (n === 2) { pen.line(g, [[(a + b) / 2, y1], [(a + b) / 2, y3 + hc + 2]], C.red, small ? 1.8 : 2.8, [5, 4]); } say(g, n === 2 ? (small ? '가운데는 0' : '가운데에서는 찾을 수 없어요') : n === 1 ? (small ? '가운데 많이' : '가운데에서 가장 자주') : (small ? '세 곳에 많이' : '세 곳에서 자주'), x + cw / 2, R.y1 - (small ? 10 : 24), px, {w: 600, c: n === 2 ? C.red : C.soft}); });
  };
  /* 두 모양이 섞여 출렁이는 전자구름과 나가는 빛 */
  const sway = (g, w, h, m) => {
    room(g, w, h, m); const {small, fs} = m, R = area(m), L = .7, E = M.gap(1, L), bw = R.W * (small ? .5 : .46), xa = R.x0 + (small ? 18 : 48), xb = R.x0 + bw - (small ? 14 : 30), jw = small ? 9 : 18, yb = R.y0 + R.H * (small ? .62 : .62), yt = R.y0 + R.H * .17, ph = still ? 0 : m.t * 2.6, W = xb - xa, k = (yb - yt) * .86 / 5.2; card(g, R.x0, R.y0, R.W, R.H);
    const f = q => Array.from({length: 121}, (_, i) => [xa + W * i / 120, yb - k * M.slosh(L, L * i / 120, q)]); pen.line(g, f(ph + PI), 'rgba(120,132,145,.7)', small ? 1.6 : 2.4, [5, 4]); const P = f(ph); pen.area(g, [[xa, yb], ...P, [xb, yb]], 'rgba(35,96,196,.24)'); pen.line(g, P, LAM, small ? 2.6 : 4.4);
    pen.box(g, xa - jw, yb, W + jw * 2, small ? 5 : 10, 2, '#5d7085'); for (const q of [xa - jw, xb]) pen.box(g, q, yt, jw, yb - yt + 2, 2, steel(g, q, 0, jw, 0));
    const yc = yb + (small ? 11 : 24), hc = small ? 17 : 36; cloud(g, xa, yc, W, hc, v => M.slosh(L, v * L, ph), 4.6); const X = xa + W * M.center(1, ph), ya = yc + hc + (small ? 11 : 22); pen.line(g, [[xa + W * .32, ya], [xa + W * .68, ya]], '#c3ccd6', small ? 2 : 3); pen.dot(g, X, ya, small ? 5 : 9, '#2f6fd0');
    say(g, small ? '출렁이는 전자구름' : '출렁이는 전자구름의 가운데', (xa + xb) / 2, ya + (small ? 14 : 26), small ? 13 : 15); const c = light.rgb(E), x0 = xb + jw + (small ? 8 : 16), x1 = R.x1 - (small ? 10 : 26), ym = R.y0 + R.H * .4, lam = small ? 46 : 100, am = R.H * (small ? .1 : .11);
    wave(g, x => ym - am * cos((x - x0) / lam * TAU - ph) * clamp((x - x0) / 30, 0, 1), x0, x1, light.css(c), small ? 3 : 5, 240); say(g, small ? '나가는 빛' : '같은 박자로 나가는 빛', (x0 + x1) / 2, R.y0 + (small ? 14 : 30), fs, {w: 600, c: light.dark(E)}); say(g, small ? '1번 + 2번' : '1번과 2번 모양이 섞인 전자', (xa + xb) / 2, R.y0 + (small ? 14 : 30), fs, {w: 600, c: LAM});
    pen.text(g, small ? '1초에 557조 번' : '둘 다 1초에 약 557조 번', (x0 + x1) / 2, R.y0 + R.H * (small ? .68 : .7), small ? 15 : 22, {halo: 0, w: 600, c: C.ink}); say(g, small ? '아주 느리게 보여요' : '눈으로 볼 수 있게 아주 느리게 그렸어요', (x0 + x1) / 2, R.y0 + R.H * (small ? .82 : .8), small ? 13 : 15);
  };
  /* 진짜 상자: 탄소 사슬 색소 셋 */
  const DC = ['rgba(214,228,240,.75)', '#f0cb2e', '#df3d3f'], DN = [['자외선', '투명'], ['보랏빛', '노란색'], ['초록빛', '빨간색']];
  const vials = (g, w, h, m) => {
    room(g, w, h, m); const {small} = m, R = area(m), gap = small ? 6 : 16, cw = (R.W - gap * 2) / 3, px = small ? 13 : 15; M.DYE.forEach(([c, real], i) => {
      const x = R.x0 + i * (cw + gap), cx = x + cw / 2, D = M.dye(c), y1 = R.y0 + R.H * (small ? .13 : .14); card(g, x, R.y0, cw, R.H);
      /* 사슬: 탄소와 양 끝의 질소 */
      const n = c + 2, z = min((cw - (small ? 24 : 60)) / 8, small ? 14 : 27), P = Array.from({length: n}, (_, k) => [cx + (k - (n - 1) / 2) * z, y1 + (k % 2 ? -1 : 1) * z * .32]); pen.line(g, P, '#7c8894', small ? 2.4 : 5); P.forEach(([a, b], k) => { const q = k === 0 || k === n - 1; pen.ball(g, a, b, small ? (q ? 5 : 4) : q ? 10 : 8, q ? '#3f6fd0' : '#4b5560'); });
      say(g, `탄소 ${c}개`, cx, y1 + (small ? 18 : 36), px, {w: 600, c: C.ink});
      /* 유리병 */
      const vw = small ? 27 : 58, vh = R.H * (small ? .3 : .31), vy = R.y0 + R.H * (small ? .29 : .3), vx = cx - vw / 2; pen.box(g, vx + vw * .12, vy, vw * .76, vh * .16, 2, '#50606f'); pen.box(g, vx, vy + vh * .17, vw, vh * .83, small ? 4 : 9, 'rgba(220,232,243,.8)'); g.save(); g.beginPath(); g.roundRect(vx + 2, vy + vh * .19, vw - 4, vh * .79, small ? 3 : 7); g.clip(); g.fillStyle = DC[i]; g.fillRect(vx, vy + vh * .36, vw, vh); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(vx, vy + vh * .36, vw, small ? 1.5 : 3); g.restore(); pen.box(g, vx + vw * .14, vy + vh * .26, vw * .11, vh * .62, 2, 'rgba(255,255,255,.55)'); g.beginPath(); g.roundRect(vx, vy + vh * .17, vw, vh * .83, small ? 4 : 9); g.strokeStyle = '#9db2c4'; g.lineWidth = small ? 1.4 : 2.4; g.setLineDash([]); g.stroke();
      const yb = R.y0 + R.H * (small ? .66 : .68), bh = small ? 13 : 24, X = band(g, m, x + (small ? 6 : 16), yb, cw - (small ? 12 : 32), bh, 280, 720, {say: 0, ticks: 0}); g.fillStyle = 'rgba(20,24,30,.86)'; const bw = small ? 5 : 12; g.fillRect(X(real) - bw / 2, yb - 2, bw, bh + 4);
      const Y1 = yb + bh + (small ? 13 : 25), Y2 = Y1 + (small ? 17 : 27); pen.text(g, small ? `실제 ${real}` : `실제로 먹는 빛 ${real} nm`, cx, Y1, small ? 13 : 16, {halo: 0, w: 600, c: C.ink}); say(g, small ? `모형 ${round(D.nm)}` : `상자 모형 ${round(D.nm)} nm`, cx, Y2, small ? 13 : 16, {c: MOMT, w: 600}); say(g, small ? DN[i][1] : `${DN[i][0]}을 먹어 ${DN[i][1]}`, cx, Y2 + (small ? 17 : 29), small ? 13 : 15); });
    if (!small) say(g, '검은 줄이 먹힌 빛', R.x0 + cw / 2, R.y0 + R.H * .645, 14);
  };
  /* n 이 커지면 */
  const many = (g, w, h, m) => {
    room(g, w, h, m); const {small, fs} = m, R = area(m), gap = small ? 5 : 12, hh = (R.H - gap * 3) / 4, xa = R.x0 + (small ? 70 : 170), xb = R.x1 - (small ? 14 : 40), W = xb - xa;
    [1, 5, 20, 0].forEach((n, i) => { const y = R.y0 + i * (hh + gap), yb = y + hh - (small ? 5 : 10), k = (hh - (small ? 11 : 22)) / 2.05; card(g, R.x0, y, R.W, hh, n ? '#fff' : '#f8f6f1'); say(g, n ? `n = ${n}` : '구르는 공', R.x0 + (small ? 9 : 20), y + hh / 2, small ? 14 : 17, {al: 'left', w: 600, c: n ? NN : '#6b5a3c'});
      for (const q of [xa, xb]) pen.line(g, [[q, y + 5], [q, yb]], '#93a0ad', small ? 2.4 : 5); const N = n ? max(100, n * 24) : 2, P = Array.from({length: N + 1}, (_, v) => [xa + W * v / N, yb - k * (n ? M.rho(n, 1, v / N) : 1)]); pen.area(g, [[xa, yb], ...P, [xb, yb]], n ? 'rgba(217,100,12,.24)' : 'rgba(120,105,80,.2)'); pen.line(g, P, n ? PROB : '#8a7650', small ? 1.8 : 2.8); if (n) pen.line(g, [[xa, yb - k], [xb, yb - k]], 'rgba(120,105,80,.65)', small ? 1.3 : 2, [5, 4]);
      else { const r = small ? 6 : 12, q = still ? .3 : m.t * .45 % 2, bx = xa + r + 3 + (W - r * 2 - 6) * (q < 1 ? q : 2 - q); pen.ball(g, bx, yb - r, r, '#9aa7b4'); } });
    return fs;
  };
  /* 문제: n = 2 의 두 혹 */
  const lobes = (g, w, h, m, show) => {
    room(g, w, h, m); const {small, fs} = m, R = area(m), xa = R.x0 + R.W * .13, xb = R.x1 - R.W * .13, W = xb - xa, yb = R.y0 + R.H * .6, k = R.H * .4 / 2.1, jw = small ? 11 : 24; card(g, R.x0, R.y0, R.W, R.H); for (const q of [xa - jw, xb]) pen.box(g, q, R.y0 + R.H * .1, jw, yb - R.y0 - R.H * .1, 3, steel(g, q, 0, jw, 0)); pen.box(g, xa - jw, yb, W + jw * 2, small ? 6 : 12, 2, '#5d7085');
    const P = Array.from({length: 161}, (_, i) => [xa + W * i / 160, yb - k * M.rho(2, 1, i / 160)]); pen.area(g, [[xa, yb], ...P, [xb, yb]], 'rgba(217,100,12,.22)'); pen.line(g, P, PROB, small ? 2.6 : 4.4); const c = (xa + xb) / 2; pen.line(g, [[c, R.y0 + R.H * .12], [c, yb]], C.red, small ? 1.8 : 2.8, [5, 4]); pen.chip(g, '0%', c, R.y0 + R.H * .13, fs, {c: C.red, W: w}); for (const q of [.25, .75]) pen.text(g, '50%', xa + W * q, yb - k * .8, small ? 18 : 28, {halo: 0, w: 600, c: PROBT});
    const y = yb + R.H * (small ? .19 : .18), am = R.H * .075; if (show) { inside(g, xa, xb, y, am, 2, swing(m), small); say(g, '하나로 이어진 물결이 양쪽에 함께 있어요', c, R.y1 - (small ? 13 : 28), small ? 13 : 18, {w: 600, c: LAM}); } else { const q = still ? .2 : (m.t * .35) % 1, X = xa + W * (.25 + .5 * q); pen.line(g, [[xa, y + 8], [xb, y + 8]], '#c9d1da', small ? 2 : 3); if (q > .4 && q < .6) pen.text(g, '?', X, y - 4, small ? 22 : 38, {halo: 0, w: 700, c: C.red}); else elec(g, X, y - (small ? 1 : 4), small ? 8 : 14); say(g, '가운데를 지나야 건너갈 텐데요?', c, R.y1 - (small ? 13 : 28), small ? 13 : 18, {w: 600}); }
  };

  const shine = {
    k: '빛내기', nick: '상자 속 전자가 내는 빛', s: {L: .7, J: 0}, b: {L: .7, J: 0}, act: 'L', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      L: {i: 1, at: [0, 0], n: '상자의 너비 L', u: 'nm', d: 2, fmt: v => trim(v, 2), min: .6, max: 1.6, step: .05, x0: .55, c: WID},
      J: {i: 1, at: [0, 1], n: '내려오는 계단', opts: ['2→1', '3→2', '4→3'], c: NN, tag: () => ''},
      D: {at: [1, .5], n: '두 계단의 에너지 차', u: 'eV', d: 2, c: EN, f: dE, e: s => { const j = round(s.J) + 1; return `(${j + 1}² − ${j}²) × ${tint(WID, num(M.energy(1, s.L), 2) + ' eV')}`; }},
      W: {at: [2, .5], n: '내놓는 빛의 파장', u: 'nm', c: '#5f6b78', col: s => ink(dE(s)), f: wl, fmt: nm0, e: s => `1,240 ÷ ${tint(EN, num(dE(s), 2) + ' eV')}, ${kind(dE(s))}`},
    },
    l: [['L', 'D', '넓을수록 작게'], ['J', 'D'], ['D', 'W', '차이가 클수록 짧은 파장']],
    steps: [
      {
        k: '예상', h: '상자를 조금 넓히면<br>빛의 색은 어떻게 될까요?', p: '위 계단의 전자가 아래로 내려오면 줄어든 에너지가 빛으로 나와요. 너비 0.7 nm 상자는 초록빛을 내요. 0.8 nm로 넓히면 어느 쪽으로 바뀔까요?',
        s: {L: .7, J: 0}, show: [], lit: [], fix: 1, ui: {widen: 1}, ask: ['붉은 쪽으로', '푸른 쪽으로', '그대로 초록빛'],
        a: {h: '상자를 넓히면<br>빛이 붉어져요', show: [], ui: {widen: 2}, p: ['맞아요. 0.1 nm만 넓혔는데 초록빛이 빨간빛으로 바뀌었어요.', '푸른빛은 에너지가 큰 빛이에요. 상자를 넓히면 계단이 낮아져서 거꾸로 붉어져요.', '계단의 높이가 달라지면 나오는 빛도 달라져요. 겨우 0.1 nm 차이인데 빨간빛이 됐어요.']},
        go: '왜 붉어질까요?',
      },
      {
        k: '계단 차', h: '두 계단의 차이만큼<br>빛 한 알갱이로 나와요', p: '0.7 nm 상자의 계단은 0.77 eV와 3.07 eV예요. 2번에서 1번으로 내려오면 차이인 2.30 eV가 광자 하나로 나와요. 파장으로는 1,240 ÷ 2.30 = 539 nm, 초록빛이에요.',
        s: {L: .7, J: 0}, fix: 1, ui: {emit: 1},
      },
      {
        k: '모양', h: '계단마다 전자가<br>자주 나오는 곳이 달라요', p: '파동 함수를 제곱하면 찾을 확률이에요. 1번은 가운데에서 가장 자주 나와요. 2번은 가운데에서 0이라 양쪽에서만 나와요. 밖에서 온 빛은 전자를 다른 모양으로 바꿔 놓기도 해요.',
        s: {L: .7, J: 0}, show: [], lit: [], fix: 1, ui: {shape: 1},
      },
      {
        k: '출렁임', h: '모양이 바뀌는 동안<br>전자구름이 출렁여요', p: '2번에서 1번으로 바뀌는 동안에는 두 모양이 섞여 전자구름이 좌우로 출렁여요. 그 박자가 바로 나가는 빛의 진동수예요. 안테나 속에서 흔들리는 전자가 전파를 내는 것과 같아요.',
        s: {L: .7, J: 0}, show: ['D', 'W'], lit: ['D', 'W'], fix: 1, ui: {sway: 1},
      },
      {
        k: '색소', h: '탄소 사슬 색소는<br>진짜로 있는 긴 상자예요', p: '사슬을 따라 전자가 오가니 사슬 길이가 상자의 너비예요. 사슬이 길수록 먹는 빛의 파장이 길어져 용액의 색이 달라져요. 상자 모형의 값은 양 끝 길이를 실제에 맞춰 정한 어림이라 조금 어긋나요.',
        s: {L: .7, J: 0}, show: [], lit: [], fix: 1, ui: {vials: 1},
      },
      {
        k: '큰 n', h: 'n이 커지면<br>구르는 공과 닮아 가요', p: '벽 사이를 고르게 구르는 공은 어디서나 똑같이 자주 발견돼요. n이 커지면 혹이 촘촘해져서 눈에는 공처럼 고르게 보여요. 양자의 규칙이 우리가 아는 세상으로 이어지는 거예요.',
        s: {L: .7, J: 0}, show: [], lit: [], fix: 1, ui: {many: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const E = dE(s); return `${trim(s.L, 2)} nm 상자는<br>${nm0(wl(s))} nm ${kind(E)}을 내요`; }, p: '너비와 내려오는 계단을 바꿔 보세요. 눈에 보이는 빛은 약 380~750 nm예요. 벽을 절대 넘을 수 없다고 본 모형이라 실제 물질에서는 값이 달라요. <b>hf = (n₂² − n₁²)h²/8mL²</b>',
        s: {L: .9, J: 1}, b: {L: .7, J: 0}, ui: {emit: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '3번에서 2번으로 내려오며<br>초록빛을 내게 해 보세요', p: '파장이 약 534 nm인 초록빛을 만들려고 해요. 너비 1 nm 상자에서는 차이가 1.88 eV, 659 nm 빨간빛이에요. 너비를 바꾸고 확인을 누르세요.',
            s: {L: 1, J: 1}, b: {L: 1, J: 1}, show: ['D'], fix: ['J'], ui: {emit: 1, k: 1, goal: '목표 534 nm', ask: 1}, btn: '확인', after: {done: 1, ask: 0},
            ok: ({s}) => abs(s.L - .9) < .02, yes: '맞았어요. 0.9 nm예요', yp: '초록빛 534 nm는 1,240 ÷ 534 = 2.32 eV예요. 차이를 1.88에서 2.32로 1.23배 키우려면 너비를 √1.23 = 1.11로 나누면 돼요. 1 ÷ 1.11 = 0.9 nm예요.',
            no: ({s}) => (s.L > .9 ? `${nm0(wl(s))} nm ${kind(dE(s))}이 나왔어요. 상자를 더 좁혀 보세요.` : `${nm0(wl(s))} nm ${kind(dE(s))}이 나왔어요. 너무 좁혔어요.`),
          },
          {
            h: '1 nm 상자에서 2번 → 1번으로<br>내려오면 무슨 빛일까요?', p: '바닥 에너지는 0.376 eV이고 2번 계단은 그 4배예요. 파장(nm)은 1,240을 에너지(eV)로 나누면 돼요.',
            s: {L: 1, J: 0}, b: {L: 1, J: 0}, show: [], lit: [], fix: 1, ui: {emit: 1, ask: 1}, after: {ask: 0}, ask: ['파란빛', '빨간빛', '눈에 안 보이는 빛'], ok: 2,
            yes: '맞았어요.<br>눈에 안 보이는 적외선이에요', yp: '차이는 (4 − 1) × 0.376 = 1.13 eV이고 파장은 1,240 ÷ 1.13 = 약 1,100 nm예요. 눈에 보이는 빛은 750 nm쯤까지라 적외선이에요.',
            why: ['파란빛은 약 2.7 eV예요. 계단 차이를 계산해 보세요.', '빨간빛은 1.65 eV가 넘어야 해요. (4 − 1) × 0.376은 얼마인가요?', ''],
          },
          {
            h: '가운데에서는 0%인데<br>어떻게 양쪽에 다 있을까요?', p: 'n = 2인 전자는 왼쪽에서 50%, 오른쪽에서 50%로 발견돼요. 그런데 딱 가운데에서는 절대 발견되지 않아요.',
            s: {L: 1, J: 0}, b: {L: 1, J: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {lobes: 1}, after: {lobes: 2}, ask: ['가운데를 아주 빨리 지나서', '양쪽에 함께 퍼진 물결이라서', '전자가 둘로 쪼개져서'], ok: 1,
            yes: '맞았어요.<br>함께 퍼진 물결이라서예요', yp: '공처럼 이쪽에서 저쪽으로 건너간다고 생각해서 생긴 물음이에요. 파동 함수 하나가 처음부터 양쪽에 걸쳐 있어요. 줄의 정상파에서 마디가 멈춰 있어도 양쪽이 함께 떨리는 것과 같아요.',
            why: ['지나간다면 아주 가끔이라도 가운데에서 발견되어야 해요. 확률은 딱 0이에요.', '', '찾을 때는 언제나 전자 하나가 통째로 나와요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k || !m.ui.emit) return []; const {small} = m, R = area(m), bw = R.W * .52, jw = small ? 8 : 16, xa = R.x0 + (small ? 13 : 32), k = (bw * .68 - jw * 2) / 1.6; return [{id: 'L', x: xa + m.s.L * k + jw / 2, y: R.y0 + (small ? 36 : 56) + (R.H - (small ? 48 : 82)) * .5, r: 36}]; },
    pull(m, id, x) { const {small} = m, R = area(m), bw = R.W * .52, jw = small ? 8 : 16, xa = R.x0 + (small ? 13 : 32), k = (bw * .68 - jw * 2) / 1.6; m.set({L: clamp(round((x - xa - jw / 2) / k * 20) / 20, .6, 1.6)}, 'L'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.widen) return widen(g, w, h, m, ui.widen > 1);
      if (ui.shape) return shape(g, w, h, m);
      if (ui.sway) return sway(g, w, h, m);
      if (ui.vials) return vials(g, w, h, m);
      if (ui.many) return many(g, w, h, m);
      if (ui.lobes) return lobes(g, w, h, m, ui.lobes > 1);
      emit(g, w, h, m);
    },
  };
  Flow.add('G4-10', {parts: [keep, shine]});
})();
