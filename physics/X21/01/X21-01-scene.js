/* X21-01 라플라스 방정식: ① 네 벽의 전위가 정해진 긴 네모 관. 단면을 9×9 칸으로 나누고 칸마다 이웃 넷의 평균으로 바꾸면 그물이 차오르다 멈춘다 ② 처음에 무엇을 채워도 둘레가 같으면 같은 답.
   그물의 높이가 전위다. 계산은 X21-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X21_01;
  const {min, max, abs, round, floor, PI, cos, sin, hypot, pow} = Math;
  const TC = C.orange, TT = C.orangeT, RC = C.blue, AC = C.green, CC = C.plum, NC = '#5b6875', DC = C.red, POS = '#dd5644', NEG = '#2f6fc4', GREY = '#8a95a1';
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …]. 값이 같은 두 칸 사이에서는 머문다 */
  const key = (t, K) => { const T = K[K.length - 1][0], u = ((t % T) + T) % T; let i = 0; while (i < K.length - 2 && u >= K[i + 1][0]) i++; return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0]))); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.17)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.98)'); g.restore(); };
  const sign = (g, x, y, r, q, c = '#fff') => { const w = max(1.5, r * .42); pen.line(g, [[x - r, y], [x + r, y]], c, w); if (q > 0) pen.line(g, [[x, y - r], [x, y + r]], c, w); };
  const bead = (g, x, y, r, q, a = 1) => { g.save(); g.globalAlpha *= a; const c = g.createRadialGradient(x - r * .3, y - r * .4, r * .1, x, y, r * 1.05); c.addColorStop(0, q > 0 ? '#f08a78' : '#6f9fe0'); c.addColorStop(1, q > 0 ? '#cf4431' : '#245cac'); pen.dot(g, x, y, r + max(1, r * .1), 'rgba(255,255,255,.9)'); pen.dot(g, x, y, r, c); sign(g, x, y, r * .5, q); g.restore(); };
  const room = (g, w, h) => pen.fade(g, 0, 0, w, h, '#e9e3f6', '#f9f7fd');
  const stage = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 6 : 10), y0 = A.y0 + (small ? 0 : 8); return {x: x0, y: y0, w: w - (small ? 6 : 26) - x0, h: h - y0 - (small ? 8 : 20)}; };
  const split = (B, gap, ...q) => { const W = B.w - gap * (q.length - 1), sum = q.reduce((a, b) => a + b); let x = B.x; return q.map(k => { const b = {x, y: B.y, w: W * k / sum, h: B.h}; x += b.w + gap; return b; }); };
  /* 전위의 색: −는 푸른색, 0 은 옅은 보라, 100 V 는 붉은색 */
  const SHADE = [[-100, [58, 110, 196]], [-30, [150, 184, 232]], [0, [226, 231, 248]], [30, [244, 219, 222]], [60, [240, 172, 158]], [100, [222, 104, 82]], [200, [176, 52, 44]]];
  const rgb = v => { let i = 0; while (i < SHADE.length - 2 && v >= SHADE[i + 1][0]) i++; const [a, A] = SHADE[i], [b, B] = SHADE[i + 1], k = clamp((v - a) / (b - a), 0, 1); return A.map((z, j) => z + (B[j] - z) * k); };
  const tone = (v, s = 1) => `rgb(${rgb(v).map(z => round(clamp(z * s, 0, 255))).join()})`;
  const wallsOf = s => ({T: s.T, R: s.R, B: s.B, L: s.L});

  /* ══ 그물 ══ 상자 B 안에 맞춘 보는 자리. o: yaw 돌린 각, lo · hi 그릴 높이(V), pad 이름표 자리 */
  const cam = (m, B, o = {}) => {
    const {small} = m, yaw = o.yaw ?? .42, p = o.pitch ?? .56, lo = o.lo ?? 0, hi = o.hi ?? 100, hz = o.hz ?? .3, px = o.px ?? (small ? 46 : 74), py = o.py ?? (small ? 15 : 24), W = 1.33;
    const S = min((B.w - px * 2) / W, (B.h - py * 2) / (W * sin(p) + (hi - lo) / 100 * hz * cos(p))), up = S * hz * cos(p) / 100, cx = B.x + B.w / 2, tall = S * W * sin(p) + (hi - lo) * up, cy = B.y + B.h / 2 + tall / 2 - S * W * sin(p) / 2 + lo * up;
    const c = cos(yaw), s = sin(yaw), k = sin(p);
    return {S, up, yaw, P: (x, y, z) => { const a = x - .5, b = y - .5; return [cx + S * (a * c + b * s), cy - S * (b * c - a * s) * k - z * up]; }, cx, cy};
  };
  const SIDE = {T: [[0, 1], [1, 1]], R: [[1, 0], [1, 1]], B: [[0, 0], [1, 0]], L: [[0, 0], [0, 1]]};
  const floorOf = (g, m, K) => { const {P} = K, q = m.small ? 5 : 9, e = .035, F = [P(-e, -e, 0), P(1 + e, -e, 0), P(1 + e, 1 + e, 0), P(-e, 1 + e, 0)]; pen.area(g, F.map(([x, y]) => [x, y + q]), '#b9b3cf'); pen.area(g, F, '#f4f1fb'); for (let i = 1; i < 10; i++) { pen.line(g, [P(i / 10, 0, 0), P(i / 10, 1, 0)], 'rgba(120,105,165,.16)', 1); pen.line(g, [P(0, i / 10, 0), P(1, i / 10, 0)], 'rgba(120,105,165,.16)', 1); } };
  /* 벽 하나: 금속판의 높이가 전위다. z = [앞 끝, 뒤 끝] */
  const wall = (g, m, K, k, z, a = 1, o = {}) => {
    const {P} = K, {small} = m, [A, B] = SIDE[k], [z0, z1] = Array.isArray(z) ? z : [z, z], a0 = P(...A, 0), b0 = P(...B, 0), a1 = P(...A, z0), b1 = P(...B, z1), w = small ? 3.4 : 6;
    g.save(); g.globalAlpha *= a; if (abs(z0) + abs(z1) > .5) { pen.area(g, [a0, b0, b1, a1], o.face || 'rgba(139,132,170,.34)'); for (const [p, q] of [[a0, a1], [b0, b1]]) pen.line(g, [p, q], 'rgba(96,90,130,.55)', small ? 1.2 : 2); } g.restore();
    pen.line(g, [a1, b1], '#5c5775', w + (small ? 1.6 : 2.6)); const c = g.createLinearGradient(...a1, ...b1); c.addColorStop(0, tone(z0, .97)); c.addColorStop(1, tone(z1, .97)); pen.line(g, [a1, b1], o.rim || c, w);
  };
  const rims = w => ({T: w.T, R: w.R, B: w.B, L: w.L});
  /* v 칸들의 전위. o: w 벽(없으면 그리지 않음), a 진하기, wire 1 이면 선만, k 높이에 곱할 값 */
  const net = (g, m, K, v, o = {}) => {
    const {P, yaw} = K, n = M.W - 1, Z = (i, j) => v[M.at(i, j)] * (o.k ?? 1), D = o.w, far = yaw > 0 ? 'L' : 'R', near = yaw > 0 ? 'R' : 'L', {small} = m;
    if (o.floor !== 0) floorOf(g, m, K); if (D) { wall(g, m, K, 'T', D.T, 1, {rim: o.open}); wall(g, m, K, far, D[far]); }
    const Q = []; for (let j = 0; j <= n; j++) { Q.push([]); for (let i = 0; i <= n; i++) Q[j].push(P(i / n, j / n, Z(i, j))); }
    g.save(); g.globalAlpha *= o.a ?? .96; g.lineJoin = 'round'; g.lineWidth = o.lw || (small ? .7 : 1.1);
    for (let j = n - 1; j >= 0; j--) for (let q = 0; q < n; q++) {
      const i = yaw > 0 ? q : n - 1 - q, a = Z(i, j), b = Z(i + 1, j), c = Z(i + 1, j + 1), d = Z(i, j + 1), e = (a + b + c + d) / 4, sx = (b + c - a - d) / 2, sy = (c + d - a - b) / 2, s = clamp(1 - sx * .0032 + sy * .0022, .82, 1.1);
      g.beginPath(); g.moveTo(...Q[j][i]); g.lineTo(...Q[j][i + 1]); g.lineTo(...Q[j + 1][i + 1]); g.lineTo(...Q[j + 1][i]); g.closePath(); if (!o.wire) { g.fillStyle = tone(e / (o.k ?? 1), s); g.fill(); } g.strokeStyle = o.line || 'rgba(96,72,140,.42)'; g.stroke();
    }
    g.restore(); if (D) { wall(g, m, K, near, D[near], .55); wall(g, m, K, 'B', D.B, .55); }
  };
  /* 벽의 전위를 적은 이름표 */
  const tags = (g, m, K, w, o = {}) => {
    const {P} = K, {small, fs} = m, px = small ? 13 : fs, V = z => `${num(z)} V`, d = small ? 4 : 9;
    if (o.T !== 0) { const p = P(o.tx ?? .74, 1, w.T); pen.chip(g, o.T || V(w.T), p[0], p[1] - (small ? 13 : 20), px, {c: TT, W: m.w}); }
    if (o.R !== 0) { const p = P(1, .5, w.R); pen.chip(g, V(w.R), p[0] + d, p[1] + (small ? 1 : 2), px, {al: 'left', c: RC, W: m.w}); }
    if (o.L !== 0) { const p = P(0, .7, w.L); pen.chip(g, V(w.L), p[0] - d, p[1], px, {al: 'right', c: '#5f3da3', W: m.w}); }
    if (o.B !== 0) { const p = P(.4, 0, 0); pen.chip(g, V(w.B), p[0], p[1] + (small ? 16 : 27), px, {c: '#4b5967', W: m.w}); }
  };
  /* 한가운데에 세운 눈금대와 그 높이 */
  const pole = (g, m, K, z, t, o = {}) => { const {P} = K, {small, fs} = m, a = P(.5, .5, 0), b = P(.5, .5, z), c = o.c || CC; pen.line(g, [a, b], 'rgba(160,58,148,.55)', small ? 1.6 : 2.4, [4, 4]); pen.dot(g, ...b, small ? 5 : 8, '#fff'); pen.dot(g, ...b, small ? 3.6 : 5.8, c); if (t) pen.chip(g, t, b[0] + (o.dx || 0), b[1] - (small ? 17 : 27), small ? 13.5 : 18, {c, W: m.w}); return b; };
  const count = (g, m, B, n) => pen.chip(g, `${floor(n + .001)}번 번짐`, B.x + (m.small ? 4 : 12), B.y + (m.small ? 14 : 22), m.small ? 13 : m.fs, {al: 'left', c: NC});
  /* 처음에는 몇 번 안 되는 변화를 천천히, 뒤로 갈수록 빨리 */
  const RISE = 4.6, runN = (t, N = M.LAST) => N * pow(clamp(t / RISE, 0, 1), 2), spread = (m, rest = 3.2, N = M.LAST) => (still ? N : runN(max(0, m.t % (RISE + rest + .8) - .5), N));
  const own = m => m.mem.own, held = (m, f) => { const k = m.mem; if (k.fk !== f.id) { k.fk = f.id; k.fv = f.make(); } return k.fv; };
  /* 두 값 배열을 섞기 */
  const blend = (a, b, k) => { const v = new Float64Array(a.length); for (let i = 0; i < v.length; i++) v[i] = a[i] + (b[i] - a[i]) * k; return v; };

  /* ══ 1. 예상: 긴 관에서 단면 한 장을 꺼낸다 ══ */
  const tube = (g, w, h, m) => {
    const {small, fs, t} = m, B = stage(m), s = min(B.h * .56, B.w / 3.35), far = [s * 1.45, -s * .42], x0 = B.x + (B.w - s * 3.05) / 2 + s * .6, y0 = B.y + (B.h - s * 1.56) / 2 + s * .42, at = (x, y, z) => [x0 + s * x + far[0] * z, y0 + s * y + far[1] * z], q = small ? 5 : 9;
    const plate = (A, D, c, e) => { const P = [at(...A, 0), at(...D, 0), at(...D, 1), at(...A, 1)], l = g.createLinearGradient(...P[0], ...P[3]); l.addColorStop(0, c); l.addColorStop(1, e); pen.area(g, P, l); pen.line(g, [...P, P[0]], 'rgba(80,72,110,.45)', small ? 1 : 1.5); };
    plate([0, 1], [1, 1], '#c3c7d6', '#9a9fb6'); plate([0, 0], [0, 1], '#b3b8ca', '#8a90a8');
    const z = still ? 0 : key(t, [[0, 1], [.5, 1], [2.6, -.4], [5.6, -.4], [6.2, -.4]]), a = still ? 1 : key(t, [[0, 0], [.4, 1], [5.6, 1], [6.2, 0]]), zz = still ? -.4 : z;
    const slice = () => { g.save(); g.globalAlpha = a; const c = [at(0, 0, zz), at(1, 0, zz), at(1, 1, zz), at(0, 1, zz)], k = s / 9; pen.area(g, c, 'rgba(255,255,255,.9)'); g.strokeStyle = 'rgba(110,90,160,.28)'; g.lineWidth = 1; g.beginPath(); for (let i = 1; i < 9; i++) { g.moveTo(c[0][0] + i * k, c[0][1]); g.lineTo(c[0][0] + i * k, c[3][1]); g.moveTo(c[0][0], c[0][1] + i * k); g.lineTo(c[1][0], c[0][1] + i * k); } g.stroke(); for (let i = 1; i < 4; i++) pen.line(g, [c[i], c[(i + 1) % 4]], '#8b91a6', small ? 3.4 : 6); pen.line(g, [c[0], c[1]], tone(100), small ? 4 : 7); const o = at(.5, .5, zz); pen.box(g, o[0] - k / 2, o[1] - k / 2, k, k, 1, '#efd9ec'); pen.text(g, '?', o[0], o[1], small ? 24 : 42, {c: CC, w: 600}); g.restore(); return c; };
    if (zz > 0) slice(); plate([1, 0], [1, 1], 'rgba(190,196,212,.55)', 'rgba(226,228,240,.5)'); plate([0, 0], [1, 0], 'rgba(226,120,98,.86)', 'rgba(240,186,172,.8)'); if (zz <= 0) slice();
    for (const [a, b] of [[[0, 1], [1, 1]], [[1, 0], [1, 1]], [[0, 0], [0, 1]]]) pen.line(g, [at(...a, 0), at(...b, 0)], '#6d7288', small ? 2.4 : 4); pen.line(g, [at(0, 0, 0), at(1, 0, 0)], tone(100), small ? 2.4 : 4); for (const c of [[0, 0], [1, 0], [0, 1], [1, 1]]) pen.dot(g, ...at(...c, 0), q * .6, '#fbf7ea');
    const p = at(.5, 0, .55), r = at(1, .5, .6), px = small ? 13 : fs; pen.chip(g, '위 벽 100 V', p[0], p[1] - (small ? 12 : 20), px, {c: TT, W: w}); pen.chip(g, '나머지 0 V', r[0] + (small ? 6 : 16), r[1] + (small ? 2 : 4), px, {al: 'left', c: '#4b5967', W: w});
  };

  /* ══ 2. 이웃: 가운데 칸에 들고 나는 선 ══ 이웃한 칸의 전위차 10 V 마다 선 하나 */
  const NB = [[0, -1, 80], [1, 0, 20], [0, 1, 40], [-1, 0, 60]];
  const cross = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), [P, Q] = split(B, small ? 8 : 22, 1.5, 1), u = min(P.w, P.h) / 3.9, gap = u * 1.42, cx = P.x + P.w / 2, cy = P.y + P.h / 2, v = still ? 50 : key(t, [[0, 90], [1, 90], [2.5, 50], [5.6, 50], [6.8, 10], [7.8, 10], [9, 90]]), ok = abs(v - 50) < .5; let In = 0, Out = 0;
    const cell = (x, y, z, big) => { g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 8; g.shadowOffsetY = 2; pen.box(g, x - u / 2, y - u / 2, u, u, small ? 5 : 9, tone(z)); g.restore(); if (big) { g.strokeStyle = ok ? AC : CC; g.lineWidth = small ? 2.6 : 4.4; g.beginPath(); g.roundRect(x - u / 2, y - u / 2, u, u, small ? 5 : 9); g.stroke(); } pen.text(g, `${num(z)} V`, x, y, small ? 14 : 22, {halo: 0, w: 600, c: z > 78 ? '#fff' : C.ink}); };
    for (const [dx, dy, z] of NB) {
      const d = (z - v) / 10, n = round(abs(d)), inn = d > 0; if (inn) In += n; else Out += n;
      for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * min(u / 7.4, small ? 7 : 13), a = u * .53, b = gap - u * .53, X = r => [cx + dx * r - dy * o, cy + dy * r + dx * o], c = inn ? NEG : POS; pen.line(g, [X(a), X(b)], c, small ? 1.5 : 2.4); const f = still ? .55 : (m.t * .9 + i * .37) % 1, r = inn ? mix(b, a, f) : mix(a, b, f), s = (small ? 4 : 6.5) * min(1, f * 5, (1 - f) * 5), e = inn ? -1 : 1, [x, y] = X(r); pen.area(g, [[x + dx * s * e, y + dy * s * e], [x - dx * s * e * .7 - dy * s * .8, y - dy * s * e * .7 + dx * s * .8], [x - dx * s * e * .7 + dy * s * .8, y - dy * s * e * .7 - dx * s * .8]], c); }
      cell(cx + dx * gap, cy + dy * gap, z);
    }
    cell(cx, cy, v, 1);
    /* 세어 보기 */
    const px = small ? 13 : 16, H = small ? min(Q.h, 196) : min(Q.h, 330), y0 = Q.y + (Q.h - H) / 2, bw = Q.w * .24, yb = y0 + H - (small ? 46 : 76), k = (yb - y0 - (small ? 30 : 52)) / 16; card(g, Q.x, y0, Q.w, H);
    [[.3, In, NEG, '들어온 선'], [.7, Out, POS, '나간 선']].forEach(([f, n, c, l]) => { const x = Q.x + Q.w * f; pen.box(g, x - bw / 2, yb - n * k, bw, n * k, 2, c); pen.text(g, `${n}개`, x, yb - n * k - (small ? 10 : 16), px + 1, {halo: 0, w: 600, c}); pen.text(g, small ? l.slice(0, 3) : l, x, yb + (small ? 12 : 19), px, {halo: 0, c: C.soft}); });
    pen.line(g, [[Q.x + Q.w * .1, yb], [Q.x + Q.w * .9, yb]], '#aab3bd', 1.6); pen.text(g, ok ? (small ? '딱 맞아요' : '들고 남이 딱 맞아요') : In > Out ? (small ? '들기만 해요' : '들어오기만 해요') : small ? '나기만 해요' : '나가기만 해요', Q.x + Q.w / 2, yb + (small ? 33 : 52), px, {halo: 0, w: 600, c: ok ? AC : C.red});
  };

  /* ══ 전하가 그물 위를 굴러간다 ══ v 의 기울기대로 미는 힘. 자리는 0..1 */
  const paths = new Map(), slide = (id, v, x, y, s) => { const k = `${id}|${x}|${y}|${s}`; if (paths.has(k)) return paths.get(k); if (paths.size > 60) paths.clear(); const p = M.slide(v, x * 10, y * 10, s).map(([a, b]) => [a / 10, b / 10]); paths.set(k, p); return p; };
  const roller = (g, m, K, v, p, u, q, a = 1) => { const i = clamp(floor(u * 60), 0, p.length - 1), [x, y] = p[i], z = M.height(v, x * 10, y * 10), c = K.P(x, y, z), r = m.small ? 6 : 10, L = []; for (let k = 0; k <= i; k += 3) L.push(K.P(p[k][0], p[k][1], M.height(v, p[k][0] * 10, p[k][1] * 10))); g.save(); g.globalAlpha *= a; if (L.length > 1) pen.line(g, L, q > 0 ? 'rgba(190,60,45,.6)' : 'rgba(40,95,180,.65)', m.small ? 1.8 : 2.8); bead(g, c[0], c[1] - r * .8, r, q); g.restore(); };

  const V0 = {T: 100, R: 0, B: 0, L: 0, q: 0, n: 80}, cen = s => M.centre(wallsOf(s), s.n, 0, s.q || 0), av = s => M.mean(wallsOf(s));
  const avg = {
    k: '둘레 평균', nick: '둘레의 평균', s: V0, b: V0, act: 'T', cols: '1.05fr 1.1fr 1.15fr',
    n: {
      T: {i: 1, at: [0, 0], n: '위 벽의 전위', u: 'V', min: 0, max: 100, step: 5, x0: 0, c: TC, t: TT},
      R: {i: 1, at: [0, 1], n: '오른쪽 벽의 전위', u: 'V', min: 0, max: 100, step: 5, x0: 0, c: RC},
      A: {at: [1, 0], n: '네 벽의 평균', u: 'V', d: 1, fmt: x => trim(x, 1), c: AC, f: av, lo: () => 0, hi: () => 100, tag: () => '', e: s => `(${tint(TT, num(s.T))} + ${tint(RC, num(s.R))} + ${num(s.B)} + ${num(s.L)}) ÷ 4`},
      n: {i: 1, at: [1, 1], n: '번진 횟수', u: '번', min: 0, max: 80, step: 1, x0: 0, c: NC, tag: () => ''},
      c: {at: [2, .5], n: '지금 한가운데의 전위', u: 'V', d: 1, fmt: x => trim(x, 1), c: CC, f: cen, lo: () => 0, hi: s => (s.q ? 60 : 100), tag: () => '', e: s => (s.q ? `이웃의 평균 ${trim(cen(s) - s.q, 1)} + 전하 몫 ${num(s.q)}` : s.n > 60 ? '거의 멈췄어요. 네 벽의 평균과 같아요' : `네 벽의 평균까지 ${trim(abs(av(s) - cen(s)), 1)} V 남았어요`)},
    },
    l: [['T', 'A', '네 벽이 똑같이'], ['R', 'A'], ['A', 'c', '다 번지면'], ['n', 'c', '한 번씩 다가가요']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; m.t = 0; },
    steps: [
      {
        k: '예상', h: '위 벽만 100 V예요.<br>한가운데는 몇 V일까요?', p: '아주 긴 네모 금속관이에요. 네 벽은 모서리에서 서로 떨어져 있어요. 위 벽만 100 V이고 나머지 셋은 0 V예요. 속은 비어 있고 전하도 없어요.',
        s: V0, show: [], fix: 1, ui: {tube: 1}, ask: ['50 V', '25 V', '0 V'],
        a: {h: '한가운데는<br>딱 25 V예요', show: ['A', 'c'], ui: {rise: 1}, p: ['위와 아래의 가운데 값이지요. 그런데 양옆의 0 V 벽도 똑같이 가까이 있어요. 네 벽이 나눠 맡으니 100 ÷ 4 = 25 V예요.', '맞아요. 네 벽이 모두 100 V면 안도 어디나 100 V예요. 한가운데에서는 네 벽이 똑같아 보이니 한 벽의 몫이 25 V예요.', '전하가 없어도 전위는 0이 아니에요. 벽의 전위가 안쪽까지 번져 와요. 네 벽이 똑같이 나눠 맡으니 25 V예요.']},
        go: '어떻게 번질까요?',
      },
      {
        k: '이웃', h: '전하가 없는 칸은<br>이웃 넷의 평균이 돼요', p: '단면을 바둑판처럼 나눠 한 칸만 봐요. 전위차가 10 V면 전기력선을 하나씩 그었어요. 전하가 없으면 들어온 선은 모두 나가야 해요. 그러려면 가운데가 딱 80, 60, 40, 20의 평균이어야 해요.',
        s: V0, show: [], lit: [], fix: 1, ui: {cross: 1},
      },
      {
        k: '번지기', h: '평균으로 바꾸기를 되풀이하면<br>차오르다가 멈춰요', p: '단면을 가로세로 9칸씩 나눴어요. 그물의 높이가 칸마다의 전위예요. 모두 0 V로 두고 이웃의 평균으로 바꿔 나가요. 위 벽의 전위가 한 칸씩 번져 오다가, 어느 칸이나 이미 평균이면 더 바뀌지 않아요. 그 모양이 <b>진짜 전위</b>예요.',
        s: V0, act: 'n', show: ['c'], lit: ['n', 'c'], fix: 1, ui: {rise: 1, cnt: 1},
      },
      {
        k: '안장', h: '안쪽에는 봉우리도<br>골짜기도 없어요', p: '위아래 벽만 100 V로 했어요. 이웃의 평균인 칸은 이웃보다 모두 높거나 모두 낮을 수 없어요. 그래서 가장 높은 곳과 낮은 곳은 늘 벽이에요. 전하를 가운데에 놓아도 머물지 못하고 어느 벽으로든 굴러가요.',
        s: {...V0, B: 100}, b: {...V0, B: 100}, show: ['A', 'c'], lit: ['A', 'c'], fix: 1, ui: {saddle: 1},
      },
      {
        k: '전하', h: '전하가 있는 칸만<br>평균보다 솟아요', p: '네 벽은 모두 0 V예요. 한가운데에 +전하를 넣으면 나가는 선이 더 많아야 하니 그 칸이 이웃의 평균보다 20 V 높아져요. −전하라면 그만큼 꺼져요. 나머지 칸은 여전히 평균이에요.',
        s: {...V0, T: 0, q: 20}, b: {...V0, T: 0, q: 20}, show: ['c'], lit: ['c'], fix: 1, ui: {tent: 1},
      },
      {
        k: '합치기', h: '벽 하나씩 따로 구해서<br>더해도 똑같아요', p: '평균끼리 더해도 평균이라서 그래요. 한가운데에는 100 V 벽이 25 V, 60 V 벽이 15 V, 20 V 벽이 5 V를 보태요. 모두 더하면 45 V, 네 벽의 평균이에요.',
        s: {...V0, R: 60, L: 20}, b: {...V0, R: 60, L: 20}, fix: 1, ui: {stack: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const a = av(s), c = cen(s); return s.n < 60 && abs(a - c) > .5 ? `${num(s.n)}번 번졌을 때<br>한가운데는 ${trim(c, 1)} V예요` : `네 벽의 평균이 ${trim(a, 1)} V라서<br>한가운데도 ${trim(a, 1)} V예요`; }, p: '벽 위의 손잡이를 위아래로 끌어 보세요. 공은 가운데 둘레에 놓은 +전하예요. 어느 칸이나 이웃의 평균이라는 말을 식 한 줄로 쓰면 <b>∇²V = 0</b>, 라플라스 방정식이에요. 전하가 있으면 −ρ/ε₀이 돼요.',
        s: {...V0, R: 40}, b: V0, ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '한가운데가 45 V가 되도록<br>위 벽을 맞춰 보세요', p: '오른쪽 벽은 60 V, 아래 벽은 30 V, 왼쪽 벽은 20 V예요. 벽을 맞춘 다음 그물을 걸어 보세요.',
            s: {T: 30, R: 60, B: 30, L: 20, q: 0, n: 80}, b: {T: 30, R: 60, B: 30, L: 20, q: 0, n: 80}, show: [], fix: ['R', 'n'], ui: {aim: 45, k: 1, wait: 1}, btn: '그물 걸기', throw: () => 2.2, after: {done: 1, wait: 0},
            ok: ({s}) => s.T === 70, yes: '맞았어요. 70 V예요', yp: '한가운데는 네 벽의 평균이에요. 45 × 4 = 180 V에서 60 + 30 + 20을 빼면 70 V가 남아요.',
            no: ({s}) => `한가운데가 ${trim(av(s), 2)} V가 됐어요. ${av(s) < 45 ? '위 벽을 더 높여야' : '위 벽을 낮춰야'} 해요. 네 벽의 합이 얼마여야 할까요?`,
          },
          {
            h: '안쪽을 네 칸으로만 나눴어요.<br>위쪽 칸은 몇 V일까요?', p: '위 벽만 100 V, 나머지 벽은 0 V예요. 칸마다 이웃 넷의 평균이고, 왼쪽과 오른쪽은 똑같으니 모르는 값은 위쪽 칸과 아래쪽 칸 둘뿐이에요.',
            s: V0, show: [], lit: [], keep: 1, fix: 1, ui: {four: 1}, after: {four: 2}, then: m => { m.t = 0; }, ask: ['25 V', '37.5 V', '50 V'], ok: 1,
            yes: '맞았어요. 37.5 V예요', yp: '위쪽을 a, 아래쪽을 b라 하면 4a = 100 + a + b, 4b = a + b예요. 아래 식에서 b = a/3, 위 식에 넣으면 a = 37.5 V, b = 12.5 V예요.',
            why: ['이웃 칸들을 모두 0 V로 보고 한 번만 평균을 냈어요. 옆 칸도 벌써 올라와 있지 않을까요?', '', '위 벽과 아래 벽만 본 값이에요. 왼쪽 벽은 0 V이고 오른쪽에는 나와 똑같은 칸이 있어요.'],
          },
          {
            h: '한 칸이 이웃 넷보다<br>모두 높아요. 무슨 뜻일까요?', p: '관 속의 전위를 재어 보니 한 곳이 뾰족하게 솟아 있었어요. 네 이웃은 모두 22 V인데 그 칸만 42 V예요.',
            s: {...V0, T: 0, q: 20}, show: [], lit: [], keep: 1, fix: 1, ui: {peak: 1}, after: {peak: 2}, then: m => { m.t = 0; }, ask: ['그 칸에 +전하가 있다', '가까운 벽의 전위가 높다', '그 둘레의 전기장이 0이다'], ok: 0,
            yes: '맞았어요. +전하가 있어요', yp: '전하가 없는 칸은 이웃의 평균이라 혼자 솟을 수 없어요. 모든 이웃 쪽으로 선이 나가니 그 칸에서 선이 시작돼요. 선이 시작되는 곳이 +전하예요.',
            why: ['', '벽이 아무리 높아도 안쪽은 이웃의 평균이라 벽에서 안으로 갈수록 완만해져요. 혼자 솟을 수 있을까요?', '전기장은 전위의 기울기예요. 뾰족한 봉우리 둘레는 가파를까요, 평평할까요?'],
          },
          {
            h: '관을 옆으로 5배 늘이면<br>한가운데는 몇 V가 될까요?', p: '위 벽만 100 V, 나머지는 0 V예요. 높이는 그대로 두고 옆으로만 늘여요.',
            s: V0, show: [], lit: [], keep: 1, fix: 1, ui: {long: 1}, after: {long: 2}, then: m => { m.t = 0; }, ask: ['25 V 그대로', '0 V에 가까워진다', '50 V에 가까워진다'], ok: 2,
            yes: '맞았어요. 거의 50 V예요', yp: '옆벽이 멀어지면 한가운데에는 위아래 벽만 남아요. 넓은 두 판 사이처럼 전위가 고르게 바뀌어 딱 절반이 돼요. 네 벽의 평균은 정사각형일 때의 이야기예요.',
            why: ['네 벽이 똑같이 나눠 맡는 것은 넷이 똑같이 떨어져 있을 때예요. 옆벽은 이제 얼마나 멀까요?', '0 V인 옆벽은 오히려 멀어졌어요. 가까이 남은 두 벽은 무엇일까요?', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const K = view(m), {s} = m; return (m.ui.aim ? ['T'] : ['T', 'R', 'B', 'L']).map(k => { const p = spot(K, k, s[k]); return {id: k, x: p[0], y: p[1], r: m.small ? 26 : 30}; }); },
    pull(m, id, x, y) { const K = view(m), b = spot(K, id, 0); m.mem.own = 1; m.set({[id]: clamp(round((b[1] - y) / K.up / 5) * 5, 0, 100)}, id === 'T' || id === 'R' ? id : m.act); },
    drop(m) { m.t = 0; },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.tube) tube(g, w, h, m); else if (ui.cross) cross(g, w, h, m); else if (ui.stack) stack(g, w, h, m); else if (ui.four) four(g, w, h, m); else if (ui.long) long(g, w, h, m); else one(g, w, h, m); },
  };
  const AT = {T: [.3, 1], R: [1, .28], B: [.72, 0], L: [0, .34]}, spot = (K, k, z, x) => K.P(x ?? AT[k][0], AT[k][1], z), view = m => cam(m, stage(m), {yaw: m.ui.saddle && !still ? .42 + .3 * sin(m.t * .55) : .42});
  /* 그물 하나가 주인공인 단계들 */
  const one = (g, w, h, m) => {
    const {ui, s, small, t} = m, B = stage(m), K = view(m), W = wallsOf(s);
    if (ui.tent || ui.peak) {
      const on = ui.peak === 1, q = still || on ? 20 : ui.peak ? 20 : key(t, [[0, 0], [1, 0], [2, 20], [7, 20], [8, 0]]), v = M.state(W, Infinity, 0, [[5, 5, q]]), c = v[M.at(5, 5)], KK = on && !still ? cam(m, B, {yaw: .42 + .28 * sin(t * .8), hz: .95, hi: 48}) : cam(m, B, {hz: .95, hi: 48}); net(g, m, KK, v, {w: W}); const p = KK.P(.5, .5, c), a = KK.P(.5, .5, c - q);
      if (on) { pen.chip(g, '42 V', p[0], p[1] - (small ? 15 : 24), small ? 13.5 : 18, {c: CC}); return; }
      if (q > 1) { pen.line(g, [a, p], POS, small ? 3 : 5); pen.line(g, [[a[0] - (small ? 12 : 22), a[1]], [a[0] + (small ? 12 : 22), a[1]]], AC, small ? 2.4 : 4); const d = small ? 15 : 28; pen.chip(g, `이웃의 평균 ${num(c - q)} V`, a[0] + d, a[1] + (small ? 5 : 8), small ? 13 : 16, {al: 'left', c: AC, W: w}); pen.chip(g, `전하 몫 ${num(q)} V`, a[0] + d, min(a[1] - (small ? 20 : 30), (a[1] + p[1]) / 2 - 4), small ? 13 : 16, {al: 'left', c: '#b8402f', W: w}); }
      const r = small ? 8 : 14, fall = still || ui.peak ? 0 : key(t, [[0, 1], [1, 0], [7.4, 0], [8, 1]]); bead(g, p[0], p[1] - r * .6 - fall * (small ? 40 : 90), r, 1, 1 - fall * .75); return;
    }
    if (ui.aim) { const go = ui.wait === 0 || ui.done, k = go ? ease(t / 1.7) : 0, v = M.state(W, Infinity), z = av(s); if (go) { for (let i = 0; i < v.length; i++) v[i] *= 1; net(g, m, K, blend(M.frame(W), v, still ? 1 : k), {w: W}); } else { floorOf(g, m, K); for (const q of ['T', 'L', 'R', 'B']) wall(g, m, K, q, W[q], q === 'T' || q === 'L' ? 1 : .55); }
      const a = K.P(.5, .5, ui.aim), r = small ? 9 : 16, e = go || still ? 1 : 1 + .08 * sin(t * 4); g.beginPath(); g.ellipse(...a, r * 1.5 * e, r * .8 * e, 0, 0, 7); g.strokeStyle = AC; g.lineWidth = small ? 2.4 : 4; g.stroke(); tags(g, m, K, W); if (go && (still || k > .95)) pole(g, m, K, z, `${trim(z, 2)} V`); else pen.chip(g, '목표 45 V', a[0], a[1] - (small ? 18 : 29), small ? 13 : 16, {c: AC}); for (const q of this_knobs(m)) pen.knob(g, q.x, q.y, TC, 'y', m.hot === q.id || m.hold === q.id, small ? 10 : 13); return; }
    if (ui.saddle) { const v = held(m, {id: 'sad' + Object.values(W), make: () => M.state(W, Infinity)}); net(g, m, K, v, {w: W}); const T = 6.6, x = still ? 2.6 : t % T, u = max(0, x - 1.3), a = still ? 1 : min(1, x / .3, (T - x) / .4); for (const [X, Y, q] of [[.54, .5, 1], [.46, .5, 1], [.5, .55, -1]]) roller(g, m, K, v, slide('sad' + Object.values(W), v, X, Y, q), u, q, a); tags(g, m, K, W); return; }
    const n = ui.free ? s.n : own(m) ? s.n : spread(m), v = M.state(W, n); net(g, m, K, v, {w: W});
    if (ui.free) { const T = 5.2, x = still ? 1.8 : t % T, a = still ? 1 : min(1, x / .3, (T - x) / .4); roller(g, m, K, v, slide([s.T, s.R, s.B, s.L, s.n].map(q => num(q, 1)).join(), v, .42, .42, 1), max(0, x - .7), 1, a); }
    tags(g, m, K, W); const z = M.centre(W, n); pole(g, m, K, z, `${num(z)} V`); if (ui.cnt) count(g, m, B, n);
    for (const q of this_knobs(m)) pen.knob(g, q.x, q.y, {T: TC, R: RC, B: NC, L: '#7d57c2'}[q.id], 'y', m.hot === q.id || m.hold === q.id, small ? 10 : 13);
  };
  const this_knobs = m => avg.knobs(m);

  /* 벽 하나씩 켠 작은 그물이 큰 그물에 쌓인다 */
  const stack = (g, w, h, m) => {
    const {small, t, s} = m, B = stage(m), L = [['T', s.T, TT], ['R', s.R, RC], ['L', s.L, '#5f3da3']], [P, Q] = split(B, small ? 2 : 10, small ? .5 : .42, 1), T = 10, x = still ? 8 : t % T, K = cam(m, Q, {px: small ? 34 : 60}), h3 = P.h / 3, on = L.map((_, i) => ease((x - .8 - i * 1.7) / 1.1)), out = still ? 1 : 1 - ease((x - T + .6) / .6);
    const W = {...M.zero}; L.forEach(([k, v], i) => { W[k] = v * ease((on[i] - .7) / .3) * out; }); const v = M.state(W, Infinity);
    net(g, m, K, v, {w: W}); const z = M.mean(W); pole(g, m, K, z, `${num(z)} V`);
    L.forEach(([k, V, c], i) => { const box = {x: P.x, y: P.y + h3 * i, w: P.w, h: h3}, kk = cam(m, box, {px: small ? 2 : 8, py: small ? 9 : 15, hz: .4}), W1 = {...M.zero, [k]: V}, q = M.state(W1, Infinity), f = on[i]; net(g, m, kk, q, {w: W1, lw: small ? .4 : .7});
      if (f > 0 && f < 1) { const e = ease(f / .8), S = (a, b) => a + (b - a) * e, F = {...kk, P: (X, Y, Z) => { const a = kk.P(X, Y, Z), b = K.P(X, Y, Z); return [S(a[0], b[0]), S(a[1], b[1]) - sin(e * PI) * (small ? 14 : 30)]; }}; g.save(); g.globalAlpha = .8 * (1 - ease((f - .8) / .2)); net(g, m, F, q, {floor: 0, lw: small ? .4 : .7}); g.restore(); }
      const p = kk.P(.5, .5, V / 4); pen.chip(g, `${num(V / 4)} V`, small ? box.x + box.w - 2 : box.x + box.w - 6, small ? box.y + h3 - 13 : p[1] + 12, small ? 13 : 16, {al: 'right', c}); });
  };

  /* 안쪽 칸이 넷뿐인 격자 */
  const four = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), on = ui.four === 2, S = min(B.h * .86, B.w * .62), x0 = B.x + (B.w - S) / 2, y0 = B.y + (B.h - S) / 2 + (small ? 2 : 6), e = S * .13, u = (S - e * 2) / 2, k = on ? (still ? 12 : max(0, (t - .5) / .55)) : 0;
    /* 한 번씩 평균을 내며 다가가는 값 */
    const seq = i => M.four(100, i), a = floor(min(12, k)), f = ease((k - a) * 1.4), A = seq(a), D = seq(min(12, a + 1)), va = mix(A[0], D[0], f), vb = mix(A[1], D[1], f);
    g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 12; pen.box(g, x0, y0, S, S, small ? 6 : 10, '#fff'); g.restore();
    const px = small ? 14 : 20, W = [[x0 + e, y0, S - 2 * e, e, 100], [x0 + S - e, y0 + e, e, S - 2 * e, 0], [x0 + e, y0 + S - e, S - 2 * e, e, 0], [x0, y0 + e, e, S - 2 * e, 0]];
    W.forEach(([x, y, a, b, z]) => { pen.box(g, x + 2, y + 2, a - 4, b - 4, 3, z ? tone(100) : '#c9cede'); pen.text(g, `${z}`, x + a / 2, y + b / 2, small ? 13 : 17, {halo: 0, w: 600, c: z ? '#fff' : '#43505c'}); });
    const pick = still ? 0 : floor(t / 1.7) % 4;
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(([i, j], n) => { const x = x0 + e + i * u, y = y0 + e + j * u, z = j ? vb : va; pen.box(g, x + 2, y + 2, u - 4, u - 4, 4, on ? tone(z) : '#f0edf8'); pen.text(g, on ? `${trim(z, 1)}` : j ? 'b' : 'a', x + u / 2, y + u / 2, on ? px + 3 : px + 8, {halo: 0, w: 600, c: C.ink});
      if (!on && n === pick) { g.strokeStyle = CC; g.lineWidth = small ? 2.6 : 4.4; g.beginPath(); g.roundRect(x + 2, y + 2, u - 4, u - 4, 4); g.stroke(); const d = u * .5, c = [x + u / 2, y + u / 2], f = still ? .5 : t / 1.7 % 1; for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const r0 = d + (small ? 9 : 14), r1 = d * .5, r = mix(r0, r1, ease(f * 1.3)); pen.arrow(g, c[0] + dx * (r + (small ? 15 : 28)), c[1] + dy * (r + (small ? 15 : 28)), c[0] + dx * r, c[1] + dy * r, CC, small ? 3 : 5); } } });
    if (on) pen.chip(g, '단위 V', x0 + S + (small ? 8 : 14), y0 + S - (small ? 12 : 18), small ? 13 : 15, {al: 'left', c: C.soft});
  };

  /* 옆으로 늘인 관 */
  const long = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), on = ui.long === 2, a = still ? 5 : key(t, [[0, 1], [.9, 1], [3.6, 5], [6.8, 5], [7.8, 1]]), H = min(B.h * .34, B.w / 5.5), cx = B.x + B.w / 2, cy = B.y + B.h * .5, x0 = cx - H * a / 2, y0 = cy - H / 2, nx = 64, ny = 16, q = small ? 5 : 9;
    if (on) { const N = []; for (let n = 1; n < 26; n += 2) N.push(n); const X = Array.from({length: nx}, (_, i) => N.map(n => 4 / (n * PI) * sin(n * PI * (i + .5) / nx))), Y = Array.from({length: ny}, (_, j) => N.map(n => { const z = n * PI / a, y = (j + .5) / ny; return Math.exp(z * (y - 1)) * (1 - Math.exp(-2 * z * y)) / (1 - Math.exp(-2 * z)); })); const dx = H * a / nx, dy = H / ny; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let v = 0; for (let k = 0; k < N.length; k++) v += X[i][k] * Y[j][k]; g.fillStyle = tone(clamp(v * 100, 0, 100)); g.fillRect(x0 + i * dx, y0 + H - (j + 1) * dy, dx + .6, dy + .6); } }
    else pen.box(g, x0, y0, H * a, H, 0, '#fbfaff');
    const wl = (p, c) => { pen.line(g, p, '#5c5775', q + 2.4); pen.line(g, p, c, q); }; wl([[x0 - q / 2, y0 + 4], [x0 - q / 2, y0 + H]], '#c9cede'); wl([[x0 + H * a + q / 2, y0 + 4], [x0 + H * a + q / 2, y0 + H]], '#c9cede'); wl([[x0, y0 + H + q / 2], [x0 + H * a, y0 + H + q / 2]], '#c9cede'); wl([[x0, y0 - q / 2], [x0 + H * a, y0 - q / 2]], tone(100));
    pen.chip(g, '100 V', cx, y0 - (small ? 22 : 34), small ? 13 : 16, {c: TT}); pen.chip(g, '0 V', cx, y0 + H + (small ? 24 : 36), small ? 13 : 16, {c: '#4b5967'}); const z = M.long(a) * 100; pen.dot(g, cx, cy, small ? 5 : 8, '#fff'); pen.dot(g, cx, cy, small ? 3.6 : 5.8, CC);
    if (on) pen.text(g, `${num(z)} V`, cx, cy - (small ? 15 : 22), small ? 15 : 20, {c: CC, w: 600}); else pen.text(g, '?', cx, cy - (small ? 15 : 24), small ? 20 : 32, {c: CC, w: 600});
    const yy = y0 + H + (small ? 48 : 78); pen.span(g, x0, yy, x0 + H * a, yy, AC, small ? 2 : 3); pen.chip(g, `높이의 ${trim(a, 1)}배`, cx, yy, small ? 13 : 16, {c: AC});
  };
  /* ══ 둘째 묶음은 아래에 이어진다 ══ */
  const F0 = {f: 1, n: 80, T: 100, w: 2}, FILL = ['0 V', '섞음', '100 V'], WU = s => ({T: s.T ?? 100, R: 0, B: 0, L: 0});
  const DG = (s, n = s.n) => M.gap(WU(s), n, s.f), CU = s => M.centre(WU(s), s.n, s.f);
  const SQ = [[3, 6, 16], [7, 3, -16]];
  /* ══ 처음 채운 값이 다른 두 그물 ══ */
  const shuffle = (() => { const S = Array.from({length: 4}, (_, k) => M.noise.map((_, i) => M.noise[(i * 7 + k * 31) % M.noise.length])); return (u, W) => { const a = floor(u) % 4, v = blend(S[a], S[(a + 1) % 4], ease((u % 1 - .55) / .45)), f = M.frame(W); for (let j = 1; j <= M.N; j++) for (let i = 1; i <= M.N; i++) f[M.at(i, j)] = v[M.at(i, j)]; return f; }; })();
  const pair = (g, w, h, m) => {
    const {small, ui, t, s} = m, B = stage(m), [P, Q] = split(B, small ? 4 : 14, 1, 1), W = WU(s), on = ui.pair === 2, n = on ? spread(m, 3.4) : 0, o = {px: small ? 6 : 22, py: small ? 24 : 44}, px = small ? 13 : 16, A = cam(m, P, o), D = cam(m, Q, o);
    const a = M.state(W, n, 0), b = on ? M.state(W, n, 1) : shuffle(still ? .2 : t / 1.3, W); net(g, m, A, a, {w: W}); net(g, m, D, b, {w: W}); const y = B.y + (small ? 13 : 24);
    pen.chip(g, small ? '0 V로 시작' : '모두 0 V로 시작', P.x + P.w / 2, y, px, {c: NC, W: w}); pen.chip(g, small ? '아무렇게나' : '아무렇게나 시작', Q.x + Q.w / 2, y, px, {c: NC, W: w});
    if (on) { const za = M.centre(W, n, 0), zb = M.centre(W, n, 1); pole(g, m, A, za, `${num(za)} V`); pole(g, m, D, zb, `${num(zb)} V`); pen.chip(g, `${floor(n)}번 번짐`, B.x + B.w / 2, B.y + B.h - (small ? 12 : 20), px, {c: NC}); }
  };
  /* ══ A − B = 차이 ══ 차이의 둘레는 모두 0 */
  const minus = (g, w, h, m) => {
    const {small, s} = m, B = stage(m), q = small ? 2 : 10, H = B.h * (small ? .46 : .47), n = own(m) ? s.n : spread(m, 2.8), W = WU(s), a = M.state(W, n, 1), b = M.state(W, n, 2), d = a.map((v, i) => v - b[i]), px = small ? 13 : 16, top = {...B, h: H}, [P, Q] = split({...top, x: B.x + B.w * .02, w: B.w * .96}, small ? 26 : 60, 1, 1), low = {x: B.x + B.w * .14, y: B.y + H + q, w: B.w * .72, h: B.h - H - q}, o = {px: small ? 4 : 10, py: small ? 7 : 12, pitch: .5};
    net(g, m, cam(m, P, o), a, {w: W, lw: small ? .5 : .9}); net(g, m, cam(m, Q, o), b, {w: W, lw: small ? .5 : .9}); const mid = (P.x + P.w + Q.x) / 2; pen.line(g, [[mid - (small ? 7 : 14), B.y + H * .52], [mid + (small ? 7 : 14), B.y + H * .52]], C.ink, small ? 3 : 5);
    const K = cam(m, low, {...o, lo: -100, hi: 0, hz: .34, py: small ? 4 : 8}); net(g, m, K, d, {w: M.zero}); const e = [low.x + (small ? 4 : 30), low.y + low.h * .5], z = small ? 7 : 13; for (const y of [-z * .45, z * .45]) pen.line(g, [[e[0] - z, e[1] + y], [e[0] + z, e[1] + y]], C.ink, small ? 3 : 5);
    let D = 0; for (const v of d) D = max(D, abs(v)); const R = K.P(1, .5, 0); pen.chip(g, small ? `차이 ${num(D)} V` : `가장 큰 차이 ${num(D)} V`, min(R[0] + (small ? 4 : 14), B.x + B.w - (small ? 84 : 170)), R[1] - (small ? 16 : 26), px, {al: 'left', c: DC, W: w}); count(g, m, {...B, y: low.y + low.h - (small ? 26 : 46)}, n);
  };
  /* ══ 모자이크 ══ 위에서 본 칸들 */
  const mosaic = (g, m, B, v, W, o = {}) => {
    const {small} = m, e = small ? 6 : 12, S = min(B.w, B.h), x0 = B.x + (B.w - S) / 2, y0 = B.y + (B.h - S) / 2, u = (S - 2 * e) / 9, X = i => x0 + e + (i - 1) * u, Y = j => y0 + e + (9 - j) * u;
    g.save(); g.shadowColor = 'rgba(60,45,110,.2)'; g.shadowBlur = 10; pen.box(g, x0, y0, S, S, small ? 4 : 8, '#fff'); g.restore();
    const col = z => (abs(z) < .5 ? '#c9cede' : tone(z)); pen.box(g, x0 + e, y0, S - 2 * e, e - 1, 2, col(W.T)); pen.box(g, x0 + e, y0 + S - e + 1, S - 2 * e, e - 1, 2, col(W.B)); pen.box(g, x0, y0 + e, e - 1, S - 2 * e, 2, col(W.L)); pen.box(g, x0 + S - e + 1, y0 + e, e - 1, S - 2 * e, 2, col(W.R));
    for (let j = 1; j <= 9; j++) for (let i = 1; i <= 9; i++) { const z = v[M.at(i, j)]; g.fillStyle = tone(z); g.fillRect(X(i) + .5, Y(j) + .5, u - 1, u - 1); if (u > 26 && !(o.qs || []).some(q => q[0] === i && q[1] === j)) pen.text(g, num(z), X(i) + u / 2, Y(j) + u / 2, u > 32 ? 14 : 13, {halo: 0, w: 400, c: z > 70 || z < -55 ? '#fff' : '#37424d'}); }
    for (const [i, j, q] of o.qs || []) bead(g, X(i) + u / 2, Y(j) + u / 2, u * .46, q); return {X: i => X(i) + u / 2, Y: j => Y(j) + u / 2, u, x0, y0, S};
  };
  const tiles = (g, w, h, m) => {
    const {small, s} = m, B = stage(m), q = small ? 22 : 40, n = own(m) ? s.n : spread(m, 3), [P, Q] = split({...B, y: B.y + q, h: B.h - q - (small ? 0 : 6)}, small ? 8 : 24, 1, 1), W = {T: 40, R: 0, B: 0, L: 20}, px = small ? 13 : 16;
    const a = mosaic(g, m, P, M.state(W, n, 0, SQ), W, {qs: SQ}), b = mosaic(g, m, Q, M.state(W, n, 1, SQ), W, {qs: SQ}); pen.chip(g, small ? '0 V로 시작' : '모두 0 V로 시작', a.x0 + a.S / 2, a.y0 - q * .52, px, {c: NC}); pen.chip(g, small ? '아무렇게나' : '아무렇게나 시작', b.x0 + b.S / 2, b.y0 - q * .52, px, {c: NC}); pen.chip(g, `${floor(n)}번`, (a.x0 + a.S + b.x0) / 2, a.y0 - q * .52, px, {c: NC});
  };
  /* ══ 위 벽을 정하지 않으면 ══ */
  const loose = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), K = cam(m, B), z = still ? 70 : 50 - 50 * cos(t * 1.05), W = {T: z, R: 60, B: 0, L: 20};
    net(g, m, K, M.state(W, Infinity), {w: W, open: '#f0c04a'}); for (const q of [0, 50, 100]) { const a = K.P(0, 1, q), b = K.P(1, 1, q); pen.line(g, [a, b], 'rgba(150,110,10,.5)', small ? 1.2 : 2, [5, 5]); } tags(g, m, K, W, {T: small ? '비워 둔 벽' : '정하지 않은 벽', tx: .3}); const c = M.mean(W); pole(g, m, K, c, `${num(c)} V`);
  };
  /* ══ 짐작한 막 셋을 틀에 대어 보기 ══ 왼쪽 벽 0 V, 오른쪽 벽 100 V, 위아래 벽은 왼쪽에서 오른쪽으로 고르게 오른다 */
  const PLANE = (() => { const v = new Float64Array(M.W * M.W); for (let j = 0; j < M.W; j++) for (let i = 0; i < M.W; i++) v[M.at(i, j)] = i * 10; return v; })(), BUMP = PLANE.map((v, k) => { const i = k % M.W, j = floor(k / M.W); return v + 42 * sin(PI * i / 10) * sin(PI * j / 10); }), FLAT = PLANE.map(() => 50), TRY = [['솟은 막', BUMP, 1, 0], ['평평한 막', FLAT, 0, 1], ['기운 막', PLANE, 1, 1]], RAMP = {T: [0, 100], B: [0, 100], L: 0, R: 100};
  const trial = (g, w, h, m) => {
    const {small, t} = m, B = stage(m), D = 3.3, [P, Q] = split(B, small ? 4 : 14, 1.75, 1), T = still ? 2 * D + 2.9 : t % (3 * D + 1.4), i = min(2, floor(T / D)), x = T - i * D, [nm, v, ok1, ok2] = TRY[i], K = cam(m, P, {px: small ? 12 : 40, hi: 130}), fall = 1 - ease((x - .1) / .9), out = i < 2 ? ease((x - D + .35) / .35) : ease((x - D - 1.05) / .35);
    floorOf(g, m, K); wall(g, m, K, 'T', RAMP.T); wall(g, m, K, 'L', 0); const F = {...K, P: (a, b, z) => { const p = K.P(a, b, z); return [p[0], p[1] - fall * (small ? 46 : 110)]; }}; net(g, m, F, v, {floor: 0, a: .96 * (1 - fall * .55) * (1 - out)}); wall(g, m, K, 'R', 100, .5); wall(g, m, K, 'B', RAMP.B, .5); const a = K.P(0, 0, 0), b = K.P(1, 0, 100); pen.chip(g, '0 V', a[0] - (small ? -6 : 4), a[1] + (small ? 14 : 24), small ? 13 : 16, {c: '#4b5967', W: w}); pen.chip(g, '100 V', b[0] + (small ? 0 : 6), b[1] + (small ? 16 : 28), small ? 13 : 16, {al: 'left', c: TT, W: w});
    /* 두 조건 */
    const px = small ? 13 : 16, H = small ? 148 : 214, y0 = Q.y + (Q.h - H) / 2, r = small ? 10 : 15; card(g, Q.x, y0, Q.w, H); pen.text(g, nm, Q.x + Q.w / 2, y0 + (small ? 18 : 30), px + 1, {halo: 0, w: 600});
    [['둘레가 맞나', ok1, 1.1], [small ? '평균인가' : '칸마다 평균인가', ok2, 1.7]].forEach(([l, ok, at], j) => { const y = y0 + (small ? 50 : 82) + j * (small ? 34 : 52), X = Q.x + Q.w - r - (small ? 7 : 16); pen.text(g, l, Q.x + (small ? 8 : 18), y, px, {al: 'left', halo: 0}); if (x > at) { g.strokeStyle = ok ? AC : C.red; g.lineWidth = small ? 2.6 : 4; if (ok) { g.beginPath(); g.arc(X, y, r * .72, 0, 7); g.stroke(); } else { const d = r * .6; pen.line(g, [[X - d, y - d], [X + d, y + d]], C.red, small ? 2.6 : 4); pen.line(g, [[X - d, y + d], [X + d, y - d]], C.red, small ? 2.6 : 4); } } else pen.text(g, '?', X, y, px + 2, {halo: 0, c: GREY, w: 600}); });
    if (x > 2.2) pen.text(g, ok1 && ok2 ? '이게 답이에요' : '답이 아니에요', Q.x + Q.w / 2, y0 + H - (small ? 20 : 30), px, {halo: 0, w: 600, c: ok1 && ok2 ? AC : C.red});
  };
  /* ══ 바꿔 보기: 지금 그물과 답(선만) ══ */
  const freeU = (g, w, h, m) => {
    const {small, s, t} = m, B = stage(m), W = WU(s), K = cam(m, B), n = own(m) ? s.n : spread(m, 3, s.n), v = M.state(W, n, s.f), a = held(m, {id: 'ans' + s.T, make: () => M.state(W, Infinity)}); net(g, m, K, v, {w: W}); net(g, m, K, a, {wire: 1, floor: 0, line: 'rgba(31,127,76,.55)', a: .8 - .25 * (still ? 0 : sin(t * 2)), lw: small ? .8 : 1.3}); tags(g, m, K, W, {R: 0, L: 0}); const z = M.centre(W, n, s.f); pole(g, m, K, z, `${num(z)} V`); count(g, m, B, n); pen.chip(g, small ? '초록 줄이 답' : '초록 줄이 멈춘 뒤의 답', B.x + B.w - (small ? 4 : 12), B.y + (small ? 14 : 22), small ? 13 : 15, {al: 'right', c: AC});
  };

  /* ══ 두 공 껍질 사이 ══ 안쪽 공 10 cm 100 V, 바깥 껍질 20 cm 0 V */
  const SH = M.shell(100, 10, 0, 20), shells = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), on = ui.shell === 2, [P, Q] = split(B, small ? 6 : 20, 1, 1.05), R = min(P.w, P.h) / 2 - (small ? 3 : 10), cx = P.x + P.w / 2, cy = P.y + P.h / 2, px = small ? 13 : 16;
    pen.dot(g, cx, cy, R, '#8d93a8'); const N = 34; for (let i = 0; i < N; i++) { const r = R * (.94 - .44 * i / N); pen.dot(g, cx, cy, r, on ? tone(SH.V(r / R / .94 * 20)) : '#f3f0fa'); } pen.ball(g, cx, cy, R * .47, tone(100)); pen.text(g, '100 V', cx, cy, px, {halo: 0, w: 600, c: '#fff'}); pen.chip(g, '0 V', cx, cy + R * .97 - (small ? 3 : 6), px, {c: '#4b5967'});
    const l = Q.x + (small ? 34 : 60), r = Q.x + Q.w - (small ? 12 : 26), H = min(Q.h, small ? 200 : 360), y0 = Q.y + (Q.h - H) / 2, a = y0 + (small ? 30 : 50), b = y0 + H - (small ? 34 : 54), X = v => l + (r - l) * (v - 10) / 10, Y = v => b - (b - a) * v / 100; card(g, Q.x, y0, Q.w, H);
    pen.text(g, '전위 (V)', Q.x + (small ? 8 : 16), y0 + (small ? 13 : 22), small ? 13 : 15, {al: 'left', halo: 0, w: 600, c: CC}); pen.text(g, small ? '거리 (cm)' : '가운데에서 거리 (cm)', r, y0 + H - (small ? 9 : 14), small ? 13 : 15, {al: 'right', halo: 0, w: 600, c: C.soft}); for (const v of [0, 50, 100]) { pen.line(g, [[l, Y(v)], [r, Y(v)]], '#ece8f4', 1.3); pen.text(g, `${v}`, l - (small ? 5 : 9), Y(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); } for (const v of [10, 15, 20]) pen.text(g, `${v}`, X(v) + (v === 10 && small ? 5 : 0), b + (small ? 11 : 16), small ? 13 : 15, {halo: 0, c: C.soft});
    pen.dot(g, X(10), Y(100), small ? 4.5 : 7, TC); pen.dot(g, X(20), Y(0), small ? 4.5 : 7, NC);
    if (on) { const k = still ? 1 : clamp((t - .4) / 2.4, 0, 1), L = []; for (let i = 0; i <= 80 * k; i++) { const v = 10 + i / 8; L.push([X(v), Y(SH.V(v))]); } if (L.length > 1) pen.line(g, L, CC, small ? 3 : 4.6); pen.line(g, [[X(10), Y(100)], [X(20), Y(0)]], 'rgba(120,130,140,.55)', small ? 1.4 : 2, [5, 5]); if (k >= .5) { pen.line(g, [[X(15), b], [X(15), Y(SH.V(15))]], CC, 1.4, [4, 4]); pen.dot(g, X(15), Y(SH.V(15)), small ? 5 : 8, CC); pen.chip(g, '33 V', X(15) - (small ? 24 : 38), Y(SH.V(15)) + (small ? 12 : 20), px, {c: CC}); } const q = [cx + R * .705 * cos(-.7), cy + R * .705 * sin(-.7)]; pen.dot(g, ...q, small ? 4.6 : 7.5, '#fff'); pen.dot(g, ...q, small ? 3.2 : 5.4, CC); }
    else { const k = still ? .5 : .5 - .5 * cos(t * 1.1), d = R * mix(.53, .9, k), q = [cx + d * cos(-.7), cy + d * sin(-.7)], v = 10 + 10 * (d / R - .5) / .44; pen.dot(g, ...q, small ? 4.6 : 7.5, '#fff'); pen.dot(g, ...q, small ? 3.2 : 5.4, CC); pen.line(g, [[X(clamp(v, 10, 20)), a], [X(clamp(v, 10, 20)), b]], 'rgba(160,58,148,.5)', small ? 1.6 : 2.4, [5, 5]); pen.text(g, '?', X(clamp(v, 11, 19)) + (small ? 9 : 16), (a + b) / 2, small ? 18 : 28, {c: CC, w: 600}); }
  };
  /* ══ 속이 빈 금속 상자 ══ 벽이 모두 100 V */
  const box = (g, w, h, m) => {
    const {small, t, ui} = m, B = stage(m), on = ui.box === 2, S = min(B.h * .74, B.w * .46), x0 = B.x + B.w * .46 - S / 2, y0 = B.y + (B.h - S) / 2, W = {T: 100, R: 100, B: 100, L: 100}, n = on ? spread(m, 4) : 0, e = small ? 9 : 17, a = still ? .5 : .95 * sin(t * .9), px = small ? 13 : 16;
    /* 상자 밖을 도는 전하 */
    const r = small ? 9 : 16, o = [x0 + S + e + r * 2 + S * .28 * cos(a), y0 + S / 2 + S * .5 * sin(a)];
    g.save(); g.shadowColor = 'rgba(60,45,110,.24)'; g.shadowBlur = 12; pen.box(g, x0 - e, y0 - e, S + 2 * e, S + 2 * e, small ? 6 : 10, '#8a8fa6'); g.restore(); pen.box(g, x0 - e + 2, y0 - e + 2, S + 2 * e - 4, 3, 2, '#d8dbe6');
    if (on) { const v = M.state(W, n, 1), u = S / 9; for (let j = 1; j <= 9; j++) for (let i = 1; i <= 9; i++) { const z = v[M.at(i, j)]; g.fillStyle = tone(z); g.fillRect(x0 + (i - 1) * u, y0 + (9 - j) * u, u + .5, u + .5); if (u > 26) pen.text(g, num(z), x0 + (i - .5) * u, y0 + (9.5 - j) * u, 14, {halo: 0, w: 400, c: z > 70 ? '#fff' : '#37424d'}); } if (!small) count(g, m, B, n); else { const c = v[M.at(5, 5)]; pen.chip(g, `${num(c)} V`, x0 + S / 2, y0 + S / 2, 14, {c: CC}); } }
    else { pen.box(g, x0, y0, S, S, 0, '#f6f3fc'); pen.text(g, '?', x0 + S / 2, y0 + S / 2, small ? 34 : 64, {c: CC, w: 600}); }
    for (let i = 0; i < 4; i++) { const d = S / 2 + e, c = [x0 + S / 2, y0 + S / 2], k = [[0, -1], [1, 0], [0, 1], [-1, 0]][i]; for (let q = -2; q <= 2; q++) { const X = c[0] + k[0] * (d - e * .5) + k[1] * q * S * .2, Y = c[1] + k[1] * (d - e * .5) + k[0] * q * S * .2, near = 1 / (1 + (hypot(X - o[0], Y - o[1]) / S) ** 2 * 3); sign(g, X, Y, (small ? 2.4 : 4.6) * (.55 + .9 * near), -1, '#dfe9ff'); } }
    bead(g, ...o, r, 1); pen.chip(g, '상자 100 V', x0 - e - (small ? 4 : 14), y0 + S * .12, px, {al: 'right', c: TT, W: w});
  };
  /* ══ 세 벽이 20 V 일 때 P 를 맞추기 ══ 왼쪽은 알고 있는 답, 오른쪽은 맞출 그물 */
  const PC = [3, 7], shift = m => cam(m, split(stage(m), m.small ? 4 : 14, 1, 1.25)[1], {px: m.small ? 22 : 50, py: m.small ? 22 : 34});
  const scale = (g, w, h, m) => {
    const {small, t, s, ui} = m, B = stage(m), [P] = split(B, small ? 4 : 14, 1, 1.25), A = cam(m, P, {px: small ? 4 : 24, py: small ? 30 : 46}), K = shift(m), W1 = {T: 100, R: 0, B: 0, L: 0}, W2 = {T: s.w * 10, R: 20, B: 20, L: 20}, px = small ? 13 : 16, pv = (K, v) => { const z = v[M.at(...PC)], p = K.P(PC[0] / 10, PC[1] / 10, z); pen.dot(g, ...p, small ? 5 : 8, '#fff'); pen.dot(g, ...p, small ? 3.6 : 5.8, CC); return [p, z]; }, a = M.state(W1, Infinity), go = ui.wait === 0 || ui.done, k = go ? (still ? 1 : ease(t / 1.6)) : 0;
    net(g, m, A, a, {w: W1}); const [p, z] = pv(A, a), r = still ? 0 : .5 + .5 * sin(t * 3.4); loop(g, ...p, (small ? 7 : 11) + r * (small ? 4 : 7), `rgba(160,58,148,${(.75 - .5 * r).toFixed(2)})`, small ? 1.6 : 2.4); pen.chip(g, `P ${num(z)} V`, p[0] - (small ? 4 : 10), p[1] - (small ? 17 : 27), px, {c: CC, W: w}); const e = A.P(.74, 1, 100), f = A.P(.5, 0, 0); pen.chip(g, '100 V', e[0], e[1] - (small ? 12 : 20), px, {c: TT}); pen.chip(g, small ? '셋 다 0 V' : '나머지 0 V', f[0], f[1] + (small ? 16 : 26), px, {c: '#4b5967', W: w});
    const v = M.state(W2, Infinity); if (go) net(g, m, K, blend(M.frame(W2), v, k), {w: W2}); else { floorOf(g, m, K); for (const q of ['T', 'L', 'R', 'B']) wall(g, m, K, q, W2[q], q === 'T' || q === 'L' ? 1 : .55); } const q = K.P(1, 1, W2.T), u = K.P(.5, 0, 20); pen.chip(g, `${num(W2.T)} V`, q[0], q[1] - (small ? 14 : 22), px, {c: TT, W: w}); pen.chip(g, small ? '셋 다 20 V' : '나머지 20 V', u[0], u[1] + (small ? 22 : 36), px, {c: '#4b5967', W: w});
    if (go && k > .95) { const [c, y] = pv(K, v); pen.chip(g, `P ${num(y)} V`, c[0] - (small ? 4 : 10), c[1] - (small ? 17 : 27), px, {c: CC, W: w}); } else { const c = K.P(.3, .7, 44); loop(g, ...c, small ? 9 : 15, AC, small ? 2.4 : 4); pen.chip(g, '목표 44 V', c[0], c[1] + (small ? 20 : 32), px, {c: AC, W: w}); }
    for (const c of uniq.knobs(m)) pen.knob(g, c.x, c.y, TC, 'y', m.hot === c.id || m.hold === c.id, small ? 10 : 13);
  };
  const loop = (g, x, y, r, c, w = 2) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.stroke(); };

  const uniq = {
    k: '하나의 답', nick: '하나뿐인 답', s: F0, b: {f: 1, n: 0}, act: 'n', cols: '1.15fr 1.15fr 1.05fr',
    n: {
      f: {i: 1, at: [0, 0], n: '처음 채운 값', opts: FILL, c: C.ink},
      n: {i: 1, at: [0, 1], n: '번진 횟수', u: '번', min: 0, max: 80, step: 1, x0: 0, c: NC, tag: () => ''},
      D: {at: [1, .5], n: '답과 가장 크게 다른 칸', u: 'V', d: 1, fmt: x => trim(x, 1), c: DC, f: s => DG(s), lo: () => 0, hi: () => 105, tag: () => '', e: s => (s.n > 1 ? `처음 차이 ${num(DG(s, 0))} V가 ${num(s.n)}번 만에` : '아직 거의 그대로예요')},
      c: {at: [2, .5], n: '지금 한가운데의 전위', u: 'V', d: 1, fmt: x => trim(x, 1), c: CC, f: CU, lo: () => 0, hi: () => 105, tag: () => '', e: s => `네 벽의 평균은 ${trim(M.mean(WU(s)), 1)} V`},
    },
    l: [['f', 'D', '무엇으로 시작하든'], ['n', 'D', '번질수록 줄어서'], ['D', 'c', '같은 답에 닿아요']],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; m.t = 0; },
    steps: [
      {
        k: '예상', h: '안쪽을 아무렇게나 채우면<br>다른 모양에서 멈출까요?', p: '두 관의 벽은 똑같아요. 위만 100 V, 나머지는 0 V예요. 왼쪽은 안쪽을 모두 0 V로, 오른쪽은 아무 값으로나 채우고 이웃의 평균으로 바꿔 나가요.',
        s: {...F0, n: 0}, show: [], fix: 1, ui: {pair: 1}, ask: ['서로 다른 모양에서 멈춘다', '똑같은 모양에서 멈춘다', '오른쪽은 끝없이 출렁인다'],
        a: {h: '어떻게 시작해도<br>같은 모양에 닿아요', show: ['D', 'c'], s: F0, ui: {pair: 2}, p: ['처음 값은 번질수록 지워져요. 남는 것은 끝까지 붙잡고 있는 벽의 전위뿐이에요.', '맞아요. 처음 값은 번질수록 지워지고, 끝까지 붙잡고 있는 벽의 전위만 남아요.', '평균을 내면 튀는 값이 깎여요. 그래서 출렁임이 커지지 않고 점점 잦아들어요.']},
        go: '왜 하나뿐일까요?',
      },
      {
        k: '차이', h: '두 그물을 빼 보면<br>둘레가 모두 0이에요', p: '벽이 같으니 차이의 둘레는 0이에요. 평균에서 평균을 뺀 것도 평균이니 차이에도 봉우리나 골짜기가 있을 수 없어요. 그러면 남을 수 있는 모양은 평평한 0뿐이에요. 답이 둘일 수 없어요.',
        s: F0, show: ['D'], lit: ['n', 'D'], fix: 1, ui: {minus: 1},
      },
      {
        k: '전하', h: '안에 전하가 있어도<br>답은 하나예요', p: '왼쪽과 오른쪽에 같은 전하를 같은 자리에 두었어요. 빼면 전하의 몫이 지워져서 차이는 또 평평한 0이 돼요. <b>둘레의 전위와 안쪽의 전하</b>가 정해지면 전위는 하나뿐이에요. 이것을 <b>유일성</b>이라고 해요.',
        s: F0, show: ['D'], lit: [], fix: 1, ui: {tiles: 1},
      },
      {
        k: '빈 벽', h: '벽 하나를 비워 두면<br>답이 끝없이 많아져요', p: '왼쪽 20 V, 오른쪽 60 V, 아래 0 V만 정하고 위 벽은 정하지 않았어요. 위 벽이 얼마냐에 따라 저마다 이웃의 평균인 그물이 하나씩 나와요. 답이 하나가 되려면 둘레를 빈틈없이 정해야 해요.',
        s: F0, show: ['D'], lit: [], fix: 1, ui: {loose: 1},
      },
      {
        k: '답 찾기', h: '두 조건만 맞으면<br>어떻게 찾았든 답이에요', p: '이번에는 위아래 벽의 전위가 왼쪽에서 오른쪽으로 고르게 올라요. 차례차례 풀지 않고 모양을 짐작해서 대어 봐요. 둘레가 맞고 칸마다 평균이면 그것이 하나뿐인 답이에요. 다음 실험의 영상 전하도 이렇게 답을 찾아요.',
        s: F0, show: ['D', 'c'], lit: [], fix: 1, ui: {trial: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const d = DG(s); return d < 1 ? `${num(s.n)}번 만에<br>답과의 차이가 1 V보다 작아요` : `${num(s.n)}번 번지면<br>답과 ${trim(d, d < 10 ? 1 : 0)} V까지 달라요`; }, p: '처음 채울 값과 번지는 횟수를 바꿔 보세요. 무엇으로 시작하든 10번마다 차이가 3분의 1 남짓으로 줄어요. 둘레에서 V가 같고 안에서 ∇²V가 같으면 <b>V₁ − V₂ = 0</b>이에요.',
        s: {...F0, n: 20}, b: {f: 1, n: 0}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 공 껍질 사이의 전위예요.<br>15 cm에서는 몇 V일까요?', p: '반지름 10 cm인 금속 공은 100 V, 그것을 둘러싼 20 cm 껍질은 0 V예요. 사이에 전하가 없을 때 V = A + B/r 꼴은 늘 라플라스 방정식을 만족해요.',
            s: F0, show: [], lit: [], keep: 1, fix: 1, ui: {shell: 1}, after: {shell: 2}, then: m => { m.t = 0; }, ask: ['50 V', '67 V', '33 V'], ok: 2,
            yes: '맞았어요. 33 V예요', yp: 'A + B/10 = 100, A + B/20 = 0에서 B = 2000, A = −100이에요. 15 cm에서는 2000 ÷ 15 − 100 ≈ 33 V예요. 둘레가 맞으니 이것이 하나뿐인 답이에요.',
            why: ['거리에 따라 곧게 줄어든다고 본 값이에요. 공 둘레에서는 안쪽이 더 가팔라요.', '100 V 공의 둘레 조건만 맞춘 값이에요. 그러면 20 cm에서 50 V가 돼요. 거기는 0 V여야 해요.', ''],
          },
          {
            h: '속이 빈 금속 상자예요.<br>안쪽의 전위는 어떨까요?', p: '상자 벽은 어디나 100 V이고 속에는 전하가 없어요. 상자 밖에서는 +전하가 돌아다녀요. 벽의 전위는 전원이 100 V로 지켜요.',
            s: F0, show: [], lit: [], keep: 1, fix: 1, ui: {box: 1}, after: {box: 2}, then: m => { m.t = 0; }, ask: ['어디나 0 V', '벽에서 멀수록 낮다', '어디나 100 V'], ok: 2,
            yes: '맞았어요. 어디나 100 V예요', yp: '안쪽이 모두 100 V면 둘레도 맞고 칸마다 평균이에요. 답은 하나뿐이니 그것이 답이에요. 기울기가 없어 전기장은 0이에요. 밖의 전하가 어디에 있든 마찬가지예요.',
            why: ['0인 것은 전기장이에요. 전위는 벽과 이어져 있어요. 이웃의 평균을 떠올려 보세요.', '가운데가 벽보다 낮으면 안쪽에 골짜기가 생겨요. 전하가 없는데 골짜기가 있을 수 있을까요?', ''],
          },
          {
            h: 'P가 44 V가 되도록<br>위 벽을 맞춰 보세요', p: '왼쪽은 이미 아는 답이에요. 위 벽만 100 V일 때 P는 40 V예요. 오른쪽은 나머지 세 벽이 20 V예요. 손잡이를 끌어 맞춘 다음 그물을 걸어 보세요.',
            s: {...F0, w: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {scale: 1, wait: 1}, btn: '그물 걸기', throw: () => 2.1, after: {done: 1, wait: 0},
            ok: ({s}) => abs(s.w - 8) < .01, yes: '맞았어요. 80 V예요', yp: '모두 20 V면 안쪽도 어디나 20 V예요. 거기에 위 벽이 더 높은 만큼의 40%를 더해요. 20 + 0.4 × 60 = 44 V예요. 둘레와 평균이 모두 맞으니 이것이 답이에요.',
            no: ({s}) => `P가 ${num(M.state({T: s.w * 10, R: 20, B: 20, L: 20}, Infinity)[M.at(...PC)])} V가 됐어요. 먼저 네 벽이 모두 20 V라면 P가 몇 V일지 떠올려 보세요.`,
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.scale) return []; const K = shift(m), p = spot(K, 'T', m.s.w * 10, .6); return [{id: 'w', x: p[0], y: p[1], r: m.small ? 28 : 32}]; },
    pull(m, id, x, y) { const K = shift(m), b = spot(K, 'T', 0); m.set({w: clamp(round((b[1] - y) / K.up / 5) / 2, 0, 10)}); },
    draw(g, w, h, m) { room(g, w, h); const {ui} = m; if (ui.pair) pair(g, w, h, m); else if (ui.minus) minus(g, w, h, m); else if (ui.tiles) tiles(g, w, h, m); else if (ui.loose) loose(g, w, h, m); else if (ui.trial) trial(g, w, h, m); else if (ui.shell) shells(g, w, h, m); else if (ui.box) box(g, w, h, m); else if (ui.scale) scale(g, w, h, m); else freeU(g, w, h, m); },
  };
  Flow.add('X21-01', {parts: [avg, uniq]});
})();
