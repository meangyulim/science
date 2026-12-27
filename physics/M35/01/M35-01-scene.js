/* M35-01 악기의 정상파: ① 기타 줄(누르는 칸과 줄의 굵기) ② 관악기(관의 길이와 끝).
   마디 · 배의 뜻은 III1-10 에서 배웠다. 여기서는 길이가 파장을, 파장이 소리의 높이를 정하는 길을 본다. 계산은 M35-01-model.js.
   줄과 공기의 흔들림은 크고 느리게 그린다. 「소리 듣기」를 누르면 그 높이의 소리가 난다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M35_01;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt} = Math, TAU = PI * 2;
  const LEN = C.plum, LAM = C.green, RUN = C.blue, TON = C.orange, TONT = C.orangeT, SKIN = '#f0c8a4', HAIR = '#4b3526';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(40,50,90,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, a, b, q, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, x0, h) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 80, 0, x0 + 6, 0);
    s.addColorStop(0, 'rgba(249,251,254,1)'); s.addColorStop(1, 'rgba(249,251,254,0)');
    g.fillStyle = '#f9fbfe'; g.fillRect(0, 0, x0 - 79, h); g.fillStyle = s; g.fillRect(x0 - 80, 0, 86, h);
  };
  const curve = (g, f, a, b, c, wd, dash) => pen.line(g, Array.from({length: 121}, (_, i) => { const x = mix(a, b, i / 120); return [x, f(x)]; }), c, wd, dash);
  const cap = (g, x, y1, y2, r, c, edge) => { pen.line(g, [[x, y1], [x, y2]], edge, r * 2 + 2.4); pen.line(g, [[x, y1], [x, y2]], c, r * 2); };

  /* ── 소리: 단추를 눌러야만 난다 ── */
  let AC = null, osc = null, gain = null, on = false, tone = '', bank = {};
  const HARM = {string: [1, .62, .4, .26, .16, .1], open: [1, .32, .16, .07], shut: [1, 0, .3, 0, .12], fork: [1]};
  const hush = () => { if (AC) gain.gain.setTargetAtTime(0, AC.currentTime, .03); on = false; };
  const sing = (f, v, k) => {
    if (!on || !AC) return;
    if (tone !== k) { tone = k; if (!bank[k]) { const a = new Float32Array([0, ...HARM[k]]); bank[k] = AC.createPeriodicWave(new Float32Array(a.length), a); } osc.setPeriodicWave(bank[k]); }
    osc.frequency.setTargetAtTime(f, AC.currentTime, .008); gain.gain.setTargetAtTime(clamp(v, 0, 1) * .11, AC.currentTime, .012);
  };
  const toggle = () => {
    if (on) return hush();
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!AC) { AC = new A(); osc = AC.createOscillator(); gain = AC.createGain(); gain.gain.value = 0; osc.connect(gain); gain.connect(AC.destination); osc.start(); document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); }); }
    AC.resume(); on = true;
  };
  const ear = m => ({x: m.w - (m.small ? 56 : 84), y: m.h - (m.small ? 17 : 26), w: m.small ? 50 : 66, h: m.small ? 16 : 20, id: 'snd'});
  const earDraw = (g, m) => { const k = ear(m); pen.chip(g, on ? '♪ 소리 끄기' : '♪ 소리 듣기', k.x, k.y, m.small ? 13 : 16, {c: '#fff', bg: on ? '#1f7a86' : m.hot === 'snd' ? '#3a4855' : C.ink}); };

  /* ── 1. 기타 줄 ── */
  const BEAT = 2.6, cm = n => M.len(n) * 100, hz = s => M.freqS(s.n, s.g), LN = s => M.lamS(s.n) * 100, vel = s => M.run(s.g);
  const fade = m => (still ? .8 : exp(-(m.t % BEAT) * .75));
  const WIRE = [['#8a5a22', '#d9a65a', 6.4], ['#8a6a3a', '#ecd09a', 4.6], ['#7d8794', '#f3f6f9', 3]];
  const geo = m => {
    const {A, small} = m, x0 = A.x0, W = m.w - x0, H = m.h - A.y0, xN = x0 + W * (small ? .11 : .12), xB = m.w - W * (small ? .07 : .08), cy = A.y0 + H * (small ? .56 : .55), hn = H * (small ? .17 : .165), D = xB - xN;
    const fx = n => xB - D * M.len(n) / M.LEN, px = n => (n ? (fx(n - 1) + fx(n)) / 2 : xN - (small ? 9 : 20));
    return {x0, W, H, xN, xB, cy, hn, D, fx, px, ys: [cy + hn * .62, cy, cy - hn * .62], k: small ? .52 : 1};
  };
  /* 떨리는 줄: 폭을 흐리게, 지금 모양을 진하게 */
  const hum = (g, a, b, y, am, ph, i, k, loops = 1) => {
    const [c, lt, wd] = WIRE[i], f = q => x => y + am * q * sin(PI * loops * (x - a) / (b - a));
    g.beginPath(); for (let j = 0; j <= 80; j++) { const x = mix(a, b, j / 80); g.lineTo(x, y - am * abs(sin(PI * loops * j / 80))); } for (let j = 80; j >= 0; j--) { const x = mix(a, b, j / 80); g.lineTo(x, y + am * abs(sin(PI * loops * j / 80))); } g.closePath(); g.fillStyle = 'rgba(224,112,28,.2)'; g.fill();
    for (const q of [-1, 1]) curve(g, f(q), a, b, 'rgba(217,100,12,.42)', 1.3);
    curve(g, f(cos(ph)), a, b, c, wd * k + 1.6); curve(g, f(cos(ph)), a, b, lt, wd * k);
  };
  const guitar = (g, w, h, m, o) => {
    const G = geo(m), {small, s} = m, {x0, H, xN, xB, cy, hn, D, fx, k, ys} = G, px = small ? 13 : 16, xh = xN + D * .765, rh = H * .165, x12 = fx(12);
    pen.fade(g, 0, 0, w, h, '#eef1ea', '#faf5ec');
    /* 몸통 */
    g.beginPath(); g.moveTo(x12 - 6 * k, cy); g.bezierCurveTo(x12 - 6 * k, cy - H * .3, x12 + D * .05, cy - H * .5, x12 + D * .17, cy - H * .47); g.bezierCurveTo(x12 + D * .27, cy - H * .44, x12 + D * .26, cy - H * .38, x12 + D * .36, cy - H * .42); g.bezierCurveTo(x12 + D * .47, cy - H * .5, w + 30, cy - H * .56, w + 60, cy - H * .5); g.lineTo(w + 60, h + 40); g.lineTo(x12 + D * .47, h + 30); g.bezierCurveTo(x12 + D * .3, cy + H * .38, x12 + D * .27, cy + H * .44, x12 + D * .17, cy + H * .47); g.bezierCurveTo(x12 + D * .05, cy + H * .5, x12 - 6 * k, cy + H * .3, x12 - 6 * k, cy); g.closePath();
    const bd = g.createLinearGradient(x12, cy - H * .5, w, h); bd.addColorStop(0, '#f1c684'); bd.addColorStop(1, '#dc9c4f'); g.fillStyle = bd; g.fill(); g.strokeStyle = '#8c5426'; g.lineWidth = small ? 3 : 6; g.stroke();
    for (const [r, c] of [[1.24, '#8c5426'], [1.18, '#f3d9a9'], [1.1, '#a4622c'], [1.03, '#f3d9a9'], [1, '#33201a']]) pen.dot(g, xh, cy, rh * r, c);
    /* 머리와 줄감개, 목과 쇠막대 */
    g.beginPath(); g.moveTo(xN + 2, cy - hn); g.lineTo(xN - 26 * k, cy - hn * 1.34); g.lineTo(xN - 210 * k, cy - hn * 1.5); g.lineTo(xN - 210 * k, cy + hn * 1.5); g.lineTo(xN - 26 * k, cy + hn * 1.34); g.lineTo(xN + 2, cy + hn); g.closePath(); g.fillStyle = '#9a6233'; g.fill(); g.strokeStyle = '#6d4120'; g.lineWidth = small ? 1.4 : 2.4; g.stroke();
    [[-58, 1.44, 0], [-88, -1.46, 2]].forEach(([dx, q, i]) => { const X = xN + dx * k, Y = cy + q * hn; pen.box(g, X - 5 * k, Y + (q > 0 ? 0 : -18 * k), 10 * k, 18 * k, 2, '#a9b3bf'); oval(g, X, Y + (q > 0 ? 24 : -24) * k, 14 * k, 9 * k, '#f3ead8'); pen.dot(g, X, ys[i] + (i ? -6 : 6) * k, 7 * k, '#c9d1da'); });
    const xe = xh - rh * .92; pen.box(g, xN, cy - hn, xe - xN, hn * 2, 0, '#3f2b22');
    for (let n = 1; fx(n) < xe - 3; n++) pen.line(g, [[fx(n), cy - hn], [fx(n), cy + hn]], n === s.n ? '#ffe08a' : '#b9bec6', (n === s.n ? 4.4 : 3) * (small ? .6 : 1));
    for (const n of [3, 5, 7, 9, 12, 15]) for (const q of n === 12 ? [-.31, .31] : [.31]) pen.dot(g, G.px(n), cy + q * hn, (small ? 2.6 : 5), '#e9dfca');
    pen.box(g, xN - 5 * k, cy - hn - 2, 10 * k, hn * 2 + 4, 2, '#f6efdf'); pen.box(g, xB - 10 * k, cy - hn * 1.25, 34 * k, hn * 2.5, 5 * k, '#3a2519'); pen.box(g, xB - 3 * k, cy - hn * .95, 6 * k, hn * 1.9, 2, '#f6efdf');
    /* 줄 셋. 고른 줄만 떨린다 */
    const ph = still ? 0 : m.t * TAU * .9 * sqrt(hz(s) / 110) * 1.6, am = (small ? 13 : 26) * fade(m), a = fx(s.n);
    ys.forEach((y, i) => { const [c, lt, wd] = WIRE[i], e = i === s.g ? a : xB, z = xN - [58, 120, 88][i] * k; for (const [col, q] of [[c, 1.6], [lt, 0]]) pen.line(g, [[z, y + [6, 0, -6][i] * k], [xN, y], [e, y]], col, wd * k + q); });
    hum(g, a, xB, ys[s.g], am, ph, s.g, k);
    if (s.n) pen.dot(g, a, ys[s.g], small ? 3.6 : 6.5, LAM); pen.dot(g, xB, ys[s.g], small ? 3.6 : 6.5, LAM);
    /* 튕기는 피크 */
    const u = still ? .5 : m.t % BEAT, py = ys[s.g] + (u < .16 ? mix(-22, 24, u / .16) : 24 + min(1, (u - .16) * 4) * (u > BEAT - .4 ? -46 * (u - BEAT + .4) / .4 : 0) + (u > BEAT - .4 ? -46 * (u - BEAT + .4) / .4 : 0) * .0) * k;
    g.beginPath(); g.moveTo(xh + 4 * k, py + 13 * k); g.quadraticCurveTo(xh - 15 * k, py - 12 * k, xh + 4 * k, py - 15 * k); g.quadraticCurveTo(xh + 23 * k, py - 12 * k, xh + 4 * k, py + 13 * k); g.fillStyle = '#2f8d86'; g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.stroke();
    /* 누르는 손: 가는 줄 쪽에서 온다 */
    const X = G.px(s.n), r = (small ? 6.6 : 13), top = cy - hn, tip = s.n ? ys[s.g] : top - (small ? 6 : 14), up = top - H * .2;
    for (const q of [1.05, 2.1, 3.1]) cap(g, X + q * r * 2.05, up, top - (small ? 2 : 5), r * .94, '#e9bd96', '#c98f66');
    pen.box(g, X - r * 1.1, up - r * 1.6, r * 8.9, r * 2.6, r, '#e9bd96'); cap(g, X, up, tip - r * .3, r, SKIN, '#c98f66'); oval(g, X, tip - r * .55, r * .58, r * .72, '#fbe6d6');
    if (o.k && !s.n) pen.arrow(g, X + r * 8.6, up + r * .6, X + r * 8.6 + (small ? 26 : 50), up + r * .6, LEN, small ? 2.6 : 4.4);
    /* 길이와 음 이름 */
    const yl = cy + hn + (small ? 17 : 36); pen.span(g, a, yl, xB, yl, LEN, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `울리는 길이 ${num(cm(s.n))} cm`, (a + xB) / 2, yl, px, {c: LEN, W: w});
    if (s.n) pen.chip(g, `${s.n}번째 칸`, X, small ? yl + (yl > h - 34 ? 0 : 0) : yl, px, {c: C.ink, W: w}); 
    if (o.name !== 0) pen.chip(g, o.q ? '무슨 음일까요?' : `${M.note(hz(s))} ${num(hz(s))} Hz`, w - (small ? 8 : 20), G.cy - H * (small ? .45 : .41), small ? 14 : 19, {al: 'right', c: TONT, W: w});
  };
  /* 줄 양 끝의 받침 */
  const posts = (g, a, b, y, k) => { pen.box(g, a - 24 * k, y - 34 * k, 24 * k, 68 * k, 4 * k, '#f6efdf'); g.strokeStyle = '#b9a57e'; g.lineWidth = 1.6; g.beginPath(); g.roundRect(a - 24 * k, y - 34 * k, 24 * k, 68 * k, 4 * k); g.stroke(); pen.box(g, b, y - 34 * k, 24 * k, 68 * k, 4 * k, '#3a2519'); };
  const halfw = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, H = h - A.y0, k = small ? .5 : 1, a = x0 + W * (small ? .07 : .08), S = W * (small ? .43 : .42), b = a + S, y = A.y0 + H * .38, am = H * .2, px = small ? 13 : 16, ph = still ? .3 : m.t * 3.4, L = trim(cm(0), 0);
    pen.fade(g, 0, 0, w, h, '#eef1ea', '#faf5ec'); pen.line(g, [[b, y], [a + S * 2, y]], '#cfd6dd', 1.6);
    posts(g, a, b, y, k); hum(g, a, b, y, am, ph, 0, k); curve(g, x => y + am * cos(ph) * sin(PI * (x - a) / S), b, a + S * 2, LAM, small ? 2 : 3.4, [7, 6]);
    for (const x of [a, b]) pen.dot(g, x, y, small ? 4.5 : 8, LAM);
    pen.chip(g, '마디', a + (small ? 10 : 6), y + (small ? 30 : 58), px, {c: LAM, W: w}); pen.chip(g, '마디', b, y + (small ? 30 : 58), px, {c: LAM, W: w}); pen.chip(g, '배', (a + b) / 2, y - am - (small ? 12 : 22), px, {c: TONT, W: w});
    const y1 = A.y0 + H * .74, y2 = A.y0 + H * .91; for (const x of [a, b]) pen.line(g, [[x, y + (small ? 42 : 78)], [x, y2]], '#c4ccd4', 1.2, [4, 4]); pen.line(g, [[a + S * 2, y + 8], [a + S * 2, y2]], '#c4ccd4', 1.2, [4, 4]);
    pen.span(g, a, y1, b, y1, LEN, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `줄 ${L} cm`, (a + b) / 2, y1, px, {c: LEN}); pen.span(g, a, y2, a + S * 2, y2, LAM, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `파장 ${trim(LN(m.s), 0)} cm`, b, y2, px, {c: LAM});
  };
  const pulse = (g, a, b, y, am, u, i, k, wd) => { /* u: 0–1 가는 길, 1–2 오는 길(뒤집혀서) */
    const q = u % 2, p = q < 1 ? q : 2 - q, z = q < 1 ? 1 : -1, c = mix(a, b, p), s0 = wd, edge = clamp(min(c - a, b - c) / s0 * .9, 0, 1), f = x => y - z * am * edge * exp(-(((x - c) / s0) ** 2) * 3) * (x <= a || x >= b ? 0 : 1), [c1, lt, t] = WIRE[i];
    curve(g, f, a, b, c1, t * k + 1.6); curve(g, f, a, b, lt, t * k); return [c, z, y - z * am * edge];
  };
  const trip = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, H = h - A.y0, k = small ? .5 : 1, a = x0 + W * .1, b = w - W * .1, y = A.y0 + H * .5, px = small ? 13 : 16, u = still ? .4 : m.t * .36;
    pen.fade(g, 0, 0, w, h, '#eef1ea', '#faf5ec'); posts(g, a, b, y, k);
    const [c, z] = pulse(g, a, b, y, H * .17, u, 0, k, small ? 26 : 54), go = u % 2 < 1, yu = y - H * .27, yd = y + H * .27;
    const pale = '#c3cfdc'; pen.arrow(g, a, yu, b, yu, go ? RUN : pale, small ? 2.6 : 4.4); pen.chip(g, `가는 길 ${trim(cm(0), 0)} cm`, (a + b) / 2, yu, px, {c: go ? RUN : C.soft, W: w}); pen.arrow(g, b, yd, a, yd, go ? pale : RUN, small ? 2.6 : 4.4); pen.chip(g, `오는 길 ${trim(cm(0), 0)} cm`, (a + b) / 2, yd, px, {c: go ? C.soft : RUN, W: w});
    pen.arrow(g, c, y + z * (small ? 16 : 30), c + z * (small ? 22 : 44), y + z * (small ? 16 : 30), TON, small ? 2.6 : 4.4);
    pen.chip(g, '한 번 다녀오면 한 번 떨려요', (a + b) / 2, A.y0 + H * .93, px, {c: TONT, W: w});
  };
  const race = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 6 : 16), gap = small ? 5 : 12, hh = (H - gap * 2) / 3, k = small ? .52 : 1, px = small ? 13 : 16, T = still ? 1.1 : m.t % 7;
    pen.fade(g, 0, 0, w, h, '#eef1ea', '#faf5ec');
    [0, 1, 2].forEach(i => {
      const y = top + i * (hh + gap), cy = y + hh * .62, a = x0 + (small ? 24 : 44), b = x1 - (small ? 24 : 44), v = M.run(i), u = T * .27 * v / M.run(0), n = floor(u / 2);
      card(g, x0, y, x1 - x0, hh); posts(g, a, b, cy, k * .7); pulse(g, a, b, cy, hh * .24, u, i, k, small ? 20 : 42);
      pen.text(g, M.STR[i].n, a, y + (small ? 12 : 22), px, {al: 'left', halo: 3, w: 600}); pen.text(g, `${num(v)} m/s`, (a + b) / 2, y + (small ? 12 : 22), px, {halo: 3, w: 600, c: RUN}); pen.text(g, `${n}번 왕복`, b, y + (small ? 12 : 22), px, {al: 'right', halo: 3, w: 600, c: TONT});
    });
  };
  const mixq = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 6), H = h - top - (small ? 5 : 14), gap = small ? 4 : 10, hh = (H - gap * 3) / 4.3, k = small ? .42 : .8, px = small ? 13 : 16, t = still ? .2 : m.t, am = [1, .62, .4];
    pen.fade(g, 0, 0, w, h, '#eef1ea', '#faf5ec');
    const a = x0 + (small ? 76 : 150), b = x1 - (small ? 14 : 30);
    [1, 2, 3].forEach((n, i) => { const y = top + i * (hh + gap), cy = y + hh / 2; card(g, x0, y, x1 - x0, hh, 8); posts(g, a, b, cy, k * .62); hum(g, a, b, cy, hh * .4 * am[i], t * 2.2 * n, 0, k * .8, n); pen.text(g, `${num(110 * n)} Hz`, x0 + (small ? 10 : 20), cy - (small ? 0 : 0), px, {al: 'left', halo: 0, w: 600, c: TONT}); });
    const y = top + 3 * (hh + gap), hb = h - (small ? 5 : 14) - y, cy = y + hb / 2; card(g, x0, y, x1 - x0, hb, 8); pen.text(g, small ? '섞인 소리' : '귀에 들리는 소리', x0 + (small ? 10 : 20), cy, px, {al: 'left', halo: 0, w: 600, c: TONT});
    curve(g, x => cy - hb * .24 * [1, 2, 3].reduce((q, n, i) => q + am[i] * sin(TAU * n * ((x - a) / (b - a) * 3 - t * .3)), 0) / 1.5, a, b, TON, small ? 2.6 : 4.4);
  };
  const tune = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0, W = w - x0, H = h - A.y0, k = small ? .52 : 1.05, cy = A.y0 + H * .55, px = small ? 13 : 16, xn = x0 + W * .56, xp = x0 + W * .3, t = still ? 0 : m.t, turn = o.q ? sin(t * 1.3) * .4 : 1 + .06 * sin(t * 2);
    pen.fade(g, 0, 0, w, h, '#eef1ea', '#faf5ec');
    g.beginPath(); g.moveTo(xn, cy - 44 * k); g.lineTo(xn - 60 * k, cy - 70 * k); g.lineTo(xp - 130 * k, cy - 78 * k); g.quadraticCurveTo(xp - 160 * k, cy, xp - 130 * k, cy + 78 * k); g.lineTo(xn - 60 * k, cy + 70 * k); g.lineTo(xn, cy + 44 * k); g.closePath(); g.fillStyle = '#9a6233'; g.fill(); g.strokeStyle = '#6d4120'; g.lineWidth = small ? 1.6 : 3; g.stroke();
    pen.box(g, xn, cy - 44 * k, w - xn + 6, 88 * k, 0, '#3f2b22'); for (let i = 1; i < 6; i++) pen.line(g, [[xn + i * 92 * k * .95 ** i, cy - 44 * k], [xn + i * 92 * k * .95 ** i, cy + 44 * k]], '#b9bec6', small ? 2 : 3.6); pen.box(g, xn - 6 * k, cy - 47 * k, 12 * k, 94 * k, 2, '#f6efdf');
    /* 줄감개: 날개를 돌리면 기둥에 줄이 감긴다 */
    pen.box(g, xp - 6 * k, cy + 18 * k, 12 * k, 92 * k, 3, '#a9b3bf'); const q = abs(cos(turn * 1.6)); oval(g, xp, cy + 124 * k, (12 + 24 * q) * k, 20 * k, '#f3ead8'); g.strokeStyle = '#b9a57e'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(xp, cy + 124 * k, (12 + 24 * q) * k, 20 * k, 0, 0, 7); g.stroke();
    pen.dot(g, xp, cy, 25 * k, '#dfe5ec'); for (const r of [21, 16, 11]) { g.beginPath(); g.arc(xp, cy, r * k, 0, 7); g.strokeStyle = '#b98a44'; g.lineWidth = 4 * k; g.stroke(); } pen.dot(g, xp, cy, 7 * k, '#8b97a2');
    const [c1, lt, wd] = WIRE[0]; for (const [c, z] of [[c1, 1.6], [lt, 0]]) pen.line(g, [[xp, cy - 21 * k], [xn, cy - 6 * k]], c, wd * k + z); const am = (o.q ? 14 : 11) * k * (still ? 1 : fade(m)); const f = x => cy - 6 * k + am * cos(t * (o.q ? 9 : 14)) * sin(PI / 2 * (x - xn) / (w - xn)); curve(g, f, xn, w + 4, c1, wd * k + 1.6); curve(g, f, xn, w + 4, lt, wd * k);
    g.beginPath(); g.arc(xp, cy + 124 * k, 46 * k, .25 * PI, .75 * PI); g.strokeStyle = LEN; g.lineWidth = small ? 3 : 5; g.lineCap = 'round'; g.stroke(); { const e = .75 * PI, X = xp + cos(e) * 46 * k, Y = cy + 124 * k + sin(e) * 46 * k; pen.area(g, [[X - 13 * k, Y - 9 * k], [X + 8 * k, Y - 9 * k], [X + 3 * k, Y + 12 * k]], LEN); }
    pen.chip(g, '줄감개를 조여요', xp, cy - (small ? 58 : 108), px, {c: C.ink, W: w}); if (!o.q) pen.chip(g, '팽팽해서 물결이 빨라요', x0 + W * .74, cy - (small ? 40 : 76), px, {c: RUN, W: w});
  };
  const string = {
    k: '기타 줄', nick: '기타 줄',
    s: {n: 0, g: 0}, b: {n: 0, g: 0}, act: 'n', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      n: {i: 1, at: [0, 0], n: '손가락으로 누르는 칸', u: '칸', min: 0, max: 12, step: 1, c: LEN, tag: () => ''},
      g: {i: 1, at: [0, 1], n: '튕기는 줄', opts: ['굵은', '중간', '가는'], c: '#8a5a22'},
      l: {at: [1, 0], n: '물결의 파장', u: 'cm', d: 0, c: LAM, f: LN, lo: () => 0, hi: () => 140, e: s => `2 × ${tint(LEN, num(cm(s.n)) + ' cm')}`},
      v: {at: [1, 1], n: '물결의 속력', u: 'm/s', d: 0, c: RUN, f: vel, lo: () => 0},
      f: {at: [2, .5], n: '소리의 진동수', u: 'Hz', d: 0, c: TON, t: TONT, f: hz, lo: () => 0, e: s => `${tint(RUN, num(vel(s)) + ' m/s')} ÷ ${tint(LAM, trim(M.lamS(s.n), 2) + ' m')}`},
    },
    l: [['n', 'l', '짧게 누르면 파장도 짧아요'], ['g', 'v', '가벼운 줄이 더 빨라요'], ['l', 'f', '짧을수록 높아져요'], ['v', 'f']],
    enter() { hush(); },
    tick(m) { if (m.ui.snd) sing(hz(m.s), still ? .5 : fade(m), 'string'); },
    knobs(m) { const r = []; if (m.ui.k) { const G = geo(m); r.push({id: 'fin', x: G.px(m.s.n), y: G.cy - G.hn - (m.small ? 14 : 30), r: m.small ? 34 : 46}); } if (m.ui.snd) r.push(ear(m)); return r; },
    pull(m, id, x) { if (id !== 'fin') return; const G = geo(m); let n = 0; for (let i = 1; i <= 12; i++) if (abs(G.px(i) - x) < abs(G.px(n) - x)) n = i; if (n !== m.s.n) m.set({n}, 'n'); },
    drop(m, id) { if (id === 'snd') toggle(); },
    steps: [
      {
        k: '예상', h: '줄 한가운데를 누르고<br>튕기면 어떻게 될까요?', p: '기타의 굵은 줄을 그냥 튕기면 라 소리가 나요. 이번에는 한가운데를 누르고 튕겨요.',
        show: [], fix: 1, ui: {gtr: 1}, ask: ['더 낮은 소리가 난다', '한 옥타브 높은 소리가 난다', '소리가 절반으로 작아진다'],
        a: {h: '줄이 절반이면<br>진동수는 2배예요', s: {n: 12, g: 0}, show: ['f'], p: ['반대로 높아져요. 110 Hz에서 220 Hz로, 다음 라까지 한 옥타브 올라가요.', '맞아요. 110 Hz에서 220 Hz로, 다음 라까지 한 옥타브 올라가요.', '크기가 아니라 높이가 달라져요. 110 Hz에서 220 Hz로, 한 옥타브 올라가요.']},
      },
      {
        k: '반파장', h: '줄에는 반파장이<br>꼭 맞게 들어가요', p: '양 끝은 붙잡혀 있어 마디가 되고 가운데는 배가 돼요. 이 모양이 가장 크게 떨려요. 그래서 파장은 줄 길이의 2배예요.',
        show: ['l'], lit: ['n', 'l'], fix: 1, ui: {half: 1},
      },
      {
        k: '왕복', h: '물결이 한 번 다녀오면<br>줄이 한 번 떨려요', p: '이 줄에서 물결은 1초에 145 m를 달려요. 다녀오는 길 1.32 m로 나누면 1초에 110번이에요. 그림은 아주 느리게 그렸어요.',
        show: ['l', 'v', 'f'], lit: ['l', 'v', 'f'], fix: 1, ui: {trip: 1},
      },
      {
        k: '짧게', h: '3분의 2만 울리면<br>1.5배로 높아져요', p: '7번째 칸을 누르면 44 cm만 떨려요. 물결의 속력은 그대로인데 다녀올 길이 짧아져서 1초에 165번 떨려요.',
        s: {n: 7, g: 0}, show: ['l', 'v', 'f'], lit: ['n', 'l', 'f'], fix: 1, ui: {gtr: 1},
      },
      {
        k: '줄마다', h: '가벼운 줄에서는<br>물결이 3배 빨라요', p: '가는 줄은 가벼워서 물결이 빨리 달려요. 굵은 줄이 한 번 다녀올 동안 세 번 다녀오니 진동수도 3배예요.',
        s: {n: 0, g: 2}, act: 'g', show: ['l', 'v', 'f'], lit: ['g', 'v', 'f'], fix: 1, ui: {race: 1},
      },
      {
        k: '음색', h: '줄은 여러 모양으로<br>한꺼번에 떨려요', p: '반파장이 둘, 셋 들어간 떨림도 함께 섞여요. 가장 낮은 110 Hz가 음의 높이를 정하고, 섞인 정도가 악기마다 다른 음색을 만들어요.',
        show: ['l', 'v', 'f'], lit: ['f'], fix: 1, ui: {mix: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${M.STR[s.g].n}${s.n ? ` ${s.n}번째 칸은` : '을 그냥 튕기면'}<br>${M.note(hz(s))} 소리예요`, p: '손가락을 끌어 칸을 바꾸고 줄도 골라 보세요. 한 칸을 옮길 때마다 약 6%씩 높아져요.',
        s: {n: 3, g: 0}, ui: {gtr: 1, k: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '줄의 4분의 3만 울리면<br>몇 Hz가 될까요?', p: '그냥 튕기면 110 Hz인 줄이에요. 5번째 칸을 누르면 길이가 약 4분의 3이 돼요.',
            s: {n: 5, g: 0}, show: ['v'], fix: 1, ui: {gtr: 1, q: 1}, after: {q: 0}, ask: ['83 Hz', '147 Hz', '165 Hz'], ok: 1,
            yes: '맞았어요. 147 Hz예요', yp: '길이가 ¾배가 되면 진동수는 4/3배예요. 110에 4/3을 곱하면 147, 레 소리예요.',
            why: ['짧아진 줄에서는 물결이 더 자주 다녀와요.', '', '165 Hz는 길이가 3분의 2일 때예요.'],
          },
          {
            h: '중간 줄로<br>도 소리를 내 보세요', p: '중간 줄은 그냥 튕기면 196 Hz, 솔이에요. 그 위의 도는 262 Hz예요. 손가락을 끌어 보세요.',
            s: {n: 0, g: 1}, b: {n: 0, g: 1}, show: ['l', 'v'], fix: ['g'], ui: {gtr: 1, k: 1, q: 1}, after: {q: 0, k: 0}, btn: '튕겨 보기',
            ok: m => m.s.n === 5, yes: '맞았어요. 도 소리예요', yp: '262는 196의 약 4/3배예요. 그래서 길이를 약 4분의 3으로 줄인 5번째 칸이에요.',
            no: ({s}) => `${M.note(hz(s))}, ${num(hz(s))} Hz예요. ${hz(s) < 262 ? '더 짧게' : '더 길게'} 울려 보세요.`,
          },
          {
            h: '줄감개를 조이면<br>소리가 어떻게 될까요?', p: '줄의 길이는 그대로 두고 더 팽팽하게 당겨요.',
            s: {n: 0, g: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {tune: 1, q: 1}, after: {q: 0}, ask: ['낮아진다', '높아진다', '그대로다'], ok: 1,
            yes: '맞았어요. 높아져요', yp: '팽팽한 줄에서는 물결이 더 빨리 달려요. 파장은 그대로이니 진동수가 커져요. 연주하기 전에 이렇게 음을 맞춰요.',
            why: ['팽팽하면 줄이 제자리로 더 빨리 돌아와요.', '', '파장은 그대로지만 물결의 속력이 달라져요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui, A} = m; if (ui.half) halfw(g, w, h, m); else if (ui.trip) trip(g, w, h, m); else if (ui.race) race(g, w, h, m); else if (ui.mix) mixq(g, w, h, m); else if (ui.tune) tune(g, w, h, m, ui); else guitar(g, w, h, m, ui); veil(g, A.x0, h); if (ui.snd) earDraw(g, m); },
  };

  /* ── 2. 관악기 ── */
  const AIR = '#4f7fb8', ph = s => M.freqP(s.L / 100, s.e), pl = s => M.lamP(s.L, s.e);
  const sky = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e4f0f3', '#f8f8f4');
  /* 누운 관과 그 속의 공기. 왼쪽 끝이 막히거나 열린다. t 는 떨림의 위상 */
  const tube = (g, a, y, L, R, shut, t, small, o = {}) => {
    const gapx = small ? 8 : 15, n = max(4, round(L / gapx)), rows = o.rows || 5, am = min(L * .085, small ? 11 : 24);
    pen.box(g, a, y - R, L, R * 2, 0, 'rgba(255,255,255,.86)');
    for (let i = 0; i <= n; i++) { const u = i / n, x = a + u * L + am * M.sway(u, shut) * cos(t); for (let j = 0; j < rows; j++) { const v = (j + .5) / rows, big = j === (rows - 1) / 2 && (i === 0 || i === n || (!shut && i === round(n / 2))); pen.dot(g, x + (big ? 0 : ((i * 7 + j * 5) % 5 - 2) * gapx * .09), y - R + v * R * 2, big ? (small ? 3.6 : 6.4) : small ? 1.7 : 3, big ? TON : AIR); } }
    for (const q of [-1, 1]) { pen.line(g, [[a, y + q * R], [a + L, y + q * R]], '#7c95a8', small ? 3.4 : 6); pen.line(g, [[a, y + q * R - 1], [a + L, y + q * R - 1]], '#c5d5e0', small ? 1 : 2); }
    if (shut) pen.box(g, a - (small ? 7 : 13), y - R - (small ? 3 : 5), small ? 8 : 15, R * 2 + (small ? 6 : 10), 3, '#4d6172');
    return am;
  };
  const width = (g, a, y, L, am, shut, small) => { /* 흔들리는 폭 */
    g.beginPath(); for (let i = 0; i <= 60; i++) g.lineTo(a + L * i / 60, y - am * abs(M.sway(i / 60, shut))); for (let i = 60; i >= 0; i--) g.lineTo(a + L * i / 60, y + am * abs(M.sway(i / 60, shut))); g.closePath(); g.fillStyle = 'rgba(224,112,28,.2)'; g.fill(); g.strokeStyle = 'rgba(217,100,12,.7)'; g.lineWidth = small ? 1.4 : 2.2; g.stroke();
  };
  const PL = 70, pg = m => { const {A, small} = m, W = m.w - A.x0, H = m.h - A.y0, a = A.x0 + W * (small ? .07 : .07); return {a, H, U: W * (small ? .84 : .86) / PL, y: A.y0 + H * (small ? .36 : .37), R: H * .14}; };
  const pipe = (g, w, h, m, o) => {
    const {A, small, s} = m, {a, H, U, y, R} = pg(m), L = s.L * U, px = small ? 13 : 16, t = still ? .4 : m.t * 3.2 * sqrt(ph(s) / 340), yw = A.y0 + H * .69, yl = A.y0 + H * (small ? .9 : .9);
    sky(g, w, h); tube(g, a, y, L, R, s.e, t, small); width(g, a, yw, L, H * .085, s.e, small); pen.line(g, [[a, yw], [a + L, yw]], '#c4ccd4', 1.2);
    if (o.k) pen.knob(g, a + L, y, LEN, 'x', m.hot === 'end' || m.hold === 'end', small ? 11 : 14);
    if (a + L + (small ? 82 : 116) < w) pen.text(g, '흔들리는 폭', a + L + (small ? 6 : 14), yw, px, {al: 'left', c: TONT, w: 600});
    const tag = (x, on) => pen.chip(g, on ? '배' : '마디', x, y + R + (small ? 14 : 26), px, {c: on ? TONT : LAM, W: w}); tag(a, !s.e); tag(a + L, 1); if (!s.e && L > (small ? 110 : 170)) tag(a + L / 2, 0);
    pen.span(g, a, yl, a + L, yl, LEN, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `관 ${num(s.L)} cm`, max(a + L / 2, a + (small ? 36 : 50)), yl, px, {c: LEN, W: w});
    if (o.free) pen.chip(g, `${num(ph(s))} Hz, ${M.note(ph(s))} 근처`, w - (small ? 8 : 20), A.y0 + H * (small ? .08 : .1), small ? 14 : 19, {al: 'right', c: TONT, W: w});
  };
  /* 관 하나에 파장이 얼마나 들었나: 파장을 끝까지 펴 본다 */
  const unfold = (g, w, h, m) => {
    const {A, small, s} = m, W = w - A.x0, H = h - A.y0, a = A.x0 + W * .07, U = W * .86 / 100, L = s.L * U, lam = pl(s) * U, y = A.y0 + H * .24, R = H * .115, yw = A.y0 + H * .58, am = H * .13, px = small ? 13 : 16, t = still ? .4 : m.t * 3;
    sky(g, w, h); tube(g, a, y, L, R, s.e, t, small);
    const f = x => yw - am * M.sway((x - a) / L, s.e), y1 = A.y0 + H * .8, y2 = A.y0 + H * .93;
    for (let i = 0; i <= round(lam / L); i++) pen.line(g, [[a + i * L, i > 1 ? yw - am : y + R + 6], [a + i * L, i > 1 ? y2 : y2]], '#b8c4cf', 1.3, [4, 4]);
    pen.line(g, [[a, yw], [a + lam, yw]], '#c4ccd4', 1.4); pen.area(g, [[a, yw], ...Array.from({length: 41}, (_, i) => [a + L * i / 40, f(a + L * i / 40)]), [a + L, yw]], 'rgba(224,112,28,.18)');
    curve(g, f, a, a + L, TON, small ? 3.2 : 5.6); curve(g, f, a + L, a + lam, LAM, small ? 2 : 3.4, [7, 6]);
    pen.span(g, a, y1, a + L, y1, LEN, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `관 ${num(s.L)} cm`, a + L + (small ? 5 : 12), y1, px, {al: 'left', c: LEN, W: w}); pen.span(g, a, y2, a + lam, y2, LAM, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `파장 ${num(pl(s))} cm`, a + lam / 2, y2, px, {c: LAM});
    pen.text(g, s.e ? '¼' : '½', a + L / 2, yw - (small ? 1 : 2) - am * (s.e ? .25 : 1.35), small ? 17 : 28, {c: TONT, w: 600}); pen.text(g, s.e ? '한쪽이 막힌 관' : '양쪽이 열린 관', a + L + (small ? 19 : 44), y, small ? 13 : 17, {al: 'left', w: 600, c: C.ink});
  };
  const two = (g, w, h, m) => {
    const {A, small, s} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 6 : 16), gap = small ? 6 : 14, hh = (H - gap) / 2, px = small ? 13 : 16, T = still ? .2 : m.t * .55;
    sky(g, w, h);
    [0, 1].forEach(e => { const y = top + e * (hh + gap), cy = y + hh * .6, a = x0 + (small ? 18 : 36), L = (x1 - x0) * .3, f = M.freqP(s.L / 100, e), q = f / 340, l = L * (e ? 1.6 : .8), b = x1 - (small ? 8 : 18), R = hh * .2; card(g, x0, y, x1 - x0, hh); tube(g, a, cy, L, R, e, TAU * T * q, small, {rows: 3});
      curve(g, x => cy - hh * .17 * sin(TAU * ((x - a - L) / l - T * q)) * min(1, (x - a - L) / (small ? 12 : 26)), a + L + (small ? 5 : 12), b, TON, small ? 2.6 : 4.4);
      pen.text(g, e ? '한쪽을 막으면' : '양쪽이 열리면', a, y + (small ? 13 : 25), px, {al: 'left', halo: 0, w: 600}); pen.text(g, `${num(f)} Hz`, b, y + (small ? 13 : 25), small ? 14 : 19, {al: 'right', halo: 0, w: 600, c: TONT}); });
  };
  /* 시험관을 부는 사람 */
  const blow = (g, x, y, k, t) => { oval(g, x - 6 * k, y - 8 * k, 46 * k, 50 * k, HAIR); oval(g, x + 4 * k, y, 40 * k, 45 * k, SKIN); g.beginPath(); g.ellipse(x - 2 * k, y - 22 * k, 44 * k, 28 * k, -.18, PI, 0); g.fillStyle = HAIR; g.fill(); oval(g, x - 18 * k, y + 4 * k, 7 * k, 10 * k, '#e2ad86'); pen.dot(g, x + 24 * k, y - 4 * k, 3.6 * k, '#2b2018'); oval(g, x + 42 * k, y + 10 * k, 7 * k, 6 * k, SKIN); oval(g, x + 45 * k, y + 23 * k, 6 * k, 5 * k, '#c2604c'); oval(g, x + 20 * k, y + 20 * k, 9 * k, 6 * k, 'rgba(224,120,90,.35)'); pen.box(g, x - 22 * k, y + 38 * k, 32 * k, 40 * k, 8 * k, '#e2b38c'); g.beginPath(); g.moveTo(x - 78 * k, y + 300 * k); g.quadraticCurveTo(x - 78 * k, y + 68 * k, x - 16 * k, y + 64 * k); g.quadraticCurveTo(x + 46 * k, y + 68 * k, x + 46 * k, y + 300 * k); g.closePath(); g.fillStyle = '#5a9f78'; g.fill(); for (const q of [-5, 0, 5]) { const u = still ? .5 : (t * 1.6 + q * .13 + 1) % 1; pen.line(g, [[x + (54 + u * 12) * k, y + (22 + q) * k], [x + (74 + u * 14) * k, y + (23 + q * 1.2) * k]], '#7fb2d6', 3 * k); } };
  const tubes = (g, w, h, m, o) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, k = small ? .5 : .98, yb = h - (small ? 12 : 26), U = H * (small ? .62 : .6) / 20, yt = yb - (small ? 10 : 18) - 20 * U, px = small ? 13 : 16, t = still ? .3 : m.t, R = small ? 13 : 24, X = [A.x0 + W * .52, A.x0 + W * .8], now = o.wet ? 1 : 0;
    sky(g, w, h); pen.box(g, 0, yb, w, h - yb, 0, '#d9c4a2');
    pen.box(g, X[0] - 76 * k, yb - 14 * k, X[1] - X[0] + 152 * k, 14 * k, 4 * k, '#b98550'); pen.box(g, X[0] - 76 * k, yb - 20 * U * .55, X[1] - X[0] + 152 * k, 12 * k, 4 * k, '#c99a62');
    X.forEach((x, i) => { const wl = i ? yb - (small ? 10 : 18) - 10 * U : null, b = yb - (small ? 10 : 18); g.save(); g.beginPath(); g.moveTo(x - R, yt); g.lineTo(x - R, b - R); g.arc(x, b - R, R, PI, 0, true); g.lineTo(x + R, yt); g.closePath(); g.fillStyle = 'rgba(255,255,255,.72)'; g.fill(); g.clip(); if (wl) { pen.box(g, x - R, wl, R * 2, b - wl, 0, '#7db9e2'); pen.box(g, x - R, wl, R * 2, small ? 2 : 4, 0, '#b9dcf3'); }
      const bot = wl || b, n = round((bot - yt) / (small ? 9 : 16)); for (let j = 0; j <= n; j++) { const u = 1 - j / n, y = yt + (bot - yt) * j / n + (i === now ? (small ? 4 : 8) * sin(PI / 2 * u) * sin(t * (i ? 11 : 6)) : 0); for (const q of [-.55, 0, .55]) pen.dot(g, x + q * R, y, small ? 1.6 : 2.8, AIR); } g.restore();
      g.beginPath(); g.moveTo(x - R, yt); g.lineTo(x - R, b - R); g.arc(x, b - R, R, PI, 0, true); g.lineTo(x + R, yt); g.strokeStyle = '#7c95a8'; g.lineWidth = small ? 2.4 : 4; g.stroke(); oval(g, x, yt, R + (small ? 2 : 4), small ? 2.4 : 4.4, 'rgba(124,149,168,.75)');
      const sd = !i && now ? -1 : 1, sx = x + sd * (R + (small ? 9 : 18)); pen.span(g, sx, yt, sx, bot, LEN, small ? 2.4 : 4, small ? 4 : 7); pen.chip(g, `${i ? 10 : 20} cm`, sx + sd * (small ? 4 : 10), (yt + bot) / 2, px, {al: sd > 0 ? 'left' : 'right', c: LEN, W: w});
      if (i === now) for (let j = 0; j < 3; j++) { const u = (j / 3 + t * .5) % 1; g.beginPath(); g.arc(x, yt - (small ? 4 : 8), (small ? 9 : 18) + u * (small ? 26 : 48), -PI * .82, -PI * .18); g.strokeStyle = `rgba(224,112,28,${(1 - u).toFixed(2)})`; g.lineWidth = small ? 2 : 3.6; g.stroke(); } });
    blow(g, X[now] - R - 74 * k, yt - 24 * k, k, t); pen.text(g, '물', X[1], yb - (small ? 10 : 18) - 5 * U, px, {c: '#1d5c8a', w: 600, halo: 0});
  };
  const flute = (g, a, b, y, R, k, open, shade) => { /* 은빛 플루트. open: 열린 구멍의 자리(0–1), 1 이면 모두 막음 */
    const s = g.createLinearGradient(0, y - R, 0, y + R); s.addColorStop(0, '#f4f7fa'); s.addColorStop(.5, '#cfd8e1'); s.addColorStop(1, '#93a2b2'); pen.box(g, a, y - R, b - a, R * 2, R * .5, s); g.strokeStyle = '#73828f'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(a, y - R, b - a, R * 2, R * .5); g.stroke();
    const X = u => mix(a, b, u), m0 = .12; if (shade) pen.box(g, X(m0), y - R * .52, X(open) - X(m0), R * 1.04, R * .3, 'rgba(79,127,184,.62)');
    oval(g, X(m0), y - R * .9, 26 * k, 8 * k, '#8fa0b0'); oval(g, X(m0), y - R * .95, 10 * k, 3.6 * k, '#2b3640');
    for (let i = 0; i < 9; i++) { const u = .36 + i * .066, up = u >= open - .01; pen.box(g, X(u) - 15 * k, y - R - (up ? 15 : 7) * k, 30 * k, 7 * k, 3 * k, '#a9b7c5'); if (up) oval(g, X(u), y - R + 1, 9 * k, 3 * k, '#2b3640'); }
    for (const u of [.24, .87]) pen.box(g, X(u) - 6 * k, y - R - 2 * k, 12 * k, R * 2 + 4 * k, 2, '#b6c2ce');
  };
  const instr = (g, w, h, m) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 6 : 16), gap = small ? 6 : 14, h1 = H * .4, h2 = H - gap - h1, k = small ? .5 : 1, px = small ? 13 : 16, t = still ? 0 : m.t, op = still ? 1 : [1, .756, .558][floor(t / 2.6) % 3];
    sky(g, w, h); card(g, x0, top, x1 - x0, h1); card(g, x0, top + h1 + gap, x1 - x0, h2);
    pen.text(g, '플루트', x0 + (small ? 12 : 24), top + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600}); pen.text(g, op < 1 ? '구멍을 열면 공기 기둥이 짧아요' : '모두 막으면 공기 기둥이 길어요', x1 - (small ? 12 : 24), top + (small ? 14 : 26), px, {al: 'right', halo: 0, w: 600, c: '#2f5f97'});
    flute(g, x0 + (small ? 14 : 34), x1 - (small ? 14 : 34), top + h1 * .7, h1 * .13, k, op, 1);
    const y2 = top + h1 + gap, N = 8, bw = min((x1 - x0) * .062, small ? 20 : 42), X0 = x0 + (x1 - x0) * (small ? .44 : .46), yt = y2 + h2 * .2, on1 = floor(t / 1.3) % N; pen.text(g, '팬파이프', x0 + (small ? 12 : 24), y2 + (small ? 14 : 26), px, {al: 'left', halo: 0, w: 600});
    pen.text(g, '길이가 다른 관을', x0 + (small ? 12 : 24), y2 + h2 * .5, px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, '골라 불어요', x0 + (small ? 12 : 24), y2 + h2 * .5 + (small ? 17 : 24), px, {al: 'left', halo: 0, c: C.soft});
    for (let i = 0; i < N; i++) { const L = h2 * .7 / 2 ** (i / 7), x = X0 + i * bw * 1.06, s = g.createLinearGradient(x, 0, x + bw, 0); s.addColorStop(0, '#c99a5a'); s.addColorStop(.4, '#efcf94'); s.addColorStop(1, '#b07c3e'); pen.box(g, x, yt, bw, L, bw * .18, s); pen.box(g, x + bw * .14, yt - 1, bw * .72, bw * .22, bw * .1, '#4a2f1a'); pen.line(g, [[x + 2, yt + L * .55], [x + bw - 2, yt + L * .55]], '#a06f36', 1.4); if (i === on1) { for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(x + bw / 2, yt - 2, bw * (.55 + j * .38), -PI * .85, -PI * .15); g.strokeStyle = TON; g.lineWidth = small ? 1.8 : 3; g.stroke(); } } }
    pen.box(g, X0 - 6 * k, yt + h2 * .2, bw * 1.06 * N + 10 * k, h2 * .085, 3, '#b4574a');
  };
  /* 기주 공명 장치: 물통을 내리면 관 속의 물도 내려간다 */
  const FORK = 500, rg = m => { const {A, small} = m, W = m.w - A.x0, H = m.h - A.y0, U = H * (small ? .67 : .69) / 75; return {x: A.x0 + W * (small ? .42 : .42), yt: A.y0 + H * .23, U, R: small ? 13 : 25, H, W}; };
  const reson = (g, w, h, m, o) => {
    const {A, small, s} = m, {x, yt, U, R, H, W} = rg(m), k = small ? .5 : 1, px = small ? 13 : 16, yb = yt + 75 * U, yl = yt + s.L * U, t = still ? .3 : m.t, v = M.ring(s.L / 100, FORK), bx = A.x0 + W * (small ? .76 : .74), rw = small ? 26 : 50;
    sky(g, w, h); pen.box(g, 0, h - (small ? 8 : 18), w, 40, 0, '#d9c4a2');
    /* 받침대와 물통, 이어 주는 호스 */
    pen.box(g, bx + rw + 12 * k, yt - 20 * k, 9 * k, h - yt + 20 * k - (small ? 8 : 18), 3, '#a9b3bf'); pen.box(g, bx + rw * .6, yl + 40 * k, rw * .4 + 20 * k, 7 * k, 3, '#8b97a2');
    g.beginPath(); g.moveTo(x, yb); g.bezierCurveTo(x, yb + 34 * k, bx - 60 * k, h - 4 * k, bx - 20 * k, yb + 6 * k); g.bezierCurveTo(bx, yb - 30 * k, bx, yl + 130 * k, bx, yl + 66 * k); g.strokeStyle = '#c98b6b'; g.lineWidth = 11 * k; g.lineCap = 'round'; g.stroke(); g.strokeStyle = '#7db9e2'; g.lineWidth = 6 * k; g.stroke();
    pen.box(g, bx - rw, yl - 34 * k, rw * 2, 100 * k, 9 * k, 'rgba(255,255,255,.85)'); pen.box(g, bx - rw + 3, yl, rw * 2 - 6, 63 * k, 7 * k, '#7db9e2'); g.strokeStyle = '#7c95a8'; g.lineWidth = small ? 2 : 3.6; g.beginPath(); g.roundRect(bx - rw, yl - 34 * k, rw * 2, 100 * k, 9 * k); g.stroke(); pen.text(g, '물통', bx, yl + 32 * k, px, {halo: 0, w: 600, c: '#1d5c8a'});
    /* 관 */
    pen.box(g, x - R, yt, R * 2, 75 * U, 0, 'rgba(255,255,255,.8)'); pen.box(g, x - R, yl, R * 2, yb - yl, 0, '#7db9e2'); pen.box(g, x - R, yl, R * 2, small ? 2 : 4, 0, '#d3ebfa');
    const q = 2 * PI * FORK / (M.V * 100), c0 = abs(cos(q * s.L)) < .001 ? .001 : 1, f = Y => R * .86 * sqrt(v) * abs(sin(q * (s.L - (Y - yt) / U))) * c0; g.beginPath(); for (let i = 0; i <= 50; i++) { const Y = mix(yt, yl, i / 50); g.lineTo(x - f(Y), Y); } for (let i = 50; i >= 0; i--) { const Y = mix(yt, yl, i / 50); g.lineTo(x + f(Y), Y); } g.closePath(); g.fillStyle = `rgba(224,112,28,${(.12 + .3 * v).toFixed(2)})`; g.fill();
    for (const z of [-1, 1]) pen.line(g, [[x + z * R, yt], [x + z * R, yb]], '#7c95a8', small ? 2.4 : 4.4);
    /* 자 */
    const rx = x - R - (small ? 9 : 18); pen.line(g, [[rx, yt], [rx, yb]], '#9aa7b4', 1.4); for (let c = 0; c <= 70; c += 5) { pen.line(g, [[rx - (c % 10 ? 4 : 8) * (small ? .7 : 1), yt + c * U], [rx, yt + c * U]], '#7c8a98', 1.4); if (c % (small ? 20 : 10) === 0) pen.text(g, `${c}`, rx - (small ? 9 : 14), yt + c * U, small ? 12 : 14, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[rx - (small ? 28 : 52), yl], [x - R, yl]], LEN, small ? 1.6 : 2.6, [5, 4]); pen.chip(g, `${num(s.L)} cm`, rx - (small ? 30 : 56), yl, px, {al: 'right', c: LEN, W: w});
    /* 소리굽쇠와 울림 */
    const fy = yt - (small ? 9 : 18), z = sin(t * 40) * (small ? .7 : 1.5); for (const j of [-1, 1]) pen.line(g, [[x + (small ? 26 : 50), fy + j * 7 * k], [x - R * .9, fy + j * (7 * k + z)]], '#6d7b8a', small ? 3 : 6); g.beginPath(); g.arc(x + (small ? 26 : 50), fy, 7 * k, -PI / 2, PI / 2); g.strokeStyle = '#6d7b8a'; g.lineWidth = small ? 3 : 6; g.stroke(); pen.line(g, [[x + (small ? 26 : 50) + 7 * k, fy], [x + (small ? 26 : 50) + 52 * k, fy]], '#6d7b8a', small ? 3.4 : 7);
    pen.chip(g, `소리굽쇠 ${FORK} Hz`, x + (small ? 58 : 118), fy - (small ? 0 : 0), px, {al: 'left', c: C.ink, W: w});
    for (let j = 0; j < 4; j++) { const u = (j / 4 + t * .5) % 1, r = (small ? 12 : 24) + u * (small ? 34 : 62) * (.35 + .65 * v); g.beginPath(); g.arc(x, fy, r, PI * .8, PI * 1.45); g.strokeStyle = `rgba(224,112,28,${((.2 + .8 * v) * (1 - u)).toFixed(3)})`; g.lineWidth = (small ? 1 : 1.6) + v * (small ? 3 : 6); g.stroke(); }
    pen.chip(g, v > .9 ? '크게 울려요' : v > .3 ? '조금 울려요' : '거의 안 울려요', x - (small ? 60 : 124), fy - (small ? 4 : 10), px, {al: 'right', c: TONT, W: w}); if (o.k) pen.knob(g, x, yl, LEN, 'y', m.hot === 'lev' || m.hold === 'lev', small ? 11 : 14);
  };
  const snow = (g, w, h, m, o) => {
    const {A, small} = m, W = w - A.x0, H = h - A.y0, k = small ? .56 : 1.12, x = A.x0 + W * .46, y = A.y0 + H * .4, t = still ? 0 : m.t, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#c9d9ea', '#eef4f9'); g.beginPath(); g.moveTo(0, h * .82); g.quadraticCurveTo(w * .4, h * .7, w * .7, h * .8); g.quadraticCurveTo(w * .88, h * .85, w, h * .78); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fillStyle = '#fbfdff'; g.fill();
    for (const [u, q] of [[.1, .8], [.2, 1.1], [.84, 1], [.95, .75]]) { const X = A.x0 + W * u, Y = h * .82, z = q * k; pen.box(g, X - 5 * z, Y - 14 * z, 10 * z, 22 * z, 2, '#8a6242'); for (const j of [0, 1, 2]) { pen.area(g, [[X - (44 - j * 9) * z, Y - (12 + j * 30) * z], [X, Y - (64 + j * 30) * z], [X + (44 - j * 9) * z, Y - (12 + j * 30) * z]], '#5b8f77'); pen.area(g, [[X - (20 - j * 4) * z, Y - (41 + j * 30) * z], [X, Y - (64 + j * 30) * z], [X + (20 - j * 4) * z, Y - (41 + j * 30) * z]], '#fbfdff'); } }
    g.beginPath(); g.moveTo(x - 70 * k, h + 6); g.quadraticCurveTo(x - 72 * k, y + 64 * k, x - 20 * k, y + 56 * k); g.lineTo(x + 20 * k, y + 56 * k); g.quadraticCurveTo(x + 72 * k, y + 64 * k, x + 70 * k, h + 6); g.closePath(); g.fillStyle = '#b4574a'; g.fill();
    oval(g, x, y, 40 * k, 46 * k, SKIN); g.beginPath(); g.ellipse(x, y - 14 * k, 44 * k, 40 * k, 0, PI, 0); g.fillStyle = '#4f7fb8'; g.fill(); pen.box(g, x - 47 * k, y - 22 * k, 94 * k, 15 * k, 7 * k, '#dfe9f3'); pen.dot(g, x, y - 58 * k, 11 * k, '#dfe9f3'); for (const q of [-1, 1]) { pen.dot(g, x + q * 14 * k, y + 4 * k, 3.6 * k, '#2b2018'); oval(g, x + q * 24 * k, y + 16 * k, 8 * k, 5 * k, 'rgba(224,110,90,.45)'); } pen.box(g, x - 40 * k, y + 44 * k, 80 * k, 20 * k, 9 * k, '#e7a14f');
    flute(g, x - 26 * k, x + 236 * k, y + 32 * k, 8 * k, k * .62, 1, 0); for (const [a, b, c] of [[50, 118, 158], [-44, 34, 82]]) for (const [col, wd] of [['#8f3f35', 31], ['#c4655a', 26]]) { pen.line(g, [[x + a * k, y + 96 * k], [x + b * k, y + 146 * k], [x + c * k, y + 56 * k]], col, wd * k); if (wd === 26) { pen.dot(g, x + c * k, y + 42 * k, 14 * k, '#c9d8e6'); pen.dot(g, x + c * k, y + 42 * k, 11 * k, '#dfe9f3'); } }
    for (let i = 0; i < 26; i++) { const X = A.x0 - 20 + ((i * 97) % 100) / 100 * (W + 20) + sin(t + i) * 8, Y = ((i * 53) % 100) / 100 * h; pen.dot(g, X, (Y + t * (16 + i % 5 * 5)) % h, small ? 1.8 : 3.4, '#fff'); }
    const tx = A.x0 + W * (small ? .88 : .9), ty = A.y0 + H * .12; pen.box(g, tx - 8 * k, ty, 16 * k, 92 * k, 8 * k, '#fff'); pen.box(g, tx - 3 * k, ty + 52 * k, 6 * k, 44 * k, 3 * k, '#c23a2b'); pen.dot(g, tx, ty + 100 * k, 13 * k, '#c23a2b'); g.strokeStyle = '#8b97a2'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(tx - 8 * k, ty, 16 * k, 92 * k, 8 * k); g.stroke(); pen.chip(g, '0 ℃', tx - (small ? 28 : 54), ty + 50 * k, px, {c: RUN, W: w});
    if (!o.q) pen.chip(g, small ? '소리가 느려져요' : '차가운 공기에서는 소리가 느려요', A.x0 + W * (small ? .3 : .24), A.y0 + H * .12, px, {c: RUN, W: w});
  };
  const clar = (g, w, h, m, o) => {
    const {A, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 8), H = h - top - (small ? 6 : 16), gap = small ? 6 : 14, hh = (H - gap) / 2, k = small ? .5 : 1, px = small ? 13 : 16, a = x0 + (small ? 16 : 40), b = x1 - (small ? 16 : 40), R = hh * .1;
    sky(g, w, h); [0, 1].forEach(i => card(g, x0, top + i * (hh + gap), x1 - x0, hh));
    const y1 = top + hh * .62, y2 = top + hh + gap + hh * .62, tx = (i, s1, s2) => { const y = top + i * (hh + gap) + (small ? 14 : 27); pen.text(g, s1, a, y, px, {al: 'left', halo: 0, w: 600}); pen.text(g, s2, b, y, small ? 13 : 17, {al: 'right', halo: 0, w: 600, c: TONT}); };
    tx(0, '플루트', '가장 낮은 음 262 Hz'); tx(1, '클라리넷', o.q ? '가장 낮은 음은 더 낮아요' : '가장 낮은 음 147 Hz'); flute(g, a, b, y1, R, k, 1, 0);
    pen.area(g, [[a, y2 + R * .2], [a + 60 * k, y2 - R * .9], [a + 60 * k, y2 + R * .9]], '#2b3036'); pen.line(g, [[a + 4 * k, y2 + R * .5], [a + 56 * k, y2 + R * 1.06]], '#d9b26a', 3.4 * k); pen.box(g, a + 58 * k, y2 - R * .95, b - a - 120 * k, R * 1.9, 3, '#2f343b'); pen.box(g, a + 58 * k, y2 - R * .6, b - a - 120 * k, R * .4, 2, '#565e68'); g.beginPath(); g.moveTo(b - 64 * k, y2 - R * .95); g.quadraticCurveTo(b - 22 * k, y2 - R, b, y2 - R * 2.6); g.lineTo(b, y2 + R * 2.6); g.quadraticCurveTo(b - 22 * k, y2 + R, b - 64 * k, y2 + R * .95); g.closePath(); g.fillStyle = '#2f343b'; g.fill();
    for (const u of [.12, .22, .52, .86]) pen.box(g, mix(a, b, u) - 5 * k, y2 - R * 1.2, 10 * k, R * 2.4, 2, '#c3ccd6'); for (let i = 0; i < 8; i++) { const X = mix(a, b, .28 + i * .07); pen.dot(g, X, y2 - R * .7, 8 * k, '#dfe6ee'); pen.dot(g, X, y2 - R * .7, 4.6 * k, '#aab6c3'); }
    if (!o.q) { pen.chip(g, '배', a + (b - a) * .12, y1 + (small ? 22 : 42), px, {c: TONT, W: w}); pen.chip(g, '배', b - (small ? 8 : 14), y1 + (small ? 22 : 42), px, {c: TONT, W: w}); pen.chip(g, '마디', a + (small ? 14 : 22), y2 + (small ? 22 : 42), px, {c: LAM, W: w}); pen.chip(g, '배', b - (small ? 30 : 74), y2 + (small ? 22 : 42), px, {c: TONT, W: w}); }
  };
  const wind = {
    k: '관악기', nick: '관악기',
    s: {L: 25, e: 1}, b: {L: 25, e: 1}, act: 'L', cols: '1.1fr 1.1fr 1.15fr',
    n: {
      L: {i: 1, at: [0, 0], n: '관의 길이', u: 'cm', min: 10, max: 70, step: 1, c: LEN, tag: () => ''},
      e: {i: 1, at: [0, 1], n: '한쪽 끝', opts: ['열림', '막힘'], c: '#4d6172'},
      l: {at: [1, .5], n: '소리의 파장', u: 'cm', d: 0, c: LAM, f: pl, lo: () => 0, e: s => `${s.e ? 4 : 2} × 관의 길이 ${tint(LEN, num(s.L) + ' cm')}`},
      f: {at: [2, .5], n: '소리의 진동수', u: 'Hz', d: 0, c: TON, t: TONT, f: s => (s.L < 9 ? NaN : ph(s)), lo: () => 0, e: s => `소리의 속력 340 m/s ÷ ${tint(LAM, trim(pl(s) / 100, 2) + ' m')}`},
    },
    l: [['L', 'l', '길수록 파장이 길어요'], ['e', 'l', '막으면 4배, 열면 2배예요'], ['l', 'f', '길수록 낮아져요']],
    enter() { hush(); },
    tick(m) { if (!m.ui.snd) return; if (m.ui.fork) sing(FORK, .08 + .8 * M.ring(m.s.L / 100, FORK), 'fork'); else sing(ph(m.s), .5, m.s.e ? 'shut' : 'open'); },
    knobs(m) { const r = []; if (m.ui.k && m.ui.fork) { const G = rg(m); r.push({id: 'lev', x: G.x, y: G.yt + m.s.L * G.U, r: 34}); } else if (m.ui.k) { const G = pg(m); r.push({id: 'end', x: G.a + m.s.L * G.U, y: G.y, r: 34}); } if (m.ui.snd) r.push(ear(m)); return r; },
    pull(m, id, x, y) { if (id === 'lev') { const G = rg(m); m.set({L: clamp(round((y - G.yt) / G.U), 10, 70)}, 'L'); } if (id === 'end') { const G = pg(m); m.set({L: clamp(round((x - G.a) / G.U), 10, 70)}, 'L'); } },
    drop(m, id) { if (id === 'snd') toggle(); },
    steps: [
      {
        k: '예상', h: '시험관에 물을 붓고 불면<br>소리가 어떻게 될까요?', p: '빈 시험관의 입구를 살짝 불면 맑은 소리가 나요. 이번에는 물이 절반 든 시험관을 불어요.',
        s: {L: 20, e: 1}, b: {L: 20, e: 1}, show: [], fix: 1, ui: {tubes: 1}, ask: ['더 높은 소리가 난다', '더 낮은 소리가 난다', '똑같은 소리가 난다'],
        a: {h: '공기 기둥이 절반이면<br>진동수는 2배예요', s: {L: 10, e: 1}, b: {L: 20, e: 1}, show: ['f'], ui: {tubes: 1, wet: 1}, p: ['맞아요. 떨리는 것은 유리도 물도 아니고 관 속의 공기예요. 물을 부으면 공기 기둥이 짧아져요.', '반대로 높아져요. 떨리는 것은 관 속의 공기인데, 물을 부으면 공기 기둥이 짧아져요.', '달라져요. 떨리는 것은 관 속의 공기인데, 물을 부으면 공기 기둥이 짧아져요.']},
      },
      {
        k: '공기', h: '막힌 끝은 마디,<br>열린 끝은 배가 돼요', p: '막힌 끝의 공기는 벽 때문에 움직이지 못하고, 열린 끝의 공기는 가장 크게 드나들어요. 점의 흔들림은 아주 크게 그렸어요.',
        show: [], lit: ['L', 'e'], fix: 1, ui: {pipe: 1},
      },
      {
        k: '막힌 관', h: '한쪽이 막힌 관에는<br>¼파장이 들어가요', p: '마디에서 바로 다음 배까지가 ¼파장이에요. 그래서 파장은 관 길이의 4배예요. 25 cm 관이면 100 cm예요.',
        show: ['l'], lit: ['L', 'e', 'l'], fix: 1, ui: {fold: 1},
      },
      {
        k: '열린 관', h: '양쪽이 열린 관에는<br>반파장이 들어가요', p: '두 끝이 모두 배가 되고 가운데가 마디가 돼요. 배에서 다음 배까지가 반파장이라 파장은 관 길이의 2배예요.',
        s: {L: 25, e: 0}, b: {L: 25, e: 1}, act: 'e', show: ['l'], lit: ['e', 'l'], fix: 1, ui: {fold: 1},
      },
      {
        k: '옥타브', h: '한쪽을 막으면<br>진동수가 절반이 돼요', p: '파장이 2배로 길어지기 때문이에요. 길이가 같아도 막힌 관은 한 옥타브 낮은 소리를 내요. 소리의 속력은 340 m/s로 보았어요.',
        s: {L: 25, e: 1}, b: {L: 25, e: 0}, act: 'e', show: ['l', 'f'], lit: ['e', 'l', 'f'], fix: 1, ui: {two: 1},
      },
      {
        k: '악기', h: '관악기는 공기 기둥의<br>길이를 바꿔요', p: '플루트는 구멍을 열고, 팬파이프는 다른 관을 골라요. 실제로는 열린 끝 바깥의 공기도 조금 함께 떨려서 계산보다 약간 낮은 소리가 나요.',
        show: [], lit: ['L'], fix: 1, ui: {instr: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${s.e ? '한쪽이 막힌' : '양쪽이 열린'} ${num(s.L)} cm 관은<br>${num(ph(s))} Hz예요`, p: '관의 끝을 끌어 길이를 바꾸고, 한쪽 끝을 막거나 열어 보세요.',
        s: {L: 40, e: 1}, b: {L: 25, e: 1}, ui: {pipe: 1, free: 1, k: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '관이 크게 울리는 자리를<br>찾아 소리의 속력을 재요', p: '500 Hz 소리굽쇠를 관 위에 대고 물의 높이를 바꿔요. 가장 크게 울리는 공기 기둥의 길이를 찾아보세요.',
            s: {L: 30, e: 1}, b: {L: 30, e: 1}, show: [], keep: 1, fix: ['e'], ui: {fork: 1, k: 1, snd: 1}, after: {k: 0}, btn: '여기예요',
            ok: m => m.s.L === 17 || m.s.L === 51, yes: ({s}) => `맞았어요. ${s.L} cm예요`, yp: ({s}) => (s.L === 17 ? '17 cm가 ¼파장이니 파장은 68 cm예요. 0.68 m에 500 Hz를 곱하면 340 m/s, 소리의 속력이에요.' : '51 cm에는 ¾파장이 들어가니 파장은 68 cm예요. 0.68 m에 500 Hz를 곱하면 340 m/s, 소리의 속력이에요.'),
            no: ({s}) => `${s.L} cm에서는 더 크게 울릴 수 있어요. 주황색이 가장 진해지는 자리를 찾아보세요.`,
          },
          {
            h: '추운 날 밖에서 플루트를<br>불면 어떻게 될까요?', p: '플루트의 길이는 거의 그대로예요. 공기가 차가우면 소리가 느려져요. 0 ℃에서는 331 m/s쯤이에요.',
            s: {L: 65, e: 0}, b: {L: 65, e: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {snow: 1, q: 1}, after: {q: 0}, ask: ['소리가 조금 높아진다', '소리가 조금 낮아진다', '높이는 그대로다'], ok: 1,
            yes: '맞았어요. 조금 낮아져요', yp: '파장은 관의 길이가 정하니 그대로예요. 소리가 느려지면 진동수가 작아져요. 그래서 연주자는 악기를 입김으로 데우고 음을 맞춰요.',
            why: ['소리가 느려지면 한 번 떨리는 데 더 오래 걸려요.', '', '길이가 같아도 소리의 속력이 달라졌어요.'],
          },
          {
            h: '길이가 비슷한 클라리넷은<br>왜 더 낮은 소리를 낼까요?', p: '플루트와 클라리넷은 둘 다 66 cm쯤이에요. 그런데 클라리넷이 훨씬 낮은 음까지 내려가요.',
            s: {L: 66, e: 1}, b: {L: 66, e: 0}, act: 'e', show: [], fix: 1, ui: {clar: 1, q: 1}, after: {q: 0}, ask: ['관이 더 굵어서', '입 대는 쪽이 막힌 끝이라서', '더 세게 불어서'], ok: 1,
            yes: '맞았어요. 막힌 관이에요', yp: '클라리넷은 입을 대는 쪽이 막힌 끝처럼 떨려요. 실제로는 끝이 나팔 모양이라 아래의 계산값과 조금 달라요.',
            why: ['굵기보다 관의 길이와 끝이 소리의 높이를 정해요.', '', '세게 불면 소리가 커질 뿐 가장 낮은 음은 그대로예요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.tubes) tubes(g, w, h, m, ui); else if (ui.fold) unfold(g, w, h, m); else if (ui.two) two(g, w, h, m); else if (ui.instr) instr(g, w, h, m); else if (ui.fork) reson(g, w, h, m, ui); else if (ui.snow) snow(g, w, h, m, ui); else if (ui.clar) clar(g, w, h, m, ui); else pipe(g, w, h, m, ui);
      veil(g, A.x0, h); if (ui.snd) earDraw(g, m);
    },
  };
  Flow.add('M35-01', {parts: [string, wind]});
})();
