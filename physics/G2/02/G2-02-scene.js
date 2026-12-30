/* G2-02 대칭으로 구하는 전기장
   ① 세 모양: 1 nC 을 저마다 구, 원통, 상자로 둘러싼다. 입체 장면의 단위는 cm 이고 전기력선은 1 nC 마다 12개
   ② 공 속: 고르게 대전된 반지름 10 cm 공의 단면. 가로축이 공의 가운데에서 잰 거리라서 그래프와 그림의 자리가 같다
   자주는 전기장, 초록은 둘러싼 면, 주황은 뚫은 자리, 빨강은 +전하. 계산은 G2-02-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.G2_02;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, atan2, hypot, exp} = Math;
  const POS = C.red, NEG = '#2a6fb0', EF = C.plum, SURF = C.green, FLX = C.orange, FLXT = C.orangeT, DIST = '#4d5f70', GREY = '#76838f', SOFTE = 'rgba(160,58,148,.38)';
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
  const plus = (g, x, y, r, c = '#fff', w = 0) => { const k = w || max(1.4, r * .3); pen.line(g, [[x - r, y], [x + r, y]], c, k); pen.line(g, [[x, y - r], [x, y + r]], c, k); };
  const bead = (g, x, y, r) => { g.save(); g.shadowColor = 'rgba(50,30,90,.3)'; g.shadowBlur = 6; g.shadowOffsetY = 2; pen.dot(g, x, y, r, POS); g.restore(); const s = g.createRadialGradient(x - r * .4, y - r * .5, r * .05, x, y, r); s.addColorStop(0, '#f0a297'); s.addColorStop(.55, '#d64a38'); s.addColorStop(1, '#ad2f20'); pen.dot(g, x, y, r, s); plus(g, x, y, r * .5, '#fff', max(2, r * .26)); };
  const pin = (g, x, y, r) => { pen.dot(g, x, y, r + 1.3, '#fff'); pen.dot(g, x, y, r, FLX); };
  const N3 = v => (v < .9995 ? num(v, 3) : num(v, 2));

  /* ══ 1. 세 모양 ══ */
  const NAME = ['구슬', '전선', '판'], AR = s => M.area[s.w](s.r), EE = s => M.field(s.w, s.r), QTY = ['1 nC', '1 m에 1 nC', '1 m²에 2 nC'];
  /* 입체: x 오른쪽, y 뒤쪽, z 위쪽 (cm) */
  const cam = (cx, cy, z, yaw, pit) => { const ca = cos(yaw), sa = sin(yaw), cb = cos(pit), sb = sin(pit), f = (x, y, u) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return [cx + X * z, cy - (u * cb + Y * sb) * z, Y * cb - u * sb]; }; f.z = z; return f; };
  const GOLD = (1 + sqrt(5)) / 2, DIR = [[0, 1, GOLD], [0, -1, GOLD], [0, 1, -GOLD], [0, -1, -GOLD]].flatMap(([a, b, c]) => [[a, b, c], [b, c, a], [c, a, b]]).map(v => v.map(q => q / hypot(1, GOLD)));
  /* 선 하나: 물체에서 면까지는 흐리게, 면 밖은 진하게. back 이면 뒤쪽이라 옅다 */
  const ray = (g, m, P, a, b, c, back) => { const {small} = m, [p, q, r] = [a, b, c].map(v => P(...v)), k = back ? 'rgba(160,58,148,.4)' : EF, wd = small ? 1.6 : 2.7; pen.line(g, [p, q], back ? 'rgba(160,58,148,.24)' : SOFTE, wd); if (hypot(r[0] - q[0], r[1] - q[1]) > 5) { pen.line(g, [q, r], k, wd); head(g, r[0], r[1], atan2(r[1] - p[1], r[0] - p[0]), small ? 4.6 : 7.8, k); } pin(g, q[0], q[1], (small ? 2.6 : 4.8) * (back ? .75 : 1)); };
  const ballView = (g, m, cx, cy, U, r, o = {}) => {
    const {small} = m, a = still ? .5 : .5 + m.t * .14, P = cam(cx, cy, U, a, .42), L = o.L || 46, R = r * U, D = DIR.map(d => ({d, z: P(...d)[2]})).sort((p, q) => q.z - p.z), go = q => ray(g, m, P, q.d.map(v => v * 2.4), q.d.map(v => v * r), q.d.map(v => v * max(r, L)), q.z > 0);
    D.filter(q => q.z > 0).forEach(go);
    bead(g, cx, cy, small ? 8 : 14);
    if (o.old) { g.beginPath(); g.arc(cx, cy, o.old * U, 0, 7); g.setLineDash([5, 5]); g.strokeStyle = 'rgba(31,127,76,.6)'; g.lineWidth = small ? 1.4 : 2.2; g.stroke(); g.setLineDash([]); }
    const s = g.createRadialGradient(cx - R * .35, cy - R * .4, R * .1, cx, cy, R); s.addColorStop(0, 'rgba(255,255,255,.5)'); s.addColorStop(.5, 'rgba(130,210,170,.12)'); s.addColorStop(1, 'rgba(31,127,76,.36)'); pen.dot(g, cx, cy, R, s); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = SURF; g.lineWidth = small ? 1.8 : 3; g.stroke();
    D.filter(q => q.z <= 0).forEach(go);
    const k = [cx + R * cos(-.62), cy + R * sin(-.62)]; pen.line(g, [[cx, cy], k], DIST, small ? 1.5 : 2.4, [5, 4]);
    return {k, dir: [cos(-.62), sin(-.62)]};
  };
  /* 전선: 길이 1 m 를 감싼 원통. 고리마다 선 셋 */
  const YAW = -22 * PI / 180, PIT = 17 * PI / 180;
  const wireView = (g, m, cx, cy, U, r, o = {}) => {
    const {small} = m, P = cam(cx, cy, U, YAW, PIT), L = o.L || 38, H = 50, T = 86, spokes = [];
    const st = o.dense ? 12.5 : 25; for (let x = -62.5 + (o.dense ? 6.25 : 0), c = 0; x < 63; x += st, c++) for (let i = 0; i < 3; i++) { const a = .218 + i * 2 * PI / 3 + (c % 2 ? PI : 0); spokes.push({x, a, on: abs(x) < 50, z: -cos(a) * -cos(PIT) * 1 - sin(a) * sin(PIT)}); }
    const at = (x, a, q) => [x, cos(a) * q, sin(a) * q], go = s => { if (s.on) ray(g, m, P, at(s.x, s.a, 1.4), at(s.x, s.a, r), at(s.x, s.a, max(r, L)), s.z > 0); else { const p = P(...at(s.x, s.a, 1.4)), q = P(...at(s.x, s.a, L)); pen.line(g, [p, q], 'rgba(126,112,160,.36)', small ? 1.3 : 2.1); head(g, q[0], q[1], atan2(q[1] - p[1], q[0] - p[0]), small ? 3.6 : 6, 'rgba(126,112,160,.5)'); } };
    const ring = x => Array.from({length: 49}, (_, i) => P(x, r * cos(i * PI / 24), r * sin(i * PI / 24))), A = ring(-H), B = ring(H);
    /* 원통의 가장자리 두 줄 */
    const d = [B[0][0] - A[0][0], B[0][1] - A[0][1]], n = [-d[1], d[0]], c0 = P(-H, 0, 0), side = A.map(p => (p[0] - c0[0]) * n[0] + (p[1] - c0[1]) * n[1]), hi = side.indexOf(max(...side)), lo = side.indexOf(min(...side));
    spokes.filter(s => s.z > 0).forEach(go);
    const w = (a, b) => { const p = P(a, 0, 0), q = P(b, 0, 0); pen.line(g, [p, q], '#7e4a1f', small ? 5 : 10); pen.line(g, [p, q], '#d98a4a', small ? 3.4 : 7); pen.line(g, [[p[0], p[1] - (small ? 1 : 2)], [q[0], q[1] - (small ? 1 : 2)]], '#f3c08d', small ? 1 : 2); };
    w(-T, T); for (let x = -80; x <= 80; x += 10) { const p = P(x, 0, 0); plus(g, p[0], p[1], small ? 2.6 : 5, POS, small ? 1.4 : 2.5); }
    if (o.old) for (const x of [-H, H]) pen.line(g, Array.from({length: 49}, (_, i) => P(x, o.old * cos(i * PI / 24), o.old * sin(i * PI / 24))), 'rgba(31,127,76,.55)', small ? 1.2 : 2, [5, 5]);
    pen.line(g, A, 'rgba(31,127,76,.7)', small ? 1.4 : 2.4);
    pen.area(g, [A[hi], B[hi], B[lo], A[lo]], 'rgba(90,190,140,.2)'); pen.area(g, A, 'rgba(90,190,140,.12)'); pen.area(g, B, 'rgba(90,190,140,.3)');
    for (const i of [hi, lo]) pen.line(g, [A[i], B[i]], SURF, small ? 1.8 : 3); pen.line(g, B, SURF, small ? 1.8 : 3);
    spokes.filter(s => s.z <= 0).forEach(go);
    const e = P(H, 0, 0), k = P(H, r * cos(1.9), r * sin(1.9)); pen.line(g, [e, k], DIST, small ? 1.5 : 2.4, [5, 4]);
    return {k, dir: [(k[0] - e[0]) / r / U, (k[1] - e[1]) / r / U], end: B, P};
  };
  /* 넓은 판: 앞뒤로 r 씩 뻗은 상자. 바닥은 한 변 71 cm(0.5 m²) */
  const sheetView = (g, m, cx, cy, U, r, o = {}) => {
    const {small} = m, P = cam(cx, cy, U, -36 * PI / 180, .36), S = 35.4, W = 62, Z = 47, L = 50, F = L => L.map(p => P(...p)), wd = small ? 1.6 : 2.7, spots = [];
    for (const y of [-3, -2, -1, 0, 1, 2]) for (const z of [-1, 0, 1]) spots.push([(y + .5) * 35.4 * 2 / 3, z * 35.4]);
    const G = spots.map(([y, z]) => ({y: y * 1, z: z * .98, on: abs(y) < S && abs(z) < S - 1})).sort((a, b) => b.y - a.y), Q = [];
    /* 바닥 하나에 여섯 개: 가로 셋 × 세로 둘 */
    for (const y of [-47.2, -23.6, 0, 23.6, 47.2]) for (const z of [-17.7, 17.7]) Q.push({y, z, on: abs(y) < S}); Q.sort((a, b) => b.y - a.y);
    const face = x => [[x, -S, -S], [x, S, -S], [x, S, S], [x, -S, S]], half = q => {
      for (const s of Q) if (!s.on) { const p = P(0, s.y, s.z), e = P(q * L, s.y, s.z); pen.line(g, [p, e], 'rgba(126,112,160,.36)', small ? 1.3 : 2.1); head(g, e[0], e[1], atan2(e[1] - p[1], e[0] - p[0]), small ? 3.6 : 6, 'rgba(126,112,160,.5)'); }
      const X = q * r, tube = [[S, S], [S, -S], [-S, S], [-S, -S]], inner = () => { for (const s of Q) if (s.on) pen.line(g, [P(0, s.y, s.z), P(X, s.y, s.z)], SOFTE, wd); }, outer = () => { for (const s of Q) if (s.on) { const b = P(X, s.y, s.z), e = P(q * max(L, r + 6), s.y, s.z); pen.line(g, [b, e], q > 0 ? EF : 'rgba(160,58,148,.55)', wd); head(g, e[0], e[1], atan2(e[1] - b[1], e[0] - b[0]), small ? 4.6 : 7.8, q > 0 ? EF : 'rgba(160,58,148,.6)'); } }, cap = () => { const f = F(face(X)); pen.area(g, f, 'rgba(90,190,140,.42)'); pen.line(g, [...f, f[0]], SURF, small ? 1.8 : 3); for (const s of Q) if (s.on) pin(g, ...P(X, s.y, s.z).slice(0, 2), small ? 2.6 : 4.8); };
      const wall = () => { for (const [a, b] of [[[S, S], [S, -S]], [[-S, -S], [S, -S]], [[S, S], [-S, S]], [[-S, -S], [-S, S]]]) pen.area(g, F([[0, ...a], [X, ...a], [X, ...b], [0, ...b]]), 'rgba(90,190,140,.07)'); tube.forEach(([y, z]) => pen.line(g, F([[0, y, z], [X, y, z]]), 'rgba(31,127,76,.75)', small ? 1.4 : 2.2)); };
      if (q < 0) { outer(); cap(); inner(); wall(); } else { inner(); wall(); cap(); outer(); }
    };
    half(-1);
    const s = F([[0, -W, -Z], [0, W, -Z], [0, W, Z], [0, -W, Z]]); pen.area(g, s, 'rgba(226,150,138,.78)'); pen.line(g, [...s, s[0]], '#b5503f', small ? 1.6 : 2.8);
    for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) { const p = P(0, i * 25, j * 32); plus(g, p[0], p[1], small ? 2.8 : 5.6, POS, small ? 1.4 : 2.5); }
    half(1);
    const a = P(0, -S, -S), k = P(r, -S, -S); pen.line(g, [a, k], DIST, small ? 2 : 3.4);
    return {k, dir: [(k[0] - a[0]) / r / U, (k[1] - a[1]) / r / U], a};
  };
  const VIEW = [ballView, wireView, sheetView];
  const place = (m, w, o = {}) => { const {A, small, h} = m, x1 = o.x1 || m.w - (small ? 4 : 20), W = x1 - A.x0, H = h - A.y0; return w === 0 ? {cx: A.x0 + W * .5, cy: A.y0 + H * .5, U: H / 92} : w === 1 ? {cx: A.x0 + W * .5, cy: A.y0 + H * .5, U: min(W / 178, H / 88)} : {cx: A.x0 + W * .5, cy: A.y0 + H * .5, U: min(W / 172, H / 134)}; };
  /* 줄마다 놓는 물체 */
  const thing = (g, m, w, x, y, H) => {
    const {small} = m;
    if (w === 0) { pen.box(g, x - H * .035, y, H * .07, H * .42, 2, '#9fb2c4'); oval(g, x, y + H * .43, H * .16, H * .045, '#7d8fa1'); bead(g, x, y, small ? 9 : 15); }
    if (w === 1) { const a = y - H * .46, b = y + H * .46; for (const v of [a, b]) pen.box(g, x - H * .09, v - H * .03, H * .18, H * .06, 2, '#7d8fa1'); pen.line(g, [[x, a], [x, b]], '#7e4a1f', small ? 5 : 9); pen.line(g, [[x, a], [x, b]], '#e09a5c', small ? 3 : 6); for (let i = 0; i < 5; i++) plus(g, x, mix(a, b, (i + .5) / 5), small ? 3 : 5.4, POS, small ? 1.5 : 2.5); }
    if (w === 2) { const a = H * .2, p = [[x - a, y - H * .4], [x + a, y - H * .5], [x + a, y + H * .4], [x - a, y + H * .5]]; pen.area(g, p, '#eab0a6'); pen.line(g, [...p, p[0]], '#b5503f', small ? 1.6 : 2.6); for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) plus(g, x + (i - .5) * a, mix(y - H * .36, y + H * .36, j / 3) - (i - .5) * H * .05, small ? 2.6 : 4.8, POS, small ? 1.4 : 2.3); }
  };
  const rows = m => { const {A, small, w, h} = m, x0 = A.x0 + (small ? 8 : 34), x1 = w - (small ? 8 : 34), y0 = A.y0 + (small ? 4 : 16), H = (h - y0 - (small ? 18 : 34)) / 3; return {x0, x1, H, y: i => y0 + H * (i + .5), ox: x0 + (small ? 34 : 86), k: (x1 - x0 - (small ? 140 : 250)) / 20}; };
  /* 10 cm 와 20 cm 의 전기장: 줄마다 10 cm 에서의 길이를 같게 */
  const trio = (g, w, h, m) => {
    const {small, fs, ui} = m, R = rows(m), full = small ? 48 : 128, on = ui.trio === 2;
    for (let i = 0; i < 3; i++) {
      const y = R.y(i); if (i) pen.line(g, [[R.x0, y - R.H / 2], [R.x1, y - R.H / 2]], 'rgba(120,105,165,.22)', 1.4);
      pen.text(g, small ? NAME[i] : ['대전된 구슬', '긴 전선', '넓은 판'][i], R.x0 + (small ? 0 : -8), y - R.H * .5 + (small ? 11 : 18), small ? 13 : 15, {al: 'left', c: '#3c4a56', w: 600});
      thing(g, m, i, R.ox, y + (small ? 4 : 4), R.H * (i ? .84 : .74));
      const xs = [10, 20].map(v => R.ox + v * R.k), Y = y + (small ? 5 : 6);
      pen.line(g, [[R.ox, Y], [xs[1], Y]], 'rgba(77,95,112,.3)', small ? 1.2 : 1.8, [4, 5]);
      [10, 20].forEach((r, j) => {
        const x = xs[j], k = j ? (on ? M.field(i, 20) / M.field(i, 10) : 1) : 1, t = on && !still && j ? mix(1, k, ease((m.t - .3 - i * .4) / 1.2)) : k;
        if (j && !on) { pen.dot(g, x, Y, small ? 11 : 19, '#fff'); g.beginPath(); g.arc(x, Y, small ? 11 : 19, 0, 7); g.setLineDash([4, 4]); g.strokeStyle = EF; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); g.setLineDash([]); pen.text(g, '?', x, Y + 1, small ? 15 : 24, {halo: 0, c: EF, w: 600}); return; }
        if (j) pen.line(g, [[x, Y], [x + full, Y]], 'rgba(118,131,143,.25)', small ? 5 : 9);
        pen.arrow(g, x, Y, x + full * t, Y, EF, small ? 4.4 : 8 * (t < .3 ? .8 : 1)); pen.dot(g, x, Y, small ? 3.4 : 5.6, '#fff'); pen.dot(g, x, Y, small ? 2.2 : 3.8, C.ink);
        const e = num(M.field(i, r)); pen.text(g, small ? e : `${e} N/C`, x + full * (j ? .5 : .45), Y - (small ? 13 : 20), small ? 13 : 16, {c: EF, w: 600});
        if (j) pen.chip(g, ['¼', '½', '그대로'][i], x + full + (small ? 4 : 12), Y, small ? 13 : 17, {al: 'left', c: i === 2 ? SURF : EF, W: w});
      });
    }
    for (const v of [10, 20]) pen.text(g, `${v} cm`, R.ox + v * R.k, h - (small ? 9 : 16), small ? 13 : 15, {c: DIST, w: 600});
    if (!small && on) pen.text(g, '10 cm에서의 화살표 길이를 맞춰 그렸어요', R.x1 + 8, R.y(0) - R.H * .5 + 16, 14, {al: 'right', c: C.soft});
  };
  /* 선 네 개가 차지하는 넓이 */
  const spread = (g, w, h, m) => {
    const {small, fs} = m, R = rows(m), a = R.H * .34, k = still ? 1 : ease((m.t - .5) / 2.2), sk = small ? .55 : .7, up = .45;
    for (let i = 0; i < 3; i++) {
      const y = R.y(i) + (small ? 2 : 2), gx = i < 2 ? 2 : 1, gy = i < 1 ? 2 : 1, x1 = R.ox + 9.5 * R.k, x2 = R.ox + 19 * R.k;
      if (i) pen.line(g, [[R.x0, R.y(i) - R.H / 2], [R.x1, R.y(i) - R.H / 2]], 'rgba(120,105,165,.22)', 1.4);
      thing(g, m, i, R.ox, y, R.H * (i ? .84 : .7));
      const P = (x, u, v) => [x + u * a * sk, y - v * a - u * a * up], sq = (x, W, H, f, c, wd) => { const p = [[-W / 2, -H / 2], [W / 2, -H / 2], [W / 2, H / 2], [-W / 2, H / 2]].map(([u, v]) => P(x, u, v)); if (f) pen.area(g, p, f); pen.line(g, [...p, p[0]], c, wd); };
      const q = k, X = mix(x1, x2, q), wx = mix(1, gx, q), wy = mix(1, gy, q), back = i === 2 ? 0 : 1;
      /* 물체에서 첫 칸, 첫 칸에서 둘째 칸으로 가는 선 */
      for (const u of [-.25, .25]) for (const v of [-.25, .25]) { const s = i === 2 ? P(R.ox, u, v) : i === 1 ? [R.ox, y - v * a] : [R.ox, y]; pen.line(g, [s, P(x1, u, v)], SOFTE, small ? 1.4 : 2.2); pen.line(g, [P(x1, u, v), P(X, u * wx, v * wy)], EF, small ? 1.6 : 2.6); }
      sq(x1, 1, 1, 'rgba(90,190,140,.34)', SURF, small ? 1.8 : 3); sq(X, wx, wy, 'rgba(90,190,140,.34)', SURF, small ? 1.8 : 3);
      if (q > .98) { if (gx > 1) pen.line(g, [P(x2, 0, -gy / 2), P(x2, 0, gy / 2)], SURF, small ? 1.4 : 2, [4, 3]); if (gy > 1) pen.line(g, [P(x2, -1, 0), P(x2, 1, 0)], SURF, small ? 1.4 : 2, [4, 3]); }
      for (const u of [-.25, .25]) for (const v of [-.25, .25]) { pin(g, ...P(x1, u, v), small ? 2.2 : 4.2); pin(g, ...P(X, u * wx, v * wy), small ? 2.2 : 4.2); }
      if (q > .98) { const tx = x2 + a * sk * (gx / 2) + (small ? 8 : 18); pen.chip(g, small ? ['4칸', '2칸', '1칸'][i] : ['가로세로로 퍼져 4칸', '둘레로만 퍼져 2칸', '퍼지지 않아 1칸'][i], tx, y - (small ? 0 : 0), small ? 13 : 16, {al: 'left', c: SURF, W: w}); }
    }
    for (const v of [[9.5, '10 cm'], [19, '20 cm']]) pen.text(g, v[1], R.ox + v[0] * R.k, h - (small ? 9 : 16), small ? 13 : 15, {c: DIST, w: 600});
  };
  /* 거리에 따른 전기장: 10 cm 에서의 세기를 1 로 */
  const LINEC = ['#c23a2b', '#a8641c', '#2360c4'];
  const chart = (g, w, h, m, r) => {
    const {A, small, fs} = m, x0 = A.x0 + (small ? 6 : 20), x1 = w - (small ? 6 : 24), y0 = A.y0 + (small ? 2 : 16), y1 = h - (small ? 6 : 22), l = small ? 34 : 58, rr = small ? 48 : 96, pb = small ? 36 : 60, pt = small ? 24 : 44, px = small ? 13 : 15;
    card(g, x0, y0, x1 - x0, y1 - y0);
    const X = v => x0 + l + (x1 - x0 - l - rr) * (v - 5) / 36, Y = e => y1 - pb - (y1 - y0 - pb - pt) * e;
    pen.text(g, small ? '전기장 (10 cm에서 1)' : '전기장 (10 cm에서의 세기를 1로)', x0 + (small ? 7 : 16), y0 + (small ? 12 : 22), px, {al: 'left', halo: 0, c: EF, w: 600}); pen.text(g, '떨어진 거리 (cm)', X(24), y1 - (small ? 9 : 14), px, {halo: 0, c: DIST, w: 600, al: 'center'});
    for (const [e, t] of [[1, '1'], [.5, '½'], [.25, '¼']]) { pen.line(g, [[X(5), Y(e)], [X(41), Y(e)]], '#ebe7f3', 1.4); pen.text(g, t, X(5) - (small ? 6 : 12), Y(e), px + 1, {al: 'right', halo: 0, c: C.soft}); }
    pen.line(g, [[X(5), y0 + pt - 6], [X(5), Y(0)], [X(41), Y(0)]], '#8b97a2', 1.8);
    for (const v of [10, 20, 30, 40]) { pen.line(g, [[X(v), Y(0)], [X(v), Y(0) + 5]], '#8b97a2', 1.6); pen.text(g, `${v}`, X(v), Y(0) + (small ? 12 : 18), px, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(20), Y(0)], [X(20), Y(1)]], 'rgba(77,95,112,.4)', 1.6, [4, 4]);
    [0, 1, 2].forEach(i => {
      const f = v => M.field(i, v) / M.field(i, 10), pts = (a, b) => Array.from({length: 80}, (_, k) => { const v = mix(a, b, k / 79); return [X(v), Y(f(v))]; });
      pen.line(g, pts(10, 40), LINEC[i] + '44', small ? 2 : 3); if (r > 10) pen.line(g, pts(10, r), LINEC[i], small ? 3 : 5);
      pen.dot(g, X(r), Y(f(r)), small ? 4.4 : 7.4, '#fff'); pen.dot(g, X(r), Y(f(r)), small ? 3.2 : 5.6, LINEC[i]);
      pen.text(g, NAME[i], X(40) + (small ? 9 : 16), Y(f(40)) + (i === 0 ? (small ? 4 : 2) : i === 1 ? -(small ? 5 : 2) : 0), small ? 13 : 17, {al: 'left', halo: 0, c: LINEC[i], w: 600});
    });
    if (r >= 20) [[1, 2, '그대로'], [.5, 1, '½'], [.25, 0, '¼']].forEach(([e, i, t]) => pen.chip(g, t, X(20) + (small ? 5 : 10), Y(e) - (small ? 12 : 20), small ? 13 : 17, {al: 'left', c: LINEC[i]}));
  };
  /* 원통의 옆면을 펼친 직사각형 */
  const unroll = (g, m, x, y, w, h, r, two) => {
    const {small} = m, k = min((w - (small ? 14 : 84)) / 1.32, h - (small ? 46 : 92)), W = 2 * PI * r / 100 * k, cx = x + w / 2 + (small ? 0 : 18), px = small ? 13 : 15; y += (h - k - (small ? 46 : 84)) / 2; h = k + (small ? 46 : 84); const y0 = y + (small ? 26 : 44);
    card(g, x, y, w, h); pen.text(g, small ? '펼친 옆면' : '옆면을 펼치면', cx, y + (small ? 13 : 22), px, {halo: 0, c: SURF, w: 600});
    pen.box(g, cx - W / 2, y0, W, k, 1, 'rgba(90,190,140,.3)'); g.strokeStyle = SURF; g.lineWidth = small ? 1.8 : 3; g.strokeRect(cx - W / 2, y0, W, k);
    const nr = two ? 8 : 4; for (let i = 0; i < nr; i++) for (let j = 0; j < 3; j++) pin(g, cx - W / 2 + W * (j + .3 + (i % 2) * .4) / 3, y0 + k * (i + .5) / nr, small ? 2.2 : 4.2);
    pen.text(g, `${num(2 * PI * r / 100, 2)} m`, cx, y0 + k + (small ? 11 : 20), small ? 13 : 16, {halo: 0, c: SURF, w: 600}); if (!small) pen.text(g, '1 m', cx - W / 2 - 10, y0 + k / 2, 15, {al: 'right', halo: 4, c: C.soft});
  };
  /* 마주 놓은 두 판 */
  const duo = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, on = ui.duo === 2, y0 = A.y0 + (small ? 14 : 34), y1 = h - (small ? 14 : 34), xa = A.x0 + W * .33, xb = A.x0 + W * .67, pw = small ? 10 : 18, L = small ? 34 : 66, t = on ? (still ? 1 : ease((m.t - 1.6) / 1.2)) : 0, wd = small ? 4 : 7.4;
    for (const [x, q] of [[xa, 1], [xb, -1]]) { const s = g.createLinearGradient(x - pw, 0, x + pw, 0); s.addColorStop(0, q > 0 ? '#d98476' : '#7faad8'); s.addColorStop(.5, q > 0 ? '#f0c0b6' : '#c3daf2'); s.addColorStop(1, q > 0 ? '#c66f60' : '#6a97c8'); pen.box(g, x - pw / 2, y0, pw, y1 - y0, 3, s); for (let i = 0; i < 8; i++) { const y = mix(y0, y1, (i + .5) / 8), r = small ? 3 : 5.4; pen.line(g, [[x - r, y], [x + r, y]], q > 0 ? POS : NEG, small ? 1.6 : 2.7); if (q > 0) pen.line(g, [[x, y - r], [x, y + r]], q > 0 ? POS : NEG, small ? 1.6 : 2.7); } pen.chip(g, q > 0 ? '+판' : '−판', x, y0 - (small ? 1 : 10), small ? 13 : fs, {c: q > 0 ? POS : NEG}); }
    const xs = [A.x0 + W * .165, A.x0 + W * .5, A.x0 + W * .835], y = [mix(y0, y1, .28), mix(y0, y1, .5), mix(y0, y1, .76)];
    if (!on) { xs.forEach((x, i) => pen.text(g, i === 1 ? '?' : '', x, (y0 + y1) / 2, small ? 34 : 62, {c: EF, w: 600})); return; }
    /* 위: +판의 몫(붉은), 가운데: −판의 몫(푸른), 아래: 합 */
    xs.forEach((x, i) => {
      const a = i === 0 ? -1 : 1, b = i === 2 ? -1 : 1, go = (d, yy, c, l) => pen.arrow(g, x - d * l / 2, yy, x + d * l / 2, yy, c, wd);
      go(a, y[0], POS, L); go(b, y[1], NEG, L);
      if (t > .02) { if (i === 1) { pen.arrow(g, x - L * t, y[2], x + L * t, y[2], EF, wd * 1.25); pen.chip(g, '226 N/C', x, y[2] + (small ? 18 : 32), small ? 13 : fs + 1, {c: EF}); } else pen.chip(g, '0', x, y[2], small ? 14 : fs + 3, {c: EF}); }
    });
    if (!small) { pen.text(g, '+판이 만든 전기장', xs[1], y[0] - 24, 15, {c: POS, w: 600}); pen.text(g, '−판이 만든 전기장', xs[1], y[1] - 24, 15, {c: NEG, w: 600}); }
  };
  /* 멀리서 본 1 m 판: 다가간 모습에서 100 m 밖으로 물러난다 */
  const zoom = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, cx = A.x0 + W * .42, cy = (A.y0 + h) / 2, on = ui.far === 2, k = on ? (still ? 1 : ease((m.t - .5) / 3)) : 0, H = (h - A.y0) * (small ? .62 : .6), S = H * (.045 ** k), L = (h - A.y0) * .9;
    for (let i = 0; i < 16; i++) { const a = (i + .5) * PI / 8, y = ((i % 8) + .5) / 8 - .5, d = i < 8 ? 1 : -1, x0 = cx + d * S * .02, Y0 = cy + y * S, bow = min(1, 1.6 * S / L), far = [cx + d * L * cos(y * PI * .92 * (1 - bow * .72)), cy + L * sin(y * PI * .92 * (1 - bow * .72)) * (1 - .4 * bow) + y * S * .4]; const q = [cx + d * (S * .3 + L * mix(.06, .45, bow)), Y0], p = Array.from({length: 30}, (_, j) => { const t = j / 29, u = 1 - t; return [u * u * x0 + 2 * u * t * q[0] + t * t * far[0], u * u * Y0 + 2 * u * t * q[1] + t * t * far[1]]; }); pen.line(g, p, EF, small ? 1.6 : 2.6); const e = p[29], f = p[27]; head(g, e[0], e[1], atan2(e[1] - f[1], e[0] - f[0]), small ? 4.6 : 8, EF); }
    pen.box(g, cx - max(2, S * .025), cy - S / 2, max(4, S * .05), S, 2, '#d97a6b'); for (let i = 0; i < 7 && S > 60; i++) plus(g, cx, cy + S * ((i + .5) / 7 - .5), small ? 3 : 5, '#fff', 2);
    if (S < 60) bead(g, cx, cy, max(small ? 5 : 8, S * .5));
    pen.chip(g, k < .5 ? '한 변 1 m인 판' : '100 m 밖에서 보면', cx, cy + (k < .5 ? S / 2 + (small ? 16 : 28) : small ? 30 : 52), small ? 13 : fs, {c: k < .5 ? POS : C.ink, W: w});
  };
  const three = {
    k: '세 모양', nick: '구슬, 전선, 판', s: {r: 10, w: 0}, b: {r: 10, w: 0}, act: 'r', cols: '1.1fr 1.15fr 1.15fr',
    n: {
      r: {i: 1, at: [0, 0], n: '떨어진 거리', u: 'cm', min: 10, max: 40, step: 2, x0: 6, c: DIST},
      w: {i: 1, at: [0, 1], n: '전하가 놓인 모양', opts: NAME, c: POS},
      A: {at: [1, .5], n: '선이 뚫는 넓이', u: 'm²', d: 3, fmt: N3, c: SURF, f: AR, e: s => [`4π × ${tint(DIST, num(s.r / 100, 2) + '²')}`, `2π × ${tint(DIST, num(s.r / 100, 2))} × 1 m`, '두 바닥 2 × 0.5 m²'][s.w], tag: (s, b) => (s.w === b.w && s.r !== b.r ? (s.w === 2 ? '그대로' : `${trim(AR(s) / AR(b), 2)}배`) : '')},
      E: {at: [2, .5], n: '전기장', u: 'N/C', c: EF, f: EE, e: s => `선속 ${tint(FLXT, '113')} ÷ ${tint(SURF, N3(AR(s)) + ' m²')}`, tag: (s, b) => (s.w === b.w && s.r !== b.r ? (s.w === 2 ? '그대로' : `${trim(EE(s) / EE(b), 2)}배`) : '')},
    },
    l: [['r', 'A', '구슬은 제곱으로 넓어져요'], ['w', 'A', '퍼지는 꼴이 달라요'], ['A', 'E', '같은 선속을 나눠요']],
    steps: [
      {
        k: '예상', h: '2배 멀어져도 전기장이<br>약해지지 않는 것은?', p: '구슬, 긴 전선, 넓은 판이 +로 대전되어 있어요. 10 cm에서 전기장을 재고 20 cm로 물러나 다시 재요.',
        s: {r: 10, w: 0}, show: [], lit: [], fix: 1, ui: {trio: 1}, ask: ['구슬', '긴 전선', '넓은 판'],
        a: {h: '구슬은 ¼, 전선은 ½,<br>넓은 판은 그대로예요', show: [], ui: {trio: 2}, p: ['구슬이 오히려 가장 빨리 약해져요. 넓은 판은 20 cm에서도 113 N/C 그대로예요.', '전선도 절반으로 약해져요. 넓은 판만 20 cm에서도 113 N/C 그대로예요.', '맞아요. 넓은 판은 20 cm에서도 113 N/C 그대로예요. 왜 모양마다 다를까요?']},
        go: '왜 다를까요?',
      },
      {
        k: '구슬', h: '구슬의 선은<br>구 전체로 퍼져요', p: '어느 쪽으로 돌려도 똑같으니 선도 고르게 퍼져요. 구슬 1 nC에서 나온 선속 113을 구의 넓이 4πr²으로 나누면 전기장이에요. 2배 멀면 넓이가 4배예요.',
        s: {r: 20, w: 0}, b: {r: 10, w: 0}, show: ['A', 'E'], lit: ['r', 'A', 'E'], fix: 1, ui: {see: 1},
      },
      {
        k: '전선', h: '긴 전선의 선은<br>둘레로만 퍼져요', p: '전선을 따라 옮겨 가도 똑같으니 선은 옆으로만 나가요. 원통의 양 끝은 뚫지 않아요. 옆면을 펼치면 2πr × 1 m라서 2배 멀면 넓이도 2배예요.',
        s: {r: 20, w: 1}, b: {r: 10, w: 1}, show: ['A', 'E'], lit: ['r', 'A', 'E'], fix: 1, ui: {see: 1, roll: 1},
      },
      {
        k: '넓은 판', h: '넓은 판의 선은<br>퍼지지 않고 곧게 나가요', p: '판을 따라 옮겨 가도 똑같으니 선은 앞뒤로 곧게만 나가요. 상자를 아무리 길게 늘여도 선이 뚫는 곳은 두 바닥뿐이에요. 그래서 전기장이 그대로예요.',
        s: {r: 20, w: 2}, b: {r: 10, w: 2}, show: ['A', 'E'], lit: ['r', 'A', 'E'], fix: 1, ui: {see: 1, pull: 1},
      },
      {
        k: '간격', h: '선 네 개의 간격이<br>모양마다 다르게 벌어져요', p: '10 cm에서 한 칸을 지나던 선 네 개를 20 cm에서 다시 봐요. 구슬은 가로세로로 벌어지고, 전선은 한쪽으로만 벌어지고, 판은 벌어지지 않아요.',
        s: {r: 20, w: 0}, b: {r: 10, w: 0}, show: ['A', 'E'], lit: [], fix: 1, ui: {gap: 1},
      },
      {
        k: '합치기', h: '전기장은 113을<br>뚫는 넓이로 나눈 값이에요', p: '구슬은 1/r², 전선은 1/r, 판은 거리와 상관없어요. 대칭을 찾아 알맞은 면으로 둘러싸면 적분하지 않고도 전기장이 나와요.',
        s: {r: 20, w: 1}, b: {r: 10, w: 1}, fix: 1, ui: {chart: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${['구슬에서', '전선에서', '판에서'][s.w]} ${num(s.r)} cm,<br>전기장은 ${num(EE(s))} N/C예요`, p: '모양을 고르고 초록 면을 끌어 보세요. <b>E = kq/r²</b>, <b>E = 2kλ/r</b>, <b>E = σ/2ε₀</b>. λ는 1 m에, σ는 1 m²에 든 전하예요.',
        s: {r: 16, w: 1}, b: {r: 10, w: 1}, ui: {see: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1 m마다 2 nC으로 대전된 전선,<br>20 cm 떨어진 곳의 전기장은?', p: '1 m짜리 원통으로 둘러싸요. 속의 전하가 2 nC이라 선속은 226 N·m²/C이고, 옆면의 넓이는 2π\u00a0×\u00a00.2\u00a0×\u00a01 = 1.26 m²예요.',
            s: {r: 20, w: 1}, b: {r: 20, w: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {see: 1, roll: 2}, ask: ['90 N/C', '180 N/C', '450 N/C'], ok: 1,
            yes: '맞았어요. 180 N/C예요', yp: '226 ÷ 1.26 = 180 N/C예요. 2kλ/r에 넣어도 2 × 9×10⁹ × 2×10⁻⁹ ÷ 0.2 = 180으로 같아요.',
            why: ['1 m에 1 nC일 때의 값이에요. 지금은 전하가 2배예요.', '', '구슬처럼 kq/r²으로 구한 값이에요. 전선의 선은 구가 아니라 원통의 옆면으로 퍼져요.'],
          },
          {
            h: '전선의 전기장이 판과 똑같이<br>113이 되는 자리는?', p: '전선에는 1 m마다 1 nC이 있어요. 판의 전기장은 어디서나 113 N/C예요. 초록 원통을 끌어 거리를 정하고 확인을 눌러 보세요.',
            s: {r: 30, w: 1}, b: {r: 30, w: 1}, show: ['A'], lit: ['r', 'A'], fix: ['w'], ui: {see: 1, k: 1}, btn: '확인', after: {roll: 1}, ok: ({s}) => s.w === 1 && s.r === 16,
            yes: '맞았어요. 16 cm예요', yp: '선속이 113이니 뚫는 넓이가 1 m²이면 돼요. 2π\u00a0×\u00a00.16\u00a0×\u00a01 = 1.0 m²예요. 이보다 멀면 판이 더 세고, 가까우면 전선이 더 세요.',
            no: ({s}) => `${num(s.r)} cm에서는 ${num(M.field(1, s.r))} N/C예요. 뚫는 넓이가 ${s.r > 16 ? '너무 넓어요.' : '아직 좁아요.'}`,
          },
          {
            h: '+판과 −판을 마주 놓으면<br>사이의 전기장은 얼마일까요?', p: '판 하나가 만드는 전기장은 앞뒤 어디서나 113 N/C예요. 두 판의 전하는 크기가 같고 부호가 반대예요.',
            s: {r: 10, w: 2}, b: {r: 10, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {duo: 1}, after: {duo: 2}, then: m => { m.t = 0; }, ask: ['0이다', '113 N/C', '226 N/C'], ok: 2,
            yes: '맞았어요. 2배인 226 N/C예요', yp: '+판은 밀어내고 −판은 끌어당겨서 사이에서는 방향이 같아요. 바깥에서는 반대라 지워져서 0이에요. 축전기가 전기장을 속에 가두는 까닭이에요.',
            why: ['부호가 반대라 지워질 것 같지요. +판은 밀고 −판은 당기면 사이에서 방향이 어떨까요?', '판 하나일 때의 값이에요. 두 판의 전기장을 더해야 해요.', ''],
          },
          {
            h: '한 변이 1 m인 판에서<br>100 m 떨어지면 전기장은?', p: '넓은 판의 전기장은 거리와 상관없다고 했어요. 정말 100 m 밖에서도 그대로일까요?',
            s: {r: 10, w: 2}, b: {r: 10, w: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {far: 1}, after: {far: 2}, then: m => { m.t = 0; }, ask: ['그대로다', '구슬처럼 약해진다', '더 세진다'], ok: 1,
            yes: '맞았어요. 구슬처럼 약해져요', yp: '아주 멀리서 보면 판도 점과 다름없어서 거리의 제곱에 반비례해요. 거리와 상관없다는 말은 판의 크기에 견주어 아주 가까울 때만 맞아요.',
            why: ['100 m 밖에서는 1 m 판이 어떻게 보일까요? 그래도 끝없이 넓은 판일까요?', '', '멀어지는데 세질 까닭은 없어요. 멀리서 본 판의 모습을 떠올려 보세요.'],
          },
        ],
      },
    ],
    knobs(m) { const K = m.mem.K; return m.ui.k && K ? [{id: 'r', x: K.k[0], y: K.k[1], r: 42}] : []; },
    pull(m, id, x, y) { const {K, G} = m.mem, [a, b] = K.dir, n = hypot(a, b), o = [K.k[0] - a * m.s.r * G.U, K.k[1] - b * m.s.r * G.U], v = ((x - o[0]) * a + (y - o[1]) * b) / n / n / G.U; m.set({r: clamp(round(v / 2) * 2, 10, 40)}, 'r'); },
    enter(m) { m.mem = {R: m.s.r}; },
    tick(m) { const {ui, s, mem} = m, u = m.t; mem.R = s.r; if (still) return; if (ui.pull && !m.task) mem.R = u % 8 < 1.2 ? 10 : u % 8 < 3 ? mix(10, 40, ease((u % 8 - 1.2) / 1.8)) : u % 8 < 4.6 ? 40 : u % 8 < 6 ? mix(40, 20, ease((u % 8 - 4.6) / 1.4)) : 20; else if (ui.see && !ui.k && !m.task && !ui.pull) mem.R = u < 1.4 ? 10 : mix(10, s.r, ease((u - 1.4) / 1.8)); if (ui.pull && !m.task) s.r = clamp(round(mem.R), 10, 40); },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A, mem} = m;
      lab(g, w, h);
      if (ui.trio) { trio(g, w, h, m); return veil(g, m, h); }
      if (ui.gap) { spread(g, w, h, m); return veil(g, m, h); }
      if (ui.duo) { duo(g, w, h, m); return veil(g, m, h); }
      if (ui.far) { zoom(g, w, h, m); return veil(g, m, h); }
      if (ui.chart) { chart(g, w, h, m, still ? 40 : clamp(10 + (m.t - .8) * 9, 10, 40)); return veil(g, m, h); }
      const rw = ui.roll ? (small ? 124 : 236) : 0, x1 = w - (small ? 4 : 20) - (rw ? rw + (small ? 4 : 10) : 0), G = mem.G = place(m, s.w, {x1}), r = mem.R ?? s.r;
      const K = mem.K = VIEW[s.w](g, m, G.cx, G.cy, G.U, r, {old: ui.see && !m.task && m.b.r !== s.r ? m.b.r : 0, L: s.w === 1 ? 40 : 46, dense: ui.roll === 2});
      const [kx, ky] = K.k, side = s.w === 0 ? 'left' : 'left'; pen.chip(g, `${num(r)} cm`, kx + (small ? 10 : 18), min(h - (small ? 12 : 18), ky - (s.w === 2 ? -(small ? 10 : 16) : small ? 10 : 16)), small ? 13 : fs, {al: side, c: DIST, W: rw ? x1 + 6 : w});
      if (s.w === 1 && !ui.k) { const e = K.end, bx = max(...e.map(p => p[0])), by = max(...e.map(p => p[1])); pen.chip(g, small ? '끝은 0개' : '끝으로는 선이 나가지 않아요', small ? bx - 26 : bx + 40, by + (small ? 15 : 28), small ? 13 : 15, {al: small ? 'center' : 'right', c: SURF, W: rw ? x1 + 6 : w}); }
      if (s.w === 2 && !ui.k) pen.chip(g, small ? '여섯 개씩' : '두 바닥으로 여섯 개씩', A.x0 + (small ? 6 : 14), small ? h - 14 : A.y0 + 26, small ? 13 : 15, {al: 'left', c: FLXT, W: w});
      if (s.w === 0 && !ui.k) pen.chip(g, '선 12개', G.cx - 34 * G.U - (small ? 8 : 10), A.y0 + (small ? 14 : 26), small ? 13 : fs, {c: FLXT, W: w});
      if (rw) { const H = min(h - A.y0 - (small ? 10 : 40), small ? 190 : 330); unroll(g, m, w - rw - (small ? 4 : 22), (A.y0 + h - H) / 2, rw, H, r, ui.roll === 2); }
      if (ui.k) { pen.knob(g, kx, ky, SURF, atan2(K.dir[1], K.dir[0]), m.hot === 'r' || m.hold === 'r', small ? 11 : 14); pen.chip(g, `${NAME[s.w]} · ${QTY[s.w]}`, A.x0 + (small ? 6 : 26), h - (small ? 14 : 28), small ? 13 : 15, {al: 'left', c: POS, W: w}); }
      veil(g, m, h);
    },
  };

  /* ══ 2. 공 속 ══ */
  const QI = s => M.within(s.w, s.r), EB = s => M.ball(s.w, s.r), RB = M.R, cm = v => trim(v, 1);
  const geo = m => { const {A, small, w, h} = m, W = w - A.x0 - (small ? 8 : 34), U = min(W / 46.5, (h - A.y0 - (small ? 4 : 14)) / (small ? 24.5 : 25)), cx = A.x0 + (small ? 4 : 10) + 13.2 * U, cy = (A.y0 + h) / 2 + (small ? 1 : 4); return {U, cx, cy, X: r => cx + r * U, K: (small ? 8.6 : 8.8) * U / 900, x1: cx + 31 * U}; };
  /* 전하가 박힌 플라스틱 공(단면) 또는 껍질 */
  const orb = (g, m, G, w, o = {}) => {
    const {small} = m, {cx, cy, U} = G, R = RB * U * (o.k ?? 1);
    if (w) {
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 2 * PI); g.moveTo(cx + R - (small ? 5 : 9), cy); g.arc(cx, cy, R - (small ? 5 : 9), 0, 2 * PI, true); g.fillStyle = '#c3ccd6'; g.fill(); g.restore();
      for (const [q, c] of [[R, '#7f8c9a'], [R - (small ? 5 : 9), '#9aa7b4']]) { g.beginPath(); g.arc(cx, cy, q, 0, 7); g.strokeStyle = c; g.lineWidth = small ? 1.2 : 2; g.stroke(); }
      for (let i = 0; i < 32; i++) { const a = i * PI / 16; plus(g, cx + cos(a) * (R - (small ? 2.4 : 4.4)), cy + sin(a) * (R - (small ? 2.4 : 4.4)), small ? 2.4 : 4.6, POS, small ? 1.3 : 2.3); }
      return;
    }
    const s = g.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R); s.addColorStop(0, '#fbe6e0'); s.addColorStop(1, '#f1c1b6'); pen.dot(g, cx, cy, R, s); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#c4604f'; g.lineWidth = small ? 1.8 : 3; g.stroke();
    if (o.dots !== 0 && R > 20) for (let i = 0; i < 61; i++) { const a = i * 2.399963, q = R * .94 * sqrt((i + .5) / 61), d = o.lit != null && q / U < o.lit; plus(g, cx + q * cos(a), cy + q * sin(a), small ? 2.2 : 4.2, o.lit == null || d ? POS : 'rgba(194,58,43,.28)', small ? 1.3 : 2.2); }
  };
  /* 전기력선: 찬 공은 선이 속의 곳곳에서 하나씩 시작해서 반지름 r 안에서 나온 선이 r³ 에 비례한다 */
  const beams = (g, m, G, w, o = {}) => { const {small} = m, {cx, cy, U} = G, L = o.L || 26; for (let i = 0; i < 16; i++) { const a = (i + .5) * PI / 8, k = (i * 7) % 16, r0 = o.r0 != null ? o.r0 : w ? RB : RB * ((k + .5) / 16) ** (1 / 3), p = [cx + r0 * U * cos(a), cy + r0 * U * sin(a)], e = min(L, 21), q = [cx + e * U * cos(a), cy + e * U * sin(a)]; pen.line(g, [p, q], SOFTE, small ? 1.4 : 2.3); const d = mix(r0, e, .62); head(g, cx + d * U * cos(a), cy + d * U * sin(a), a, small ? 4 : 7, 'rgba(160,58,148,.6)'); } };
  const shellAt = (g, m, G, r, o = {}) => { const {small} = m, {cx, cy, U} = G; if (r < .3) return; pen.dot(g, cx, cy, r * U, o.fill || 'rgba(90,190,140,.2)'); g.beginPath(); g.arc(cx, cy, r * U, 0, 7); g.strokeStyle = SURF; g.lineWidth = small ? 2 : 3.4; if (o.dash) g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); };
  const axis = (g, m, G, o = {}) => {
    const {small} = m, {cx, cy, U} = G, y = cy; pen.line(g, [[cx, y], [G.x1, y]], 'rgba(255,255,255,.9)', small ? 4 : 6); pen.line(g, [[cx, y], [G.x1, y]], '#53626f', small ? 1.6 : 2.4);
    for (const v of [0, 5, 10, 15, 20, 25, 30]) { const X = G.X(v); pen.line(g, [[X, y - 3], [X, y + (v % 10 ? 4 : 6)]], '#53626f', small ? 1.4 : 2); if (v % 10 === 0 && v) pen.text(g, small ? `${v}` : `${v} cm`, X + (v === 10 ? (small ? 10 : 22) : 0), y + (small ? 14 : 20), small ? 13 : 15, {c: DIST, w: 600}); }
  };
  const curve = (g, m, G, w, to, c = EF, wd) => { const {small} = m, pts = []; for (let r = 0; r <= to + 1e-9; r += .25) { if (w && abs(r - RB) < .01) pts.push([G.X(r), G.cy]); pts.push([G.X(r), G.cy - M.ball(w, r) * G.K]); } if (pts.length > 1) { pen.line(g, pts, 'rgba(255,255,255,.85)', (wd || (small ? 3 : 5)) + 3); pen.line(g, pts, c, wd || (small ? 3 : 5)); } };
  const probe = (g, m, G, w, r, o = {}) => {
    const {small, fs} = m, x = G.X(r), E = M.ball(w, r), y = G.cy - E * G.K;
    if (E > 4) { if (o.bar !== 0) pen.line(g, [[x, G.cy], [x, y]], EF, small ? 1.4 : 2.2, [4, 3]); }
    pen.dot(g, x, y, small ? 5 : 8, '#fff'); pen.dot(g, x, y, small ? 3.8 : 6, EF); pen.dot(g, x, G.cy, small ? 4.6 : 7, '#fff'); pen.dot(g, x, G.cy, small ? 3 : 4.6, C.ink);
    if (o.t !== 0) pen.chip(g, `${num(E)} N/C`, x + (small ? 8 : 14) * (r < RB ? -1 : 1), y - (small ? 9 : 14), small ? 13 : fs, {al: r < RB ? 'right' : 'left', c: EF, W: m.w});
  };
  /* 껍질 속의 한 점에서 양쪽으로 뻗은 가는 뿔 */
  const cones = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, U = min((h - A.y0 - (small ? 8 : 22)) / 21.5, W / 34), cx = A.x0 + W * (small ? .47 : .49), cy = (A.y0 + h) / 2 + (small ? 0 : 4), R = RB * U, px = 5, u0 = m.t % 13, a = still || u0 < 5 ? 0 : .85 * sin((u0 - 5) * PI / 4), T = .15, P = [cx + px * U, cy];
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 2 * PI); g.moveTo(cx + R - (small ? 5 : 9), cy); g.arc(cx, cy, R - (small ? 5 : 9), 0, 2 * PI, true); g.fillStyle = '#cfd7df'; g.fill(); g.restore();
    for (let i = 0; i < 40; i++) { const b = i * PI / 20; plus(g, cx + cos(b) * (R - (small ? 2.4 : 4.4)), cy + sin(b) * (R - (small ? 2.4 : 4.4)), small ? 2.4 : 4.4, 'rgba(194,58,43,.4)', small ? 1.2 : 2); }
    const hit = b => { const c = cos(b), s = sin(b), q = px * c, d = -q + sqrt(RB * RB - px * px + q * q); return [P[0] + d * U * c, P[1] + d * U * s, d]; }, arc = (b, c, wd) => { const p = Array.from({length: 15}, (_, i) => hit(b - T + 2 * T * i / 14)); pen.area(g, [P, ...p], c + '2b'); pen.line(g, p, c, wd); return hit(b); };
    const n = arc(a, '#d9640c', small ? 7 : 12), f = arc(a + PI, '#2360c4', small ? 7 : 12), L = small ? 34 : 62, wd = small ? 4.4 : 8;
    /* 가까운 조각은 밀어서 왼쪽으로, 먼 조각은 밀어서 오른쪽으로 */
    pen.arrow(g, P[0], P[1], P[0] - L * cos(a), P[1] - L * sin(a), '#d9640c', wd); pen.arrow(g, P[0], P[1], P[0] + L * cos(a), P[1] + L * sin(a), '#2360c4', wd);
    pen.dot(g, ...P, small ? 5 : 8, '#fff'); pen.dot(g, ...P, small ? 3.6 : 5.6, C.ink); pen.text(g, 'P', P[0], P[1] - (small ? 17 : 26), small ? 14 : 18, {w: 600});
    if (small) { pen.chip(g, '가까운 조각', n[0] + 10, n[1] - 13, 13, {al: 'left', c: '#b34f05', W: w}); pen.chip(g, '먼 조각', f[0] - 10, f[1] - 13, 13, {al: 'right', c: '#2360c4', W: w}); pen.text(g, `${trim(f[2] / n[2], 1)}배 멀고 ${trim((f[2] / n[2]) ** 2, 0)}배 넓어요`, cx, cy + R * .62, 13, {c: '#2360c4', w: 600}); }
    else { pen.chip(g, '가까운 조각', n[0] + 20, n[1] - 14, fs, {al: 'left', c: '#b34f05', W: w}); pen.chip(g, `${trim(f[2] / n[2], 1)}배 먼 조각`, f[0] - 20, f[1] - 14, fs, {al: 'right', c: '#2360c4', W: w}); pen.text(g, `전하 ${num((f[2] / n[2]) ** 2)}배`, f[0] - 28, f[1] + 16, 16, {al: 'right', c: '#2360c4', w: 600}); pen.text(g, '같은 크기로 반대쪽', P[0], P[1] + 40, 16, {c: C.ink, w: 600}); }
  };
  /* 전하 64개를 입체로: 반지름 절반 안에는 8개 */
  const eighth = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, U = min((h - A.y0 - (small ? 10 : 30)) / 21, W / 42), cx = A.x0 + W * (small ? .33 : .34), cy = (A.y0 + h) / 2 + (small ? 0 : 4), P = cam(cx, cy, U, still ? .4 : m.t * .22, .3), R = RB * U, D = M.DOTS.map(d => ({d, p: P(...d), on: hypot(...d) < 5})).sort((a, b) => b.p[2] - a.p[2]);
    const s = g.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R); s.addColorStop(0, 'rgba(255,240,236,.9)'); s.addColorStop(1, 'rgba(241,193,182,.75)'); pen.dot(g, cx, cy, R, s); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.strokeStyle = '#c4604f'; g.lineWidth = small ? 1.8 : 3; g.stroke();
    pen.dot(g, cx, cy, R / 2, 'rgba(90,190,140,.25)'); g.beginPath(); g.arc(cx, cy, R / 2, 0, 7); g.strokeStyle = SURF; g.lineWidth = small ? 2 : 3.4; g.stroke();
    for (const {p, on} of D) { const r = (small ? 4 : 7.4) * (1 - p[2] * .018); pen.dot(g, p[0], p[1], r, on ? '#d64a38' : 'rgba(214,74,56,.3)'); if (on) plus(g, p[0], p[1], r * .5, '#fff', max(1.3, r * .26)); }
    pen.line(g, [[cx, cy], [cx + R / 2, cy]], C.ink, small ? 1.6 : 2.6); pen.chip(g, '5 cm', cx + R / 2 + (small ? 4 : 8), cy, small ? 13 : 15, {al: 'left', c: SURF, W: w});
    /* 오른쪽: 정육면체 여덟 개 가운데 하나 */
    const x = A.x0 + W * (small ? .79 : .8), q = small ? 24 : 46, y = cy + (small ? 6 : 6), box = (i, j, k, on) => { const X = x + (i - 1) * q + (j - 1) * q * .45, Y = y - (k - 1) * q - (j - 1) * q * .3, f = (p, c) => { pen.area(g, p, c); pen.line(g, [...p, p[0]], on ? '#8f2b1f' : '#c4988f', small ? 1 : 1.7); }, a = q * .45, b = -q * .3; f([[X, Y], [X + q, Y], [X + q, Y - q], [X, Y - q]], on ? '#dd5a48' : '#fbe9e5'); f([[X, Y - q], [X + a, Y - q + b], [X + q + a, Y - q + b], [X + q, Y - q]], on ? '#ec8b7c' : '#fff6f4'); f([[X + q, Y], [X + q + a, Y + b], [X + q + a, Y - q + b], [X + q, Y - q]], on ? '#b83c2c' : '#f0d3cc'); };
    for (let j = 1; j >= 0; j--) for (let k = 0; k < 2; k++) for (let i = 0; i < 2; i++) box(i, j, k, i === 0 && j === 0 && k === 0);
    pen.text(g, small ? '½×½×½ = ⅛' : '½ × ½ × ½ = ⅛', x + q * .2, y + q + (small ? 15 : 26), small ? 14 : 18, {w: 600, c: POS});
    pen.chip(g, '64개 가운데 8개', cx, cy + R - (small ? 4 : 8), small ? 13 : fs, {c: POS, W: w});
  };
  const inner = {
    k: '공 속', nick: '대전된 공의 속', s: {r: 5, w: 0}, b: {r: 10, w: 0}, act: 'r', cols: '1.1fr 1fr 1.2fr',
    n: {
      r: {i: 1, at: [0, 0], n: '가운데에서 잰 거리', u: 'cm', d: 1, fmt: v => cm(v), min: 0, max: 30, step: .5, x0: 0, c: DIST},
      w: {i: 1, at: [0, 1], n: '공의 종류', opts: ['찬 공', '빈 껍질'], c: POS},
      A: {at: [1, 0], n: '둘러싼 구의 넓이', u: 'm²', d: 3, c: SURF, f: s => M.area[0](s.r), e: s => `4π × ${tint(DIST, trim(s.r / 100, 3) + '²')}`},
      q: {at: [1, 1], n: '안쪽에 든 전하', u: 'nC', d: 3, fmt: v => trim(v, 3), c: POS, f: QI, e: s => (s.r >= RB ? '전부 들어 있어요' : s.w ? '속은 비어 있어요' : `(${cm(s.r)} ÷ 10)³`), tag: (s, b) => { const k = QI(s) / QI(b); return !k || abs(k - 1) < .005 && s.r === b.r && s.w === b.w ? '' : abs(k - 1) < .005 ? '그대로' : `${trim(k, k < .1 ? 3 : 3)}배`; }},
      E: {at: [2, .5], n: '전기장', u: 'N/C', c: EF, f: EB, e: s => (QI(s) < 1e-6 ? '안쪽에 전하가 없어요' : `${tint(POS, trim(QI(s), 3) + '×10⁻⁹')} ÷ (ε₀ × ${tint(SURF, num(M.area[0](s.r), 3))})`)},
    },
    l: [['r', 'A', '커질수록 넓어져요'], ['r', 'q'], ['w', 'q', '전하가 있는 자리'], ['A', 'E', '넓을수록 약하고'], ['q', 'E', '많을수록 세요']],
    steps: [
      {
        k: '예상', h: '대전된 공 속으로 들어가면<br>전기장은 어떻게 될까요?', p: '속까지 고르게 대전된 플라스틱 공이에요. 반지름 10 cm, 전하는 모두 +1 nC이고 표면의 전기장은 900 N/C예요. 5 cm까지 파고들어 재면 얼마일까요?',
        s: {r: 5, w: 0}, show: [], lit: [], fix: 1, ui: {two: 1}, ask: ['4배로 세진다', '절반이 된다', '0이 된다'],
        a: {h: '표면의 절반인<br>450 N/C예요', show: ['E'], ui: {two: 2}, p: ['구슬이라면 4배가 맞아요. 하지만 공 속으로 들어가면 바깥쪽 전하가 도와주지 않아요.', '맞아요. 가까워졌는데 오히려 약해졌어요. 바깥쪽 전하가 도와주지 않기 때문이에요.', '한가운데까지 가면 0이 돼요. 5 cm에서는 안쪽에 든 전하가 아직 밀어내요.']},
        go: '왜 약해질까요?',
      },
      {
        k: '바깥', h: '밖에서는 전하가 가운데에<br>모인 것과 똑같아요', p: '공을 점으로 오그라뜨려도 초록 구를 뚫는 선은 그대로예요. 안에 든 전하가 같으니까요. 그래서 20 cm에서는 표면의 ¼인 225 N/C예요.',
        s: {r: 20, w: 0}, show: ['A', 'q', 'E'], lit: ['r', 'A', 'q', 'E'], fix: 1, ui: {shrink: 1},
      },
      {
        k: '껍질', h: '나를 둘러싼 껍질은<br>아무 힘도 주지 못해요', p: '껍질 속의 P에서 가는 뿔을 양쪽으로 뻗었어요. 3배 먼 조각은 9배 넓어서 전하도 9배예요. 거리 제곱으로 약해지면 딱 같아져서 서로 지워요.',
        s: {r: 5, w: 1}, b: {r: 10, w: 1}, act: 'w', show: ['q', 'E'], lit: ['w', 'q', 'E'], fix: 1, ui: {cones: 1},
      },
      {
        k: '안쪽', h: '반지름이 절반인 속에는<br>전하가 ⅛만 들어 있어요', p: '둘러싼 껍질은 지워지니 나보다 안쪽의 전하만 세면 돼요. 부피는 ½을 세 번 곱하니까 전하는 1 nC의 ⅛인 0.125 nC이에요.',
        s: {r: 5, w: 0}, show: ['q'], lit: ['r', 'q'], fix: 1, ui: {eighth: 1},
      },
      {
        k: '합치기', h: '전하 ⅛ ÷ 넓이 ¼,<br>그래서 전기장은 ½이에요', p: '속에서는 가운데에서 멀어질수록 곧게 세지고, 밖에서는 거리의 제곱으로 약해져요. 그래서 <b>표면에서 가장 세요</b>.',
        s: {r: 5, w: 0}, fix: 1, ui: {walk: 1},
      },
      {
        k: '금속 공', h: '금속 공은 전하가 겉에만 있어서<br>속의 전기장이 0이에요', p: '금속 속의 전하는 서로 밀어내서 모두 겉으로 나가요. 그래서 속까지 찬 금속 공도 빈 껍질과 같아요. 표면을 지나는 순간 0에서 900으로 뛰어요.',
        s: {r: 5, w: 1}, b: {r: 5, w: 0}, act: 'w', lit: ['w', 'q', 'E'], fix: 1, ui: {walk: 1, both: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (EB(s) < .5 ? `${cm(s.r)} cm에서는<br>전기장이 0이에요` : `${s.r < RB ? '속' : s.r > RB ? '밖' : '표면'} ${cm(s.r)} cm에서<br>전기장은 ${num(EB(s))} N/C예요`), p: '검은 점을 끌어 공 속과 밖을 오가 보세요. 속에서는 <b>E = kQr/R³</b>, 밖에서는 <b>E = kQ/r²</b>이에요.',
        s: {r: 7, w: 0}, b: {r: 10, w: 0}, ui: {full: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '속까지 찬 공의 가운데에서<br>4 cm인 곳의 전기장은?', p: '반지름은 10 cm, 표면의 전기장은 900 N/C예요. 전하는 고르게 퍼져 있어요.',
            s: {r: 4, w: 0}, b: {r: 4, w: 0}, show: [], lit: ['E'], fix: 1, ui: {spot: 1}, after: {full: 1}, ask: ['144 N/C', '360 N/C', '5625 N/C'], ok: 1,
            yes: '맞았어요. 360 N/C예요', yp: '속에서는 거리에 비례하니 900 × 4/10 = 360이에요. 안쪽 전하 0.064 nC으로 구해도 9 × 0.064 ÷ 0.04² = 360이에요.',
            why: ['0.4를 두 번 곱한 값이에요. 전하는 0.4³배, 넓이는 0.4²배로 나눠 보세요.', '', '1 nC이 모두 가운데에 있다고 본 값이에요. 4 cm 안쪽에는 전하가 얼마나 들었을까요?'],
          },
          {
            h: '밖 20 cm와 전기장이 똑같은<br>공 속의 자리를 찾으세요', p: '20 cm 떨어진 곳의 전기장은 225 N/C예요. 검은 점을 공 속으로 끌어 놓고 확인을 눌러 보세요.',
            s: {r: 8, w: 0}, b: {r: 20, w: 0}, show: [], lit: ['r'], fix: ['w'], ui: {spot: 1, k: 1, mate: 1}, btn: '확인', after: {full: 1, k: 0}, ok: ({s}) => s.w === 0 && s.r === 2.5,
            yes: '맞았어요. 2.5 cm예요', yp: '225는 표면 900의 ¼이에요. 속에서는 거리에 비례하니 10 cm의 ¼인 2.5 cm예요. 밖에서는 2배 멀어져야 ¼이 돼요.',
            no: ({s}) => (s.r >= 10 ? '공 밖이에요. 공 속에서 찾아보세요.' : `${cm(s.r)} cm에서는 ${num(EB(s))} N/C예요. ${s.r > 2.5 ? '더 안쪽으로 가 보세요.' : '조금 밖으로 나와 보세요.'}`),
          },
          {
            h: '밖에서만 전기장을 재어<br>찬 공과 빈 껍질을 가려낼까요?', p: '크기도 같고 전하도 똑같이 1 nC인 공 두 개예요. 공 밖에서만 잴 수 있어요.',
            s: {r: 15, w: 0}, b: {r: 15, w: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {twin: 1}, after: {twin: 2}, ask: ['찬 공이 더 세다', '껍질이 더 세다', '가려낼 수 없다'], ok: 2,
            yes: '맞았어요. 가려낼 수 없어요', yp: '밖에서 둘러싼 구에는 둘 다 1 nC이 들어 있어요. 가우스 법칙은 안에 든 전하의 합만 세니 전기장도 똑같아요. 15 cm에서 둘 다 400 N/C예요.',
            why: ['둘러싼 구 안에 든 전하는 두 공이 똑같아요.', '전하가 겉에 있다고 더 세지 않아요. 둘러싼 구 안에 든 전하의 합을 세어 보세요.', ''],
          },
        ],
      },
    ],
    knobs(m) { if (!m.ui.k) return []; const G = geo(m); return [{id: 'r', x: G.X(m.s.r), y: G.cy, r: 40}]; },
    pull(m, id, x) { const G = geo(m); m.set({r: clamp(round((x - G.cx) / G.U * 2) / 2, 0, 30)}, 'r'); },
    enter(m) { m.mem = {}; },
    draw(g, w, h, m) {
      const {s, ui, small, fs, A} = m, G = geo(m), {cx, cy, U} = G;
      lab(g, w, h);
      if (ui.cones) { cones(g, w, h, m); return veil(g, m, h); }
      if (ui.eighth) { eighth(g, w, h, m); return veil(g, m, h); }
      if (ui.twin) {
        const W = w - A.x0, u = min(W / 74, (h - A.y0) / 34), xs = [A.x0 + W * .27, A.x0 + W * .74], y = (A.y0 + h) / 2 + (small ? 4 : 6), on = ui.twin === 2;
        xs.forEach((x, i) => { const Q = {...G, cx: x, cy: y, U: u, X: r => x + r * u}; orb(g, m, Q, i, {}); beams(g, m, Q, i, {L: 15.5}); if (on) shellAt(g, m, Q, 15, {dash: 1, fill: 'rgba(0,0,0,0)'}); const X = x + 15 * u * cos(-.6), Y = y + 15 * u * sin(-.6); if (on) { pen.arrow(g, X, Y, X + (small ? 28 : 56) * cos(-.6), Y + (small ? 28 : 56) * sin(-.6), EF, small ? 3.4 : 6); } pen.dot(g, X, Y, small ? 4 : 6.4, '#fff'); pen.dot(g, X, Y, small ? 2.8 : 4.4, C.ink); pen.chip(g, on ? '400 N/C' : i ? '빈 껍질' : '속이 찬 공', x, y + (small ? 13 : 15.4) * u, small ? 13 : fs, {c: on ? EF : C.ink, W: w}); });
        return veil(g, m, h);
      }
      if (ui.shrink) {
        const t = still ? 0 : m.t % 9, k = t < 1.4 ? 1 : t < 3.6 ? mix(1, .1, ease((t - 1.4) / 2.2)) : t < 6 ? .1 : t < 7.6 ? mix(.1, 1, ease((t - 6) / 1.6)) : 1, W = w - A.x0, u = min((h - A.y0 - (small ? 8 : 20)) / 43, W / 60), Q = {...G, cx: A.x0 + W * (small ? .4 : .42), cy: (A.y0 + h) / 2 + 2, U: u}; Q.X = r => Q.cx + r * u;
        shellAt(g, m, Q, 20, {fill: 'rgba(90,190,140,.13)'});
        for (let i = 0; i < 12; i++) { const a = (i + .5) * PI / 6, p = q => [Q.cx + q * u * cos(a), Q.cy + q * u * sin(a)], e = i % 6 === 0 || i % 6 === 5 ? 27 : 24; pen.line(g, [p(10 * k), p(20)], SOFTE, small ? 1.6 : 2.6); pen.line(g, [p(20), p(e)], EF, small ? 1.8 : 3); head(g, ...p(e), a, small ? 4.6 : 8, EF); pin(g, ...p(20), small ? 3 : 5.4); }
        if (k < .2) bead(g, Q.cx, Q.cy, small ? 9 : 15); else orb(g, m, Q, 0, {k, dots: k > .98 ? 1 : 0});
        pen.line(g, [[Q.cx, Q.cy], [Q.X(20 * cos(.79)), Q.cy + 20 * u * sin(.79)]], DIST, small ? 1.5 : 2.4, [5, 4]); pen.chip(g, '20 cm', Q.X(20 * cos(.79)) + (small ? 6 : 12), Q.cy + 20 * u * sin(.79) + (small ? 2 : 4), small ? 13 : fs, {al: 'left', c: DIST, W: w});
        pen.chip(g, '225 N/C', Q.X(27) + (small ? 4 : 10), Q.cy, small ? 13 : fs + 1, {al: 'left', c: EF, W: w});
        return veil(g, m, h);
      }
      const bare = ui.two || (ui.spot && !ui.full);
      const t = still ? 30 : ui.walk ? clamp((m.t - .7) * 5.2, 0, 30) : 30, r = ui.walk ? t : s.r, wall = ui.walk && t >= 30 ? s.r : r;
      g.save(); g.beginPath(); g.rect(0, 0, w, h); g.clip();
      orb(g, m, G, s.w, {lit: ui.walk || ui.k ? wall : null}); beams(g, m, G, s.w, {L: 21});
      if (ui.walk || ui.k) shellAt(g, m, G, wall, {fill: wall > 10 ? 'rgba(90,190,140,.09)' : 'rgba(90,190,140,.2)'});
      g.restore(); axis(g, m, G);
      if (ui.both) curve(g, m, G, 0, 30, 'rgba(118,131,143,.55)', small ? 2 : 3);
      if (!bare) { if (ui.walk) curve(g, m, G, s.w, t); else curve(g, m, G, s.w, 30); if (!small || ui.full) pen.text(g, small ? '' : '전기장', G.X(24), cy - M.ball(0, 24) * G.K - 18, 15, {c: EF, w: 600}); }
      if (ui.two) { probe(g, m, G, 0, 10, {}); if (ui.two === 2) { pen.line(g, [[cx, cy], [G.X(10), cy - 900 * G.K]], SOFTE, small ? 1.6 : 2.6, [5, 4]); probe(g, m, G, 0, 5, {t: 0}); pen.chip(g, '450 N/C', G.X(5) - (small ? 8 : 14), cy - 450 * G.K - (small ? 6 : 8), small ? 13 : fs, {al: 'right', c: EF, W: w}); } else { const x = G.X(5); pen.dot(g, x, cy, small ? 11 : 18, '#fff'); g.beginPath(); g.arc(x, cy, small ? 11 : 18, 0, 7); g.setLineDash([4, 4]); g.strokeStyle = EF; g.lineWidth = small ? 1.6 : 2.4; g.stroke(); g.setLineDash([]); pen.text(g, '?', x, cy + 1, small ? 15 : 23, {halo: 0, c: EF, w: 600}); } }
      else if (bare) { const x = G.X(s.r); probe(g, m, G, 0, ui.mate ? 20 : 10, {}); pen.dot(g, x, cy, small ? 6 : 9, '#fff'); pen.dot(g, x, cy, small ? 4 : 6.4, C.ink); if (!ui.k) pen.chip(g, `${cm(s.r)} cm`, x, cy + (small ? 17 : 27), small ? 13 : fs, {c: DIST, W: w}); }
      else {
        if (ui.mate) probe(g, m, G, 0, 20, {});
        if (ui.walk && !still && t >= 30) { for (const q of s.w ? [10, 20] : [5, 10, 20]) probe(g, m, G, s.w, q, {}); } else if (ui.walk && still) for (const q of s.w ? [10, 20] : [5, 10, 20]) probe(g, m, G, s.w, q, {}); else probe(g, m, G, s.w, r, {});
        if (ui.both && t > 5) pen.chip(g, '속은 0', G.X(4.4), cy - (small ? 14 : 24), small ? 13 : fs, {c: EF, W: w});
      }
      if (ui.k) { pen.knob(g, G.X(s.r), cy, C.ink, 'x', m.hot === 'r' || m.hold === 'r', small ? 11 : 14); pen.chip(g, `${cm(s.r)} cm`, G.X(s.r), cy + (small ? 24 : 36), small ? 13 : fs, {c: DIST, W: w}); }
      veil(g, m, h);
    },
  };
  Flow.add('G2-02', {parts: [three, inner]});
})();
