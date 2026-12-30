/* G2-05 정전기 차폐
   ① 금속 상자: 번개 구름 아래의 자동차와 상자. 화면은 단면이고 겉면의 전하는 G2-05-model.js 가 정확히 푼다. 거리 단위는 차 m, 상자는 한 변이 2
   ② 속 빈 공: 속에 넣은 전하와 안쪽 벽, 바깥 벽의 전하. 거리 단위 cm, 전기력선은 1 nC 마다 8개
   자주는 바깥 전기장, 청록은 쏠린 전하가 만든 전기장, 주황은 속의 전기장. +는 붉은색, −는 푸른색 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_05;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, atan2, hypot, sign} = Math;
  const POS = C.red, NEG = '#2a6fb0', EF = C.plum, BACK = '#127a78', INN = C.orange, INT = C.orangeT, SURF = C.green, GREY = '#76838f', SOFTE = 'rgba(160,58,148,.55)';
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const ease = k => { const q = clamp(k, 0, 1); return q * q * (3 - 2 * q); };
  const oval = (g, x, y, a, b, c, t = 0) => { g.beginPath(); g.ellipse(x, y, a, b, t, 0, 7); g.fillStyle = c; g.fill(); };
  const lab = (g, w, h) => pen.fade(g, 0, 0, w, h, '#ebe5f8', '#fbfafe');
  const veil = (g, m, h) => {
    const x = m.A.x0; if (!x) return;
    let s = g.createLinearGradient(0, 0, 0, 78); s.addColorStop(0, 'rgba(236,230,248,1)'); s.addColorStop(.62, 'rgba(236,230,248,.94)'); s.addColorStop(1, 'rgba(236,230,248,0)'); g.fillStyle = s; g.fillRect(0, 0, m.w, 78);
    s = g.createLinearGradient(x - 50, 0, x + 24, 0); s.addColorStop(0, 'rgba(250,249,254,1)'); s.addColorStop(1, 'rgba(250,249,254,0)'); g.fillStyle = 'rgb(250,249,254)'; g.fillRect(0, 0, x - 49, h); g.fillStyle = s; g.fillRect(x - 50, 0, 74, h);
  };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.5) * r, y + sin(a + 2.5) * r], [x + cos(a - 2.5) * r, y + sin(a - 2.5) * r]], c);
  const sgn = (g, x, y, r, q, c, w) => { const k = w || max(1.4, r * .42), col = c || (q > 0 ? POS : NEG); pen.line(g, [[x - r, y], [x + r, y]], col, k); if (q > 0) pen.line(g, [[x, y - r], [x, y + r]], col, k); };
  /* 동그란 전하 알갱이 */
  const bit = (g, x, y, r, q) => { pen.dot(g, x, y, r + 1.2, 'rgba(255,255,255,.9)'); pen.dot(g, x, y, r, q > 0 ? POS : NEG); sgn(g, x, y, r * .56, q, '#fff', max(1.2, r * .3)); };
  const bead = (g, x, y, r, q) => { const c = q > 0 ? ['#f0a297', '#d64a38', '#ad2f20'] : q < 0 ? ['#a9cdf0', '#3c82c6', '#1f5790'] : ['#f2f4f6', '#b9c3cc', '#8794a1']; g.save(); g.shadowColor = 'rgba(50,30,90,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 2; pen.dot(g, x, y, r, c[1]); g.restore(); const s = g.createRadialGradient(x - r * .4, y - r * .5, r * .05, x, y, r); s.addColorStop(0, c[0]); s.addColorStop(.55, c[1]); s.addColorStop(1, c[2]); pen.dot(g, x, y, r, s); if (q) sgn(g, x, y, r * .5, q, '#fff', max(1.8, r * .26)); };
  /* 전기력선 하나(화면 좌표). 가운데쯤에 화살촉 */
  const flow = (g, m, p, c = SOFTE, k = .5, wd) => {
    if (p.length < 2) return; const {small} = m; pen.line(g, p, c, wd || (small ? 1.6 : 2.4));
    let L = 0; const S = [0]; for (let i = 1; i < p.length; i++) S.push(L += hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); if (L < 18) return;
    const t = L * k; let i = 1; while (i < p.length - 1 && S[i] < t) i++; const a = p[max(0, i - 1)], b = p[i]; head(g, b[0], b[1], atan2(b[1] - a[1], b[0] - a[0]), small ? 4.4 : 7.4, c);
  };

  /* ══ 1. 금속 상자 ══ */
  const KIND = ['종이', '철망', '금속'], BK = s => s.E - M.left(s.w, s.E), IN = s => M.left(s.w, s.E), kv = v => trim(abs(v) < 1e-9 ? 0 : v, 2);
  const memo = {}, keep = (k, f) => memo[k] || (memo[k] = f());
  /* 차를 둘러싼 전기력선: 땅에서 온 선은 바닥에서 끝나고, 지붕에서 같은 수만큼 다시 나간다 */
  const carLines = (o, gap) => {
    const F = M.flux(o), n = floor(F / gap), L = Array.from({length: n}, (_, i) => (F - (n - 1) * gap) / 2 + i * gap), pace = (x, y) => (y > 2.4 ? .16 : .07), out = [], at = s => M.spot(o, s, .012);
    const lo = M.split(o, -1, L).map(s => M.trace(o.E, ...at(s), -1, (x, y) => y <= 0, pace, 200).p.reverse()); M.split(o, 1, L).forEach(s => out.push(M.trace(o.E, ...at(s), 1, (x, y) => y > 4.6, pace, 200).p)); lo.forEach(p => out.push(p));
    const xs = lo.map(p => p[0][0]); for (const d of [-1, 1]) { let x = d < 0 ? min(...xs) : max(...xs), s = 0; while (abs(x) < 6.4) { const e = o.E(x, 1e-6)[1]; s += e * .02; x += d * .02; if (s >= gap) { s = 0; out.push(M.trace(o.E, x, .001, 1, (a, y) => y > 4.6 || o.inside(a, y), pace, 200).p); } } }
    return out;
  };
  /* 상자 둘레: w 0 종이, 1 철망(n 살), 2 금속. 위아래 · 좌우가 대칭이라 4분의 1만 계산한다 */
  const boxLines = (w, gap, n = 20) => keep(`b${w}-${gap.toFixed(3)}-${n}`, () => {
    const out = [], o = w === 2 ? M.box() : w === 1 ? M.net(n) : null, pace = (x, y) => (y < -3 ? .35 : y < -1.6 ? .1 : .06);
    for (let k = 0; (k + .5) * gap < 7; k++) {
      const x = (k + .5) * gap; let p, hit = 0;
      if (!o) { for (const s of [x, -x]) out.push(Array.from({length: 41}, (_, i) => [s, -5 + i / 4])); continue; }
      const t = M.trace(o.E, x, -9, 1, (a, b) => { if (w === 2 ? o.inside(a, b) : o.hit(a, b) >= 0) return 1; return b >= 0 ? 2 : 0; }, pace, 260); p = t.p.filter(q => q[1] > -5.4); hit = t.end === 1; if (!hit) p[p.length - 1] = [p[p.length - 1][0], 0];
      const up = p.map(([a, b]) => [a, -b]).reverse(); if (!hit) up.shift(); for (const s of [1, -1]) { const f = L => L.map(([a, b]) => [a * s, b]); if (hit) out.push(f(p), f(up)); else out.push(f([...p, ...up])); }
    }
    return out;
  });
  /* 쏠린 전하만 만드는 전기장 */
  const ownLines = () => keep('own', () => { const o = M.box(), F = M.flux(o), n = 10; return M.split(o, 1, Array.from({length: n}, (_, i) => F * (i + .5) / n)).map(s => M.trace(o.raw, ...M.spot(o, s, .012), 1, (x, y) => o.inside(x, y) || abs(x) > 7 || abs(y) > 7, () => .09, 260).p); });
  /* 겉면의 ± 자리 n 쌍. k 가 0 이면 아직 제자리, 1 이면 다 옮겨 갔다 */
  const seats = (o, n, id) => keep(`s${id}${n}`, () => { const F = M.flux(o), L = Array.from({length: n}, (_, i) => F * (i + .5) / n), N = o.P.length, up = M.split(o, 1, L), dn = M.split(o, -1, L); return up.map((a, i) => { let b = dn[n - 1 - i]; if (i < n / 2) { while (b > a) b -= N; while (b < a - N) b += N; } else { while (b < a) b += N; while (b > a + N) b -= N; } return [a, b]; }); });
  const charges = (g, m, o, Q, n, id, k = 1, off = -.05, r) => { const R = r || (m.small ? 3.6 : 6.6); for (const [a, b] of seats(o, n, id)) { if (k > .04) { const p = M.spot(o, a, off); bit(g, Q.X(p[0]), Q.Y(p[1]), R, 1); } const q = M.spot(o, mix(a, b, k), off); if (k > .04) bit(g, Q.X(q[0]), Q.Y(q[1]), R, -1); } };

  const road = m => { const {A, small, w, h} = m, W = w - A.x0, U = min(W / 5.5, (h - A.y0) / (small ? 2.9 : 3.05)), gy = h - (small ? 22 : 40); return {U, cx: A.x0 + W * .5, gy, X: x => A.x0 + W * .5 + x * U, Y: y => gy - y * U, base: A.y0 + (small ? 16 : 34)}; };
  /* 하늘과 땅 */
  const sky = (g, m, Q, o = {}) => {
    const {small, w, h, A} = m, x0 = A.x0 ? A.x0 - 60 : 0, y = Q.base, n = small ? 7 : 10;
    pen.fade(g, x0, Q.gy, w - x0, h - Q.gy, '#cfc3ad', '#e4dccb'); pen.line(g, [[x0, Q.gy], [w, Q.gy]], '#9c8d70', small ? 1.6 : 2.6);
    if (!o.bare) for (let i = 0; i < n; i++) sgn(g, mix(x0 + 20, w - 14, (i + .5) / n), Q.gy + (small ? 11 : 20), small ? 3.2 : 5.6, 1);
    g.save(); g.beginPath(); g.rect(x0, 0, w - x0, h); g.clip(); const c = '#a5a1bd'; for (let i = 0; i < 9; i++) { const x = mix(x0, w, (i + .5) / 9), r = (small ? 24 : 58) * (1 + .22 * sin(i * 2.3)); oval(g, x, y - r * .52, r * 1.35, r * .62, c); } pen.box(g, x0, 0, w - x0, max(2, y - (small ? 12 : 30)), 0, c);
    for (let i = 0; i < n; i++) sgn(g, mix(x0 + 20, w - 14, (i + .5) / n), y - (small ? 4 : 9), small ? 3.2 : 5.6, -1, '#24598f'); g.restore();
  };
  const smooth = (g, P, c) => { g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p))); g.closePath(); if (c) { g.fillStyle = c; g.fill(); } };
  /* 옆에서 본 승용차. o.soft 면 지붕이 천 */
  const drawCar = (g, m, Q, o = {}) => {
    const {small} = m, {X, Y, U} = Q, F = L => L.map(([x, y]) => [X(x), Y(y)]), wd = o.thin ? 1 : small ? 1.4 : 2.4, body = F(M.CAR);
    oval(g, X(0), Y(0) + U * .02, U * 2.3, U * .07, 'rgba(60,50,40,.28)');
    if (o.soft) { smooth(g, body, '#d9bf93'); g.strokeStyle = '#9b7a45'; g.lineWidth = wd; g.stroke(); g.save(); smooth(g, body); g.clip(); for (let i = -9; i < 9; i++) pen.line(g, F([[i * .13, .9], [i * .13 + .1, 1.6]]), 'rgba(120,90,40,.18)', 1.2); g.restore(); smooth(g, F(M.LOW)); } else smooth(g, body);
    const s = g.createLinearGradient(0, Y(1.5), 0, Y(.3)); s.addColorStop(0, '#f1f4f7'); s.addColorStop(.42, '#d3dbe3'); s.addColorStop(.6, '#c1cbd5'); s.addColorStop(1, '#93a1af'); g.fillStyle = s; g.fill(); g.strokeStyle = '#64727f'; g.lineWidth = wd; g.stroke();
    /* 창과 사람 */
    const W1 = F([[0, 1.03], [0, 1.37], [.44, 1.36], [.98, 1.03]]), W2 = F([[-.14, 1.03], [-.14, 1.38], [-.8, 1.4], [-1.36, 1.06]]);
    for (const q of [W1, W2]) { pen.area(g, q, '#eef7fc'); }
    if (!o.thin) { g.save(); smooth(g, W1); g.clip(); oval(g, X(.24), Y(.93), U * .2, U * .16, '#4f7f6a'); oval(g, X(.27), Y(1.17), U * .085, U * .1, '#e3b993'); oval(g, X(.25), Y(1.22), U * .092, U * .07, '#4a3a30'); pen.line(g, F([[.62, 1.02], [.52, 1.13]]), '#46535f', small ? 1.6 : 3.4); pen.box(g, X(-.02), Y(1.22), U * .1, U * .3, 3, '#7a8794'); g.restore(); }
    for (const q of [W1, W2]) pen.line(g, [...q, q[0]], '#64727f', wd);
    pen.line(g, F([[-.07, 1.03], [-.07, .4]]), 'rgba(80,95,110,.55)', wd * .8); pen.line(g, F([[1.02, 1], [.98, .4]]), 'rgba(80,95,110,.55)', wd * .8); pen.line(g, F([[-1.3, 1], [-1.02, .5]]), 'rgba(80,95,110,.4)', wd * .8); pen.box(g, X(.02), Y(.88), U * .17, max(2, U * .035), 2, '#7d8b98'); pen.box(g, X(-1.06), Y(.88), U * .17, max(2, U * .035), 2, '#7d8b98');
    oval(g, X(2.15), Y(.72), U * .07, U * .08, '#f6e7a6', .2); oval(g, X(-2.19), Y(.86), U * .055, U * .09, '#d9604f');
    for (const x of [-1.32, 1.34]) { pen.dot(g, X(x), Y(.33), U * .37, '#5b6873'); pen.dot(g, X(x), Y(.32), U * .32, '#2b3036'); pen.dot(g, X(x), Y(.32), U * .19, '#c9d1d9'); for (let i = 0; i < 5; i++) { const a = i * PI * .4 + .3; pen.line(g, [[X(x), Y(.32)], [X(x) + cos(a) * U * .18, Y(.32) + sin(a) * U * .18]], '#8996a3', max(1, U * .035)); } pen.dot(g, X(x), Y(.32), U * .05, '#6c7985'); }
  };
  const plot = (g, m, Q, L, c, k, lim) => { for (let p of L) { if (lim) p = p.filter((q, i) => abs(q[1]) < lim || (p[i - 1] && abs(p[i - 1][1]) < lim) || (p[i + 1] && abs(p[i + 1][1]) < lim)); flow(g, m, p.map(([x, y]) => [Q.X(x), Q.Y(y)]), c, k); } };
  const clipSky = (g, m, Q, f, a = 1) => { g.save(); g.beginPath(); g.rect(m.A.x0 ? m.A.x0 - 60 : 0, Q.base + (m.small ? 3 : 4), m.w, Q.gy - Q.base); g.clip(); g.globalAlpha = a; f(); g.restore(); };
  const bolt = (g, a, b, seed, wd, al) => { const P = [a]; let r = seed; const rnd = () => { r = (r * 9301 + 49297) % 233280; return r / 233280 - .5; }, n = 9, L = hypot(b[0] - a[0], b[1] - a[1]); for (let i = 1; i < n; i++) P.push([mix(a[0], b[0], i / n) + rnd() * L * .26, mix(a[1], b[1], i / n) + rnd() * L * .05]); P.push(b); g.save(); g.globalAlpha = al; pen.line(g, P, 'rgba(250,196,60,.55)', wd * 3.2); pen.line(g, P, '#f0a90c', wd * 1.7); pen.line(g, P, '#fffbe6', wd * .8); g.restore(); };
  /* 번개가 떨어진 차: 전류는 겉면을 따라 양쪽으로 돌아 바퀴 쪽에서 땅으로 간다 */
  const strike = (g, w, h, m) => {
    const {small, fs, A} = m, Q = road(m), o = M.car(), t = still ? 1.4 : m.t % 6, on = still ? 1 : t < .25 ? t / .25 : t < 2.6 ? 1 : clamp(1 - (t - 2.6) / .8, 0, 1);
    sky(g, m, Q, {bare: 1}); if (on > 0) { g.save(); g.globalAlpha = on * .3; const s = g.createRadialGradient(Q.X(-.4), Q.Y(1.7), 4, Q.X(-.4), Q.Y(1.7), Q.U * 1.7); s.addColorStop(0, '#ffe9a0'); s.addColorStop(1, 'rgba(255,233,160,0)'); g.fillStyle = s; g.fillRect(0, Q.base, w, Q.gy - Q.base); g.restore(); }
    drawCar(g, m, Q);
    const N = o.P.length, near = (x, y) => o.P.reduce((k, p, i) => (hypot(p[0] - x, p[1] - y) < hypot(o.P[k][0] - x, o.P[k][1] - y) ? i : k), 0), top = near(-.4, 1.5), R = near(1.34, .32), L = near(-1.32, .32), path = (b, d) => { const p = []; let i = top; for (let c = 0; c < N && i !== b; c++) { const q = M.spot(o, i, -.012); p.push([Q.X(q[0]), Q.Y(q[1])]); i = (i + d + N) % N; } return p; };
    if (on > .02) {
      const a = [Q.X(-.7), Q.base - (small ? 6 : 12)], b = [Q.X(o.P[top][0]), Q.Y(o.P[top][1])]; bolt(g, a, b, 7 + floor(m.t / 6) * 31, small ? 1.8 : 3.4, on); g.save(); g.globalAlpha = on;
      for (const [q, d] of [[R, -1], [L, 1]]) { const p = path(q, d); pen.line(g, p, 'rgba(246,180,30,.85)', small ? 3.4 : 6.4); pen.line(g, p, '#fff3b8', small ? 1.4 : 2.6); const n = p.length; for (let i = 0; i < 6; i++) { const u = ((still ? .1 : m.t * .55) + i / 6) % 1, k = min(n - 2, floor(u * (n - 1))); head(g, ...p[k], atan2(p[k + 1][1] - p[k][1], p[k + 1][0] - p[k][0]), small ? 4.6 : 8.4, '#c87f00'); } const e = p[n - 1]; bolt(g, [e[0] + Q.U * .28, e[1]], [e[0] + Q.U * .34, Q.gy], 3, small ? 1.2 : 2.2, on); bolt(g, [e[0] - Q.U * .28, e[1]], [e[0] - Q.U * .34, Q.gy], 5, small ? 1.2 : 2.2, on); }
      g.restore();
    }
    pen.chip(g, small ? '속은 안전' : '속은 그대로 안전해요', Q.X(-.62), Q.Y(1.2), small ? 13 : 15, {c: INT, W: w});
    pen.chip(g, small ? '전류는 겉면으로' : '전류는 지붕과 문의 겉면으로', Q.X(1.35), Q.Y(1.5), small ? 13 : fs, {c: '#9a6200', W: w});
    pen.text(g, small ? '창문은 닫고, 금속은 만지지 않아요' : '차 안에서는 창문을 닫고 금속을 만지지 않아요', A.x0 + (w - A.x0) / 2, Q.gy + (small ? 12 : 21), small ? 13 : 16, {halo: 0, c: '#4d432e', w: 600});
  };
  /* 상자 하나 */
  const rodBits = (g, m, Q, n, k) => { const {small} = m, N = M.net(n); N.P.forEach((p, i) => { const q = N.q[i] * k * n / 20; if (abs(q) > .06) bit(g, Q.X(p[0]), Q.Y(p[1]), min(small ? 4.4 : 8, (small ? 7 : 13) * sqrt(abs(q)), Q.U * .11), q); }); };
  const crate = (g, m, Q, w, o = {}) => {
    const {small} = m, {X, Y, U} = Q, wd = small ? 5 : 10;
    if (w === 0) { pen.box(g, X(-1), Y(1), 2 * U, 2 * U, U * .1, 'rgba(226,196,150,.3)'); g.beginPath(); g.roundRect(X(-1), Y(1), 2 * U, 2 * U, U * .1); g.strokeStyle = '#c79a5f'; g.lineWidth = wd * .7; g.stroke(); pen.line(g, [[X(-1), Y(1) + U * .02], [X(1), Y(1) + U * .02]], '#e6c795', wd * .24); }
    if (w === 1) { const n = o.n || 20, r = max(small ? 2.4 : 4, U * M.ROD * 1.5); pen.box(g, X(-1), Y(1), 2 * U, 2 * U, 4, 'rgba(255,255,255,.45)'); g.strokeStyle = 'rgba(94,109,123,.45)'; g.lineWidth = small ? 1.2 : 2; g.setLineDash([3, 4]); g.strokeRect(X(-1), Y(1), 2 * U, 2 * U); g.setLineDash([]); for (const p of M.rods(n)) { pen.dot(g, X(p[0]), Y(p[1]), r + 1, '#fff'); pen.dot(g, X(p[0]), Y(p[1]), r, '#5e6d7b'); pen.dot(g, X(p[0]) - r * .25, Y(p[1]) - r * .3, r * .4, '#aebac6'); } }
    if (w === 2) { pen.box(g, X(-1), Y(1), 2 * U, 2 * U, U * .13, '#fdfdff'); g.beginPath(); g.roundRect(X(-1) + wd / 2, Y(1) + wd / 2, 2 * U - wd, 2 * U - wd, U * .11); g.strokeStyle = '#8d9baa'; g.lineWidth = wd; g.stroke(); g.strokeStyle = '#c4ced8'; g.lineWidth = wd * .5; g.stroke(); }
  };
  /* 속에 남은 전기장 화살표 */
  const innerArrow = (g, m, x, y, v, unit, c = INN) => { const {small} = m, L = v * unit; if (abs(L) < 3) return false; pen.arrow(g, x, y + L / 2, x, y - L / 2, c, (small ? 5.5 : 10) * min(1, max(.5, abs(L) / 40))); return true; };
  const threeAt = (m, H) => { const {A, small, w, h} = m, W = (w - A.x0 - (small ? 4 : 16)) / 3, U = min(W / 3.6, (h - A.y0 - (small ? 34 : 66)) / 3.7), cy = A.y0 + (h - A.y0 - (small ? 26 : 44)) / 2; return [0, 1, 2].map(i => { const cx = A.x0 + W * (i + .5); return {U, W, cx, cy, X: x => cx + x * U, Y: y => cy - y * U, y1: cy + 1.75 * U}; }); };
  const cell = (g, Q, f) => { g.save(); g.beginPath(); g.rect(Q.cx - Q.W * .47, Q.cy - 1.75 * Q.U, Q.W * .94, 3.5 * Q.U); g.clip(); f(); g.restore(); };
  /* 바깥 몫 + 쏠린 전하의 몫 = 0 */
  const addUp = (g, w, h, m) => {
    const {small, fs} = m, T = threeAt(m), o = M.box(), k = still ? 1 : ease((m.t - .4) / 1), k3 = still ? 1 : ease((m.t - 3) / 1.2), un = T[0].U * .13, dash = Q => { g.beginPath(); g.roundRect(Q.X(-1), Q.Y(1), 2 * Q.U, 2 * Q.U, Q.U * .13); g.setLineDash([5, 5]); g.strokeStyle = '#8d9baa'; g.lineWidth = small ? 1.6 : 2.6; g.stroke(); g.setLineDash([]); };
    cell(g, T[0], () => { plot(g, m, T[0], boxLines(0, .5), 'rgba(160,58,148,.42)', .1, 1.8); dash(T[0]); pen.arrow(g, T[0].cx, T[0].cy + 5 * un, T[0].cx, T[0].cy - 5 * un, EF, small ? 6 : 11); });
    g.save(); g.globalAlpha = k; cell(g, T[1], () => { plot(g, m, T[1], ownLines(), 'rgba(18,122,120,.5)', .5); for (const x of [-.75, -.25, .25, .75]) flow(g, m, [[T[1].X(x), T[1].Y(.86)], [T[1].X(x), T[1].Y(-.86)]], 'rgba(18,122,120,.42)', .9); dash(T[1]); charges(g, m, o, T[1], 8, 'box', 1, 0, small ? 3 : 6); pen.arrow(g, T[1].cx, T[1].cy - 5 * un, T[1].cx, T[1].cy + 5 * un, BACK, small ? 6 : 11); }); g.restore();
    g.save(); g.globalAlpha = k3; cell(g, T[2], () => { plot(g, m, T[2], boxLines(2, .5), SOFTE, .5, 1.8); crate(g, m, T[2], 2); charges(g, m, o, T[2], 8, 'box', 1, -.05, small ? 2.6 : 5); }); pen.text(g, '0', T[2].cx, T[2].cy, small ? 26 : 46, {halo: 0, c: INT, w: 700}); g.restore();
    const y = T[0].y1 + (small ? 14 : 26), px = small ? 13 : fs; pen.chip(g, small ? '바깥 10' : '바깥 전기장 10', T[0].cx, y, px, {c: EF, W: w}); pen.chip(g, small ? '반대로 10' : '쏠린 전하가 반대로 10', T[1].cx, y, px, {c: BACK, W: w}); if (k3 > .5) pen.chip(g, '더하면 0', T[2].cx, y, px, {c: INT, W: w});
    const s = small ? 18 : 32; pen.text(g, '+', (T[0].cx + T[1].cx) / 2, T[0].cy, s, {c: C.ink, w: 600}); if (k3 > .5) pen.text(g, '=', (T[1].cx + T[2].cx) / 2, T[0].cy, s, {c: C.ink, w: 600});
  };
  /* 종이 · 철망 · 금속 */
  const trio = (g, w, h, m) => {
    const {small, fs} = m, T = threeAt(m), n = still || m.t % 9 > 4.5 ? 20 : 12, v = [10, n === 20 ? .5 : 1.5, 0], un = T[0].U * .13;
    T.forEach((Q, i) => { cell(g, Q, () => { plot(g, m, Q, boxLines(i, .5, i === 1 ? n : 20), SOFTE, i ? .5 : .1, 1.8); crate(g, m, Q, i, {n}); if (i === 1) rodBits(g, m, Q, n, 1); if (i === 2) charges(g, m, M.box(), Q, 8, 'box', 1, -.05, small ? 2.6 : 5); }); if (i < 2) innerArrow(g, m, Q.cx, Q.cy, v[i], un); else pen.text(g, '0', Q.cx, Q.cy, small ? 24 : 42, {halo: 0, c: INT, w: 700}); const y = Q.y1 + (small ? 14 : 26); pen.chip(g, small ? ['종이 10', `철망 ${v[1]}`, '금속 0'][i] : ['종이 상자, 속은 10', `살 ${n}개인 철망, 속은 ${v[1]}`, '금속 상자, 속은 0'][i], Q.cx, y, small ? 13 : 16, {c: INT, W: w}); });
  };
  /* 겉면의 한 곳을 크게: 나란한 몫이 전자를 밀어 옮긴다 */
  const skin = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, a = -.2, O = [A.x0 + W * (small ? .46 : .42), A.y0 + (h - A.y0) * .62], L = (h - A.y0) * (small ? .5 : .5), tx = [cos(a), sin(a)], nx = [sin(a), -cos(a)], P = (u, v) => [O[0] + tx[0] * u + nx[0] * v, O[1] + tx[1] * u + nx[1] * v], t = still ? 9 : m.t % 9, k = ease((t - 1.8) / 3), f = mix(.92, 0, k), r = small ? 5 : 10;
    const far = W * 1.1; pen.area(g, [P(-far, 0), P(far, 0), P(far, -L * 1.4), P(-far, -L * 1.4)], '#cfd7df'); pen.line(g, [P(-far, 0), P(far, 0)], '#6d7c8a', small ? 2.4 : 4);
    const s = small ? 30 : 56, n = small ? 5 : 6, sh = mix(0, -s * .5, k);
    for (let i = -n - 3; i <= n + 3; i++) for (const [j, v] of [[0, -.5], [1, -1.35]]) { const p = P((i + (j ? .5 : 0)) * s, v * s); pen.dot(g, p[0], p[1], r * 1.15, 'rgba(194,58,43,.16)'); sgn(g, p[0], p[1], r * .5, 1, 'rgba(194,58,43,.55)', small ? 1.4 : 2.2); }
    for (let i = -n - 3; i <= n + 3; i++) { const e = P(i * s + s * .32 + sh, -.5 * s + (small ? 0 : 0)); bit(g, e[0], e[1], r * .62, -1); }
    const E = P(sin(f) * L, cos(f) * L), T = P(sin(f) * L, 0), N = P(0, cos(f) * L), wd = small ? 5 : 10;
    if (f > .06) { pen.line(g, [E, T], 'rgba(160,58,148,.6)', small ? 1.4 : 2.2, [5, 5]); pen.line(g, [E, N], 'rgba(160,58,148,.6)', small ? 1.4 : 2.2, [5, 5]); if (hypot(T[0] - O[0], T[1] - O[1]) > 14) pen.arrow(g, O[0], O[1], T[0], T[1], INN, wd * .8); }
    pen.arrow(g, O[0], O[1], E[0], E[1], EF, wd); if (f <= .06) { const q = small ? 9 : 18; pen.line(g, [P(q, 0), P(q, q), P(0, q)], '#53626f', small ? 1.6 : 2.6); }
    pen.chip(g, '전기장', E[0] + (small ? 8 : 16), E[1] + (small ? 8 : 12), small ? 13 : fs, {al: 'left', c: EF, W: w}); if (f > .3) pen.chip(g, '나란한 몫', T[0] + (small ? 6 : 12), T[1] - (small ? 2 : 4), small ? 13 : fs, {al: 'left', c: INT, W: w}); else if (f <= .06) pen.chip(g, '겉면에 수직', O[0] + (small ? 16 : 32), O[1] - (small ? 22 : 40), small ? 13 : fs, {al: 'left', c: C.ink, W: w});
    const e = P(-s * 2.2, -s * 2.05); pen.chip(g, f > .3 ? '전자가 밀려요' : f > .06 ? '옮겨 가는 중' : '더는 밀리지 않아요', e[0], min(h - (small ? 14 : 24), e[1]), small ? 13 : fs, {c: NEG, W: w});
    if (!small) { const Q = {U: 44, X: x => w - 128 + x * 44, Y: y => A.y0 + 96 - y * 44}; card(g, w - 244, A.y0 + 12, 228, 100); drawCar(g, m, Q, {thin: 1}); const q = M.CAR.reduce((k, p) => (p[0] < -1 && p[0] > -1.3 && p[1] > 1 ? p : k), [0, 1.5]); g.strokeStyle = INN; g.lineWidth = 3; g.strokeRect(Q.X(q[0]) - 11, Q.Y(q[1]) - 11, 22, 22); }
  };
  /* 겉면에 씌운 납작한 상자 */
  const pill = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, cx = A.x0 + W * .48, y = A.y0 + (h - A.y0) * .6, dx = small ? 34 : 62, b = small ? 44 : 84, hh = small ? 26 : 46, sk = small ? 18 : 34, n = 5, x0 = A.x0 - 60;
    pen.box(g, x0, y, w - x0, h - y, 0, '#cbd4dc'); pen.line(g, [[x0, y], [w, y]], '#6d7c8a', small ? 2.4 : 4);
    for (let i = -16; i <= 16; i++) { const x = cx + (i + .5) * dx * .62; if (x > x0 && x < w) bit(g, x, y + (small ? 7 : 13), small ? 4 : 7.4, 1); }
    for (let i = -7; i <= 7; i++) { const x = cx + i * dx, top = A.y0 + (small ? 14 : 30); if (x > x0 && x < w) { const on = abs(i) <= 1; pen.arrow(g, x, y - 2, x, top, on ? EF : 'rgba(160,58,148,.35)', small ? 3.4 : 6); } }
    const box = (Y, d) => [[cx - b - d, Y], [cx + b - d, Y], [cx + b + d, Y - sk * .5], [cx - b + d, Y - sk * .5]], up = box(y - hh, sk * .5), lo = box(y + hh * .8, sk * .5); pen.area(g, lo, 'rgba(90,190,140,.2)'); pen.line(g, [...lo, lo[0]], 'rgba(31,127,76,.6)', small ? 1.4 : 2.4); for (let i = 0; i < 4; i++) pen.line(g, [up[i], lo[i]], 'rgba(31,127,76,.6)', small ? 1.4 : 2.2); pen.area(g, up, 'rgba(90,190,140,.45)'); pen.line(g, [...up, up[0]], SURF, small ? 1.8 : 3);
    for (const i of [-1, 0, 1]) pen.dot(g, cx + i * dx, y - hh - sk * .25, small ? 3.4 : 6, INN);
    pen.chip(g, '뚜껑 1 m²', cx + b + sk * .5 + (small ? 6 : 14), y - hh - sk * .2, small ? 13 : fs, {al: 'left', c: SURF, W: w}); pen.chip(g, '금속 속은 0', cx, min(h - (small ? 14 : 26), y + hh * .8 + (small ? 14 : 26)), small ? 13 : fs, {c: INT, W: w}); pen.chip(g, '1000 V/m', cx - b - sk * .5 - (small ? 6 : 14), A.y0 + (small ? 26 : 56), small ? 13 : fs, {al: 'right', c: EF, W: w});
  };
  /* 검전기. open 은 금속박이 벌어진 각 */
  const scope = (g, m, x, y, H, o = {}) => {
    const {small} = m, r = H * .24, top = y - H * .5, by = y + H * .24, wd = small ? 2.4 : 4.4;
    oval(g, x, by + r * .98, r * .8, r * .16, 'rgba(60,50,90,.18)');
    pen.line(g, [[x, top], [x, by - r * .2]], '#a98536', wd); if (!o.hide) for (const s of [-1, 1]) { const a = s * o.open, L = r * .72, e = [x + sin(a) * L, by - r * .2 + cos(a) * L]; pen.line(g, [[x, by - r * .2], e], '#e3b23c', wd * 1.15); if (o.open > .1) sgn(g, e[0] + s * (small ? 6 : 11), e[1] - (small ? 3 : 6), small ? 3 : 5.4, -1); }
    const s = g.createRadialGradient(x - r * .4, by - r * .4, r * .1, x, by, r); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(1, 'rgba(150,190,220,.32)'); pen.dot(g, x, by, r, s); g.beginPath(); g.arc(x, by, r, 0, 7); g.strokeStyle = '#8fabc2'; g.lineWidth = small ? 1.6 : 2.6; g.stroke();
    pen.box(g, x - r * .2, by - r * 1.2, r * .4, r * .34, 3, '#5a4a40'); oval(g, x, top, H * .13, H * .03, '#d2a944'); if (o.open > .1) for (const d of [-1, 0, 1]) sgn(g, x + d * H * .07, top - (small ? 6 : 11), small ? 2.8 : 5, 1);
    if (o.hide) pen.text(g, '?', x, by + r * .1, small ? 24 : 42, {c: INT, w: 700});
  };
  const wand = (g, m, x, y, L) => { const {small} = m, a = -.5, e = [x + cos(a) * L, y + sin(a) * L]; pen.line(g, [[x, y], e], '#2f6a9e', small ? 9 : 17); pen.line(g, [[x, y], e], '#8fbce4', small ? 6 : 12); for (let i = 0; i < 4; i++) sgn(g, mix(x, e[0], (i + .5) / 5), mix(y, e[1], (i + .5) / 5), small ? 2.4 : 4.4, -1, '#1d4f80'); };
  const cage = (g, m, x, y, W, H, on) => { const {small} = m, c = 'rgba(94,109,123,.75)', n = small ? 6 : 8, k = small ? 6 : 8; pen.box(g, x - W / 2, y - H / 2, W, H, 8, 'rgba(255,255,255,.18)'); for (let i = 0; i <= n; i++) pen.line(g, [[x - W / 2 + W * i / n, y - H / 2], [x - W / 2 + W * i / n, y + H / 2]], c, small ? 1.2 : 2); for (let j = 0; j <= k; j++) pen.line(g, [[x - W / 2, y - H / 2 + H * j / k], [x + W / 2, y - H / 2 + H * j / k]], c, small ? 1.2 : 2); if (on) { for (let i = 0; i < 4; i++) bit(g, x + W * (.05 + .15 * i), y - H / 2, small ? 3.6 : 6.6, 1); for (let i = 0; i < 4; i++) bit(g, x - W * .3 + W * .2 * i, y + H / 2, small ? 3.6 : 6.6, -1); } };
  const cagePic = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = (h - A.y0) * .56, y = A.y0 + (h - A.y0) * .51, xs = [A.x0 + W * .25, A.x0 + W * .71], on = ui.scope === 2;
    for (let i = 0; i < 2; i++) { const x = xs[i]; scope(g, m, x, y, H, {open: i ? .03 : .55, hide: i && !on}); if (i) cage(g, m, x, y, H * .8, H * 1.16, on); wand(g, m, x + (i ? H * .46 : H * .1), y - H * (i ? .5 : .62), H * .5); }
    pen.chip(g, '그대로 둔 검전기', xs[0], h - (small ? 14 : 24), small ? 13 : 16, {c: C.ink, W: w}); pen.chip(g, '철망으로 덮은 검전기', xs[1], h - (small ? 14 : 24), small ? 13 : 16, {c: C.ink, W: w});
  };
  /* 바꿔 보기: 상자 하나를 크게 */
  const lone = m => { const {A, small, w, h} = m, W = w - A.x0, U = (h - A.y0) / (small ? 3.9 : 4), cx = A.x0 + W * .55, cy = A.y0 + (h - A.y0) * .5; return {U, cx, cy, X: x => cx + x * U, Y: y => cy - y * U, ax: A.x0 + W * (small ? .13 : .14), un: U * .078}; };
  const metal = {
    k: '금속 상자', nick: '금속 상자 속', s: {E: 10, w: 2}, b: {E: 10, w: 2}, act: 'w', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      E: {i: 1, at: [0, 0], n: '바깥의 전기장', u: 'kV/m', min: 0, max: 20, step: 1, x0: 0, c: EF},
      w: {i: 1, at: [0, 1], n: '둘러싼 상자', opts: KIND, c: '#53626f'},
      B: {at: [1, 1], n: '반대쪽 전기장', u: 'kV/m', d: 1, fmt: v => kv(abs(v)), c: BACK, f: BK, e: s => ['전자가 움직이지 못해요', '살마다 전하가 쏠려요', '겉면에 전하가 쏠려요'][s.w], tag: () => ''},
      I: {at: [2, .5], n: '속의 전기장', u: 'kV/m', d: 1, fmt: v => kv(v), c: INT, f: IN, e: s => `${tint(EF, kv(s.E))} − ${tint(BACK, kv(abs(BK(s))))}`, tag: () => ''},
    },
    l: [['E', 'I', '위로 향해요'], ['E', 'B'], ['w', 'B', '쏠린 전하가 만들어요'], ['B', 'I', '아래로 향해요']],
    steps: [
      {
        k: '예상', h: '번개 구름 아래의 자동차,<br>차 안의 전기장은?', p: '번개 구름 아래의 땅에서는 전기장이 약 10 kV/m, 곧 1 m마다 10000 V까지 세져요. 지붕과 문이 금속인 차 안에서 재면 얼마일까요?',
        s: {E: 10, w: 2}, show: [], lit: [], fix: 1, ui: {car: 1}, ask: ['바깥과 같다', '절반쯤 된다', '거의 0이다'],
        a: {h: '금속으로 둘러싸인 곳의<br>전기장은 0이에요', show: [], ui: {car: 2}, p: ['지붕이 전기장을 그냥 지나가게 할 것 같지요. 전기력선은 차 바닥에서 끝나고 지붕에서 다시 나가요.', '조금 새어 들 것 같지요. 온통 금속으로 둘러싸면 하나도 들어오지 못해요.', '맞아요. 전기력선은 차 바닥에서 끝나고 지붕에서 다시 나가요. 무엇이 막아 줄까요?']},
        go: '무엇이 막을까요?',
      },
      {
        k: '쏠림', h: '전자들이 바닥으로 밀려가고<br>지붕에는 +가 남아요', p: '구름 밑면의 −가 전자를 밀어내요. 금속 속의 전자는 마음대로 움직일 수 있어서 바닥으로 몰려요. 실제로는 눈 깜짝할 사이인데 아주 천천히 보여 드려요.',
        s: {E: 10, w: 2}, show: [], lit: [], fix: 1, ui: {car: 3},
      },
      {
        k: '지우기', h: '쏠린 전하의 전기장이<br>바깥 전기장을 딱 지워요', p: '지붕의 +와 바닥의 −는 속에 아래쪽 전기장을 만들어요. 속에 전기장이 조금이라도 남으면 전자가 더 밀려가요. 그래서 <b>합이 0이 될 때</b>에야 멈춰요.',
        s: {E: 10, w: 2}, show: ['B', 'I'], lit: ['E', 'w', 'B', 'I'], fix: 1, ui: {add: 1},
      },
      {
        k: '겉면', h: '겉면에서는 전기장이<br>언제나 수직으로 서요', p: '비스듬하면 겉면에 나란한 몫이 전자를 밀어요. 그 몫이 사라질 때까지 전자가 옮겨 가요. 그래서 겉면을 따라 전하를 옮겨도 힘이 들지 않고, 도체는 <b>전위가 모두 같아요</b>.',
        s: {E: 10, w: 2}, show: ['B', 'I'], lit: [], fix: 1, ui: {skin: 1},
      },
      {
        k: '철망', h: '구멍이 있어도 촘촘하면<br>거의 다 막아 줘요', p: '종이 속 전자는 움직이지 못해서 하나도 막지 못해요. 창이 유리인 자동차도 지붕과 기둥이 이런 새장이 되어 줘요. 이렇게 막는 것이 <b>정전기 차폐</b>예요.',
        s: {E: 10, w: 1}, show: ['B', 'I'], lit: ['w', 'B', 'I'], fix: 1, ui: {trio: 1},
      },
      {
        k: '번개', h: '번개가 차에 떨어져도<br>전류는 겉면으로 흘러요', p: '전류는 지붕과 문의 겉면을 지나 바퀴 쪽에서 땅으로 빠져요. 금속을 만지고 있으면 몸으로도 흐를 수 있어요. 그래서 창문을 닫고 금속에서 손을 떼야 해요.',
        s: {E: 10, w: 2}, show: ['B', 'I'], lit: [], fix: 1, ui: {strike: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.w === 2 ? '바깥이 아무리 세도<br>금속 상자 속은 0이에요' : `${KIND[s.w]} 상자 속에는<br>${kv(IN(s))} kV/m가 남아요`), p: '왼쪽 화살표를 끌어 바깥 전기장을 바꾸고, 상자도 바꿔 보세요. 금속이면 <b>속의 전기장 = 0</b>, 겉면 1 m²에 쏠린 전하는 <b>σ = ε₀E</b>예요.',
        s: {E: 10, w: 2}, b: {E: 10, w: 2}, ui: {lone: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '지붕 바로 위가 1000 V/m일 때<br>1 m²에 쏠린 전하는?', p: '겉면에 납작한 상자를 씌웠어요. 금속 속은 0이라 선은 위 뚜껑으로만 나가요. 1 nC에서 나오는 선속은 113 N·m²/C이고, 1 V/m는 1 N/C와 같아요.',
            s: {E: 1, w: 2}, b: {E: 1, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {pill: 1}, ask: ['4.4 nC', '8.8 nC', '17.7 nC'], ok: 1,
            yes: '맞았어요. 약 8.8 nC이에요', yp: '뚜껑을 뚫는 선속은 1000 × 1 = 1000이고, 1000 ÷ 113 = 8.8 nC이에요. 식으로는 σ = ε₀E = 8.85×10⁻¹² × 1000이에요.',
            why: ['선이 위와 아래로 나뉘어 나간다고 본 값이에요. 금속 속으로도 선이 나갈까요?', '', '뚜껑이 두 개라고 센 값이에요. 선이 뚫는 뚜껑은 몇 개일까요?'],
          },
          {
            h: '철망 속에 0.6 kV/m가 남았다면<br>바깥 전기장은 얼마일까요?', p: '이 철망은 바깥 전기장의 5%만 남겨요. 왼쪽 화살표를 끌어 맞추고 확인을 눌러 보세요.',
            s: {E: 5, w: 1}, b: {E: 5, w: 1}, show: [], lit: ['E'], fix: ['w'], ui: {lone: 1, k: 1, mute: 1}, btn: '확인', after: {mute: 0}, ok: ({s}) => s.w === 1 && s.E === 12,
            yes: '맞았어요. 12 kV/m예요', yp: '0.6 ÷ 0.05 = 12예요. 살을 더 촘촘히 엮으면 남는 몫이 더 줄어들어요.',
            no: ({s}) => `${kv(s.E)} kV/m의 5%는 ${kv(s.E * .05)} kV/m예요. ${s.E < 12 ? '바깥이 더 세야 해요.' : '바깥이 너무 세요.'}`,
          },
          {
            h: '철망으로 덮은 검전기에<br>대전된 막대를 대면?', p: '그대로 둔 검전기는 −막대를 가까이 하자 금속박이 벌어졌어요. 철망으로 덮고 똑같이 하면 금속박은 어떻게 될까요?',
            s: {E: 10, w: 1}, b: {E: 10, w: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {scope: 1}, after: {scope: 2}, ask: ['더 크게 벌어진다', '똑같이 벌어진다', '벌어지지 않는다'], ok: 2,
            yes: '맞았어요. 벌어지지 않아요', yp: '막대가 만든 전기장은 철망의 전하만 쏠리게 하고 끝나요. 속에는 전기장이 거의 없어서 검전기의 전자가 밀려갈 까닭이 없어요.',
            why: ['철망에 쏠린 전하가 전기장을 보태 줄까요? 속에서는 어느 쪽을 향하는지 떠올려 보세요.', '구멍이 있으니 다 지나갈 것 같지요. 촘촘한 철망 속에 남은 전기장은 얼마였나요?', ''],
          },
          {
            h: '지붕이 천인 자동차도<br>번개가 칠 때 안전할까요?', p: '고무 타이어는 다른 차와 똑같고, 천으로 된 지붕을 끝까지 닫았어요.',
            s: {E: 10, w: 2}, b: {E: 10, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {soft: 1}, after: {soft: 2}, ask: ['타이어 덕에 안전하다', '천이라 위험하다', '닫았으니 안전하다'], ok: 1,
            yes: '맞았어요. 위험해요', yp: '사람을 지키는 것은 타이어가 아니라 둘러싼 금속이에요. 구름에서 땅까지 뛰어온 번개에게 몇 cm짜리 고무는 아무것도 아니에요. 천은 전기장도 전류도 막지 못해요.',
            why: ['고무는 전기가 통하지 않지요. 그런데 번개는 공기 속을 몇 km나 뛰어왔어요. 타이어가 막을 수 있을까요?', '', '종이 상자 속의 전기장은 얼마였나요? 천도 종이처럼 전자가 움직이지 못해요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const Q = lone(m); return [{id: 'E', x: Q.ax, y: Q.cy + Q.U * 1.5 - m.s.E * Q.U * .15, r: 42}]; },
    pull(m, id, x, y) { const Q = lone(m); m.set({E: clamp(round((Q.cy + Q.U * 1.5 - y) / Q.U / .15), 0, 20)}, 'E'); },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m;
      lab(g, w, h);
      if (ui.car || ui.soft) {
        const Q = road(m), o = ui.soft ? M.low() : M.car(), t = still ? 99 : m.t, G = ui.soft ? 'low' : 'car', L = keep(G, () => carLines(o, .42)), k = ui.car === 3 ? ease((t - 1.2) / 4.5) : ui.car === 2 || ui.soft === 2 ? ease(t / .8) : 0, flat = () => { for (let i = -8; i < 9; i++) flow(g, m, [[Q.X((i + .5) * .42), Q.Y(0)], [Q.X((i + .5) * .42), Q.Y(4.4)]], SOFTE, small ? .56 : .5); };
        sky(g, m, Q); drawCar(g, m, Q, {soft: ui.soft});
        if (ui.car === 1 || ui.soft === 1) { for (const x of [-2.62, 2.62]) { pen.arrow(g, Q.X(x), Q.gy - (small ? 10 : 24), Q.X(x), Q.base + (small ? 22 : 60), EF, small ? 5 : 9); } pen.text(g, '구름은 실제로 훨씬 높아요', Q.X(-.4), Q.base + (small ? 20 : 34), small ? 13 : 15, {c: C.soft}); pen.chip(g, '10 kV/m', Q.X(2.62) - (small ? 6 : 10), Q.base + (small ? 20 : 40), small ? 13 : fs, {al: 'right', c: EF, W: w}); pen.text(g, '?', Q.X(ui.soft ? -.55 : -.55), Q.Y(1.2), small ? 20 : 38, {c: INT, w: 700}); }
        else { if (k < .99 && ui.car === 3) clipSky(g, m, Q, flat, (1 - k) * .8); clipSky(g, m, Q, () => plot(g, m, Q, L, SOFTE, .5), k); charges(g, m, o, Q, 12, G, ui.car === 3 ? k : 1); if (ui.soft && !still) null; if (k > .8 && !ui.soft) pen.chip(g, small ? '0' : '속은 0', Q.X(-.6), Q.Y(1.2), small ? 14 : fs, {c: INT, W: w}); if (ui.soft && k > .8) pen.chip(g, small ? '천을 그냥 지나요' : '천은 그냥 지나가요', Q.X(-.5), Q.Y(1.62), small ? 13 : fs, {c: INT, W: w}); }
        return veil(g, m, h);
      }
      if (ui.strike) { strike(g, w, h, m); return veil(g, m, h); }
      if (ui.add) { addUp(g, w, h, m); return veil(g, m, h); }
      if (ui.trio) { trio(g, w, h, m); return veil(g, m, h); }
      if (ui.skin) { skin(g, w, h, m); return veil(g, m, h); }
      if (ui.pill) { pill(g, w, h, m); return veil(g, m, h); }
      if (ui.scope) { cagePic(g, w, h, m); return veil(g, m, h); }
      const Q = lone(m), v = IN(s), E = max(0, s.E), hot = m.hot === 'E' || m.hold === 'E';
      g.save(); g.beginPath(); g.rect(Q.ax + (small ? 24 : 70), 0, w, h); g.clip(); if (E > .4) plot(g, m, Q, boxLines(s.w, 5 / round(E)), SOFTE, s.w ? .5 : .12, 2.1); g.restore();
      crate(g, m, Q, s.w); if (s.w === 2 && E > .4) charges(g, m, M.box(), Q, max(1, round(E * .8)), 'box', 1, -.05);
      if (s.w === 1 && E > .4) rodBits(g, m, Q, 20, E / 10);
      if (!ui.mute) { if (!innerArrow(g, m, Q.cx, Q.cy - (small ? 6 : 10), v, Q.un) && v < .01) pen.text(g, '0', Q.cx, Q.cy - (small ? 8 : 12), small ? 28 : 52, {halo: 0, c: INT, w: 700}); else pen.chip(g, `${kv(v)} kV/m`, Q.cx, Q.cy + (v * Q.un > Q.U * .9 ? Q.U * .78 : Q.U * .5), small ? 13 : fs, {c: INT, W: w}); } else pen.text(g, '?', Q.cx, Q.cy, small ? 28 : 52, {c: INT, w: 700});
      /* 바깥 전기장 자 */
      const y0 = Q.cy + Q.U * 1.5, y1 = y0 - E * Q.U * .15; pen.line(g, [[Q.ax, y0], [Q.ax, y0 - Q.U * 3]], 'rgba(160,58,148,.2)', small ? 5 : 9); if (E > .5) pen.line(g, [[Q.ax, y0], [Q.ax, y1]], EF, small ? 5 : 9); head(g, Q.ax, y1 - (small ? 14 : 20), -PI / 2, small ? 7 : 12, EF); pen.line(g, [[Q.ax - (small ? 8 : 14), y0], [Q.ax + (small ? 8 : 14), y0]], EF, small ? 2 : 3); pen.knob(g, Q.ax, y1, EF, 'y', hot, small ? 11 : 14); pen.chip(g, `${num(E)} kV/m`, Q.ax, y0 + (small ? 14 : 26), small ? 13 : fs, {c: EF, W: w});
      veil(g, m, h);
    },
  };

  /* ══ 2. 속 빈 공 ══ */
  const RI = 7, RO = 9.6, QO = s => M.outer(s.q, s.g, s.own || 0), QI = s => M.inner(s.q), FAR = s => M.far(QO(s)), nC = q => (abs(q) < .01 ? '0' : `${q > 0 ? '+' : '−'}${trim(abs(q), 1)}`);
  const hall = m => { const {A, small, w, h} = m, W = w - A.x0, U = min((h - A.y0) / (small ? 22 : 22.5), W / 36.5), x0 = A.x0 + (W - 36.5 * U) / 2 + 11 * U, cy = A.y0 + (h - A.y0) * .5; return {U, cx: x0, cy, px: x0 + 20 * U}; };
  const ring = (g, m, Q, o = {}) => {
    const {small} = m, {cx, cy, U} = Q; g.beginPath(); g.arc(cx, cy, RO * U, 0, 2 * PI); g.moveTo(cx + RI * U, cy); g.arc(cx, cy, RI * U, 0, 2 * PI, true); const s = g.createLinearGradient(cx - RO * U, cy - RO * U, cx + RO * U, cy + RO * U); s.addColorStop(0, '#eef1f4'); s.addColorStop(.5, '#c9d2da'); s.addColorStop(1, '#a6b3bf'); g.fillStyle = s; g.fill();
    for (const [r, c] of [[RO, '#7b8996'], [RI, '#94a2af']]) { g.beginPath(); g.arc(cx, cy, r * U, 0, 7); g.strokeStyle = c; g.lineWidth = small ? 1.4 : 2.4; g.stroke(); }
  };
  const polar = (Q, p) => { const d = min(.78, hypot(p[0], p[1]) / RI), a = atan2(p[1], p[0]); return (r, f) => { const [x, y] = M.bend(d, r, f), X = x * cos(a) - y * sin(a), Y = x * sin(a) + y * cos(a); return [Q.cx + X * RI * Q.U, Q.cy - Y * RI * Q.U, atan2(Y, X)]; }; };
  /* 안쪽 선과 안쪽 벽 */
  const within = (g, m, Q, q, p, o = {}) => {
    const {small} = m, n = round(abs(q) * 8), f = polar(Q, p), rr = small ? 3 : 5.6, C0 = q > 0 ? SOFTE : SOFTE;
    for (let i = 0; i < n; i++) { const a = (i + .5) * 2 * PI / n, L = Array.from({length: 18}, (_, j) => f(j / 17, a).slice(0, 2)); flow(g, m, q > 0 ? L : L.reverse(), C0, q > 0 ? .62 : .38); }
    if (o.wall !== 0) for (let i = 0; i < n; i++) { const e = f(1, (i + .5) * 2 * PI / n)[2], k = o.k ?? 1, r = mix(RO - .75, RI + .75, k); bit(g, Q.cx + cos(e) * r * Q.U, Q.cy - sin(e) * r * Q.U, rr, -q); }
  };
  const outside = (g, m, Q, q, o = {}) => {
    const {small} = m, n = round(abs(q) * 8), rr = small ? 3 : 5.6, L = o.L || 27, r0 = o.r0 ?? RO;
    for (let i = 0; i < n; i++) { const a = (i + .5) * 2 * PI / n, p = r => [Q.cx + cos(a) * r * Q.U, Q.cy - sin(a) * r * Q.U]; if (o.lines !== 0) { g.save(); g.globalAlpha = o.a ?? 1; const P = [p(r0), p(L)]; flow(g, m, q > 0 ? P : P.reverse(), SOFTE, q > 0 ? .3 : .7); g.restore(); } if (o.wall !== 0) { g.save(); g.globalAlpha = o.wa ?? 1; bit(g, ...p(RO - .75), rr, q); g.restore(); } }
  };
  /* 20 cm 떨어진 곳에서 잰 전기장 */
  const probe = (g, m, Q, v, o = {}) => {
    const {small, fs, w} = m, x = Q.px, y = Q.cy, L = v * Q.U * .0112; pen.line(g, [[Q.cx, y], [x, y]], 'rgba(77,95,112,.55)', small ? 1.3 : 2, [5, 5]);
    if (o.ask) { pen.dot(g, x, y, small ? 12 : 21, '#fff'); g.beginPath(); g.arc(x, y, small ? 12 : 21, 0, 7); g.setLineDash([4, 4]); g.strokeStyle = EF; g.lineWidth = small ? 1.6 : 2.6; g.stroke(); g.setLineDash([]); pen.text(g, '?', x, y + 1, small ? 16 : 27, {halo: 0, c: EF, w: 700}); }
    else { if (abs(L) > 3) pen.arrow(g, x, y, x + L, y, EF, small ? 4.6 : 8.6); pen.dot(g, x, y, small ? 4 : 6.6, '#fff'); pen.dot(g, x, y, small ? 2.8 : 4.6, C.ink); if (o.t !== 0) pen.chip(g, `${num(abs(v))} N/C`, x + (o.on || abs(L) <= 3 ? 0 : L / 2), y - (small ? 17 : 30), small ? 13 : fs, {c: EF, W: w}); }
    pen.text(g, '20 cm', x, y + (o.ask ? (small ? 24 : 40) : small ? 15 : 24), small ? 13 : 15, {c: '#4d5f70', w: 600});
  };
  /* 땅에 이은 줄 */
  const earth = (g, m, Q, k, q) => { const {small} = m, x = Q.cx + RO * Q.U * cos(.72), y = Q.cy + RO * Q.U * sin(.72), X = Q.cx + 14.5 * Q.U, Y = m.h - (small ? 22 : 40), P = [[x, y], [X, y], [X, Y]]; pen.line(g, P, '#fff', small ? 5 : 9); pen.line(g, P, '#4f5e6b', small ? 2.4 : 4.4); for (let i = 0; i < 3; i++) pen.line(g, [[X - (small ? 10 : 18) * (1 - i * .32), Y + i * (small ? 4 : 7)], [X + (small ? 10 : 18) * (1 - i * .32), Y + i * (small ? 4 : 7)]], '#4f5e6b', small ? 2 : 3.6); if (k > 0 && k < 1) for (let i = 0; i < 4; i++) { const u = (k * 2.2 + i / 4) % 1, t = q > 0 ? 1 - u : u, a = abs(X - x), b = abs(Y - y), d = t * (a + b), p = d < a ? [x + d, y] : [X, y + d - a]; bit(g, p[0], p[1], small ? 3.4 : 6, -1); } return [X, Y]; };
  const hollow = {
    k: '속 빈 공', nick: '속 빈 금속 공', s: {q: 2, g: 0, px: 0, py: 0, own: 0}, b: {q: 2, g: 0, px: 0, py: 0, own: 0}, act: 'q', cols: '1.1fr 1fr 1fr 1.1fr',
    n: {
      q: {i: 1, at: [0, 0], n: '넣은 전하', u: 'nC', min: -3, max: 3, step: 1, x0: -3, c: POS, col: s => (s.q < 0 ? NEG : POS), fmt: v => nC(v)},
      g: {i: 1, at: [0, 1], n: '땅과 잇기', opts: ['떼어 둠', '접지'], c: '#53626f'},
      a: {at: [1, 0], n: '안쪽 벽의 전하', u: 'nC', fmt: v => nC(v), c: NEG, col: s => (s.q > 0 ? NEG : POS), f: QI, e: () => '크기는 같고 반대 부호', tag: () => ''},
      o: {at: [2, .5], n: '바깥 벽의 전하', u: 'nC', fmt: v => nC(v), c: POS, col: s => (QO(s) < 0 ? NEG : POS), f: QO, e: s => (s.g ? '땅이 거두어 가요' : s.own ? `${nC(s.own)} − (${nC(QI(s))})` : `0 − (${nC(QI(s))})`), tag: () => ''},
      F: {at: [3, .5], n: '바깥 전기장', u: 'N/C', fmt: v => num(abs(v)), c: EF, f: FAR, e: s => (QO(s) ? `20 cm에서 ${QO(s) > 0 ? '바깥쪽' : '안쪽'}으로` : '20 cm에서'), tag: () => ''},
    },
    l: [['q', 'a', '반대 부호를 끌어와요'], ['g', 'o'], ['a', 'o', '남은 몫'], ['o', 'F']],
    steps: [
      {
        k: '예상', h: '금속 공 속에 전하를 가두면<br>바깥 전기장은 사라질까요?', p: '+2 nC 구슬은 혼자 있을 때 20 cm 떨어진 곳에 450 N/C를 만들어요. 대전되지 않은 속 빈 금속 공에 넣고 뚜껑을 닫으면 얼마가 될까요?',
        s: {q: 2, g: 0}, show: [], lit: [], fix: 1, ui: {lid: 1}, ask: ['0이 된다', '절반이 된다', '그대로다'],
        a: {h: '금속 공에 넣어도<br>450 N/C 그대로예요', show: [], ui: {lid: 2}, p: ['바깥에서 오는 전기장은 막았는데, 속에서 나가는 전기장은 막지 못했어요. 왜 그럴까요?', '하나도 약해지지 않아요. 바깥 벽에 똑같은 전하가 나타났거든요.', '맞아요. 바깥에서 오는 것은 막았는데 속에서 나가는 것은 막지 못했어요. 왜 그럴까요?']},
        go: '왜 나갈까요?',
      },
      {
        k: '안쪽 벽', h: '안쪽 벽에는 전자가 몰려와<br>딱 −2 nC이 돼요', p: '금속 살 속의 전기장은 0이라 살 속에 그린 초록 면을 뚫는 선이 없어요. 그러면 가우스 법칙으로 그 안의 전하는 모두 더해 0이에요.',
        s: {q: 2, g: 0}, show: ['a'], lit: ['q', 'a'], fix: 1, ui: {wall: 1},
      },
      {
        k: '바깥 벽', h: '전자가 떠난 바깥 벽에는<br>+2 nC이 남아요', p: '금속 공은 본디 대전되지 않아서 모두 더하면 0이어야 해요. 안쪽 벽으로 −2 nC이 옮겨 갔으니 바깥 벽에는 +2 nC이 남아요.',
        s: {q: 2, g: 0}, show: ['a', 'o'], lit: ['a', 'o'], fix: 1, ui: {wall: 2},
      },
      {
        k: '바깥', h: '바깥에서 보면 구슬만<br>있을 때와 똑같아요', p: '살에서 끊긴 전기력선이 바깥 벽에서 같은 수만큼 다시 시작해요. 그래서 20 cm 떨어진 곳은 두 그림 모두 450 N/C예요.',
        s: {q: 2, g: 0}, show: ['a', 'o', 'F'], lit: ['q', 'a', 'o', 'F'], fix: 1, ui: {twin: 1},
      },
      {
        k: '접지', h: '땅과 이으면<br>바깥 전기장도 사라져요', p: '땅에서 전자가 올라와 바깥 벽의 +2 nC을 지워요. 속의 전기장은 그대로 갇혀요. 신호선을 금속 그물로 감싸고 그물을 땅과 잇는 까닭이에요.',
        s: {q: 2, g: 1}, b: {q: 2, g: 0}, act: 'g', show: ['a', 'o', 'F'], lit: ['g', 'o', 'F'], fix: 1, ui: {ground: 1},
      },
      {
        k: '옮기기', h: '구슬을 옮겨도<br>바깥 전기장은 그대로예요', p: '구슬을 끌어 보세요. 안쪽 벽의 전하는 구슬 가까이로 몰려요. 하지만 금속 살 속은 0이라 바깥 벽은 그것을 알 수 없어서 언제나 고르게 퍼져요.',
        s: {q: 2, g: 0, px: 0, py: 0}, show: ['a', 'o', 'F'], lit: ['o', 'F'], fix: 1, ui: {move: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (!s.q ? '넣은 전하가 없으면<br>벽에도 아무것도 없어요' : s.g ? '접지하면 무엇을 넣어도<br>바깥은 0이에요' : `${nC(s.q)} nC을 넣으면 바깥은<br>${num(abs(FAR(s)))} N/C예요`), p: '전하와 접지를 바꾸고 구슬도 끌어 보세요. <b>안쪽 벽 = −q</b>, <b>바깥 벽 = 본디 전하 + q</b>, 바깥에서는 <b>E = kq/r²</b>이에요.',
        s: {q: -2, g: 0, px: 0, py: 0}, b: {q: 2, g: 0}, ui: {move: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '−1 nC으로 대전된 공에<br>+3 nC을 넣으면 바깥 벽은?', p: '이번에는 금속 공이 처음부터 −1 nC을 띠고 있어요. 구슬은 벽에 닿지 않아요.',
            s: {q: 3, g: 0, own: -1, px: 0, py: 0}, b: {q: 3, g: 0, own: -1}, show: [], lit: [], fix: 1, ui: {plain: 1}, after: {plain: 2}, ask: ['−1 nC', '+2 nC', '+3 nC'], ok: 1,
            yes: '맞았어요. +2 nC이에요', yp: '안쪽 벽은 −3 nC이에요. 금속 공 전체가 −1 nC이어야 하니 바깥 벽은 −1 − (−3) = +2 nC이에요. 밖에서 본 전하 3 − 1 = 2와도 같아요.',
            why: ['본디 전하가 바깥에 그대로 있다고 보았어요. 안쪽 벽으로 옮겨 간 전자는 어디서 왔을까요?', '', '공이 대전되지 않았을 때의 값이에요. 공이 본디 띠던 전하도 더해야 해요.'],
          },
          {
            h: '20 cm 떨어진 곳에서 안쪽으로<br>675 N/C가 되게 하세요', p: '금속 공은 본디 대전되지 않았고 땅과 떨어져 있어요. +2 nC을 넣으면 바깥쪽으로 450 N/C였어요. 넣을 전하를 정하고 확인을 눌러 보세요.',
            s: {q: 1, g: 0, own: 0, px: 0, py: 0}, b: {q: 1, g: 0, own: 0}, show: [], lit: ['q'], fix: ['g'], ui: {plain: 1}, btn: '확인', after: {plain: 3}, ok: ({s}) => s.q === -3,
            yes: '맞았어요. −3 nC이에요', yp: '2 nC에 450이니 1 nC에 225이고, 675 ÷ 225 = 3이에요. 전기장이 안쪽을 향하려면 바깥 벽이 −여야 하니 −3 nC을 넣어요.',
            no: ({s}) => (s.q > 0 ? '전기장이 바깥쪽을 향해요. 부호를 살펴보세요.' : s.q === 0 ? '전하가 없으면 전기장도 없어요.' : `${nC(s.q)} nC이면 안쪽으로 ${num(abs(FAR(s)))} N/C예요.`),
          },
          {
            h: '구슬이 안쪽 벽에 닿으면<br>바깥 전기장은 어떻게 될까요?', p: '접지하지 않은 공 속에 +2 nC 구슬이 떠 있어요. 구슬도 금속이라 벽에 닿으면 전하가 옮겨 가요.',
            s: {q: 2, g: 0, own: 0, px: 0, py: 0}, b: {q: 2, g: 0, own: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {touch: 1}, after: {touch: 2}, then: m => { m.t = 0; }, ask: ['0이 된다', '그대로다', '2배가 된다'], ok: 1,
            yes: '맞았어요. 그대로예요', yp: '구슬의 +2 nC은 안쪽 벽의 −2 nC과 만나 서로 지워져요. 바깥 벽의 +2 nC은 움직이지 않아서 밖에서는 아무 일도 없는 것처럼 보여요.',
            why: ['구슬의 전하가 사라지면 안쪽 벽의 −도 함께 사라져요. 바깥 벽에는 무엇이 남나요?', '', '구슬의 전하가 바깥 벽에 더해질 것 같지요. 안쪽 벽에 있던 −2 nC을 빠뜨렸어요.'],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.move) return []; const Q = hall(m), p = m.mem.p || [0, 0]; return [{id: 'p', x: Q.cx + p[0] * Q.U, y: Q.cy - p[1] * Q.U, r: 44}]; },
    pull(m, id, x, y) { const Q = hall(m); let a = (x - Q.cx) / Q.U, b = (Q.cy - y) / Q.U; const d = hypot(a, b), L = RI * .74; if (d > L) { a *= L / d; b *= L / d; } m.set({px: a, py: b}, 'q'); m.mem.p = [a, b]; m.mem.own = 1; },
    enter(m) { m.mem = {p: [0, 0]}; },
    tick(m) { const {ui, mem, s} = m; if (ui.move && !mem.own && !still) { const a = min(1, m.t / 2) * RI * .58; mem.p = [a * cos(m.t * .6), a * sin(m.t * .6)]; } else if (ui.move && !mem.own) mem.p = [3.6, 1.6]; else if (!ui.move) mem.p = [s.px || 0, s.py || 0]; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, Q = hall(m), {cx, cy, U} = Q, br = small ? 7 : 13, B = (q, x = cx, y = cy) => bead(g, x, y, br, q), t = still ? 99 : m.t;
      lab(g, w, h);
      if (ui.twin) {
        const W = w - A.x0 - (small ? 0 : 14), u = min(W / 2 / 36.5, (h - A.y0 - (small ? 26 : 44)) / 24), yy = A.y0 + (h - A.y0 - (small ? 22 : 36)) / 2; g.save();
        for (let i = 0; i < 2; i++) { const x = A.x0 + W * (i + .5) / 2 - 8.1 * u, P = {U: u, cx: x, cy: yy, px: x + 20 * u}; if (i) ring(g, m, P); g.save(); g.beginPath(); g.rect(A.x0 + W * i / 2 - (i ? 0 : 60), A.y0 - 20, W / 2 + (i ? 0 : 60), h); g.clip(); if (i) { within(g, m, P, 2, [0, 0]); outside(g, m, P, 2, {L: 24}); } else for (let j = 0; j < 16; j++) { const a = (j + .5) * PI / 8; flow(g, m, [[x, yy], [x + cos(a) * 24 * u, yy - sin(a) * 24 * u]], SOFTE, .58); } g.restore(); bead(g, x, yy, br, 2); probe(g, m, P, 450, {on: 1}); pen.chip(g, i ? '금속 공에 넣은 구슬' : '구슬만 있을 때', A.x0 + W * (i + .5) / 2, h - (small ? 13 : 24), small ? 13 : 16, {c: C.ink, W: w}); }
        g.restore(); pen.line(g, [[A.x0 + W / 2, A.y0 + 10], [A.x0 + W / 2, h - (small ? 30 : 50)]], 'rgba(120,105,165,.25)', 1.6); return veil(g, m, h);
      }
      if (ui.lid) {
        /* 뚜껑이 열린 공으로 구슬이 내려오고, 뚜껑이 닫힌다 */
        const k = ease((t - .3) / 1.6), c = ease((t - 2) / .9), on = ui.lid === 2; if (on) outside(g, m, Q, 2, {a: ease(t / .8), wall: 0}); ring(g, m, Q);
        const a = .5, lift = (1 - c) * (small ? 3 : 4.4) * U; if (c < 1) { g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, RO * U + 4, -PI / 2 - a, -PI / 2 + a); g.closePath(); g.clip(); lab(g, w, h); g.restore(); }
        const y = mix(cy - (RO + 1) * U, cy, on ? 1 : k); pen.line(g, [[cx, y], [cx, cy - RI * U - lift]], '#8b7f9c', small ? 1.4 : 2.2); B(2, cx, y);
        if (c < 1) { g.beginPath(); g.arc(cx, cy - lift, RO * U, -PI / 2 - a, -PI / 2 + a); g.arc(cx, cy - lift, RI * U, -PI / 2 + a, -PI / 2 - a, true); g.closePath(); g.fillStyle = '#dbe1e7'; g.fill(); g.strokeStyle = '#7b8996'; g.lineWidth = small ? 1.4 : 2.4; g.stroke(); }
        pen.text(g, '+2 nC', cx, y + (small ? 20 : 34), small ? 13 : 17, {c: POS, w: 600}); probe(g, m, Q, 450, {ask: !on}); return veil(g, m, h);
      }
      if (ui.touch) {
        const on = ui.touch === 2, k = on ? ease((t - .4) / 1.4) : 0, z = on ? ease((t - 2) / 1.2) : 0, d = mix(0, RI - br / U - .1, k), n = 16; outside(g, m, Q, 2); ring(g, m, Q); outside(g, m, Q, 2, {lines: 0});
        g.save(); g.globalAlpha = 1 - z; within(g, m, Q, 2, [min(d, RI * .77), 0]); g.restore(); B(z > .6 ? 0 : 2, cx + d * U, cy); if (z > .6) pen.chip(g, '속은 0', cx - U * 1.5, cy, small ? 13 : fs, {c: INT, W: w}); probe(g, m, Q, 450, {ask: !on || z < .6}); return veil(g, m, h);
      }
      const p = m.mem.p || [0, 0], qo = QO(s), gk = ui.ground ? ease((t - 1.6) / 3) : s.g ? 1 : 0;
      if (ui.plain) {
        const full = ui.plain > 1; if (full) outside(g, m, Q, qo); ring(g, m, Q); if (full) { outside(g, m, Q, qo, {lines: 0}); within(g, m, Q, s.q, [0, 0]); } if (s.q) B(s.q); else B(0); pen.text(g, `${nC(s.q)} nC`, cx, cy + (small ? 20 : 34), small ? 13 : 17, {c: s.q < 0 ? NEG : POS, w: 600});
        if (ui.plain === 3) probe(g, m, Q, FAR(s)); else if (ui.plain === 1 && !s.own) { probe(g, m, Q, 0, {t: 0}); const L = -675 * U * .0112; pen.arrow(g, Q.px, cy, Q.px + L, cy, 'rgba(160,58,148,.45)', small ? 4.6 : 8.6); pen.chip(g, '675 N/C', Q.px + L / 2, cy - (small ? 17 : 30), small ? 13 : fs, {c: EF, W: w}); } else if (full) { pen.chip(g, '안쪽 벽 −3 nC', Q.px - U, cy - (small ? 16 : 26), small ? 13 : fs, {c: NEG, W: w}); pen.chip(g, '바깥 벽 +2 nC', Q.px - U, cy + (small ? 14 : 24), small ? 13 : fs, {c: POS, W: w}); } else pen.chip(g, small ? '공 전체 −1 nC' : '금속 공 전체는 −1 nC', Q.px - U, cy, small ? 13 : fs, {c: NEG, W: w});
        return veil(g, m, h);
      }
      const shown = ui.ground ? 2 : qo, al = ui.ground ? 1 - gk : 1, k = ui.wall === 1 ? ease((t - .8) / 2.6) : 1;
      if (!ui.wall && shown) outside(g, m, Q, shown, {a: al, wall: 0}); if (ui.wall === 2) outside(g, m, Q, 2, {a: .55, wall: 0, L: 13.5}); ring(g, m, Q);
      if (ui.wall !== 1 && shown) outside(g, m, Q, shown, {lines: 0, wa: al}); if (ui.wall === 1) outside(g, m, Q, 2, {lines: 0, wa: .28 * k});
      if (s.q) within(g, m, Q, s.q, p, {k}); const bx = cx + p[0] * U, by = cy - p[1] * U; B(s.q, bx, by);
      if (ui.wall) {
        if (ui.wall === 1) { g.beginPath(); g.arc(cx, cy, 8.3 * U, 0, 7); g.setLineDash(small ? [5, 4] : [9, 7]); g.strokeStyle = SURF; g.lineWidth = small ? 2 : 3.6; g.stroke(); g.setLineDash([]); }
        const x = small ? w - 62 : Q.px + U, y0 = cy - (small ? 42 : 76), L = ui.wall === 1 ? [['구슬', '+2', POS], ['안쪽 벽', '−2', NEG], ['초록 면 속', '0', SURF]] : [['안쪽 벽', '−2', NEG], ['바깥 벽', '+2', POS], ['금속 공', '0', C.ink]], ww = small ? 112 : 206, hh = small ? 84 : 156; card(g, x - ww / 2, y0, ww, hh, small ? 8 : 12);
        L.forEach(([a, b, c], i) => { const y = y0 + hh * (i * 2 + 1.1) / 6.2 + (i === 2 ? (small ? 3 : 5) : 0); pen.text(g, a, x - ww / 2 + (small ? 9 : 18), y, small ? 13 : 17, {al: 'left', halo: 0, c: C.ink}); pen.text(g, b, x + ww / 2 - (small ? 9 : 18), y, small ? 14 : 20, {al: 'right', halo: 0, c, w: 700}); }); pen.line(g, [[x - ww / 2 + (small ? 8 : 14), y0 + hh * .68], [x + ww / 2 - (small ? 8 : 14), y0 + hh * .68]], '#c9c2dc', 1.6);
        return veil(g, m, h);
      }
      if (s.g || ui.ground) { earth(g, m, Q, ui.ground && !still ? gk : 0, s.q); }
      probe(g, m, Q, ui.ground ? 450 * (1 - gk) : FAR(s)); if (ui.ground && gk > .8) pen.chip(g, small ? '속은 그대로' : '속의 전기장은 그대로', cx, cy + (small ? 27 : 48), small ? 13 : 15, {c: INT, W: w});
      if (ui.move) { const on = m.hot === 'p' || m.hold === 'p'; g.beginPath(); g.arc(bx, by, br + (small ? 4 : 7) + (on ? 3 : 0), 0, 7); g.strokeStyle = 'rgba(35,45,56,.55)'; g.setLineDash([4, 4]); g.lineWidth = small ? 1.6 : 2.6; g.stroke(); g.setLineDash([]); }
      veil(g, m, h);
    },
  };
  Flow.add('G2-05', {parts: [metal, hollow]});
})();
