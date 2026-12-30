/* G2-08 암페어 법칙
   ① 한 바퀴: 위에서 본 도선 둘레를 탐사 로봇이 돌며 (길에 나란한 자기장 × 간 거리)를 더한다. 길은 언제나 반시계로 돈다.
   ② 솔레노이드: 축을 따라 자른 코일에 네모난 길을 걸친다. 위쪽 도선은 나오고(⊙) 아래쪽은 들어가서(⊗) 속의 자기장은 오른쪽.
   계산은 G2-08-model.js. 길이 cm · 자기장 μT(코일은 mT) · 합 μT·m */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_08;
  const {min, max, abs, round, PI, sin, cos, sqrt, hypot, atan2, floor, sign} = Math, TAU = PI * 2;
  const WAY = C.blue, AMP = '#9a6b00', LEN = C.green, MAG = C.orange, MAGT = C.orangeT, SUM = C.plum, TURN = '#1d7c86', CU = '#c97d47', CUD = '#8a4f22', GO = '#ffd34d';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const ring = (g, x, y, r, c, w, a0 = 0, a1 = TAU, dash) => { g.beginPath(); g.arc(x, y, r, a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  /* 도선의 단면: 나오는 전류 ⊙ (d > 0), 들어가는 전류 ⊗ (d < 0) */
  const cut = (g, x, y, r, d, c = '#f0b482') => {
    pen.dot(g, x, y, r + max(1, r * .16), CUD); pen.dot(g, x, y, r, c);
    if (r < 2.4) return;
    if (d > 0) pen.dot(g, x, y, r * .36, '#4a2508');
    if (d < 0) for (const q of [-1, 1]) pen.line(g, [[x - r * .55, y - q * r * .55], [x + r * .55, y + q * r * .55]], '#4a2508', max(1, r * .22));
  };
  const veil = (g, m, h, c = '250,249,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 22, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 82, h);
  };
  /* 곱하거나 더하는 차례: [이름, 값, 색] */
  const chain = (g, m, x, W, R) => {
    const {small, A, h} = m, y0 = A.y0 + (small ? 2 : 10), y1 = h - (small ? 8 : 26), H = (y1 - y0) / R.length;
    card(g, x, y0, W, y1 - y0);
    R.forEach(([n, v, c], i) => {
      const y = y0 + H * (i + .5), last = i === R.length - 1;
      if (i) pen.line(g, [[x + (small ? 8 : 18), y - H / 2], [x + W - (small ? 8 : 18), y - H / 2]], last ? '#8b97a2' : '#e6e1f0', last ? 2 : 1.2);
      pen.text(g, n, x + W / 2, y - (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft}); pen.text(g, v, x + W / 2, y + (small ? 10 : 14), small ? 15 : 22, {halo: 0, c, w: 600});
    });
  };
  /* 위에서 본 탐사 로봇. a 는 가는 쪽 */
  const rover = (g, x, y, a, k) => {
    g.save(); g.translate(x, y); g.rotate(a); g.scale(k, k);
    g.shadowColor = 'rgba(40,30,80,.35)'; g.shadowBlur = 7; g.shadowOffsetY = 2;
    for (const p of [-1, 1]) for (const q of [-1, 1]) pen.box(g, p * 9 - 4.5, q * 10.5 - 2.6, 9, 5.2, 1.6, '#2b3640');
    pen.box(g, -14, -9, 28, 18, 5, '#3f7fd0'); g.shadowColor = 'transparent';
    pen.box(g, -11, -6.4, 13, 12.8, 3, '#bcd7f5'); for (const v of [-7, -3]) pen.line(g, [[v, -6], [v, 6]], '#7fa9dc', 1);
    pen.dot(g, 7, 0, 4.6, '#fff'); pen.dot(g, 7, 0, 3, MAG); for (const q of [-1, 1]) pen.box(g, 11.6, q * 6 - 1.6, 2.8, 3.2, 1, '#ffe08a');
    g.restore();
  };

  /* ═══ ① 한 바퀴 ═══ */
  const NAME = ['작은 원', '큰 원', '삐뚤빼뚤한 길', '비켜 간 길'], U = v => `${trim(v)} μT·m`;
  /* 노선에서 고르는 길: 둥글게(반지름 10 cm) · 삐뚤게 · 비켜서 */
  const KEY = s => [1, 2, 3][round(s.p)], SI = s => M.sum(KEY(s), s.I), BI = s => M.mean(KEY(s), s.I), LI = s => M.length(KEY(s));
  const geo = m => {
    const {w, h, A, small, ui} = m, H = h - A.y0, z = min(H / (small ? 21.6 : 22.8), (w - A.x0) * (small ? .56 : .54) / 25), W = 25.4 * z;
    return {z, H, cx: A.x0 + (small ? 4 : 10) + 11.2 * z, cy: A.y0 + H * .5 - (small ? 2 : 4), px: A.x0 + W + (small ? 8 : 34), pw: w - A.x0 - W - (small ? 14 : 62), py: A.y0 + (small ? 2 : 10), ph: H - (small ? 9 : 36)};
  };
  const floorOf = (g, w, h, m, G) => {
    pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
    const {A, small} = m, x0 = A.x0 ? A.x0 - 60 : 0, u = 2 * G.z;
    for (let x = G.cx - 40 * u; x < G.cx + 13.6 * G.z; x += u) if (x > x0) pen.line(g, [[x, 0], [x, h]], 'rgba(140,125,190,.13)', 1);
    for (let i = -12; i < 13; i++) pen.line(g, [[x0, G.cy + i * u], [G.cx + 13.6 * G.z, G.cy + i * u]], 'rgba(140,125,190,.13)', 1);
  };
  /* 자기장의 고리 */
  const loops = (g, m, G, x, y, I, al = 1) => {
    if (!I) return;
    const {small} = m, d = sign(I);
    g.save(); g.globalAlpha *= al * min(1, .35 + abs(I) / 20);
    [2.6, 3.7, 6.3, 8.4, 12].forEach((r, i) => { const X = G.cx + x * G.z, Y = G.cy - y * G.z; ring(g, X, Y, r * G.z, 'rgba(217,100,12,.36)', small ? 1 : 1.6); for (let q = 0; q < 3; q++) { const a = i * .9 + q * TAU / 3; head(g, X + cos(a) * r * G.z, Y - sin(a) * r * G.z, -a - d * PI / 2, small ? 3.4 : 6, 'rgba(217,100,12,.6)'); } });
    g.restore();
  };
  const trail = (g, m, G, k, u, c = WAY) => {
    const {small} = m, P = M.PATHS[k].map(([x, y]) => [G.cx + x * G.z, G.cy - y * G.z]), n = u * 240, i = min(239, floor(n));
    pen.line(g, P, '#fff', small ? 6 : 11); pen.line(g, P, 'rgba(35,96,196,.28)', small ? 3 : 5.4, u < 1 ? [small ? 5 : 9, small ? 4 : 7] : null);
    const f = n - i, now = [mix(P[i][0], P[i + 1][0], f), mix(P[i][1], P[i + 1][1], f)];
    if (u > 0) pen.line(g, [...P.slice(0, i + 1), now], c, small ? 3.4 : 6);
    /* 앞을 보는 방향은 조금 넓게 잡아 매끈하게 */
    const a = P[(i + 239) % 240], b = P[(i + 2) % 240];
    return {x: now[0], y: now[1], a: atan2(b[1] - a[1], b[0] - a[0]), i, q: [(now[0] - G.cx) / G.z, (G.cy - now[1]) / G.z]};
  };
  /* 로봇이 잰 자기장과 길에 나란한 몫 */
  const vec = (g, m, G, R, W, o = {}) => {
    const {small} = m, B = M.field(W, ...R.q), k = (small ? 1.05 : 1.95), tx = cos(R.a), ty = sin(R.a), p = B[0] * tx - B[1] * ty, L = hypot(...B) * k;
    pen.arrow(g, R.x, R.y, R.x + tx * p * k, R.y + ty * p * k, p < 0 ? C.red : SUM, small ? 5 : 9);
    if (L > 5) { if (o.drop) pen.line(g, [[R.x + B[0] * k, R.y - B[1] * k], [R.x + tx * p * k, R.y + ty * p * k]], '#8b97a2', small ? 1.4 : 2.2, [4, 4]); pen.arrow(g, R.x, R.y, R.x + B[0] * k, R.y - B[1] * k, MAG, small ? 3.4 : 6); }
    return p;
  };
  /* 길을 곧게 편 그래프: 가로는 간 거리, 세로는 길에 나란한 자기장, 넓이가 합 */
  const roll = (g, m, x, y, W, H, k, I, u, o = {}) => {
    const {small, fs} = m, T = M.T1[k], px = small ? 13 : 15, vm = 52 * max(1, abs(I) / 10), lo = k === 3 || I < 0, hi = k === 3 || I >= 0, Lm = o.Lm || .72, t = y + (small ? 27 : 46), b = y + H - (small ? 50 : 92), y0 = lo && hi ? mix(t, b, .5) : lo ? t : b, X = l => x + (small ? 10 : 20) + (W - (small ? 18 : 40)) * l / Lm, Y = v => y0 - v / vm * (lo && hi ? (b - t) / 2 : b - t);
    card(g, x, y, W, H);
    pen.text(g, small ? '나란한 자기장' : '길에 나란한 자기장 (μT)', x + (small ? 9 : 18), y + (small ? 14 : 25), px, {al: 'left', halo: 0, c: MAGT, w: 600});
    pen.line(g, [[X(0), t - 4], [X(0), b]], '#8b97a2', 1.5);
    const n = u * 240, bar = (i, e) => { const v = (T[i + 1][1] - T[i][1]) / (T[i + 1][0] - T[i][0]) / 1 * I, a = X(T[i][0]), c = X(mix(T[i][0], T[i + 1][0], e)); return [a, c, v]; };
    for (let i = 0; i < 240; i++) { const [a, c, v] = bar(i, 1); pen.area(g, [[a, y0], [a, Y(v)], [c + .3, Y(v)], [c + .3, y0]], 'rgba(120,125,150,.13)'); }
    for (let i = 0; i < min(240, Math.ceil(n)); i++) { const [a, c, v] = bar(i, clamp(n - i, 0, 1)); pen.area(g, [[a, y0], [a, Y(v)], [c + .3, Y(v)], [c + .3, y0]], v < 0 ? 'rgba(194,58,43,.62)' : 'rgba(160,58,148,.6)'); }
    pen.line(g, [[X(0), y0], [x + W - (small ? 8 : 16), y0]], '#8b97a2', small ? 1.4 : 2);
    if (k < 2 && u > .15) pen.text(g, `${num(M.mean(k, I))}`, X(0) + (small ? 5 : 9), Y(M.mean(k, I)) + (small ? 11 : 17), fs, {al: 'left', halo: 0, c: '#fff', w: 600});
    if (!small) pen.text(g, '간 거리 (m)', x + W - 18, lo && hi ? b + 6 : b + 16, 14, {al: 'right', halo: 0, c: LEN, w: 600});
    if (u > .97 && k !== 3) pen.text(g, `${trim(M.length(k), 2)}${small ? ' m' : ''}`, X(M.length(k)), y0 + (lo && !hi ? -1 : 1) * (small ? 10 : 16), px, {al: 'right', halo: 0, c: LEN, w: 600});
    /* 지금까지의 합 */
    const i = min(239, floor(n)), s = mix(T[i][1], T[i + 1][1], clamp(n - i, 0, 1)) * I, by = y + H - (small ? 15 : 27), bx = x + (small ? 9 : 18), bw = W - (small ? 18 : 36), full = 1.02 * max(M.loop(10), abs(M.loop(I))), z0 = lo && hi ? bx + bw / 2 : lo ? bx + bw : bx, kk = (lo && hi ? bw / 2 : bw) / full;
    pen.text(g, '더한 합', bx, by - (small ? 15 : 27), px, {al: 'left', halo: 0, c: C.soft}); pen.text(g, small ? trim(s) : U(s), x + W - (small ? 9 : 18), by - (small ? 15 : 27), small ? 15 : 20, {al: 'right', halo: 0, c: s < -.05 ? C.red : SUM, w: 600});
    pen.box(g, bx, by - (small ? 4 : 7), bw, small ? 9 : 15, 4, '#efeaf6'); if (abs(s) > .02) pen.box(g, min(z0, z0 + s * kk), by - (small ? 4 : 7), abs(s) * kk, small ? 9 : 15, 3, s < 0 ? C.red : SUM); if (lo && hi) pen.line(g, [[z0, by - (small ? 6 : 10)], [z0, by + (small ? 7 : 11)]], C.ink, 1.6);
    return s;
  };
  const chip2 = (g, m, G, t, x, y, c) => pen.chip(g, t, G.cx + x * G.z, G.cy - y * G.z, m.small ? 13 : 15, {c, W: G.px - 6});
  /* 넓이가 같은 두 네모 */
  const twin = (g, m, G, on) => {
    const {small, fs} = m, {px: x, pw: W, py: y, ph: H} = G, h2 = (H - (small ? 6 : 14)) / 2, X0 = x + (small ? 34 : 66), kx = (W - (small ? 42 : 90)) / .66, ky = (h2 - (small ? 44 : 84)) / 40;
    [0, 1].forEach(k => {
      const Y = y + k * (h2 + (small ? 6 : 14)), b = Y + h2 - (small ? 20 : 34), L = M.length(k), B = M.mean(k, 10), c = k ? '#3b6cc0' : WAY;
      card(g, x, Y, W, h2);
      pen.text(g, NAME[k], x + (small ? 8 : 18), Y + (small ? 12 : 22), small ? 13 : 16, {al: 'left', halo: 0, c, w: 600});
      pen.line(g, [[X0, Y + (small ? 20 : 36)], [X0, b], [x + W - (small ? 6 : 16), b]], '#8b97a2', 1.6);
      pen.box(g, X0, b - B * ky, L * kx, B * ky, 2, 'rgba(160,58,148,.55)');
      pen.text(g, `${num(B)}`, X0 - (small ? 4 : 9), b - B * ky + (small ? 4 : 6), fs, {al: 'right', halo: 0, c: MAGT, w: 600}); pen.text(g, `${trim(L, 2)} m`, X0 + L * kx, b + (small ? 10 : 17), fs, {al: k ? 'right' : 'center', halo: 0, c: LEN, w: 600});
      if (on) pen.text(g, small ? '12.6' : '12.6 μT·m', x + W - (small ? 8 : 18), Y + (small ? 12 : 22), small ? 14 : 18, {al: 'right', halo: 0, c: SUM, w: 600});
      if (!small && !k) pen.text(g, 'μT', X0 - 9, b - B * ky + 26, 14, {al: 'right', halo: 0, c: MAGT});
    });
  };
  /* 돈 각: 30°마다 똑같이 보탠다 */
  const wedge = (g, m, G, u) => {
    const {small} = m, P = M.PATHS[2], n = u * 240;
    for (let i = 0; i < 12; i++) { const a = i * 20, b = min(a + 20, n); if (b <= a) break; const q = [[G.cx, G.cy]]; for (let j = a; j <= b; j++) q.push([G.cx + P[j][0] * G.z, G.cy - P[j][1] * G.z]); pen.area(g, q, i % 2 ? 'rgba(29,124,134,.3)' : 'rgba(29,124,134,.16)'); }
    ring(g, G.cx, G.cy, (small ? 2.2 : 2) * G.z, TURN, small ? 3 : 5, -u * TAU, 0);
  };
  const clock = (g, m, G, u) => {
    const {small, fs} = m, {px: x, pw: W, py: y, ph: H} = G, n = 12, t = y + (small ? 42 : 74), b = y + H - (small ? 28 : 50), bw = small ? 34 : 66, X = x + W * (small ? .3 : .34) - bw / 2, d = (b - t) / n, k = u * 12;
    card(g, x, y, W, H);
    pen.text(g, small ? '더한 합' : '30° 돌 때마다 더한 합', x + W / 2, y + (small ? 15 : 27), small ? 13 : 16, {halo: 0, c: SUM, w: 600});
    for (let i = 0; i < n; i++) { const Y = b - (i + 1) * d; pen.box(g, X, Y + 1, bw, d - 2, 3, '#efeaf6'); const f = clamp(k - i, 0, 1); if (f > .02) pen.box(g, X, b - i * d - 1 - (d - 2) * f, bw, (d - 2) * f, 3, i % 2 ? '#b25aa8' : SUM); }
    const j = clamp(floor(k), 0, 11), Y = b - (j + .5) * d; pen.text(g, small ? '1.05씩' : '한 칸이 1.05', X + bw + (small ? 9 : 20), min(Y, b - d), fs, {al: 'left', halo: 0, c: SUM, w: 600});
    pen.text(g, `${num(u * 360)}°`, X + bw / 2, b + (small ? 13 : 24), fs, {halo: 0, c: TURN, w: 600}); pen.text(g, trim(M.loop(10) * u), X + bw / 2, t - (small ? 11 : 18), small ? 15 : 20, {halo: 0, c: SUM, w: 600});
  };
  /* 여러 도선. 자리와 전류 */
  const MANY = I => [{x: -3, y: 2.4, I: 10}, {x: 3.2, y: -2.2, I}, {x: 12, y: 6.6, I: 15}];
  /* 집게 전류계: (x, y) 는 집게 고리의 가운데 */
  const clampMeter = (g, x, y, k, t) => {
    g.save(); g.translate(x, y); g.scale(k, k);
    g.shadowColor = 'rgba(40,30,80,.3)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
    pen.box(g, -44, 52, 88, 178, 18, '#f0b52e'); g.shadowColor = 'transparent';
    pen.box(g, -36, 60, 72, 162, 12, '#39434d');
    ring(g, 0, 0, 58, '#39434d', 22, -PI / 2 + .05, PI * 1.5 - .05); ring(g, 0, 0, 58, '#f0b52e', 7, -PI / 2 + .1, PI * 1.5 - .1); pen.line(g, [[0, -70], [0, -46]], '#1f272e', 2.5);
    pen.box(g, 44, 62, 13, 40, 5, '#c23a2b');
    pen.box(g, -30, 72, 60, 42, 5, '#cfe0cf'); pen.text(g, t, 24, 94, 23, {al: 'right', halo: 0, w: 600, c: '#1f2b22'});
    pen.dot(g, 0, 152, 21, '#59646f'); pen.line(g, [[0, 152], [0, 135]], '#fff', 4); for (const [a, b, c] of [[-20, 196, '#8b97a2'], [0, 196, '#8b97a2'], [20, 196, '#f0b52e']]) pen.dot(g, a, b, 7, c);
    g.restore();
  };
  const jaw = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, on = ui.jaw > 1, k = min(H / 372, W / 520), y = A.y0 + 82 * k, yt = y + 230 * k + (small ? 14 : 22);
    pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
    const one = (x, both, t) => {
      /* 도선은 집게의 뒤에서 앞으로 지나간다: 옆에서 본 모습 대신 고리 안의 단면으로 그린다 */
      clampMeter(g, x, y, k, t);
      const R = 16 * k, u = both ? 21 * k : 0;
      pen.dot(g, x - u, y, R + 3 * k, '#7a4a22'); cut(g, x - u, y, R, 1); if (both) { pen.dot(g, x + u, y, R + 3 * k, '#2f62b0'); cut(g, x + u, y, R, -1); }
    };
    const a = A.x0 + W * (on ? .3 : .46), b = A.x0 + W * .7;
    one(a, true, on ? '0.0' : '?'); pen.chip(g, '두 가닥을 함께', a, yt, fs, {W: w});
    if (on) { one(b, false, '10.0'); pen.chip(g, '한 가닥만', b, yt, fs, {W: w}); }
    else { pen.chip(g, '가는 전류 10 A', a - 78 * k, y, small ? 13 : 15, {al: 'right', c: '#7a4a22', W: w}); pen.chip(g, '오는 전류 10 A', a + 78 * k, y, small ? 13 : 15, {al: 'left', c: '#2f62b0', W: w}); }
    veil(g, m, h);
  };

  const lapPart = {
    k: '한 바퀴', nick: '한 바퀴 돌기', s: {p: 0, I: 10}, b: {p: 0, I: 10}, act: 'p', cols: '1.25fr 1.15fr 1.3fr',
    n: {
      p: {i: 1, at: [0, 0], n: '도는 길', opts: ['둥글게', '삐뚤게', '비켜서'], c: WAY},
      I: {i: 1, at: [0, 1], n: '가운데 도선의 전류', u: 'A', min: -15, max: 15, step: 5, x0: -15, c: AMP},
      L: {at: [1, 0], n: '한 바퀴의 길이', u: 'm', d: 2, c: LEN, f: LI, lo: () => 0, e: s => (s.p ? '길을 따라 재요' : '2π × 0.1 m')},
      b: {at: [1, 1], n: '나란한 자기장의 평균', u: 'μT', d: 1, fmt: v => trim(v), c: MAG, t: MAGT, f: BI, e: s => (s.p ? '거꾸로 가면 빼요' : `(2 × 10⁻⁷) × ${tint(AMP, num(s.I))} ÷ 0.1`)},
      S: {at: [2, .5], n: '한 바퀴 더한 합', u: 'μT·m', d: 1, fmt: v => trim(v), c: SUM, f: SI, e: s => (s.p < 2 ? `4π × 10⁻⁷ × ${tint(AMP, num(s.I) + ' A')}` : '둘러싼 전류가 0')},
    },
    l: [['p', 'L', '길마다 달라요'], ['p', 'b'], ['I', 'b'], ['L', 'S', '길이를 곱해요'], ['b', 'S']],
    steps: [
      {
        k: '예상', h: '어느 길로 돌아야<br>더한 값이 클까요?', p: '10 A가 흐르는 도선 둘레를 로봇이 한 바퀴 돌아요. 가는 동안 자기장에 간 거리를 곱해서 계속 더해요. 5 cm 떨어져 돌 때와 10 cm 떨어져 돌 때를 견줘요.',
        s: {p: 0, I: 10}, b: {p: 0, I: 10}, show: [], fix: 1, ui: {duo: 1}, ask: ['가까운 작은 길', '먼 큰 길', '둘이 똑같다'],
        a: {h: '세기는 절반, 길이는 2배라<br>합이 똑같아요', show: ['S'], ui: {duo: 1, twin: 1}, p: ['가까우면 자기장이 2배로 센 것은 맞아요. 대신 길이가 절반이에요. 곱하면 40 × 0.314도 20 × 0.628도 12.6이에요.', '멀면 2배로 많이 걷는 것은 맞아요. 대신 자기장이 절반이에요. 곱하면 40 × 0.314도 20 × 0.628도 12.6이에요.', '맞아요. 40 × 0.314도 20 × 0.628도 12.6 μT·m예요. 두 네모의 넓이가 같아요.']},
        go: '원이 아니면요?',
      },
      {
        k: '삐뚤빼뚤', h: '아무렇게나 돌아도<br>합은 12.6 그대로예요', p: '비스듬히 갈 때는 자기장 가운데 길에 나란한 몫만 세요. 주황 화살표가 자기장, 보라 화살표가 나란한 몫이에요. 들쭉날쭉한 넓이를 모두 더해도 12.6이에요.',
        s: {p: 1, I: 10}, b: {p: 0, I: 10}, show: ['L', 'b', 'S'], fix: 1, ui: {g: 1, walk: 1, drop: 1},
      },
      {
        k: '돈 각', h: '30° 돌 때마다<br>똑같이 1.05씩 늘어요', p: '같은 각을 도는 동안 가까운 길은 세지만 짧고, 먼 길은 약하지만 길어요. 그래서 합은 도선에서 본 각에만 달려 있어요. 한 바퀴는 언제나 360°라 합도 같아요.',
        s: {p: 1, I: 10}, b: {p: 1, I: 10}, show: ['S'], lit: ['p', 'S'], fix: 1, ui: {wedge: 1, walk: 1},
      },
      {
        k: '비켜서', h: '전류를 둘러싸지 않으면<br>얻은 만큼 잃어요', p: '먼 쪽을 지날 때 조금씩 얻고, 가까운 쪽은 자기장을 거슬러 가며 잃어요. 도선에서 본 각도 갔다가 되돌아와요. 길 위에 자기장은 있지만 합은 0이에요.',
        s: {p: 2, I: 10}, b: {p: 1, I: 10}, show: ['L', 'b', 'S'], fix: 1, ui: {g: 1, walk: 1},
      },
      {
        k: '여러 도선', h: '안에 든 전류만<br>방향을 가려 더해요', p: '나오는 10 A와 들어가는 5 A를 둘러쌌으니 10 − 5 = 5 A예요. 바깥의 15 A는 아무리 커도 합에 들지 않아요. 한 바퀴 합은 언제나 μ₀ × (둘러싼 전류)예요. 이것이 <b>암페어 법칙</b>이에요.',
        s: {p: 0, I: 5}, b: {p: 0, I: 5}, show: ['S'], lit: ['S'], fix: 1, ui: {many: 1, walk: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.p > 1 ? '비켜 간 길은<br>언제나 합이 0이에요' : s.I ? `${num(abs(s.I))} A를 ${s.I < 0 ? '거꾸로 ' : ''}둘러싸면<br>합은 ${trim(SI(s))} μT·m예요` : '전류가 없으면<br>합도 0이에요'), p: '길을 바꿔도 합은 그대로이고, 전류를 바꾸면 합이 따라 바뀌어요. 음수는 화면 속으로 들어가는 전류예요. <b>∮B·dl = μ₀I</b>, μ₀ = 4π × 10⁻⁷ T·m/A',
        s: {p: 1, I: 10}, b: {p: 0, I: 10}, ui: {g: 1, walk: 1, drop: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 가닥을 함께 물리면<br>전류계는 몇 A일까요?', p: '집게 전류계는 집게를 따라 한 바퀴 자기장을 더해서 전류를 재요. 전기 포트로 가는 전류와 오는 전류가 모두 10 A예요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {jaw: 1}, after: {jaw: 2}, ask: ['0 A', '10 A', '20 A'], ok: 0,
            yes: '맞았어요. 0 A예요', yp: '가는 전류와 오는 전류가 반대라 둘러싼 전류의 합이 0이에요. 그래서 한 가닥만 물려야 해요. 도선이 집게 한가운데에 있지 않아도 거의 같은 값이 나와요.',
            why: ['', '한 가닥만 물렸을 때의 값이에요. 두 가닥의 전류는 방향이 어떤가요?', '두 전류의 크기만 더한 값이에요. 하나는 가고 하나는 와요.'],
          },
          {
            h: '한 바퀴 합이 18.85 μT·m면<br>가려진 전류는 몇 A일까요?', p: 'μ₀ = 4π × 10⁻⁷ T·m/A, 곧 1 A마다 약 1.257 μT·m예요.',
            s: {p: 0, I: 15}, b: {p: 0, I: 15}, show: [], lit: [], keep: 1, fix: 1, ui: {lid: 1, g: 1, walk: 1}, after: {lid: 0}, ask: ['10 A', '15 A', '18.85 A'], ok: 1,
            yes: '맞았어요. 15 A예요', yp: '18.85 ÷ 1.257은 약 15예요. 길의 모양이나 크기는 몰라도 돼요. 한 바퀴 더한 값만 있으면 속의 전류를 알 수 있어요.',
            why: ['그러면 합이 12.57이어야 해요. 1 A마다 1.257씩이에요.', '', '합과 전류는 단위가 달라요. 합을 μ₀로 나눠야 전류가 돼요.'],
          },
          {
            h: '한 바퀴 합이 0이 되도록<br>둘째 전류를 맞춰 보세요', p: '큰 길 안에 도선이 둘 있어요. 첫째는 나오는 10 A예요. 아래 막대로 둘째 도선의 전류를 바꿀 수 있어요.',
            s: {p: 0, I: 5}, b: {p: 0, I: 5}, act: 'I', show: [], lit: ['I'], keep: 1, fix: ['p'], ui: {many: 2, wait: 1}, btn: '돌아 보기', throw: () => 3.4, after: {wait: 0},
            ok: m => m.s.I === -10, yes: '맞았어요. −10 A예요', yp: '10 + (−10) = 0이라 합이 0이에요. 그래도 길 위의 자기장이 0인 것은 아니에요. 얻은 곳과 잃은 곳이 똑같을 뿐이에요.',
            no: ({s}) => `둘러싼 전류가 10 ${s.I < 0 ? '−' : '+'} ${num(abs(s.I))} = ${num(10 + s.I)} A라 합이 ${trim(M.loop(10 + s.I))} μT·m였어요.`,
          },
        ],
      },
    ],
    touch(m) { m.t = 0; },
    /* 한 바퀴의 빠르기: 5.4초에 돌고 잠깐 쉰다 */
    lap: m => (still ? .72 : clamp((m.t % 8 - .5) / 5.6, 0, 1)),
    draw(g, w, h, m) {
      const {s, ui, small, fs} = m;
      if (ui.jaw) return jaw(g, w, h, m);
      const G = geo(m), u = lapPart.lap(m), I = s.I;
      floorOf(g, w, h, m, G);
      if (ui.duo) {
        loops(g, m, G, 0, 0, 10);
        [0, 1].forEach(k => { const R = trail(g, m, G, k, u); vec(g, m, G, R, [{x: 0, y: 0, I: 10}]); rover(g, R.x, R.y, R.a, small ? .62 : 1.12); });
        cut(g, G.cx, G.cy, small ? 9 : 17, 1); chip2(g, m, G, '5 cm', 0, small ? -2.8 : -2.4, WAY); chip2(g, m, G, '10 cm', 0, -8, WAY);
        veil(g, m, h);
        if (ui.twin) twin(g, m, G, 1);
        else [0, 1].forEach(k => { const H2 = (G.ph - (small ? 6 : 14)) / 2, y = G.py + k * (H2 + (small ? 6 : 14)); card(g, G.px, y, G.pw, H2); pen.text(g, NAME[k], G.px + G.pw / 2, y + H2 * .24, small ? 14 : 18, {halo: 0, c: WAY, w: 600}); pen.text(g, `자기장 ${num(M.mean(k, 10))} μT`, G.px + G.pw / 2, y + H2 * .5, small ? 13.5 : 17, {halo: 0, c: MAGT, w: 600}); pen.text(g, `길이 ${trim(M.length(k), 2)} m`, G.px + G.pw / 2, y + H2 * .74, small ? 13.5 : 17, {halo: 0, c: LEN, w: 600}); });
        return;
      }
      if (ui.many) {
        const W = MANY(ui.many === 2 ? I : -5), k = 1, T = M.walk(W, M.PATHS[k]), hide = ui.wait === 1, uu = hide ? 0 : ui.many === 2 ? (still || !m.after ? 1 : clamp(m.t / 3, 0, 1)) : u;
        const L = ui.many === 2 ? W.slice(0, 2) : W, TT = ui.many === 2 ? M.walk(L, M.PATHS[k]) : T;
        const R = trail(g, m, G, k, uu);
        L.forEach((q, i) => { const X = G.cx + q.x * G.z, Y = G.cy - q.y * G.z; for (const r of [1.6, 2.3]) ring(g, X, Y, r * G.z, 'rgba(217,100,12,.3)', small ? 1 : 1.6); if (q.I) cut(g, X, Y, small ? 9 : 16, q.I); else pen.dot(g, X, Y, small ? 9 : 16, '#c3cad3'); pen.chip(g, `${num(q.I)} A`, X, Y + (small ? 20 : 34), fs, {c: i === 2 ? C.soft : AMP, W: G.px - 4}); });
        vec(g, m, G, R, L); rover(g, R.x, R.y, R.a, small ? .62 : 1.12);
        veil(g, m, h);
        const i = min(239, floor(uu * 240)), v = TT[uu >= 1 ? 240 : i][1];
        chain(g, m, G.px, G.pw, ui.many === 2 ? [['첫째 도선', '10 A', AMP], ['둘째 도선', `${num(I)} A`, AMP], [small ? '더한 합' : '한 바퀴 더한 합', hide ? '?' : small ? trim(v) : U(v), SUM]] : [['안에 든 전류', '10 − 5 = 5 A', AMP], ['바깥의 15 A', '세지 않아요', C.soft], [small ? '더한 합' : '한 바퀴 더한 합', small ? trim(v) : U(v), SUM]]);
        return;
      }
      loops(g, m, G, 0, 0, I);
      if (ui.wedge) wedge(g, m, G, u);
      const R = trail(g, m, G, KEY(s), u);
      if (I) vec(g, m, G, R, [{x: 0, y: 0, I}], {drop: ui.drop});
      rover(g, R.x, R.y, R.a, small ? .62 : 1.12);
      if (ui.lid) { pen.dot(g, G.cx, G.cy + 2, small ? 22 : 40, 'rgba(60,50,90,.2)'); pen.dot(g, G.cx, G.cy, small ? 22 : 40, '#5b6876'); pen.text(g, '?', G.cx, G.cy, small ? 22 : 38, {halo: 0, c: '#fff', w: 700}); }
      else if (I) cut(g, G.cx, G.cy, small ? 9 : 17, I); else { pen.dot(g, G.cx, G.cy, small ? 10 : 19, CUD); pen.dot(g, G.cx, G.cy, small ? 9 : 17, '#d6b79c'); }
      if (!ui.lid && !ui.wedge) chip2(g, m, G, `${num(I)} A`, 0, small ? -2.7 : -2.2, AMP);
      if (ui.wedge) {
        const P = M.PATHS[2], at = i => [G.cx + P[i][0] * G.z, G.cy - P[i][1] * G.z], F = P.map(q => hypot(...q)), far = F.indexOf(max(...F)), nr = F.indexOf(min(...F)), a = at(far), b = at(nr);
        if (u * 240 > far) pen.chip(g, '약하지만 길어요', a[0], a[1] + (P[far][1] < 0 ? 1 : -1) * (small ? 13 : 24), small ? 13 : 15, {c: TURN, W: G.px - 4}); if (u * 240 > nr) pen.chip(g, '세지만 짧아요', b[0] + sign(P[nr][0]) * (small ? 30 : 50), b[1] + (P[nr][1] < 0 ? 1 : -1) * (small ? 14 : 24), small ? 13 : 15, {c: TURN, W: G.px - 4});
      }
      veil(g, m, h);
      if (ui.wedge) clock(g, m, G, u);
      if (ui.g) roll(g, m, G.px, G.py, G.pw, G.ph, KEY(s), I, u);
    },
  };
  /* ═══ ② 솔레노이드: 네모의 길이는 2 cm, 코일의 지름은 2 cm ═══ */
  const EL = .02, KI = s => M.inside(s.n, EL, s.I), SS = s => M.loop(KI(s)), BC = s => M.coil(s.n, s.I);
  const geoC = m => {
    const {w, h, A, small} = m, H = h - A.y0, gw = small ? 96 : 184, W = w - A.x0 - gw - (small ? 10 : 44), z = min(W / 5.3, H / 3.5);
    return {gw, gx: w - gw - (small ? 5 : 24), W, H, z, cx: A.x0 + W / 2 + (small ? 2 : 6), cy: A.y0 + H * .57};
  };
  /* 네모난 길. u 는 0~1: 속(오른쪽으로) → 위로 → 바깥(왼쪽으로) → 아래로 */
  const TOP = 1.46;
  const onBox = (u, hi) => { const v = TOP - hi, L = 4 + 2 * v; let d = u * L; if (d < 2) return [-1 + d, hi, 0, d / 2]; d -= 2; if (d < v) return [1, hi + d, 1, 1]; d -= v; if (d < 2) return [1 - d, TOP, 2, 1]; return [-1, TOP - (d - 2), 3, 1]; };
  const winding = (g, m, G, n, I, o = {}) => {
    const {small, w} = m, {cx, cy, z} = G, gap = 100 / n * z, r = clamp(gap * .42, 1.1, small ? 5 : 8.5), x0 = (m.A.x0 || 0) - 60, N = Math.ceil((w - x0) / gap), i0 = -Math.ceil((cx - x0) / gap);
    g.save(); g.beginPath(); g.rect(x0, m.A.y0 - 8, w - x0, m.h); g.clip();
    g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x0, cy - z, w - x0, 2 * z);
    /* 뒤쪽 반: 위 도선에서 아래 도선으로 넘어간다 */
    for (let i = i0; i < i0 + N + 2; i++) { const x = cx + (i + .5) * gap; pen.line(g, [[x, cy - z], [x + gap * .5, cy + z]], 'rgba(201,125,71,.24)', max(1, r * 1.5)); }
    /* 속의 자기장: 고르고 나란하다 */
    const k = BC({n, I}), rows = clamp(round(k * 2.6), 2, 24);
    if (o.lines !== 0) for (let j = 0; j < rows; j++) { const y = cy - z * .86 + 1.72 * z * (j + .5) / rows; pen.line(g, [[x0, y], [w, y]], 'rgba(217,100,12,.55)', small ? 1.1 : 1.8); for (let q = 0; q < 6; q++) { const X = x0 + (w - x0) * (((q + (j % 2) * .5) / 6 + (still ? 0 : m.t * .02)) % 1); head(g, X, y, 0, small ? 3.8 : 6.5, MAG); } }
    for (let i = i0; i < i0 + N + 2; i++) { const x = cx + (i + .5) * gap, on = o.count && abs(x - cx) < z * 1.0001; for (const q of [1, -1]) cut(g, x + (q < 0 ? gap * .5 : 0), cy - q * z, r, q, on && q > 0 ? GO : '#f0b482'); }
    g.restore();
    return {gap, r};
  };
  const boxWay = (g, m, G, hi, u, o = {}) => {
    const {small} = m, {cx, cy, z} = G, P = [[-1, hi], [1, hi], [1, TOP], [-1, TOP], [-1, hi]].map(([x, y]) => [cx + x * z, cy - y * z]);
    if (o.fill) pen.area(g, P, 'rgba(35,96,196,.09)');
    pen.line(g, P, '#fff', small ? 6 : 11); pen.line(g, P, 'rgba(35,96,196,.45)', small ? 3 : 5.4, u != null ? [small ? 5 : 9, small ? 4 : 7] : null);
    pen.line(g, [P[0], P[1]], SUM, small ? 3.6 : 6.4);
    if (u == null) return;
    const [x, y, k, f] = onBox(u, hi), X = cx + x * z, Y = cy - y * z, a = [0, -PI / 2, PI, PI / 2][k], dn = [P[0]];
    for (let i = 1; i <= k; i++) dn.push(P[i]); dn.push([X, Y]);
    pen.line(g, dn.slice(-2), WAY, small ? 3.6 : 6.4); if (k > 1) pen.line(g, dn.slice(1), WAY, small ? 3.6 : 6.4); pen.line(g, [P[0], k ? P[1] : [X, Y]], SUM, small ? 4.4 : 7.4);
    if (abs(y) < .95) pen.arrow(g, X, Y, X + (small ? 26 : 52), Y, MAG, small ? 4 : 7);
    rover(g, X, Y, a, small ? .62 : 1.1);
    return {k, f};
  };
  /* 옆에서 본 코일. 속에 넣은 센서가 보인다 */
  const tube = (g, m, cx, cy, L, R, n, t) => {
    const {small} = m, rx = R * .22, wd = max(2, L / n * .5), X = i => cx - L / 2 + L * (i + .5) / n, half = (x, front) => { for (const [c, w2] of front ? [[CUD, wd + 1.4], [CU, wd]] : [['#b58763', wd]]) { g.beginPath(); g.ellipse(x, cy, rx, R, 0, -PI / 2, PI / 2, !front); g.strokeStyle = c; g.lineWidth = w2; g.lineCap = 'round'; g.setLineDash([]); g.stroke(); } };
    for (let i = 0; i < n; i++) half(X(i), false);
    for (const q of [-.5, 0, .5]) { pen.line(g, [[cx - L * .62, cy + q * R], [cx + L * .62, cy + q * R]], 'rgba(217,100,12,.75)', small ? 1.2 : 2); head(g, cx - L * .56, cy + q * R, 0, small ? 4 : 7, MAG); }
    pen.line(g, [[cx + L * .74, cy], [cx + 4, cy]], '#5b6875', small ? 4 : 8); pen.box(g, cx - (small ? 7 : 13), cy - (small ? 4 : 7), small ? 16 : 30, small ? 8 : 14, small ? 3 : 5, '#2f6f9f'); pen.dot(g, cx - (small ? 3 : 5), cy, small ? 2.4 : 4, '#fff');
    for (let i = 0; i < n; i++) half(X(i), true);
    const bx = cx + L * .74, bw = small ? 72 : 122, bh = small ? 32 : 54; pen.box(g, bx, cy - bh / 2, bw, bh, 7, '#39434d'); pen.box(g, bx + (small ? 5 : 8), cy - bh / 2 + (small ? 5 : 8), bw - (small ? 10 : 16), bh - (small ? 10 : 16), 4, '#d5e4d5'); pen.text(g, t, bx + bw / 2, cy + 1, small ? 14 : 22, {halo: 0, w: 600, c: '#1f2b22'});
  };
  /* 도넛 모양 코일을 위에서 본 모습 */
  const donut = (g, m, cx, cy, z, u) => {
    const {small, fs} = m, n = 60, a = 7 * z, b = 13 * z;
    pen.dot(g, cx, cy, b, '#e6dccb'); g.save(); g.beginPath(); g.arc(cx, cy, a, 0, 7); g.fillStyle = '#f0ebfa'; g.fill(); g.restore();
    [8.6, 10, 11.4].forEach((r, i) => { ring(g, cx, cy, r * z, i === 1 ? 'rgba(217,100,12,.9)' : 'rgba(217,100,12,.6)', small ? 1.4 : 2.4); for (let q = 0; q < 4; q++) { const t = q * PI / 2 + i * .5 + (still ? 0 : m.t * .1); head(g, cx + cos(t) * r * z, cy - sin(t) * r * z, -t - PI / 2, small ? 4.4 : 7.5, MAG); } });
    for (let i = 0; i < n; i++) { const t = i / n * TAU, P = r => [cx + cos(t) * r, cy + sin(t) * r]; pen.line(g, [P(a - 2), P(b + 2)], CUD, small ? 2.2 : 3.8); pen.line(g, [P(a - 2), P(b + 2)], CU, small ? 1.4 : 2.4); }
    ring(g, cx, cy, 10 * z, '#fff', small ? 6 : 11); ring(g, cx, cy, 10 * z, 'rgba(35,96,196,.4)', small ? 3 : 5.4, 0, TAU, [small ? 5 : 9, small ? 4 : 7]); ring(g, cx, cy, 10 * z, SUM, small ? 4 : 7, -u * TAU, 0);
    rover(g, cx + cos(u * TAU) * 10 * z, cy - sin(u * TAU) * 10 * z, -u * TAU - PI / 2, small ? .62 : 1.1);
    pen.line(g, [[cx, cy], [cx + 10 * z * cos(.7), cy - 10 * z * sin(.7)]], LEN, small ? 1.8 : 3); pen.dot(g, cx, cy, small ? 2.6 : 4.5, LEN); pen.chip(g, '10 cm', cx + 3.4 * z, cy + (small ? 5 : 4), small ? 13 : 15, {c: LEN});
  };
  /* KSTAR: 위에서 본 모습. 안쪽부터 코일 · 플라스마 · 코일 */
  const kstar = (g, m, cx, cy, z, on) => {
    const {small, fs} = m;
    pen.dot(g, cx, cy, 3.5 * z, '#c9d1da'); pen.dot(g, cx, cy, 3.36 * z, '#eef1f5');
    const s = g.createRadialGradient(cx, cy, 1.2 * z, cx, cy, 2.4 * z); s.addColorStop(0, 'rgba(255,190,235,.1)'); s.addColorStop(.28, '#f7b3e2'); s.addColorStop(.5, '#e86fc3'); s.addColorStop(.74, '#f7b3e2'); s.addColorStop(1, 'rgba(255,190,235,.1)');
    pen.dot(g, cx, cy, 2.42 * z, '#8b97a2'); pen.dot(g, cx, cy, 2.36 * z, '#fbe9f6'); pen.dot(g, cx, cy, 2.36 * z, s);
    pen.dot(g, cx, cy, 1.22 * z, '#8b97a2'); pen.dot(g, cx, cy, 1.16 * z, '#dfe5eb');
    for (let i = 0; i < 16; i++) { const t = i / 16 * TAU; g.save(); g.translate(cx, cy); g.rotate(t); pen.box(g, .72 * z, -.13 * z, 2.3 * z, .26 * z, .06 * z, '#4f6f95'); pen.box(g, .76 * z, -.075 * z, 2.22 * z, .15 * z, .04 * z, '#86a7cb'); g.restore(); }
    pen.dot(g, cx, cy, .62 * z, '#b98c56'); pen.dot(g, cx, cy, .44 * z, '#e6d2ae');
    if (on) { ring(g, cx, cy, 1.8 * z, '#fff', small ? 5 : 9); ring(g, cx, cy, 1.8 * z, SUM, small ? 3 : 5.4); for (let q = 0; q < 5; q++) { const t = q * TAU / 5 + .2; head(g, cx + cos(t) * 1.8 * z, cy - sin(t) * 1.8 * z, -t - PI / 2, small ? 6 : 11, SUM); } }
    pen.line(g, [[cx, cy], [cx + 1.8 * z * cos(.59), cy - 1.8 * z * sin(.59)]], LEN, small ? 2 : 3.4); pen.chip(g, '1.8 m', cx + (small ? 6 : 8), cy + (small ? 3 : 2), fs, {c: LEN});
  };
  /* 굵은 도선의 단면과, 반지름에 따른 자기장 */
  const thick = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, on = ui.fatwire > 1, a = min(H * (small ? .4 : .37), W * .22), cx = A.x0 + (on ? W * .27 : W * .42), cy = A.y0 + H * .48;
    pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
    const q = g.createRadialGradient(cx - a * .3, cy - a * .4, a * .1, cx, cy, a); q.addColorStop(0, '#fbd9b8'); q.addColorStop(1, '#dd9560'); pen.dot(g, cx, cy, a + (small ? 2 : 4), CUD); pen.dot(g, cx, cy, a, q);
    if (on) pen.dot(g, cx, cy, a / 2, 'rgba(255,211,77,.55)');
    /* 같은 넓이마다 같은 전류: 고리마다 1, 7, 12, 18, 24개 */
    for (const [r, n] of [[0, 1], [.22, 6], [.41, 12], [.6, 18], [.77, 24], [.92, 28]]) for (let i = 0; i < n; i++) { const t = i / n * TAU + r * 5, inn = r < .5; pen.dot(g, cx + cos(t) * r * a, cy + sin(t) * r * a, small ? 1.9 : 3.4, on && inn ? '#7a3d06' : 'rgba(74,37,8,.6)'); }
    ring(g, cx, cy, a / 2, SUM, small ? 2.6 : 4.4, 0, TAU, on ? null : [6, 5]); ring(g, cx, cy, a, WAY, small ? 2.6 : 4.4);
    pen.chip(g, '반지름의 절반', cx, cy - a / 2 - (small ? 0 : 2), small ? 13 : 15, {c: SUM, W: w}); pen.chip(g, '겉', cx + a * .72, cy - a * .72, small ? 13 : 15, {c: WAY, W: w});
    if (on) {
      const x = A.x0 + W * (small ? .55 : .56), x1 = w - (small ? 6 : 28), y = A.y0 + (small ? 2 : 10), H2 = H - (small ? 9 : 36), X = r => x + (small ? 14 : 30) + (x1 - x - (small ? 24 : 56)) * r / 2.6, b = y + H2 - (small ? 28 : 46), Y = v => b - (b - y - (small ? 40 : 76)) * v; card(g, x, y, x1 - x, H2);
      pen.text(g, small ? '자기장' : '자기장의 세기', x + (small ? 9 : 18), y + (small ? 14 : 25), small ? 13 : 16, {al: 'left', halo: 0, c: MAGT, w: 600});
      g.fillStyle = 'rgba(221,149,96,.22)'; g.fillRect(X(0), Y(1.12), X(1) - X(0), b - Y(1.12)); pen.text(g, '도선 속', X(.5), b + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: CUD}); pen.text(g, '바깥', X(1.9), b + (small ? 12 : 20), small ? 13 : 15, {halo: 0, c: C.soft});
      pen.line(g, [[X(0), Y(1.12)], [X(0), b], [X(2.6), b]], '#8b97a2', 1.7); pen.line(g, Array.from({length: 80}, (_, i) => { const r = i / 79 * 2.6; return [X(r), Y(M.thick(r))]; }), MAG, small ? 2.8 : 4.6);
      for (const [r, c, t] of [[.5, SUM, '절반'], [1, WAY, '겉']]) { pen.line(g, [[X(r), b], [X(r), Y(r)]], c, small ? 1.6 : 2.4, [4, 4]); pen.dot(g, X(r), Y(r), small ? 4.4 : 7.5, c); pen.text(g, t, X(r) + (r < 1 ? -(small ? 6 : 12) : small ? 7 : 12), Y(r) - (small ? 8 : 12), fs, {al: r < 1 ? 'right' : 'left', c, w: 600}); }
    }
    veil(g, m, h);
  };

  const coilPart = {
    k: '솔레노이드', nick: '솔레노이드', s: {n: 1000, I: 2}, b: {n: 1000, I: 2}, act: 'n', cols: '1fr 1.15fr 1.1fr 1.05fr',
    n: {
      n: {i: 1, at: [0, 0], n: '1 m에 감은 수', u: '번', min: 500, max: 2000, step: 250, x0: 0, c: TURN},
      I: {i: 1, at: [0, 1], n: '전류', u: 'A', d: 1, fmt: v => trim(v), min: 1, max: 5, step: .5, x0: 0, c: AMP},
      K: {at: [1, .5], n: '네모가 둘러싼 전류', u: 'A', d: 1, fmt: v => trim(v), c: WAY, f: KI, lo: () => 0, e: s => `${tint(TURN, num(s.n))} × 0.02 m × ${tint(AMP, trim(s.I) + ' A')}`},
      S: {at: [2, .5], n: '한 바퀴 더한 합', u: 'μT·m', d: 1, fmt: v => trim(v), c: SUM, f: SS, lo: () => 0, e: s => `4π × 10⁻⁷ × ${tint(WAY, trim(KI(s)) + ' A')}`},
      B: {at: [3, .5], n: '코일 속 자기장', u: 'mT', d: 2, c: MAG, t: MAGT, f: BC, lo: () => 0, e: s => `${tint(SUM, trim(SS(s)) + ' μT·m')} ÷ 0.02 m`},
    },
    l: [['n', 'K', '도선이 많이 들어가요'], ['I', 'K'], ['K', 'S', '암페어 법칙'], ['S', 'B', '속의 변만 남아요']],
    steps: [
      {
        k: '예상', h: '코일을 2배로 굵게 감으면<br>속의 자기장은 어떻게 될까요?', p: '1 m에 1000번씩 감고 2 A를 흘리는 것은 똑같아요. 가는 코일의 속은 2.5 mT예요. 고리 하나는 2배로 키우면 가운데가 절반으로 줄었지요.',
        show: [], fix: 1, ui: {fat: 1}, ask: ['절반이 된다', '그대로다', '2배가 된다'],
        a: {h: '굵기가 달라도<br>2.5 mT 그대로예요', show: ['B'], ui: {fat: 2}, p: ['고리 하나라면 맞아요. 그런데 길게 감은 코일은 멀리 있는 고리까지 힘을 보태서 굵기와 상관이 없어져요.', '맞아요. 길게 감은 코일은 굵기와 상관이 없어요. 왜 그런지 네모난 길을 돌아 볼까요?', '도선을 2배로 길게 쓰지만 그만큼 멀어지기도 해요. 결과는 똑같아요.']},
        go: '왜 상관없을까요?',
      },
      {
        k: '네모 길', h: '네 변 가운데<br>속을 지나는 변만 남아요', p: '코일을 세로로 자른 모습이에요. 옆의 두 변은 자기장을 가로질러 가니 0이고, 긴 코일의 바깥은 자기장이 거의 없어 0이에요. 합은 속의 자기장 × 0.02 m뿐이에요.',
        s: {n: 1000, I: 2}, show: [], lit: [], fix: 1, ui: {box: 1, walk: 1},
      },
      {
        k: '세기', h: '둘러싼 전류를 세면<br>속의 자기장이 나와요', p: '네모 안에 도선이 20가닥, 저마다 2 A라 모두 40 A예요. 한 바퀴 합은 μ₀ × 40 = 50.3 μT·m이고, 0.02 m로 나누면 2.51 mT예요.',
        s: {n: 1000, I: 2}, fix: 1, ui: {box: 1, count: 1},
      },
      {
        k: '고르게', h: '속의 변을 옮겨도<br>둘러싼 전류는 그대로예요', p: '가운데로 가든 벽에 바짝 붙든 네모 안의 도선은 20가닥이에요. 그러니 코일 속 자기장은 어디서나 같아요. 네모의 길이도, 코일의 굵기도 답에 남지 않아요. <b>B = μ₀nI</b>',
        s: {n: 1000, I: 2}, show: ['K', 'S', 'B'], lit: ['K', 'S', 'B'], fix: 1, ui: {box: 1, slide: 1, count: 1},
      },
      {
        k: '도넛', h: '코일을 도넛으로 이으면<br>자기장이 새지 않아요', p: '500번 감은 도넛 속을 한 바퀴 돌면 감은 도선을 모두 둘러싸요. 2 × 10⁻⁷ × 500 × 2 A ÷ 0.1 m = 2 mT예요. 이런 코일을 <b>토로이드</b>라고 해요. 안쪽으로 갈수록 둘레가 짧아서 조금 더 세요.',
        show: [], lit: [], fix: 1, ui: {donut: 1, walk: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${trim(KI(s))} A를 둘러싸서<br>속은 ${num(BC(s), 2)} mT예요`, p: '촘촘히 감거나 전류를 키우면 네모 안의 전류가 늘어요. 보라색 변은 위아래로 끌 수 있어요. 어디에 두어도 값이 같아요. <b>B = μ₀nI</b>',
        s: {n: 1500, I: 3}, b: {n: 1000, I: 2}, ui: {box: 1, count: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '코일 속을 약 5 mT로<br>만들어 보세요', p: '1000번에 2 A일 때 약 2.5 mT였어요. 감은 수와 전류를 정하고 재어 보세요. 지구 자기장의 약 100배예요.',
            s: {n: 500, I: 2}, b: {n: 500, I: 2}, show: ['K'], ui: {box: 1, count: 1, wait: 1}, btn: '재어 보기', after: {wait: 0},
            ok: m => abs(BC(m.s) - 5.027) < .03, yes: '맞았어요. 약 5 mT예요', yp: ({s}) => `1 m에 감은 수 × 전류가 4000이면 돼요. ${num(s.n)} × ${trim(s.I)} = 4000이라 4π × 10⁻⁷ × 4000, 약 5.03 mT예요.`,
            no: ({s}) => `${num(BC(s), 2)} mT였어요. 감은 수 × 전류를 ${BC(s) < 5 ? '더 크게' : '더 작게'} 해 보세요.`,
          },
          {
            h: '핵융합 장치 KSTAR의<br>도넛 속 자기장은?', p: '도넛 둘레에 코일이 16개 있어요. 저마다 56번 감고 35.2 kA를 흘려요. 가운데에서 1.8 m 떨어진 플라스마 자리의 자기장을 셈해 보세요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {kstar: 1}, after: {kstar: 2}, ask: ['약 0.22 T', '약 3.5 T', '약 22 T'], ok: 1,
            yes: '맞았어요. 약 3.5 T예요', yp: '둘러싼 전류는 16 × 56 × 35,200 A, 약 3154만 A예요. 2 × 10⁻⁷ × 3154만 ÷ 1.8, 약 3.5 T예요. 이 자기장이 뜨거운 플라스마를 도넛 속에 가둬요.',
            why: ['코일 하나만 센 값이에요. 한 바퀴를 돌면 열여섯 개를 모두 둘러싸요.', '', '둘레 2πr가 아니라 r로만 나눈 값이에요. μ₀는 4π × 10⁻⁷이에요.'],
          },
          {
            h: '굵은 도선의 속, 반지름의 절반인<br>자리의 자기장은 겉의 몇 배?', p: '전류는 단면에 고르게 흐르고 있어요. 두 원을 저마다 한 바퀴 돌아 보면 돼요.',
            show: [], lit: [], keep: 1, fix: 1, ui: {fatwire: 1}, after: {fatwire: 2}, ask: ['2배', '절반', '4분의 1'], ok: 1,
            yes: '맞았어요. 절반이에요', yp: '반지름이 절반이면 넓이가 4분의 1이라 둘러싼 전류도 4분의 1이에요. 그런데 도는 길이도 절반이라 ¼ ÷ ½ = ½배예요. 한가운데는 0이에요.',
            why: ['바깥에서는 가까울수록 세지지요. 도선 속으로 들어가면 둘러싼 전류도 줄어들어요.', '', '둘러싼 전류만 견준 값이에요. 도는 길이도 절반이에요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem.hi = 0; },
    hi: m => (m.ui.slide ? .8 * sin(still ? .9 : m.t * .8) : m.ui.k ? m.mem.hi || 0 : 0),
    knobs(m) { if (!m.ui.k) return []; const G = geoC(m); return [{id: 'hi', x: G.cx, y: G.cy - (m.mem.hi || 0) * G.z, r: 36}]; },
    pull(m, id, x, y) { const G = geoC(m); m.mem.hi = clamp((G.cy - y) / G.z, -.84, .84); m.dirty = true; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, W = w - A.x0, H = h - A.y0, u = still ? .2 : clamp((m.t % 9 - .5) / 7, 0, 1);
      if (ui.fatwire) return thick(g, w, h, m);
      pen.fade(g, 0, 0, w, h, '#ebe6f8', '#faf8fe');
      if (ui.fat) {
        const R = min(H * .13, small ? 27 : 54), L = W * (small ? .5 : .52), cx = A.x0 + W * (small ? .33 : .38), a = A.y0 + H * .175, b = A.y0 + H * .655;
        tube(g, m, cx, a, L, R, small ? 24 : 32, '2.5 mT'); tube(g, m, cx, b, L, R * 2, small ? 24 : 32, ui.fat > 1 ? '2.5 mT' : '?');
        if (!small) for (const [y, r, t] of [[a, R, '지름 2 cm'], [b, R * 2, '지름 4 cm']]) { const x = cx - L / 2 - 34; pen.span(g, x, y - r, x, y + r, LEN, 3, 6); pen.chip(g, t, x - 2, y + r + 22, 15, {al: 'left', c: LEN}); }
        else for (const [y, r, t] of [[a, R, '2 cm'], [b, R * 2, '4 cm']]) { const x = cx - L / 2 - 16; pen.span(g, x, y - r, x, y + r, LEN, 2, 4); pen.text(g, t, x + 4, y + r + 11, 13, {al: 'left', c: LEN, w: 600}); }
        veil(g, m, h);
        return;
      }
      const G = geoC(m);
      if (ui.donut) {
        const z = min(H / 28.5, G.W / 28); donut(g, m, G.cx, A.y0 + H * .49, z, u); veil(g, m, h);
        chain(g, m, G.gx, G.gw, [['감은 수', '500번', TURN], ['전류', '× 2 A', AMP], ['도는 길이', small ? '÷ 0.63 m' : '÷ (2π × 0.1 m)', LEN], ['도넛 속', '2 mT', MAGT]]);
        return;
      }
      if (ui.kstar) { const on = ui.kstar > 1, z = min(H / 7.4, G.W / 7.2); kstar(g, m, G.cx, A.y0 + H * .49, z, on); veil(g, m, h); chain(g, m, G.gx, G.gw, [[small ? '모두 감은 수' : '16개 × 56번', '896번', TURN], ['전류', '35.2 kA', AMP], [small ? '반지름' : '가운데에서', '1.8 m', LEN], ['도넛 속', on ? '약 3.5 T' : '?', MAGT]]); return; }
      const n = round(s.n), hi = coilPart.hi(m), R = winding(g, m, G, n, s.I, {count: ui.count, lines: ui.wait ? 0 : 1}), K = trim(KI(s)), q = boxWay(g, m, G, hi, ui.walk ? u : null, {fill: ui.count});
      const {cx, cy, z} = G;
      if (ui.walk) { const T = [['속의 변 2 cm', 0, hi - .3], ['옆의 변', 1, .62], ['바깥의 변', 0, TOP + (small ? .26 : .22)], ['옆의 변', -1, .62]]; T.forEach(([t, x, y], i) => pen.chip(g, t, cx + x * z + (x ? x * (small ? 4 : 14) : 0), cy - y * z, small ? 13 : 15, {al: x > 0 ? 'left' : x < 0 ? 'right' : 'center', c: i ? q.k === i ? WAY : C.soft : SUM})); }
      else if (ui.count) { pen.span(g, cx - z, cy - TOP * z - (small ? 9 : 16), cx + z, cy - TOP * z - (small ? 9 : 16), LEN, small ? 2 : 3, small ? 4 : 6); pen.chip(g, '2 cm', cx, cy - TOP * z - (small ? 10 : 18), small ? 13 : 15, {c: LEN}); pen.chip(g, `${num(n * EL)}가닥`, cx + z + (small ? 5 : 12), cy - z * 1.22, fs, {al: 'left', c: AMP, W: G.gx - 4}); }
      if (!ui.wait && !ui.slide) pen.chip(g, `${num(BC(s), 2)} mT`, cx + z * 1.7, cy + z * .62, fs, {c: MAGT, W: G.gx - 4});
      veil(g, m, h);
      if (ui.walk) chain(g, m, G.gx, G.gw, [['속의 변', small ? `${trim(SS(s) * q.f)}` : `${trim(SS(s) * q.f)} μT·m`, SUM], [small ? '옆의 변' : '옆의 두 변', q.k > 0 ? '0' : '?', WAY], ['바깥의 변', q.k > 1 ? '0' : '?', WAY], ['더한 합', small ? trim(SS(s) * q.f) : `${trim(SS(s) * q.f)} μT·m`, SUM]]);
      else if (ui.slide) {
        /* 코일과 높이를 맞춘 그래프: 어느 높이에서나 같다 */
        const x = G.gx, y0 = A.y0 + (small ? 2 : 10), H2 = H - (small ? 10 : 36), X = b => x + (small ? 14 : 30) + (G.gw - (small ? 30 : 64)) * b / 2.8, Y = v => cy - v * z; card(g, x, y0, G.gw, H2);
        pen.text(g, small ? '자기장' : '높이마다 자기장', x + G.gw / 2, y0 + (small ? 14 : 24), small ? 13 : 16, {halo: 0, c: MAGT, w: 600});
        g.fillStyle = 'rgba(217,100,12,.13)'; g.fillRect(X(0), Y(1), X(2.51) - X(0), 2 * z);
        const lo = -min(1.4, (y0 + H2 - 8 - cy) / z); pen.line(g, [[X(0), Y(TOP)], [X(0), Y(lo)]], '#8b97a2', 1.7); pen.line(g, [[X(0), Y(TOP)], [X(0), Y(1)], [X(2.51), Y(1)], [X(2.51), Y(-1)], [X(0), Y(-1)], [X(0), Y(lo)]], MAG, small ? 2.6 : 4.2);
        pen.line(g, [[X(0), Y(hi)], [X(2.51), Y(hi)]], SUM, small ? 1.8 : 3, [5, 4]); pen.dot(g, X(2.51), Y(hi), small ? 5 : 8.5, SUM); pen.text(g, small ? '2.51' : '2.51 mT', X(1.2), Y(hi) + (hi > 0 ? 1 : -1) * (small ? 12 : 20), fs, {halo: 0, c: SUM, w: 600});
      } else chain(g, m, G.gx, G.gw, [[small ? '네모 속' : '네모 속의 전류', small ? `${K} A` : `${num(n * EL)} × ${trim(s.I)} = ${K} A`, WAY], ['한 바퀴 합', ui.wait ? '?' : small ? trim(SS(s)) : `${trim(SS(s))} μT·m`, SUM], [small ? '÷ 0.02 m' : '0.02 m로 나누면', ui.wait ? '?' : `${num(BC(s), 2)} mT`, MAGT]]);
      for (const k of coilPart.knobs(m)) pen.knob(g, k.x, k.y, SUM, 'y', m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  Flow.add('G2-08', {parts: [lapPart, coilPart]});
})();
