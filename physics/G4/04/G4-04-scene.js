/* G4-04 중력 시간 지연과 GPS: ① 빨라지는 로켓의 신호로 본 gh/c² 과 높은 곳의 시계 ② 위성 시계의 두 몫(높아서 빨라지는 몫, 움직여서 느려지는 몫).
   기준은 땅(지표면)의 시계다. 지구의 자전(하루 약 0.1 μs)은 뺐다. 로켓과 탑의 그림은 신호가 늘어나는 정도를 아주 크게 과장했다. 계산은 G4-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G4_04;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, hypot} = Math;
  const HI = C.orange, HIT = C.orangeT, MOV = C.blue, NET = C.plum, HGT = C.green, TIM = '#5f6f7d', DIS = '#b4432f', FRA = '#8a5a00', PHO = '#e09a00', LOW = '#2f6fbf';
  const BG = '251,252,254', ease = k => (k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2);
  const veil = (g, x0, h, c = BG) => { if (!x0) return; const s = g.createLinearGradient(x0 - 70, 0, x0 + 10, 0); s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`); g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h); g.fillStyle = s; g.fillRect(x0 - 70, 0, 80, h); };
  const area = m => { const {A, w, h, small} = m; return {x0: A.x0 + (small ? 8 : 18), x1: w - (small ? 8 : 26), y0: A.y0 + (small ? 2 : 14), y1: h - (small ? 6 : 20)}; };
  const card = (g, x, y, w, h, c = 'rgba(255,255,255,.97)', r = 12) => { g.save(); g.shadowColor = 'rgba(40,60,100,.16)'; g.shadowBlur = 10; g.shadowOffsetY = 2; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const glow = (g, x, y, r, c, a) => { const s = g.createRadialGradient(x, y, 0, x, y, max(1, r)); s.addColorStop(0, `rgba(${c},${a})`); s.addColorStop(1, `rgba(${c},0)`); pen.dot(g, x, y, max(1, r), s); };
  const plain = (g, w, h, m, a = '#e9f1fb', b = '#fbfcfe') => { pen.fade(g, 0, 0, w, h, a, b); veil(g, m.A.x0, h); };
  const space = (g, w, h, dy = 0) => { pen.fade(g, 0, 0, w, h, '#aab8e6', '#d9dbf4', '#f3ecf5'); for (let i = 0; i < 52; i++) pen.dot(g, (i * .618 % 1) * w, (((i * .7549 % 1) * h + dy * (i % 5 ? .6 : 1)) % h + h) % h, i % 5 ? 1.1 : 1.9, 'rgba(255,255,255,.95)'); };
  const sg = (x, d = 1) => (abs(x) < .5 * 10 ** -d ? '0' : `${x > 0 ? '+' : '−'}${trim(abs(x), d)}`);
  const clock = (g, x, y, r, v, c) => {
    pen.dot(g, x, y, r, '#fff'); g.beginPath(); g.arc(x, y, r, 0, 7); g.strokeStyle = c; g.lineWidth = max(2, r * .18); g.stroke();
    for (let i = 0; i < 12; i++) { const a = i * PI / 6; if (r > 10 || i % 3 === 0) pen.line(g, [[x + sin(a) * r * .7, y - cos(a) * r * .7], [x + sin(a) * r * .83, y - cos(a) * r * .83]], '#8b97a2', i % 3 ? 1 : 1.8); }
    const a = v * 2 * PI; pen.line(g, [[x, y], [x + sin(a) * r * .64, y - cos(a) * r * .64]], c, max(2, r * .15)); pen.dot(g, x, y, r * .13, c);
  };
  const person = (g, x, y, s, c = '#5a8fc8') => {
    const L = (a, b, c, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], c, wd * s);
    L([-.09, .03], [-.04, .38], '#3b4a5c', .12); L([.09, .03], [.04, .38], '#3b4a5c', .12); pen.box(g, x - .15 * s, y - .7 * s, .3 * s, .38 * s, .08 * s, c); L([-.11, .64], [-.2, .42], c, .09); L([.1, .64], [.26, .55], c, .09);
    pen.dot(g, x, y - .82 * s, .115 * s, '#f1c7a1'); g.beginPath(); g.arc(x, y - .84 * s, .12 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill();
  };
  /* 위로 올라가는 빛 신호 */
  const flash = (g, x, y, w) => { const p = q => Array.from({length: 13}, (_, i) => { const u = (i / 12 - .5); return [x + u * w, y + q + u * u * w * .28]; }); pen.line(g, p(0), 'rgba(255,255,255,.85)', max(5, w * .1)); pen.line(g, p(0), PHO, max(2.6, w * .055)); };
  const earth = (g, x, y, r) => {
    glow(g, x, y, r * 1.18, '120,180,240', .55); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.05); s.addColorStop(0, '#8fc6f2'); s.addColorStop(1, '#3f7fc4'); g.fillStyle = s; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    for (const [a, b, u, v, t] of [[-.42, -.3, .36, .24, .5], [-.16, .28, .2, .36, .2], [.46, -.22, .34, .3, -.4], [.42, .42, .2, .16, .3], [.02, -.78, .4, .13, 0]]) { g.beginPath(); g.ellipse(x + a * r, y + b * r, u * r, v * r, t, 0, 7); g.fillStyle = '#7fbf7a'; g.fill(); }
    g.restore();
  };
  const sat = (g, x, y, s, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); for (const z of [-1, 1]) { pen.box(g, z > 0 ? s * .5 : -s * 1.75, -s * .38, s * 1.25, s * .76, 2, '#4a6fb8'); for (let i = 1; i < 4; i++) { const X = (z > 0 ? s * .5 : -s * 1.75) + s * 1.25 * i / 4; pen.line(g, [[X, -s * .38], [X, s * .38]], '#b9cdf0', 1); } } pen.box(g, -s * .5, -s * .55, s, s * 1.1, s * .16, '#f3f5f9'); g.strokeStyle = '#8b98aa'; g.lineWidth = max(1.2, s * .1); g.stroke(); pen.dot(g, 0, 0, s * .22, '#d9a441'); g.restore(); };

  /* ══ 1. 높은 시계 ══ */
  const SUPS = '⁰¹²³⁴⁵⁶⁷⁸⁹', sci = (x, d = 1) => { let e = floor(Math.log10(x) + 1e-9), a = x / 10 ** e; if (+a.toFixed(d) >= 10) { a /= 10; e++; } return `${trim(a, d)}×10${e < 0 ? '⁻' : ''}${String(abs(e)).split('').map(k => SUPS[k]).join('')}`; };
  const S3 = x => { const p = max(0, 2 - floor(Math.log10(x) + 1e-9)); return trim(+x.toPrecision(3), min(p, 4)); };
  const len = h => (h < .995 ? `${round(h * 100)} cm` : h < 995 ? `${trim(+h.toPrecision(3), h < 10 ? 1 : 0)} m` : `${trim(+(h / 1000).toPrecision(3), 2)} km`);
  const dur = t => (t < 1e-9 ? [t * 1e12, 'ps'] : t < 1e-6 ? [t * 1e9, 'ns'] : t < 1e-3 ? [t * 1e6, 'μs'] : [t * 1e3, 'ms']), DUR = t => { const [a, u] = dur(t); return `${S3(a)} ${u}`; };
  const spd = v => (v < 1e-6 ? [v * 1e9, 'nm/s'] : [v * 1e6, 'μm/s']);
  const H = s => 10 ** s.h, TN = ['하루', '1년', '80년'], TT = [M.DAY, M.YEAR, 80 * M.YEAR], LG = Math.log10;

  /* 1-1. 셋 가운데 고르기 / 33 cm */
  const guess = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, H = y1 - y0, px = small ? 13.5 : 17, r = small ? 13 : 25;
    if (ans) {
      plain(g, w, h, m, '#eef1f8', '#fbfcfe'); const k = still ? 1 : ease(clamp((m.t - .4) / 4, 0, 1)), ty = y0 + H * .84, bw = min(W * .27, 210), bh = H * (small ? .26 : .24), a = x0 + W * .2, b = x0 + W * .62, up = H * .33;
      pen.box(g, x0 + W * .02, ty, W * .96, small ? 8 : 14, 4, '#c9a27a'); pen.box(g, x0 + W * .08, ty + (small ? 8 : 14), small ? 8 : 16, H * .12, 2, '#b08a64'); pen.box(g, x1 - W * .1, ty + (small ? 8 : 14), small ? 8 : 16, H * .12, 2, '#b08a64');
      pen.area(g, [[b - bw * .3, ty], [b - bw * .22, ty - up], [b - bw * .16, ty - up], [b - bw * .24, ty]], '#8b97a6'); pen.area(g, [[b + bw * .3, ty], [b + bw * .22, ty - up], [b + bw * .16, ty - up], [b + bw * .24, ty]], '#8b97a6'); pen.box(g, b - bw * .55, ty - up - (small ? 2 : 4), bw * 1.1, small ? 6 : 10, 3, '#9aa6b4');
      [[a, ty, LOW, 0], [b, ty - up - (small ? 2 : 4), HI, 1]].forEach(([X, Y, c, q]) => { card(g, X - bw / 2, Y - bh, bw, bh, '#fff', 8); pen.box(g, X - bw / 2, Y - bh, small ? 5 : 9, bh, 3, c); const yr = `${floor(79 * k)}년`; pen.text(g, yr, X + (small ? 2 : 4), Y - bh * (q ? .68 : .5), small ? 15 : 24, {halo: 0, w: 600}); if (q) pen.text(g, `+${round(90 * k)} ns`, X + (small ? 2 : 4), Y - bh * .27, small ? 14 : 20, {halo: 0, w: 600, c: HIT}); });
      const sx = b + bw * .55 + (small ? 13 : 28); pen.span(g, sx, ty, sx, ty - up, HGT, small ? 2.4 : 3.4, small ? 4 : 6); pen.text(g, '33 cm', sx + (small ? 6 : 12), ty - up / 2, px + 1, {al: 'left', c: HGT, w: 600, halo: 0}); pen.text(g, small ? '알루미늄 원자로 만든 시계 둘 (2010년)' : '알루미늄 원자 하나씩으로 만든 시계 둘 (미국 NIST, 2010년)', x0 + W / 2, y0 + (small ? 9 : 10), small ? 13 : 16, {halo: 0, c: C.soft}); return;
    }
    pen.fade(g, 0, 0, w, h, '#b9daf6', '#e6f2fb', '#f6faf4'); veil(g, m.A.x0, h); const gy = y0 + H * .84; pen.fade(g, m.A.x0 ? m.A.x0 - 8 : 0, gy, w, h - gy, '#a9cf94', '#94bf80');
    pen.area(g, [[x0 + W * .34, gy], [x0 + W * .47, y0 + H * .5], [x0 + W * .53, y0 + H * .4], [x0 + W * .6, y0 + H * .52], [x0 + W * .74, gy]], '#8aa68c'); pen.area(g, [[x0 + W * .47, y0 + H * .5], [x0 + W * .53, y0 + H * .4], [x0 + W * .6, y0 + H * .52], [x0 + W * .55, y0 + H * .49], [x0 + W * .52, y0 + H * .54]], '#f4f8fa');
    const u = small ? 13 : 26, sx = x0 + W * .1; for (let i = 0; i < 2; i++) pen.box(g, sx + i * u * 1.3, gy - u * (i + 1), (2 - i) * u * 1.3 + u, u * (i + 1), 2, i ? '#d7c6b2' : '#e6d8c6');
    const cx = [sx + u * 2.3 + (small ? 4 : 0), x0 + W * .53, x0 + W * .85], cy = [gy - 2 * u - r, y0 + H * .4 - r, y0 + H * .2]; const P = small ? .42 : 1, X = cx[2], Y = cy[2] + (small ? 28 : 56); g.save(); g.translate(X, Y); g.scale(P, P); pen.area(g, [[-10, 4], [36, 40], [52, 40], [24, 4]], '#9fb2c6'); g.beginPath(); g.ellipse(0, 0, 84, 15, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#a9b8c8'; g.lineWidth = 2; g.stroke(); pen.area(g, [[-80, -4], [-94, -34], [-76, -34], [-54, -8]], '#5b8fd0'); for (let i = 0; i < 6; i++) pen.dot(g, -36 + i * 15, -3, 3.4, '#8fb0d2'); g.restore();
    ['33 cm', '2000 m', '10 km'].forEach((n, i) => { clock(g, cx[i], cy[i], r, still ? .1 : m.t / 8, i ? LOW : LOW); pen.chip(g, n, cx[i] + (i === 0 ? 0 : 0), cy[i] - r - (small ? 13 : 22), px, {W: w}); }); pen.text(g, small ? '계단 두 칸' : '계단 두 칸', sx + u * 1.8, gy + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: '#38592a', w: 600}); pen.text(g, '산꼭대기', cx[1], gy + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: '#38592a', w: 600}); pen.text(g, '비행기', cx[2], gy + (small ? 12 : 22), small ? 13 : 15, {halo: 0, c: '#38592a', w: 600});
  };
  /* 세로로 선 로켓. 방은 yc(천장)부터 yf(바닥)까지 */
  const rocket = (g, x, yf, yc, W, o = {}) => {
    const b = W / 2, t = W * .2, H = yf - yc; if (o.fire) { const f = still ? 1 : 1 + .12 * sin(o.t * 33); for (const [a, c] of [[1, '#f59a3a'], [.58, '#ffe08a']]) { g.beginPath(); g.moveTo(x - b * .5 * a, yf + t); g.quadraticCurveTo(x - b * .42 * a, yf + t + W * .3 * a * f, x, yf + t + W * .56 * a * f * (o.f || 1)); g.quadraticCurveTo(x + b * .42 * a, yf + t + W * .3 * a * f, x + b * .5 * a, yf + t); g.closePath(); g.fillStyle = c; g.fill(); } }
    for (const z of [-1, 1]) pen.area(g, [[x + z * b * .9, yf - H * .16], [x + z * b * 1.5, yf + t * .9], [x + z * b * 1.5, yf + t * 1.5], [x + z * b * .7, yf + t]], '#4d6fb0');
    g.beginPath(); g.moveTo(x - b, yf + t); g.lineTo(x - b, yc - t * .4); g.quadraticCurveTo(x - b * .9, yc - W * .42, x, yc - W * .62); g.quadraticCurveTo(x + b * .9, yc - W * .42, x + b, yc - t * .4); g.lineTo(x + b, yf + t); g.closePath(); const s = g.createLinearGradient(x - b, 0, x + b, 0); s.addColorStop(0, '#f8fafd'); s.addColorStop(.6, '#e6ebf4'); s.addColorStop(1, '#bfcadb'); g.fillStyle = s; g.fill(); g.strokeStyle = '#9fadc2'; g.lineWidth = max(1.4, W * .014); g.stroke();
    pen.box(g, x - b * .8, yc, W * .8, H, W * .04, '#f3f8fe'); g.strokeStyle = '#8ea3c4'; g.lineWidth = max(1.4, W * .014); g.stroke(); pen.box(g, x - b * .8, yf - W * .035, W * .8, W * .05, 1, '#aebdd2');
  };
  /* 1-2. 바닥에서 1초마다 보낸 신호를 천장이 받는 때 */
  const Q = {a: .05, H: 1.5, c: 1, N: 6};
  const signal = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 16, T = 9.6, t = still ? 9 : m.t % T, a = Q.a, rw = small ? 74 : min(150, W * .2), rx = x0 + rw * .8, yf = y1 - (small ? 48 : 86), yc = y0 + (small ? 48 : 96), U = (yf - yc) / Q.H, off = a * t * t / 2 * U;
    space(g, w, h, off * 1.4 + m.t * 3); veil(g, m.A.x0, h); rocket(g, rx, yf, yc, rw, {fire: 1, t: m.t});
    for (let i = 0; i < Q.N; i++) { if (t < i) continue; const y = a * i * i / 2 + Q.c * (t - i) - a * t * t / 2; if (y <= Q.H) flash(g, rx, yf - y * U, rw * .5); }
    const cr = small ? 9 : 17; clock(g, rx - rw * .22, yf - cr - 3, cr, t % 1, LOW); clock(g, rx - rw * .22, yc + cr + 3, cr, t % 1, HI); pen.arrow(g, rx + rw * .84, yf - U * .3, rx + rw * .84, yf - U * (.62 + .05 * t), MOV, small ? 4 : 7);
    /* 오른쪽: 때를 적은 두 줄 */
    const bx = rx + rw * (small ? 1.02 : 1.15), bw = x1 - bx, l = small ? 10 : 24, X = q => bx + l + (bw - l - (small ? 10 : 24)) * q / 7.6, ya = y0 + HH * .27, yb = y0 + HH * .72; card(g, bx, y0, bw, HH);
    pen.text(g, small ? '천장이 받은 때' : '천장이 신호를 받은 때', bx + l, ya - (small ? 21 : 44), px, {al: 'left', halo: 0, c: HIT, w: 600}); pen.text(g, small ? '바닥이 보낸 때 (1초마다)' : '바닥이 신호를 보낸 때 (바닥 시계로 1초마다)', bx + l, yb + (small ? 24 : 42), px, {al: 'left', halo: 0, c: LOW, w: 600});
    for (const y of [ya, yb]) pen.line(g, [[X(0) - 4, y], [X(7.6), y]], '#cfd6e2', small ? 2 : 3); const r0 = M.reach(0, a, Q.H, 1);
    for (let i = 0; i < Q.N; i++) { const r = M.reach(i, a, Q.H, 1); if (t >= r) { pen.line(g, [[X(r0 + i), ya - (small ? 7 : 13)], [X(r0 + i), ya + (small ? 7 : 13)]], '#c3ccd8', small ? 1.6 : 2.4, [3, 3]); } if (t < i) continue; const f = min(1, (t - i) / (r - i)); pen.line(g, [[X(i), yb], [mix(X(i), X(r), f), mix(yb, ya, f)]], 'rgba(224,154,0,.75)', small ? 2 : 3.4); pen.dot(g, X(i), yb, small ? 4 : 7, LOW); if (f >= 1) pen.dot(g, X(r), ya, small ? 4 : 7, HI); }
    if (t > M.reach(5, a, Q.H, 1)) { const r4 = M.reach(4, a, Q.H, 1), r5 = M.reach(5, a, Q.H, 1); pen.span(g, X(4), yb + (small ? 11 : 18), X(5), yb + (small ? 11 : 18), LOW, 2, 4); pen.span(g, X(r4), ya - (small ? 11 : 20), X(r5), ya - (small ? 11 : 20), HI, 2, 4); pen.chip(g, small ? '더 벌어졌어요' : '1초보다 벌어졌어요', X(r4) - (small ? 8 : 20), mix(ya, yb, .5), small ? 13 : 17, {c: HIT, W: x1}); }
  };
  /* 1-3. 빛이 오르는 동안 붙은 속력 */
  const gain = (g, w, h, m) => {
    const {small, s} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 16, hh = H(s), k = still ? 1 : ease(clamp((m.t % 6 - .8) / 2, 0, 1)), rw = small ? 58 : min(116, W * .15), a = x0 + rw * .8, b = x0 + W * (small ? .47 : .4), up = HH * (small ? .08 : .08), yf = y1 - (small ? 36 : 66), yc = y0 + HH * (small ? .4 : .38), base = HH * .16, more = HH * .13;
    space(g, w, h, m.t * 8); veil(g, m.A.x0, h); rocket(g, a, yf, yc, rw, {fire: 1, t: m.t}); g.globalAlpha = .25 + .75 * k; rocket(g, b, yf - up * k, yc - up * k, rw, {fire: 1, t: m.t}); g.globalAlpha = 1; flash(g, a, yf - 8, rw * .55); if (k > .02) flash(g, b, mix(yf - 8, yc - up + (small ? 5 : 9), k), rw * .55); pen.line(g, [[a + rw * .55, yf - 8], [b - rw * .55, yc - up + 8]], 'rgba(224,154,0,.5)', small ? 2 : 3, [5, 5]);
    const ax = q => q + rw * (small ? .82 : .95), yv = yf - HH * .02; pen.arrow(g, ax(a), yv, ax(a), yv - base, MOV, small ? 5 : 9); pen.line(g, [[ax(b), yv], [ax(b), yv - base]], MOV, small ? 5 : 9); if (k > .3) pen.arrow(g, ax(b), yv - base, ax(b), yv - base - more * k - (small ? 4 : 8), HI, small ? 5 : 9);
    pen.chip(g, '신호가 떠날 때', a + (small ? 6 : 10), y0 + (small ? 14 : 24), small ? 13 : 15, {W: w}); pen.chip(g, '신호가 닿을 때', b + (small ? 6 : 10), y0 + (small ? 14 : 24) - 0, small ? 13 : 15, {W: w});
    const [q, u] = spd(M.gained(hh)), bx = x0 + W * (small ? .68 : .58), bw = x1 - bx; card(g, bx, y0 + (small ? 30 : 0), bw, HH - (small ? 30 : 0)); const L = small ? [['오르는 시간', `${trim(M.climb(hh) * 1e6, 2)} μs`, FRA], ['붙은 속력', `${trim(q, 1)} ${u}`, HIT], ['÷ c', sci(M.slow(hh)), NET]] : [[`빛이 ${len(hh)}를 오르는 시간`, `${trim(M.climb(hh) * 1e6, 2)} μs`, FRA], ['그동안 천장에 더 붙은 속력', `9.8 × ${trim(M.climb(hh) * 1e6, 2)} = ${trim(q, 1)} ${u}`, HIT], ['신호 사이가 늘어난 몫 (÷ c)', sci(M.slow(hh)), NET]];
    const hh2 = HH - (small ? 30 : 0), top = y0 + (small ? 30 : 0); L.forEach(([n, v, c], i) => { const y = top + hh2 * (i + .5) / 3; pen.text(g, n, bx + (small ? 8 : 20), y - (small ? 9 : 17), small ? 13 : 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, v, bx + (small ? 8 : 20), y + (small ? 10 : 15), small ? 14 : 22, {al: 'left', halo: 0, c, w: 600}); if (i) pen.line(g, [[bx + 10, top + hh2 * i / 3], [x1 - 10, top + hh2 * i / 3]], '#e6e9f0', 1.4); });
  };
  /* 1-4. 로켓 방과 탑의 방 */
  const same = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 16, gap = small ? 26 : 70, cw = (W - gap) / 2, t = still ? 1.1 : m.t, bh = HH - (small ? 24 : 40); plain(g, w, h, m, '#eef0f9', '#fbfcfe');
    [0, 1].forEach(q => {
      const X = x0 + q * (cw + gap); g.save(); g.beginPath(); g.roundRect(X, y0, cw, bh, 12); g.clip(); if (q) { pen.fade(g, X, y0, cw, bh, '#b9daf6', '#eef6fb'); pen.fade(g, X, y0 + bh * .88, cw, bh * .12, '#a9cf94', '#8fbb7b'); } else { pen.fade(g, X, y0, cw, bh, '#aab8e6', '#e6e2f5'); for (let i = 0; i < 22; i++) pen.dot(g, X + (i * 61.7) % cw, y0 + ((i * 43.1 + m.t * 60 * (still ? 0 : 1)) % bh), 1.4, '#fff'); }
      const cx = X + cw / 2, rw = min(cw * .62, bh * (small ? .62 : .6)), yf = y0 + bh * (q ? .88 : .8), yc = y0 + bh * (q ? .16 : .3); if (q) { pen.box(g, cx - rw * .5, yc - bh * .05, rw, yf - yc + bh * .05, 3, '#cdb39a'); pen.box(g, cx - rw * .4, yc, rw * .8, yf - yc, 2, '#fbf6ef'); pen.area(g, [[cx - rw * .58, yc - bh * .05], [cx + rw * .58, yc - bh * .05], [cx + rw * .4, yc - bh * .12], [cx - rw * .4, yc - bh * .12]], '#a8583f'); } else rocket(g, cx, yf, yc, rw, {fire: 1, t: m.t});
      const R = yf - yc, u = t % 2, d = min(R * .52, R * .55 * u * u); person(g, cx - rw * .16, yf - 2, R * .62); pen.ball(g, cx + rw * .06, yf - R * .4 + min(d, R * .36), small ? 4 : 7, '#d98a2b'); for (let i = 0; i < 2; i++) flash(g, cx + rw * .26, yf - ((t * .5 + i * .5) % 1) * R, rw * .2); const cr = small ? 7 : 13; clock(g, cx + rw * .26, yf - cr - 2, cr, t % 1, LOW); clock(g, cx + rw * .26, yc + cr + 3, cr, t % 1, HI); g.restore();
      pen.text(g, q ? (small ? '땅 위에 선 탑' : '땅 위에 가만히 선 탑') : (small ? '빨라지는 로켓' : '우주에서 점점 빨라지는 로켓'), cx, y1 - (small ? 8 : 14), px, {halo: 0, w: 600});
    }); pen.text(g, '=', x0 + W / 2, y0 + bh / 2, small ? 26 : 48, {halo: 0, w: 600, c: NET});
  };
  /* 1-5. 보낸 수와 받은 수 */
  const count = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 16, t = still ? 11.4 : min(11.4, (m.t % 14) * 1.1), yf = y0 + HH * .86, yc = y0 + HH * .12, tw = small ? 62 : 130, tx = x0 + tw * .6; pen.fade(g, 0, 0, w, h, '#c3def7', '#eef6fb'); veil(g, m.A.x0, h); pen.fade(g, m.A.x0 ? m.A.x0 - 8 : 0, yf, w, h - yf, '#a9cf94', '#94bf80');
    pen.box(g, tx - tw / 2, yc - 6, tw, yf - yc + 6, 4, '#cdb39a'); pen.box(g, tx - tw * .38, yc, tw * .76, yf - yc, 2, '#fbf6ef'); for (let i = 0; i <= 10; i++) { const y = (t - i) / 1.6; if (y >= 0 && y <= 1 && i < 10) flash(g, tx, mix(yf - 8, yc + 8, y), tw * .46); } const cr = small ? 11 : 22; clock(g, tx, yf - cr - 4, cr, min(t, 10) % 1, LOW); clock(g, tx, yc + cr + 4, cr, t * 1.1 % 1, HI);
    const bx = x0 + tw * (small ? 1.25 : 1.3), bw = x1 - bx, X = q => bx + (small ? 12 : 26) + (bw - (small ? 24 : 52)) * q / 12.4; card(g, bx, y0, bw, HH * .94); const rows = [[small ? '위 시계가 똑딱인 수' : '받는 동안 위 시계가 똑딱인 수', HI, .3], [small ? '위에서 받은 신호' : '위에서 받은 신호의 수', PHO, .58], [small ? '아래에서 보낸 신호' : '아래 시계가 똑딱이며 보낸 신호의 수', LOW, .86]];
    const nd = min(10, floor(t)), N = [min(11, floor(max(0, t - 1) * 1.1 + (t > 1 ? .02 : 0))), max(0, min(10, floor(t - 1 + 1e-6))), nd];
    rows.forEach(([n, c, f], i) => { const y = y0 + HH * .94 * f; pen.text(g, n, X(0) - (small ? 4 : 8), y - (small ? 20 : 36), px, {al: 'left', halo: 0, c: c === PHO ? FRA : c === HI ? HIT : c, w: 600}); pen.line(g, [[X(0), y], [X(11.2), y]], '#dfe4ec', small ? 2 : 3); const D = i ? 1 : 1 / 1.1; for (let k = 1; k <= N[i]; k++) { const x = X(k * D); pen.dot(g, x, y, small ? 4.2 : 8, c); } pen.text(g, `${N[i]}`, X(12.1), y, small ? 17 : 28, {halo: 0, w: 600, c: c === PHO ? FRA : c === HI ? HIT : c}); });
  };
  /* 1-6 · 1-7. 로그 눈금의 높이 */
  const PLACE = [[.33, '계단 두 칸'], [40, '아파트 15층'], [1947, '한라산'], [1e4, '비행기']];
  const lg = m => { const {small} = m, {x0, x1, y0, y1} = area(m), gy = y1 - (small ? 18 : 40), top = y0 + (small ? 30 : 52); return {x0, x1, y0, y1, gy, top, l: small ? 42 : 74, Y: q => gy - (small ? 14 : 26) - (gy - (small ? 14 : 26) - top) * (q + .5) / 4.5}; };
  const ladder = (g, w, h, m, o = {}) => {
    const {small, s} = m, L = lg(m), {x0, x1, gy, Y, l} = L, W = x1 - x0 - l, px = small ? 13 : 15, t = round(s.t), wt = (o.goal || o.q) ? 0 : 1; pen.fade(g, 0, 0, w, h, '#9cc7f2', '#d7eafa', '#f7faf5'); veil(g, m.A.x0, h); pen.fade(g, m.A.x0 ? m.A.x0 - 8 : 0, gy, w, h - gy, '#a9cf94', '#94bf80');
    [0, 1, 2, 3, 4].forEach(q => { pen.line(g, [[x0 + l, Y(q)], [x1, Y(q)]], 'rgba(90,120,160,.22)', 1.2, [4, 5]); pen.text(g, ['1 m', '10 m', '100 m', '1 km', '10 km'][q], x0 + l - (small ? 5 : 10), Y(q), px, {al: 'right', c: C.soft}); }); const X = i => x0 + l + W * [.1, .32, .57, .84][i], Yh = v => Y(LG(v));
    const u = small ? 12 : 26; pen.box(g, X(0) - u, Yh(.33), u * 2, gy - Yh(.33), 2, '#d7c6b2'); pen.box(g, X(0) - u * 1.9, mix(gy, Yh(.33), .5), u, (gy - Yh(.33)) / 2, 2, '#e6d8c6');
    const bw = small ? 26 : 62, by = Yh(40); pen.box(g, X(1) - bw / 2, by, bw, gy - by, 3, '#d9c3ae'); const ny = small ? 5 : 8; for (let i = 0; i < ny; i++) for (let j = 0; j < 3; j++) pen.box(g, X(1) - bw / 2 + bw * (.12 + j * .28), by + (gy - by) * (.07 + i / ny * .92), bw * .19, (gy - by) / ny * .5, 1, '#8fb0d2');
    const mw = small ? 44 : 104, my = Yh(1947); pen.area(g, [[X(2) - mw, gy], [X(2) - mw * .42, mix(my, gy, .42)], [X(2) - mw * .1, my], [X(2) + mw * .12, my], [X(2) + mw * .5, mix(my, gy, .48)], [X(2) + mw, gy]], '#7fa283'); pen.area(g, [[X(2) - mw * .27, mix(my, gy, .22)], [X(2) - mw * .1, my], [X(2) + mw * .12, my], [X(2) + mw * .3, mix(my, gy, .22)], [X(2) + mw * .05, mix(my, gy, .15)]], '#eef4f0');
    const P = small ? .34 : .72; g.save(); g.translate(X(3), Yh(1e4)); g.scale(P, P); pen.area(g, [[-10, 4], [36, 40], [52, 40], [24, 4]], '#9fb2c6'); g.beginPath(); g.ellipse(0, 0, 84, 15, 0, 0, 7); g.fillStyle = '#fff'; g.fill(); g.strokeStyle = '#a9b8c8'; g.lineWidth = 2; g.stroke(); pen.area(g, [[-80, -4], [-94, -34], [-76, -34], [-54, -8]], '#5b8fd0'); g.restore();
    if (o.all) PLACE.forEach(([v, n], i) => { const y = Yh(v), cr = small ? 8 : 14; if (i !== 3) clock(g, X(i), y - cr - 2, cr, still ? .1 : m.t / 6, HI); pen.chip(g, `+${DUR(M.apart(v, TT[t]))}`, X(i), y - (i === 3 ? (small ? 22 : 40) : cr * 2 + (small ? 13 : 22)), small ? 13 : 16, {c: HIT, W: x1 + 6}); if (!small || i) pen.text(g, small ? n.replace(' 15층', '') : n, X(i), gy + (small ? 9 : 20), small ? 13 : 15, {halo: 0, c: '#38592a', w: 600}); });
    else { const y = Y(s.h), kx = o.kx = x1 - (small ? 26 : 60); pen.line(g, [[x0 + l, y], [kx, y]], HGT, small ? 2 : 3, [7, 5]); clock(g, kx - (small ? 30 : 56), y, small ? 13 : 24, still ? .1 : m.t / 6, HI); clock(g, kx - (small ? 30 : 56), gy - (small ? 11 : 20), small ? 9 : 16, still ? .1 : m.t / 6, LOW); pen.chip(g, len(H(s)), kx - (small ? 50 : 92), y - (small ? 13 : 20), small ? 13.5 : 17, {al: 'right', c: HGT, W: w}); if (wt) pen.chip(g, `${TN[t]} +${DUR(M.apart(H(s), TT[t]))}`, kx - (small ? 50 : 92), y + (small ? 13 : 20), small ? 13.5 : 17, {al: 'right', c: HIT, W: w}); else pen.chip(g, `1년 ?`, kx - (small ? 50 : 92), y + (small ? 13 : 20), small ? 13.5 : 17, {al: 'right', c: HIT, W: w}); }
    pen.text(g, small ? '한 칸에 10배' : '눈금 한 칸에 높이가 10배씩', x0 + l + 4, L.y0 + (small ? 9 : 14), small ? 13 : 14, {al: 'left', c: C.soft});
  };
  /* 문제: 레이니어산 */
  const rainier = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13.5 : 17, gy = y0 + HH * .84, X = q => x0 + W * q, Y = q => gy - HH * .62 * q; pen.fade(g, 0, 0, w, h, '#a9cff4', '#e6f2fb', '#f7faf5'); veil(g, m.A.x0, h); pen.fade(g, m.A.x0 ? m.A.x0 - 8 : 0, gy, w, h - gy, '#a9cf94', '#94bf80');
    pen.area(g, [[X(.36), gy], [X(.52), Y(.6)], [X(.6), Y(.78)], [X(.7), Y(1.22)], [X(.78), Y(1.2)], [X(.92), Y(.6)], [X(1.16), Y(.1)], [X(1.16), gy]], '#7fa08c'); pen.area(g, [[X(.6), Y(.78)], [X(.7), Y(1.22)], [X(.78), Y(1.2)], [X(.87), Y(.82)], [X(.8), Y(.94)], [X(.74), Y(.8)], [X(.68), Y(.93)]], '#f6fafc'); pen.box(g, X(.53), Y(.66), W * .16, small ? 5 : 9, 2, '#9aa79f');
    const hx = X(.16), u = small ? 24 : 50; pen.box(g, hx - u, gy - u * 1.1, u * 2, u * 1.1, 3, '#f1e2cf'); pen.area(g, [[hx - u * 1.2, gy - u * 1.1], [hx, gy - u * 1.9], [hx + u * 1.2, gy - u * 1.1]], '#b5614a');
    const vx = X(.6), vy = Y(.66), v = small ? 11 : 22; pen.box(g, vx - v * 1.4, vy - v * 1.3, v * 2.8, v * 1.1, v * .25, '#4f86cc'); pen.box(g, vx + v * .5, vy - v * 1.15, v * .7, v * .45, 2, '#cfe4f8'); for (const z of [-.8, .8]) pen.dot(g, vx + z * v, vy - v * .15, v * .3, '#3b4a5c'); const r = small ? 12 : 23; clock(g, hx, gy - u * .55, r * .95, still ? .1 : m.t / 6, LOW); clock(g, vx, vy - v * 1.3 - r - 3, r, still ? .1 : m.t / 6, HI);
    const sx = X(.34); pen.span(g, sx, gy, sx, vy, HGT, small ? 2.4 : 3.4, small ? 4 : 6); pen.chip(g, '1340 m', sx - (small ? 0 : 0), mix(gy, vy, .62), px, {c: HGT, W: w}); pen.chip(g, ans ? '+22 ns' : '42시간 뒤 ?', vx, vy - v * 1.3 - r * 2 - (small ? 17 : 28), px, {c: HIT, W: w}); pen.text(g, '집', hx, gy + (small ? 12 : 22), px, {halo: 0, c: '#38592a', w: 600}); pen.text(g, '산 위의 주차장', X(.7), gy + (small ? 12 : 22), px, {halo: 0, c: '#38592a', w: 600});
  };
  /* 문제: 지구 한가운데 */
  const centre = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), HH = y1 - y0, px = small ? 13.5 : 17, R = HH * .485, cx = x0 + (small ? R + 6 : (x1 - x0) * .42), cy = y0 + HH / 2; plain(g, w, h, m, '#dfe6f6', '#fbfcfe'); for (const [f, c] of [[1, '#6da7dc'], [.96, '#d9a679'], [.55, '#eab867'], [.2, '#f7dc92']]) pen.dot(g, cx, cy, R * f, c); pen.line(g, [[cx, cy], [cx + R, cy]], '#fff', small ? 14 : 26);
    for (const f of [.95, .7, .45, .22]) pen.arrow(g, cx + R * f, cy, cx + R * f - R * .2 * f, cy, NET, small ? 3 : 6); const r = small ? 13 : 24; clock(g, cx, cy, r, still ? .1 : m.t / 8, LOW); clock(g, cx + R + r + 3, cy, r, still ? .1 : m.t / 7, HI);
    pen.text(g, small ? '무게' : '무게는 깊을수록 줄어요', cx + R * .55, cy - (small ? 18 : 34), small ? 13 : 16, {c: NET, w: 600}); const tx = cx + R + r * 2 + (small ? 8 : 18); pen.text(g, '땅 위', tx, cy, px, {al: 'left', w: 600, c: C.soft, halo: 0}); if (ans) { pen.chip(g, '가장 느려요', cx, cy + r + (small ? 16 : 30), px, {c: LOW, W: w}); pen.text(g, small ? '45억 년에' : '지구 나이 45억 년 동안', tx, cy + (small ? 22 : 38), small ? 13 : 16, {al: 'left', c: C.soft, halo: 0}); pen.text(g, small ? '2.5년 더' : '약 2.5년 더 갔어요', tx, cy + (small ? 40 : 64), small ? 14 : 20, {al: 'left', c: HIT, w: 600, halo: 0}); } else pen.text(g, '?', cx, cy + r + (small ? 16 : 30), small ? 20 : 34, {w: 600, c: LOW});
  };

  const high = {
    k: '높은 시계', nick: '높은 시계',
    s: {h: 3, t: 0}, b: {h: 3, t: 0}, act: 'h', cols: '1.1fr 1fr 1fr 1.2fr',
    n: {
      h: {i: 1, at: [0, 0], n: '시계의 높이', min: -.5, max: 4, step: .1, x0: -.5, c: HGT, fmt: x => len(10 ** x), tag: (s, b) => { const k = 10 ** (s.h - b.h); return abs(k - 1) < .01 ? '' : k > 1 ? `${S3(k)}배` : `${S3(1 / k)}분의 1`; }},
      t: {i: 1, at: [0, 1], n: '지난 시간', opts: TN, c: TIM},
      V: {at: [1, 0], n: '더 붙은 속력', c: FRA, fmt: x => S3(spd(x)[0]), un: s => spd(M.gained(H(s)))[1], f: s => M.gained(H(s)), lo: () => 0, e: s => `9.8 × ${tint(HGT, len(H(s)))} ÷ c`, plain: 1},
      F: {at: [2, 0], n: '늘어난 몫', c: NET, fmt: x => sci(x), f: s => M.slow(H(s)), lo: () => 0, e: s => { const [a, u] = spd(M.gained(H(s))); return `${tint(FRA, `${S3(a)} ${u}`)} ÷ c`; }, plain: 1},
      D: {at: [3, .5], n: '위 시계가 앞선 시간', c: HI, t: HIT, fmt: x => S3(dur(x)[0]), un: s => dur(M.apart(H(s), TT[round(s.t)]))[1], f: s => M.apart(H(s), TT[round(s.t)]), lo: () => 0, e: s => `${tint(NET, sci(M.slow(H(s))))} × ${tint(TIM, TN[round(s.t)])}`},
    },
    l: [['h', 'V', '오르는 동안'], ['V', 'F', 'c로 나눠요'], ['F', 'D', '쌓여요'], ['t', 'D']],
    touch(m) { m.t = max(m.t, 1); },
    steps: [
      {
        k: '예상', h: '얼마나 높이 올려야<br>시계가 달라진 것을 잴까요?', p: '높은 곳의 시계는 낮은 곳보다 조금 빨리 가요. 이 차이를 실제로 잰 가장 낮은 높이는 얼마일까요?',
        s: {h: LG(.33), t: 0}, b: {h: LG(.33), t: 0}, show: [], lit: [], fix: 1, ui: {guess: 1}, ask: ['비행기 높이 10 km', '산꼭대기 2000 m', '계단 두 칸 33 cm'],
        a: {h: '33 cm만 올려도<br>위 시계가 더 빨리 가요', show: [], ui: {guess: 1, ans: 1}, p: ['비행기에 실어 본 것은 1971년이에요. 2010년에는 계단 두 칸 높이에서도 쟀어요. 이 빠르기라면 79년에 약 90 ns(1억분의 9초) 앞서요.', '산에서도 잴 수 있지만, 2010년에는 계단 두 칸 높이에서도 쟀어요. 이 빠르기라면 79년에 약 90 ns(1억분의 9초) 앞서요.', '맞아요. 아주 정밀한 시계 하나를 33 cm 올려 쟀어요. 이 빠르기라면 79년에 약 90 ns(1억분의 9초) 앞서요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '로켓', h: '빨라지는 로켓에서는<br>신호가 뜸하게 닿아요', p: '바닥에서 1초마다 빛 신호를 보내요. 신호가 올라가는 동안 로켓이 더 빨라져서 천장이 달아나요. 그래서 천장에 닿는 사이가 1초보다 길어져요. (크게 과장한 그림이에요)',
        s: {h: 3, t: 0}, show: [], lit: ['h'], fix: 1, ui: {signal: 1},
      },
      {
        k: '붙는 속력', h: '빛이 1 km 오르는 동안<br>33 μm/s가 더 붙어요', p: '무게가 땅에서와 같게 느껴지는 로켓(9.8 m/s²)이에요. 받는 쪽이 v만큼 달아나면 신호 사이는 v/c만큼 늘어나요. 그 몫은 <b>gh/c²</b>이에요.',
        s: {h: 3, t: 0}, show: ['V', 'F'], lit: ['h', 'V', 'F'], fix: 1, ui: {gain: 1},
      },
      {
        k: '땅의 탑', h: '땅에 선 탑에서도<br>똑같은 일이 일어나요', p: '창문이 없으면 두 방을 가릴 수 없어요. 둘 다 몸무게가 느껴지고 놓은 공이 떨어져요(등가 원리). 그러니 탑에서도 위에 닿는 신호 사이가 gh/c²만큼 길어져요.',
        s: {h: 3, t: 0}, show: ['V', 'F'], lit: ['h', 'F'], fix: 1, ui: {same: 1},
      },
      {
        k: '세어 보기', h: '신호가 없어지지 않았으니<br>아래 시계가 느린 거예요', p: '아래에서 10번 보내면 위에서도 10번 받아요. 그동안 위 시계는 11번 똑딱였어요. 그러니 아래 시계가 정말로 느리게 간 거예요. (차이를 아주 크게 과장했어요)',
        s: {h: 3, t: 0}, show: ['V', 'F', 'D'], lit: ['F', 'D'], fix: 1, ui: {count: 1},
      },
      {
        k: '합치기', h: '한라산 꼭대기의 시계는<br>하루에 18 ns 앞서요', p: 'gh/c² = 9.8 × 1947 ÷ (3×10⁸)² = 2.1×10⁻¹³이에요. 하루 86,400초를 곱하면 약 18 ns예요. 비행기 높이에서는 하루에 94 ns예요.',
        s: {h: LG(1947), t: 0}, b: {h: 3, t: 0}, fix: 1, ui: {ladder: 1, all: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const v = len(H(s)); return `${v} 위의 시계는<br>${['하루', '1년', '80년'][round(s.t)]}에 ${DUR(M.apart(H(s), TT[round(s.t)]))} 앞서요`; }, p: '시계를 위아래로 끌어 보세요. 높이가 2배면 앞선 시간도 2배예요. 땅 가까이에서는 중력이 거의 같아서 이 식이 잘 맞아요. <b>Δt = (gh/c²) × t</b>',
        s: {h: 3, t: 1}, b: {h: 3, t: 0}, ui: {ladder: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1340 m 산에서 42시간 지낸<br>시계는 얼마나 앞설까요?', p: '집에 둔 시계와 견줘요. 42시간은 약 15만 초이고 c²은 9×10¹⁶이에요.',
            s: {h: LG(1340), t: 0}, b: {h: LG(1340), t: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {rainier: 1}, after: {ans: 1}, ask: ['약 22 ns', '약 22 μs', '약 6.6초'], ok: 0,
            yes: '맞았어요. 약 22 ns예요', yp: '9.8 × 1340 ÷ (9×10¹⁶) = 1.5×10⁻¹³이고 15만 초를 곱해요. 2005년에 한 가족이 원자시계를 싣고 미국 레이니어산에 다녀와 재 보니 약 23 ns였어요.',
            why: ['', '1000배 크게 셈했어요. 10⁻⁹초가 ns예요.', 'c로 한 번만 나눈 것 같아요. gh/c는 아직 속력이에요.'],
          },
          {
            h: '1년에 약 1 μs 벌어지는<br>높이를 찾아보세요', p: '1년은 약 3.2×10⁷초예요. 시계를 끌거나 막대를 움직여 높이를 맞춰요.',
            s: {h: 1, t: 1}, b: {h: 1, t: 1}, show: [], fix: ['t'], ui: {ladder: 1, q: 1, k: 1}, after: {q: 0}, btn: '1년 뒤 견주기',
            ok: m => abs(M.apart(H(m.s), M.YEAR) * 1e6 - 1) < .12, yes: '맞았어요. 약 300 m예요', yp: '10⁻⁶ ÷ (3.2×10⁷) = 3.2×10⁻¹⁴이 gh/c²이에요. 여기에 c²을 곱하고 9.8로 나누면 약 290 m예요.',
            no: ({s}) => `1년에 ${DUR(M.apart(H(s), M.YEAR))} 벌어져요. ${M.apart(H(s), M.YEAR) < 1e-6 ? '아직 모자라요.' : '너무 벌어졌어요.'}`,
          },
          {
            h: '무게가 0인 지구 한가운데의<br>시계는 어떻게 갈까요?', p: '땅 위의 시계와 견줘요. 지구 한가운데에서는 사방에서 당겨서 무게가 0이에요.',
            s: {h: 3, t: 0}, b: {h: 3, t: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {centre: 1}, after: {ans: 1}, ask: ['땅 위보다 빨리', '땅 위와 똑같이', '땅 위보다 느리게'], ok: 2,
            yes: '맞았어요. 가장 느려요', yp: '무게가 아니라 얼마나 낮은 곳인지가 정해요. 한가운데에서 땅까지는 줄곧 오르막이에요. 2016년의 계산으로는 지구 한가운데가 겉보다 약 2.5년 젊어요.',
            why: ['무게가 작을수록 빠르다고 본 것 같아요. 신호가 위로 올라오는 동안을 떠올려 보세요.', '무게가 0이라 차이도 0이라고 본 것 같아요. 거기서 땅까지 올라오는 동안에도 무게가 0일까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const L = lg(m); return [{id: 'h', x: L.x1 - (m.small ? 26 : 60), y: L.Y(m.s.h), r: 32}]; },
    pull(m, id, x, y) { const L = lg(m), a = L.Y(-.5), b = L.Y(4); m.set({h: round(clamp(-.5 + 4.5 * (y - a) / (b - a), -.5, 4) * 10) / 10}, 'h'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.guess) guess(g, w, h, m, ui.ans); else if (ui.signal) signal(g, w, h, m); else if (ui.gain) gain(g, w, h, m); else if (ui.same) same(g, w, h, m); else if (ui.count) count(g, w, h, m); else if (ui.rainier) rainier(g, w, h, m, ui.ans); else if (ui.centre) centre(g, w, h, m, ui.ans);
      else ladder(g, w, h, m, {all: ui.all, q: ui.q});
      for (const k of high.knobs(m)) pen.knob(g, k.x + (small ? 0 : 0), k.y, HGT, 'y', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };

  /* ══ 2. GPS ══ */
  const KM = s => s.h * 1000, UH = s => M.us(M.high(KM(s))), UF = s => M.us(M.fast(KM(s))), UN = s => M.us(M.net(KM(s))), kmn = x => `${round(x).toLocaleString('en-US')} km`, dist = x => (x < .995 ? `약 ${round(x * 100) * 10} m` : `${trim(x, x < 10 ? 1 : 1)} km`), ISS = 400, GPS = 20200, GEO = 35786;
  /* 세 막대: 높이 몫, 속력 몫, 더한 값. (cx, y0) 가 0 인 선 */
  const tug = (g, x, yz, w, U, a, b, m, o = {}) => {
    const {small} = m, bw = w / 3 * .62, px = small ? 13 : 16, L = [[a, HI, HIT, '높이 몫'], [b, MOV, MOV, '속력 몫'], [a + b, NET, NET, '합']]; pen.line(g, [[x, yz], [x + w, yz]], '#8b97a2', small ? 1.8 : 2.6);
    L.forEach(([v, c, t, n], i) => { if (o.only && !o.only.includes(i)) return; const X = x + w * (i + .5) / 3, y = yz - v * U; pen.box(g, X - bw / 2, min(y, yz), bw, max(2, abs(v) * U), 3, c); pen.text(g, sg(v), X, v >= 0 ? y - (small ? 10 : 16) : y + (small ? 11 : 17), px + (i === 2 && !small ? 2 : 0), {c: t, w: 600}); if (o.name !== 0) pen.text(g, n, X, v >= 0 ? yz + (small ? 11 : 18) : yz - (small ? 11 : 18), small ? 13 : 15, {c: C.soft}); });
  };
  /* 2-1. 우주정거장 */
  const iss = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13.5 : 17; space(g, w, h); const R = W * 1.15, cx = x0 + W * (ans ? (small ? .31 : .34) : .5), cy = y0 + HH * .72 + R; g.save(); glow(g, cx, cy, R * 1.05, '130,190,245', .9); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); pen.fade(g, 0, cy - R, w, h - cy + R + 10, '#7db8ec', '#3f7fc4'); for (const [a, b, u, v] of [[-.32, .1, .16, .05], [.05, .06, .12, .035], [.3, .13, .14, .05]]) { g.beginPath(); g.ellipse(cx + a * R, cy - R + b * R, u * R, v * R, 0, 0, 7); g.fillStyle = '#7fbf7a'; g.fill(); } g.restore(); veil(g, m.A.x0, h);
    const a = still ? 0 : .055 * sin(m.t * .5), d = R + HH * .4, X = cx + sin(a) * d, Y = cy - cos(a) * d, s = small ? 11 : 24; for (const z of [-2.1, -1.35, 1.35, 2.1]) { pen.box(g, X + z * s - s * .28, Y - s * 1.05, s * .56, s * 2.1, 2, '#d9a441'); pen.line(g, [[X + z * s, Y - s * 1.05], [X + z * s, Y + s * 1.05]], '#a87a24', 1); } pen.box(g, X - s * 2.4, Y - s * .1, s * 4.8, s * .2, 2, '#9aa6b4'); pen.box(g, X - s * .95, Y - s * .3, s * 1.9, s * .6, s * .25, '#f4f6fa'); g.strokeStyle = '#8b98aa'; g.lineWidth = 1.4; g.stroke();
    const r = small ? 13 : 25; clock(g, X, Y + s * 1.05 + r + 2, r, still ? .1 : m.t / 6, MOV); clock(g, cx, cy - R - r - 2, r, still ? .1 : m.t / 6, TIM); pen.arrow(g, X + s * 2.8, Y, X + s * 2.8 + (small ? 38 : 84), Y, MOV, small ? 5 : 9); pen.chip(g, small ? '초속 7.7 km' : '우주정거장, 초속 7.7 km', X - (small ? 0 : 0), Y - s * 1.05 - (small ? 13 : 24), px, {c: MOV, W: w}); pen.chip(g, '땅의 시계', cx, cy - R + (small ? 15 : 26), px, {W: w}); pen.text(g, '높이 400 km', cx - r - (small ? 8 : 18), (Y + s * 1.05 + cy - R) / 2 + (small ? 4 : 10), small ? 13 : 16, {al: 'right', c: HGT, w: 600});
    if (ans) { const q = x0 + W * (small ? .64 : .69), qw = x1 - q; card(g, q, y0, qw, HH); pen.text(g, small ? '하루에 μs' : '하루에 어긋나는 시간 (μs)', q + qw / 2, y0 + (small ? 14 : 24), small ? 13 : 15, {halo: 0, w: 600}); tug(g, q + 6, y0 + HH * .3, qw - 12, HH * .56 / 32, UH({h: ISS}), UF({h: ISS}), m, {name: small ? 0 : 1}); }
  };
  /* 2-2. 약해지는 중력을 조금씩 더하기 */
  const pile = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 16; plain(g, w, h, m, '#e8effa', '#fbfcfe'); const eh = small ? 30 : 60, l = small ? 40 : 74, X = q => x0 + l + (W - l - (small ? 26 : 52)) * q / GPS, y2 = y1 - eh, Y = v => y2 - (y2 - y0 - (small ? 14 : 26)) * v / 10.6, N = 24, k = still ? N : clamp(floor((m.t % 9 - .5) / .22), 0, N);
    pen.box(g, X(0), Y(9.82), X(GPS) - X(0), y2 - Y(9.82), 0, 'rgba(150,160,175,.13)'); pen.line(g, [[X(0), Y(9.82)], [X(GPS), Y(9.82)]], '#98a3b0', small ? 1.8 : 2.6, [6, 5]); pen.text(g, small ? '그대로라면 +190 μs' : '중력이 그대로라면 +190 μs', X(GPS) - 6, Y(9.82) + (small ? 12 : 20), px, {al: 'right', c: C.soft, halo: 0});
    let sum = 0; for (let i = 0; i < N; i++) { const a = GPS * i / N, b = GPS * (i + 1) / N, v = M.grav(M.R + (a + b) * 500); if (i < k) { g.fillStyle = i % 2 ? 'rgba(224,112,28,.75)' : 'rgba(224,112,28,.5)'; g.fillRect(X(a) + .5, Y(v), X(b) - X(a) - 1, y2 - Y(v)); sum = b; } } pen.line(g, Array.from({length: 61}, (_, i) => [X(GPS * i / 60), Y(M.grav(M.R + GPS * i / 60 * 1000))]), HIT, small ? 2.6 : 4); pen.line(g, [[X(0), Y(10.4)], [X(0), y2], [X(GPS) + 6, y2]], '#8b97a2', 1.8); pen.text(g, '9.8', X(0) - (small ? 5 : 9), Y(9.8), px, {al: 'right', halo: 0, c: C.soft}); pen.text(g, small ? '중력' : '중력(m/s²)', x0 + (small ? 0 : 0), y0 + (small ? 6 : 8), px, {al: 'left', halo: 0, c: HIT, w: 600}); pen.text(g, '0.56', X(GPS) + (small ? 1 : 6), Y(.56) - (small ? 11 : 18), px, {al: 'center', c: HIT, w: 600});
    if (k) pen.chip(g, `여기까지 더하면 ${sg(M.us(M.high(sum * 1000)))} μs`, mix(X(0), X(GPS), .57), Y(5.4), small ? 14 : 20, {c: HIT, W: w});
    const ey = y2 + eh * .5; g.save(); g.beginPath(); g.rect(x0 - 20, y2 + 1, X(0) - x0 + 20, eh); g.clip(); earth(g, X(0) - (small ? 26 : 52), ey + 2, small ? 24 : 48); g.restore(); const e = X(sum || 0); pen.line(g, [[X(0), ey], [X(GPS), ey]], HGT, small ? 2 : 3); pen.text(g, small ? '땅' : '땅', X(0) + (small ? 10 : 18), ey + (small ? 10 : 18), px, {halo: 0, c: C.soft}); sat(g, X(GPS) + (small ? 4 : 10), ey, small ? 8 : 15); if (k && k < N) pen.dot(g, e, ey, small ? 4 : 7, HI); pen.chip(g, '높이 20,200 km', mix(X(0), X(GPS), .5), ey, px, {c: HGT, W: w});
  };
  /* 2-3. 낮은 궤도일수록 빠르다 */
  const orbits = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 16; space(g, w, h); veil(g, m.A.x0, h); const R = HH * .47, U = R / (6371 + GPS), cx = x0 + R + (small ? 4 : 20), cy = y0 + HH / 2; earth(g, cx, cy, 6371 * U); const t = still ? 1 : m.t;
    [[ISS, small ? 5 : 9, 1], [GPS, small ? 7 : 13, 1]].forEach(([q, s], i) => { const r = (6371 + q) * U + (i ? 0 : small ? 5 : 8), wv = M.speed(q * 1000) / (M.R + q * 1000) * 1100, a = -t * wv - (i ? .7 : 1.9); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = 'rgba(70,95,150,.45)'; g.lineWidth = small ? 1.4 : 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); const X = cx + cos(a) * r, Y = cy + sin(a) * r, L = M.speed(q * 1000) / 1000 * (small ? 5.4 : 11); pen.arrow(g, X, Y, X + sin(a) * L, Y - cos(a) * L, MOV, small ? 4 : 7); sat(g, X, Y, s, a); });
    const bx = cx + R + (small ? 12 : 46), bw = x1 - bx, rh = (HH - (small ? 8 : 16)) / 2; [[ISS, '우주정거장', '92분'], [GPS, 'GPS 위성', '12시간']].forEach(([q, n, T], i) => { const y = y0 + i * (rh + (small ? 8 : 16)), v = M.speed(q * 1000), f = -M.us(M.fast(q * 1000)); card(g, bx, y, bw, rh); const l = bx + (small ? 9 : 20); pen.text(g, small ? n : `${n} (높이 ${kmn(q)})`, l, y + rh * .19, px, {al: 'left', halo: 0, w: 600}); pen.text(g, small ? `초속 ${trim(v / 1000, 1)} km` : `초속 ${trim(v / 1000, 1)} km, 한 바퀴에 ${T}`, l, y + rh * .43, px, {al: 'left', halo: 0, c: MOV, w: 600}); const ww = (bw - (small ? 72 : 150)) * f / 28.3; pen.box(g, l, y + rh * .66, max(3, ww), rh * .17, 3, MOV); pen.text(g, `−${trim(f, 1)}${small ? '' : ' μs'}`, l + max(3, ww) + (small ? 6 : 12), y + rh * .745, small ? 14 : 20, {al: 'left', halo: 0, c: MOV, w: 600}); });
  };
  /* 2-4. 높이에 따른 두 몫 */
  const curves = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 15; plain(g, w, h, m, '#eaeef9', '#fbfcfe'); card(g, x0, y0, W, HH); const l = small ? 34 : 58, X = q => x0 + l + (W - l - (small ? 10 : 26)) * q / 25000, Y = v => y0 + (small ? 22 : 34) + (HH - (small ? 44 : 70)) * (54 - v) / 90, D = f => Array.from({length: 101}, (_, i) => { const q = 25000 * (i / 100) ** 1.6; return [X(q), Y(M.us(f(q * 1000)))]; }), t = still ? 99 : m.t % 9;
    for (const v of [-20, 20, 40]) { pen.line(g, [[X(0), Y(v)], [X(25000), Y(v)]], '#eceff5', 1.2); pen.text(g, sg(v, 0), X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } pen.line(g, [[X(0), Y(54)], [X(0), Y(-36)]], '#8b97a2', 1.8); pen.line(g, [[X(0), Y(0)], [X(25000), Y(0)]], '#5d6a77', small ? 2 : 2.8); pen.text(g, '0', X(0) - (small ? 5 : 9), Y(0), px, {al: 'right', halo: 0, w: 600});
    for (const q of [1e4, 2e4]) pen.text(g, small ? (q === 1e4 ? '1만 km' : '2만 km') : kmn(q), X(q), Y(-36) + (small ? 9 : 14), px, {halo: 0, c: C.soft}); pen.text(g, small ? '하루에 μs' : '하루에 어긋나는 시간 (μs)', x0 + (small ? 7 : 14), y0 + (small ? 11 : 17), px, {al: 'left', halo: 0, w: 600});
    const A = D(M.high), B = D(M.fast), N = D(M.net); A.c = HI; B.c = MOV; N.c = NET; const cut = (q, k) => { if (k > 0) pen.line(g, q.slice(0, max(2, round(q.length * clamp(k, 0, 1)))), q.c, small ? 2.8 : q === N ? 5.4 : 3.6); }; cut(A, t / 1.2); cut(B, (t - 1.4) / 1.2); cut(N, (t - 2.8) / 1.4);
    if (t > 1.2) pen.text(g, small ? '높이 몫' : '높아서 빨라지는 몫', X(small ? 7000 : 6200), Y(M.us(M.high(7e6))) - (small ? 14 : 26), px, {al: 'right', c: HIT, w: 600}); if (t > 2.6) pen.text(g, small ? '속력 몫' : '움직여서 느려지는 몫', X(12500), Y(M.us(M.fast(1.25e7))) + (small ? 12 : 20), px, {c: MOV, w: 600}); if (t > 4.2) { pen.text(g, '더한 값', X(13500), Y(M.us(M.net(1.35e7))) + (small ? 14 : 22), px, {c: NET, w: 600}); }
    if (t > 4.4) for (const [q, n, dx, dy, al] of [[ISS, small ? '우주정거장 −24.7' : '우주정거장 −24.7', 12, 8, 'left'], [3185.5, small ? '비김' : '여기서 비겨요', 12, 13, 'left'], [GPS, small ? 'GPS +38.5' : 'GPS +38.5', 0, 20, 'center']]) { const x = X(q), y = Y(M.us(M.net(q * 1000))); pen.dot(g, x, y, small ? 5 : 9, '#fff'); pen.dot(g, x, y, small ? 3.6 : 6.4, NET); pen.text(g, n, x + (al === 'left' ? (small ? 8 : 15) : 0), y + (small ? dy * .8 : dy * 1.2), px, {al, c: NET, w: 600}); }
  };
  /* 2-5. 지도 위에서 번지는 오차 */
  const map = (g, w, h, m, o = {}) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13.5 : 17, T = still ? 24 : o.t ?? clamp((m.t % 8 - .6) * 4.4, 0, 24), km = 11.54 * T / 24, cx = x0 + W * .52, cy = y0 + HH * .5, Z = o.q || o.t !== undefined ? 8 : 1, U = HH * .47 / 11.54 * Z, bar = Z > 1 ? 1 : 5; g.save(); g.beginPath(); g.roundRect(x0, y0, W, HH, 12); g.clip(); pen.box(g, x0, y0, W, HH, 0, '#eef1ea'); 
    for (const [a, b, u, v] of [[.12, .2, .13, .22], [.86, .82, .12, .24], [.8, .14, .1, .14], [.3, .86, .09, .12]]) { g.beginPath(); g.ellipse(x0 + a * W, y0 + b * HH, u * W, v * HH, .3, 0, 7); g.fillStyle = '#cfe3c1'; g.fill(); } const Rv = [[x0 - 10, y0 + HH * .62], [x0 + W * .18, y0 + HH * .56], [x0 + W * .36, y0 + HH * .7], [x0 + W * .6, y0 + HH * .74], [x0 + W * .78, y0 + HH * .56], [x1 + 10, y0 + HH * .6]]; pen.line(g, Rv, '#a9d0ee', small ? 14 : 30);
    for (const q of [[[.02, .3], [.3, .4], [.52, .5], [.76, .36], [1, .34]], [[.2, 0], [.3, .4], [.34, 1]], [[.62, 0], [.52, .5], [.56, 1]], [[.86, 0], [.76, .36], [.9, 1]], [[0, .84], [.34, .92], [.56, .9], [1, .8]]]) { const p = q.map(([a, b]) => [x0 + a * W, y0 + b * HH]); pen.line(g, p, '#d3d8dd', small ? 5 : 11); pen.line(g, p, '#fff', small ? 3 : 7); }
    if (o.q) { pen.text(g, '?', cx + HH * .24, cy - HH * .16, small ? 34 : 60, {w: 600, c: DIS}); } else { g.beginPath(); g.arc(cx, cy, km * U, 0, 7); g.fillStyle = 'rgba(200,70,45,.16)'; g.fill(); g.strokeStyle = DIS; g.lineWidth = small ? 2 : 3.4; g.stroke(); if (km * U > 24) { pen.arrow(g, cx, cy, cx + km * U * .94, cy - km * U * .3, DIS, small ? 4 : 7); } } g.restore();
    g.save(); g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 6; pen.dot(g, cx, cy, small ? 7 : 13, '#fff'); g.restore(); pen.dot(g, cx, cy, small ? 5 : 9.5, '#2f6fbf'); pen.chip(g, o.q ? '1시간 뒤' : T < .5 ? '시계를 맞춘 직후' : `${trim(T, 0)}시간 뒤 ${dist(km)}`, cx, y0 + (small ? 16 : 28), px + (small ? 0 : 2), {c: DIS, W: w}); const bx = x0 + (small ? 10 : 22), by = y1 - (small ? 12 : 22); pen.span(g, bx, by, bx + bar * U, by, C.ink, small ? 2 : 3, small ? 4 : 6); pen.text(g, `${bar} km`, bx + bar * U / 2, by - (small ? 11 : 18), px, {w: 600}); pen.text(g, small ? '진짜 자리' : '진짜 자리', cx - (small ? 11 : 20), cy + (small ? 13 : 24), small ? 13 : 15, {al: 'right', w: 600, c: LOW});
  };
  const mapStep = (g, w, h, m, o) => {
    const {small} = m; plain(g, w, h, m, '#e8effa', '#fbfcfe'); if (small || o.q || o.t !== undefined) return map(g, w, h, m, o); const {x0, x1, y0, y1} = area(m), W = x1 - x0; map(g, w, h, {...m, A: {...m.A, x0: x0 + W * .36 - 0}}, o);
    const cw = W * .35; card(g, x0, y0, cw, y1 - y0); const cx = x0 + cw / 2, ys = y0 + 52, yp = y1 - 150; sat(g, cx, ys, 17); const u = still ? .5 : (m.t * .5) % 1; pen.line(g, [[cx, ys + 22], [cx, yp - 34]], 'rgba(224,154,0,.35)', 3, [6, 6]); flash(g, cx, mix(ys + 26, yp - 36, u), 40); pen.box(g, cx - 15, yp - 28, 30, 54, 6, '#3b4a5c'); pen.box(g, cx - 12, yp - 22, 24, 40, 2, '#cfe4f8'); pen.text(g, '거리 = c × 걸린 시간', cx, yp + 56, 17, {halo: 0, w: 600}); pen.text(g, '1 μs 틀리면 300 m', cx, yp + 86, 17, {halo: 0, w: 600, c: DIS}); pen.text(g, '38.5 μs 틀리면 11.5 km', cx, yp + 114, 17, {halo: 0, w: 600, c: DIS});
  };
  /* 2-6. 미리 늦춘 시계 */
  const fix = (g, w, h, m) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, HH = y1 - y0, px = small ? 13 : 16, gap = small ? 6 : 18, cw = (W - gap) / 2, k = still ? 1 : ease(clamp((m.t % 7 - .8) / 2.2, 0, 1)), day = still ? 1 : clamp((m.t % 7 - 3) / 3, 0, 1); space(g, w, h); veil(g, m.A.x0, h);
    [['그대로 올리면', '10.23', '10.23000000457', 38.5, DIS], ['미리 늦춰 올리면', '10.22999999543', '10.23', 0, HGT]].forEach(([n, a, b, d, c], i) => {
      const x = x0 + i * (cw + gap), cx = x + cw / 2, gy = y0 + HH * .86, ty = y0 + HH * .34, big = small ? 13.5 : 21; card(g, x, y0, cw, HH, 'rgba(255,255,255,.93)'); pen.text(g, n, cx, y0 + (small ? 13 : 24), px + 1, {halo: 0, w: 600, c}); const y = mix(gy - (small ? 24 : 46), ty + (small ? 8 : 14), k); pen.line(g, [[cx, gy - (small ? 22 : 40)], [cx, ty + 10]], 'rgba(90,120,170,.3)', small ? 1.6 : 2.4, [4, 5]); pen.line(g, [[x + (small ? 10 : 24), gy - (small ? 12 : 26)], [x + cw - (small ? 10 : 24), gy - (small ? 12 : 26)]], '#94bf80', small ? 4 : 8); sat(g, cx, y, small ? 8 : 15);
      pen.text(g, small ? `땅 ${a}` : `땅에서 ${a} MHz`, cx, gy + (small ? 3 : 8), big, {halo: 0, w: 600, c: i ? MOV : C.ink}); if (k > .95) { pen.text(g, small ? `궤도 ${b}` : `궤도에서 ${b} MHz`, cx, ty - (small ? 14 : 24), big, {halo: 0, w: 600, c: i ? HGT : HIT}); pen.chip(g, d ? `하루에 +${trim(d * day, 1)} μs` : '하루에 0 μs', cx, mix(ty, gy, .5) + (small ? 4 : 0), px + (small ? 0 : 2), {c, W: x + cw}); }
    });
  };
  /* 2-7. 지구와 궤도(실제 비율)와 두 몫 */
  const og = m => { const {small} = m, {x0, x1, y0, y1} = area(m), W = x1 - x0, cw = W * (small ? .57 : .56), U = cw / (6371 * 1.35 + 36000 + 3400); return {x0, x1, y0, y1, W, cw, U, cx: x0 + 6371 * U * 1.12, cy: (y0 + y1) / 2}; };
  const orbit = (g, w, h, m, o = {}) => {
    const {small, s} = m, G = og(m), {x0, x1, y0, y1, U, cx, cy} = G, HH = y1 - y0, px = small ? 13.5 : 17, r = (6371 + s.h) * U; space(g, w, h); g.beginPath(); g.arc(cx, cy, r, -1.25, 1.25); g.strokeStyle = 'rgba(70,95,150,.55)'; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]); veil(g, m.A.x0, h); earth(g, cx, cy, 6371 * U); const X = cx + r; pen.line(g, [[cx + 6371 * U, cy], [X, cy]], HGT, small ? 2.4 : 4); pen.arrow(g, X, cy - (small ? 8 : 14), X, cy - (small ? 8 : 14) - M.speed(s.h * 1000) / 1000 * (small ? 6 : 12), MOV, small ? 5 : 8); sat(g, X, cy, small ? 8 : 15, PI / 2);
    pen.chip(g, kmn(s.h), clamp((cx + 6371 * U + X) / 2, cx + 6371 * U * .3 + (small ? 30 : 50), w), cy + (small ? 27 : 46), px, {c: HGT, W: w}); if (!small || s.h > 2500) pen.text(g, `초속 ${num(M.speed(s.h * 1000) / 1000, 1)} km`, X - (small ? 0 : 0), cy - (small ? 70 : 128), small ? 13 : 16, {c: MOV, w: 600}); else pen.text(g, `초속 ${num(M.speed(s.h * 1000) / 1000, 1)} km`, X + 4, cy - 70, 13, {c: MOV, w: 600});
    const bx = x0 + G.cw + (small ? 6 : 16), bw = x1 - bx; card(g, bx, y0, bw, HH); pen.text(g, small ? '하루에 μs' : '하루에 어긋나는 시간 (μs)', bx + bw / 2, y0 + (small ? 12 : 22), small ? 13 : 15, {halo: 0, w: 600}); if (o.q) { pen.text(g, '?', bx + bw / 2, y0 + HH * .55, small ? 34 : 64, {halo: 0, c: NET, w: 600}); return; } tug(g, bx + (small ? 4 : 12), y0 + HH * .64, bw - (small ? 8 : 24), HH * .43 / 54, UH(s), UF(s), m);
  };
  /* 문제: 멈춰 보이는 위성 */
  const geo = (g, w, h, m, ans) => {
    const {small} = m, {x0, x1, y0, y1} = area(m), HH = y1 - y0, px = small ? 13.5 : 17; space(g, w, h); veil(g, m.A.x0, h); const cx = x0 + (x1 - x0) * (small ? .4 : .42), cy = y0 + HH / 2, R = HH * .13, r = HH * .42, a = -(still ? .5 : m.t * .35); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.strokeStyle = 'rgba(70,95,150,.5)'; g.lineWidth = small ? 1.6 : 2.4; g.setLineDash([6, 6]); g.stroke(); g.setLineDash([]); g.save(); g.translate(cx, cy); g.rotate(a); earth(g, 0, 0, R); pen.line(g, [[R, 0], [r, 0]], 'rgba(224,154,0,.7)', small ? 2 : 3, [5, 5]); pen.area(g, [[R * .96, -R * .14], [R * 1.22, 0], [R * .96, R * .14]], DIS); g.restore();
    const X = cx + cos(a) * r, Y = cy + sin(a) * r; if (ans) pen.arrow(g, X, Y, X + sin(a) * (small ? 40 : 84), Y - cos(a) * (small ? 40 : 84), MOV, small ? 5 : 9); sat(g, X, Y, small ? 8 : 16, a); const tx = cx + r + (small ? 12 : 40); pen.text(g, small ? '북극 쪽에서 본' : '북극 쪽에서 내려다본', tx, y0 + HH * .16, small ? 13 : 16, {al: 'left', c: C.soft}); pen.text(g, '지구와 위성', tx, y0 + HH * .16 + (small ? 17 : 26), small ? 13 : 16, {al: 'left', c: C.soft}); if (ans) { pen.chip(g, '초속 3.1 km', tx, cy, px, {al: 'left', c: MOV, W: w}); pen.chip(g, '하루 −4.5 μs', tx, cy + (small ? 34 : 56), px, {al: 'left', c: MOV, W: w}); } else pen.text(g, '속력 몫 ?', tx, cy, small ? 16 : 24, {al: 'left', c: MOV, w: 600});
  };
  const word = s => (UN(s) > 0 ? '빨라요' : '느려요');
  const gps = {
    k: '위성 시계', nick: '위성 시계',
    s: {h: GPS}, b: {h: GPS}, act: 'h', cols: '1.05fr 1fr 1.05fr 1fr',
    n: {
      h: {i: 1, at: [0, .5], n: '위성의 높이', u: 'km', min: 400, max: 36000, step: 200, x0: 0, d: 0, fmt: x => round(x).toLocaleString('en-US'), c: HGT, tag: () => ''},
      W: {at: [1, 0], n: '높아서 빨라지는 몫', u: 'μs', c: HI, t: HIT, fmt: x => sg(x), f: UH, lo: () => 0, hi: () => 60, tag: () => '', e: s => `${tint(FRA, trim(M.mean(KM(s)), 2))} × ${tint(HGT, 'h')} ÷ c²`},
      S: {at: [1, 1], n: '움직여서 느려지는 몫', u: 'μs', c: MOV, fmt: x => sg(x), f: UF, lo: () => -30, hi: () => 0, tag: () => '', e: s => `−(${trim(M.speed(KM(s)) / 1000, 1)} km/s)² ÷ 2c²`},
      N: {at: [2, .5], n: '하루에 어긋남', u: 'μs', c: NET, fmt: x => sg(x), f: UN, lo: () => -30, hi: () => 52, tag: () => '', e: s => `${tint(HIT, sg(UH(s)))} ${tint(MOV, sg(UF(s)))}`},
      X: {at: [3, .5], n: 'c를 곱하면', u: 'km', d: 1, c: DIS, f: s => M.off(KM(s)), lo: () => 0, hi: () => 15, tag: () => '', e: s => `${tint(NET, trim(abs(UN(s)), 1))} μs × c`},
    },
    l: [['h', 'W'], ['h', 'S'], ['W', 'N', '빨라져요'], ['S', 'N', '느려져요'], ['N', 'X', '거리로 바꿔요']],
    touch(m) { m.t = max(m.t, 1); },
    steps: [
      {
        k: '예상', h: '우주정거장의 시계는<br>땅의 시계보다 빨리 갈까요?', p: '우주정거장은 400 km 높이에서 초속 7.7 km로 돌아요. 높은 곳의 시계는 빨리 가고, 움직이는 시계는 느리게 가지요.',
        s: {h: ISS}, b: {h: ISS}, show: [], lit: [], fix: 1, ui: {iss: 1}, ask: ['높으니 빨리 간다', '움직이니 느리게 간다', '비겨서 똑같이 간다'],
        a: {h: '하루에 약 25 μs씩<br>느리게 가요', show: [], ui: {iss: 1, ans: 1}, p: ['높아서 빨라지는 몫도 있지만 +3.6 μs뿐이에요. 너무 빨리 돌아서 느려지는 몫 −28.3 μs가 이겨요. 여섯 달이면 약 0.005초예요.', '맞아요. 느려지는 몫 −28.3 μs가 빨라지는 몫 +3.6 μs를 이겨요. 여섯 달 지내면 약 0.005초 덜 늙어요.', '비기지 않아요. 느려지는 몫 −28.3 μs가 빨라지는 몫 +3.6 μs를 이겨요. 여섯 달이면 약 0.005초예요.']},
        go: 'GPS 위성은?',
      },
      {
        k: '높이 몫', h: 'GPS 위성은 높아서<br>하루에 46 μs 빨라져요', p: '아주 높이 오르면 중력이 점점 약해져요. 그래서 조금씩 올라가며 gh를 더해요. GPS 위성까지의 평균 중력은 2.35 m/s²이고, 이 값으로 gh/c²을 셈하면 하루에 +45.7 μs예요.',
        s: {h: GPS}, b: {h: GPS}, show: ['W'], lit: ['h', 'W'], fix: 1, ui: {pile: 1},
      },
      {
        k: '속력 몫', h: '움직여서 느려지는 몫은<br>하루에 7 μs예요', p: '높은 궤도일수록 천천히 돌아요. 속력이 절반이면 느려지는 몫은 4분의 1이에요. 그 몫은 v²/2c²이고, GPS 위성은 초속 3.9 km라서 −7.2 μs예요.',
        s: {h: GPS}, b: {h: GPS}, show: ['W', 'S'], lit: ['h', 'S'], fix: 1, ui: {orbits: 1},
      },
      {
        k: '두 몫', h: '둘을 더하면<br>하루에 38.5 μs 빨라요', p: '+45.7과 −7.2를 더해요. 낮은 궤도에서는 속력 몫이 이기고, 높은 궤도에서는 높이 몫이 이겨요. 모두 땅의 시계를 기준으로 한 값이고, 지구의 자전(하루 약 0.1 μs)은 뺐어요.',
        s: {h: GPS}, b: {h: GPS}, show: ['W', 'S', 'N'], lit: ['W', 'S', 'N'], fix: 1, ui: {curves: 1},
      },
      {
        k: '거리', h: '고치지 않으면 하루에<br>약 11.5 km어치 어긋나요', p: '빛의 속력을 곱한 단순한 셈이에요. 실제로는 모든 위성이 똑같이 어긋난 몫은 위치를 구할 때 서로 지워져요. 그래도 위성의 시계가 땅과 맞아야 위성의 자리를 제대로 알 수 있어요.',
        s: {h: GPS}, b: {h: GPS}, lit: ['N', 'X'], fix: 1, ui: {map: 1},
      },
      {
        k: '고치기', h: '그래서 쏘기 전에<br>시계를 일부러 늦춰요', p: '땅에서 10.23 MHz여야 할 시계를 10.22\u2060999999543 MHz로 맞춰 올려요. 궤도에 오르면 빨라져서 땅에서 볼 때 딱 10.23 MHz가 돼요.',
        s: {h: GPS}, b: {h: GPS}, lit: ['N'], fix: 1, ui: {fix: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (abs(UN(s)) < 1 ? `${kmn(s.h)} 높이에서는<br>두 몫이 거의 비겨요` : `${kmn(s.h)} 높이의 시계는<br>하루에 ${trim(abs(UN(s)), 1)} μs ${word(s)}`), p: '위성을 끌어 높이를 바꿔 보세요. 지구와 궤도의 크기는 실제 비율이에요. 더해 가는 값은 <b>GM/c² × (1/R − 1/r) − v²/2c²</b>이에요. r은 지구 중심에서 잰 거리예요.',
        s: {h: 10000}, b: {h: 10000}, ui: {orbit: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 몫이 비기는 높이를<br>찾아보세요', p: '지구의 반지름은 6,371 km예요. 하루에 1 μs 안쪽으로 맞추면 돼요.',
            s: {h: 1000}, b: {h: 1000}, show: [], ui: {orbit: 1, k: 1, q: 1}, after: {q: 0}, btn: '하루 뒤 견주기',
            ok: m => abs(UN(m.s)) < 1, yes: '맞았어요. 약 3,200 km예요', yp: '지구 반지름의 딱 절반이에요. 1/R − 1/r = 1/(2r)을 풀면 r = 1.5R이 나와요. 이보다 낮으면 느려지고 높으면 빨라져요.',
            no: ({s}) => `하루에 ${trim(abs(UN(s)), 1)} μs ${word(s)}. ${UN(s) < 0 ? '속력 몫이 더 커요.' : '높이 몫이 더 커요.'}`,
          },
          {
            h: '1시간만 고치지 않으면<br>몇 m어치가 어긋날까요?', p: '하루에 38.5 μs 어긋나요. 빛의 속력을 곱하는 단순한 셈으로 구해요.',
            s: {h: GPS}, b: {h: GPS}, show: [], fix: 1, ui: {map: 1, q: 1}, after: {q: 0, hour: 1}, ask: ['약 20 m', '약 480 m', '약 11 km'], ok: 1,
            yes: '맞았어요. 약 480 m예요', yp: '38.5 ÷ 24 = 1.6 μs이고, 빛은 1 μs에 300 m를 가요. 1.6 × 300 = 480 m예요.',
            why: ['1분 동안보다는 크고 하루보다는 작은 값이에요. 나눈 수를 다시 보세요.', '', '그건 하루 동안 어긋난 값이에요.'],
          },
          {
            h: '하늘에 멈춰 보이는 위성은<br>속력 몫이 0일까요?', p: '35,800 km 높이의 정지 위성은 늘 같은 하늘에 떠 있어요.',
            s: {h: 36000}, b: {h: 36000}, show: [], lit: [], keep: 1, fix: 1, ui: {geo: 1}, after: {ans: 1}, ask: ['멈췄으니 0이다', '0이 아니고 느려진다', '0이 아니고 빨라진다'], ok: 1,
            yes: '맞았어요. 느려지는 몫이 있어요', yp: '지구가 도는 것과 같은 빠르기로 함께 돌 뿐이에요. 초속 3.1 km로 날고 있어서 하루에 4.5 μs 느려져요. 높이 몫이 +51 μs라서 더하면 빨라요.',
            why: ['땅에서 보면 멈춘 듯해요. 우주에서 내려다보면 위성은 어떻게 움직일까요?', '', '더한 값은 빨라지지만 속력 몫만 물었어요. 움직이면 시계는 어느 쪽으로 갈까요?'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = og(m); return [{id: 'h', x: G.cx + (6371 + m.s.h) * G.U, y: G.cy, r: 32}]; },
    pull(m, id, x) { const G = og(m); m.set({h: clamp(round(((x - G.cx) / G.U - 6371) / 200) * 200, 400, 36000)}, 'h'); },
    draw(g, w, h, m) {
      const {ui, small} = m;
      if (ui.iss) iss(g, w, h, m, ui.ans); else if (ui.pile) pile(g, w, h, m); else if (ui.orbits) orbits(g, w, h, m); else if (ui.curves) curves(g, w, h, m); else if (ui.map) mapStep(g, w, h, m, ui.q ? {q: 1} : ui.hour ? {t: 1} : {}); else if (ui.fix) fix(g, w, h, m); else if (ui.geo) geo(g, w, h, m, ui.ans); else orbit(g, w, h, m, {q: ui.q});
      for (const k of gps.knobs(m)) pen.knob(g, k.x, k.y + (small ? 0 : 0), HGT, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 13);
    },
  };
  Flow.add('G4-04', {parts: [high, gps]});
})();
