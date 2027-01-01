/* X23-02 자기 모멘트: ① 전류 고리(고른 자기장 속의 네모 고리: 짝힘, 팔, 넓이, 에너지의 골짜기, 흔들림) ② 도는 전하(고리 · 원판 · 공의 모멘트와 각운동량, 세차, 스핀).
   좌표: x 오른쪽(자기장의 방향), y 위, z 보는 사람 쪽. 모멘트의 방향은 (cos θ, 0, sin θ). 계산은 X23-02-model.js
   고리는 50번 감은 4 × 5 cm, 자기장 10 mT, 회전 관성 10⁻⁵ kg·m². 흔들리는 모습은 3배 느리게, 도는 전하는 훨씬 느리게 보여 준다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X23_02;
  const {min, max, abs, floor, round, PI, sin, cos, exp, sqrt, atan2, hypot, sign} = Math, TAU = PI * 2, RAD = PI / 180;
  const MAG = C.orange, MAGT = C.orangeT, FOR = C.plum, LEN = C.green, GREY = '#8b97a2', CU = '#c87941', CUD = '#8a4b22', CUL = '#f0b482';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  /* 넓은 화면에서 글이 놓이는 쪽을 바탕색으로 덮는다 */
  const veil = (g, m, c) => {
    const x0 = m.A.x0, h = m.h;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x0 - 69, h);
    g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  /* 비스듬히 보는 눈: x 오른쪽, y 위, z 보는 사람 쪽. 셋째 값은 보는 사람에게 가까운 정도 */
  const cam = (cx, cy, k, az, el) => { const ca = cos(az * RAD), sa = sin(az * RAD), ce = cos(el * RAD), se = sin(el * RAD); return (x, y, z) => { const d = z * ca - x * sa; return [cx + k * (x * ca + z * sa), cy - k * (y * ce - d * se), d * ce + y * se]; }; };
  const head = (g, x, y, a, r, c) => pen.area(g, [[x + cos(a) * r, y + sin(a) * r], [x + cos(a + 2.45) * r, y + sin(a + 2.45) * r], [x + cos(a - 2.45) * r, y + sin(a - 2.45) * r]], c);
  /* 도선의 단면: 나오는 전류 ⊙ (d > 0), 들어가는 전류 ⊗ (d < 0) */
  const cut = (g, x, y, r, d, rim = CUD) => {
    pen.dot(g, x, y, r + max(1.5, r * .16), rim); pen.dot(g, x, y, r, CUL);
    if (d > 0) pen.dot(g, x, y, r * .36, '#4a2508');
    if (d < 0) for (const q of [-1, 1]) pen.line(g, [[x - r * .5, y - q * r * .5], [x + r * .5, y + q * r * .5]], '#4a2508', max(1.6, r * .24));
  };
  const copper = (g, P, wd) => { pen.line(g, P, CUD, wd); pen.line(g, P, CU, wd * .74); pen.line(g, P.map(p => [p[0] - wd * .16, p[1]]), 'rgba(255,236,214,.75)', wd * .18); };
  const bead = (g, x, y, r) => { pen.dot(g, x, y, r, '#a86f00'); pen.dot(g, x, y, r * .76, '#ffcb3d'); };
  const note = (g, m, t, x, y, al = 'right') => pen.text(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  const AMP = '#8a5f00', ANG = '#1d6f7a', MU = C.blue, EN = '#8a6100', TOR = C.plum, LA = C.green, BG = '244,242,251', POSI = '#d2453a', NEGA = '#2f6fc4';
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#eae7f6', '#faf9fd');
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al});
  const split = (m, k) => { const R = room(m), gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const MUU = s => M.moment(s.I, s.A), TQ = s => M.torque(s.I, s.A, s.th), UU = s => M.energy(s.I, s.A, s.th);

  /* ══ 1. 전류 고리 ══ */
  const AZ = 12, EL = 24;
  const eye = (m, B, wide = 5.5) => { const k = min(B.h / wide, B.w / 7.3); return {k, P: cam(B.x + B.w / 2, B.y + B.h * .51, k, AZ, EL)}; };
  const arrow3 = (g, P, a, b, c, wd) => { const p = P(...a), q = P(...b); pen.arrow(g, p[0], p[1], q[0], q[1], c, wd); return q; };
  /* 큰 코일 한 쌍과 그 사이의 고른 자기장 */
  const hoops = (g, m, P, o = {}) => {
    const {small} = m, X0 = 3.05, R0 = 2.35, ring = x => Array.from({length: 73}, (_, i) => P(x, R0 * cos(i * PI / 36), R0 * sin(i * PI / 36)));
    const draw = x => { const q = ring(x); pen.line(g, q, '#6c7887', small ? 9 : 18); pen.line(g, q, CU, small ? 6 : 12); pen.line(g, q.map(p => [p[0] - (small ? 1 : 2), p[1] - (small ? 1 : 2)]), 'rgba(255,232,206,.6)', small ? 1.4 : 2.6); };
    draw(X0);
    for (const [y, z] of [[1.35, -1], [.45, -1.5], [-.45, -1.5], [-1.35, -1]]) { const a = P(-X0, y, z), b = P(X0, y, z); faint(g, o.fa ?? .6, () => { pen.line(g, [a, b], MAG, small ? 1.4 : 2.2); for (const u of [.2, .5, .8]) { const x = mix(a[0], b[0], u), yy = mix(a[1], b[1], u); head(g, x, yy, atan2(b[1] - a[1], b[0] - a[0]), small ? 4.5 : 8, MAG); } }); }
    return () => { draw(-X0); const p = P(-X0 + .55, 0, 1.5); pen.text(g, 'B', p[0], p[1], small ? 15 : 22, {c: MAGT, w: 700}); };
  };
  /* 네모 고리. S 는 1 이면 4 × 5 cm. 전류 알갱이가 돈다 */
  const LH = 2.3, LW = 1.84;
  const loop = (g, m, P, th, o = {}) => {
    const {small} = m, q = sqrt((o.A || 20) / 20), a = LH * q / 2, b = LW * q / 2, n = [cos(th * RAD), 0, sin(th * RAD)], t = [-sin(th * RAD), 0, cos(th * RAD)], V = (u, y, e = 0) => P(t[0] * u + n[0] * e, y, t[2] * u + n[2] * e), C4 = [[b, a], [b, -a], [-b, -a], [-b, a]];
    const sd = C4.map((p, i) => [p, C4[(i + 1) % 4]]).sort((x, y) => V((x[0][0] + x[1][0]) / 2, 0)[2] - V((y[0][0] + y[1][0]) / 2, 0)[2]);
    const wd = small ? 5 : 10, sh = C4.map(p => V(...p).slice(0, 2));
    if (o.fill !== 0) pen.area(g, sh, 'rgba(35,96,196,.1)');
    /* 실 */
    if (o.thread !== 0) pen.line(g, [V(0, a), P(0, 2.55, 0)], '#7d8792', small ? 1.4 : 2.2);
    const mu = (o.mu ?? .1) * (o.km || 15), tip = [n[0] * mu, 0, n[2] * mu], far = P(...tip)[2] < P(0, 0, 0)[2], shot = () => { if (o.noMu || mu < .05) return; const c = P(0, 0, 0); pen.dot(g, c[0], c[1], small ? 3 : 5, MU); arrow3(g, P, [0, 0, 0], tip, MU, small ? 5 : 9); };
    if (far) shot();
    for (const e of [-.09, .09]) sd.forEach(([p, r]) => pen.line(g, [V(...p, e), V(...r, e)], CUD, wd * .62));
    sd.forEach(([p, r]) => copper(g, [V(...p), V(...r)], wd));
    if (o.I > .02) { const per = 2 * (a + b) * 2, NB = 14, v = (m.mem.ph || 0); for (let i = 0; i < NB; i++) { let d = ((v + i / NB) % 1) * per; for (let k = 0; k < 4; k++) { const p = C4[k], r = C4[(k + 1) % 4], l = hypot(r[0] - p[0], r[1] - p[1]); if (d <= l) { const u = d / l, s = V(mix(p[0], r[0], u), mix(p[1], r[1], u)); bead(g, s[0], s[1], small ? 2.4 : 4.2); break; } d -= l; } } }
    if (!far) shot();
    return {V, n, t, a, b, tip: P(...tip), q};
  };
  /* 붙들고 있는 나무집게: 아래에서 올라온다 */
  const peg = (g, m, P, L, hold) => { if (hold < .01) return; faint(g, hold * 1.3, () => { const {small} = m, p = L.V(0, -L.a), y = p[1] + (1 - hold) * (small ? 14 : 30), w = small ? 9 : 17; pen.box(g, p[0] - w * .3, y, w * .6, small ? 30 : 64, 2, '#b08c5c'); pen.box(g, p[0] - w / 2, y - w * .9, w, w * 1.7, 3, '#d9b985'); pen.line(g, [[p[0], y - w * .7], [p[0], y + w * .6]], '#8a6a3f', small ? 1.2 : 2); }); };
  /* 놓은 고리의 흔들림을 담아 둔다. 실제보다 3배 느리게 */
  const SLOW = 3;
  const swingOf = (m, a, w2, c, T = 4) => { const k = [a, w2, c, T].map(v => round(v * 100)).join(), q = m.mem.sw || (m.mem.sw = {}); return q[k] || (q[k] = M.swing(a, w2, c, .002, T)); };
  const atS = (S, t) => S.P[clamp(round(t / S.dt), 0, S.P.length - 1)];
  const spinUp = (m, e) => { m.mem.ph = ((m.mem.ph || 0) + e * .07 * (m.mem.cur ?? 1)) % 1; m.mem.rot = (m.mem.rot || 0) + e * (m.mem.w ?? 1); };

  const first = (g, m, free) => {
    const R = room(m), {P} = eye(m, R), c = 7.2, t = m.t % c, S = swingOf(m, 60, 100, 2.6), hold = !free ? 1 : still ? 0 : t < .5 ? 1 : t < .9 ? 1 - ease((t - .5) / .4) : t > c - .3 ? ease((t - c + .3) / .3) : 0;
    const th = !free ? 60 : still ? 0 : t < .6 ? 60 : t < c - 1.1 ? atS(S, (t - .6) / SLOW) : mix(atS(S, (c - 1.7) / SLOW), 60, ease((t - c + 1.1) / .9));
    const front = hoops(g, m, P), L = loop(g, m, P, th, {I: 1, noMu: !free}); peg(g, m, P, L, hold); front();
    if (free) note(g, m, '3배 느리게', R.x + R.w, R.y + R.h - (m.small ? 2 : 4));
  };

  /* 네 변의 힘: 위아래 변은 지워지고 옆의 두 변은 돌린다 */
  const four = (g, m) => {
    const {small} = m, R = room(m), {P} = eye(m, R, 5.4), c = 9, t = still ? 6 : m.t % c, out = 1 - ease((t - 8.4) / .6), a1 = ease((t - .4) / .6) * out, a2 = ease((t - 2.4) / .6) * out, th = still ? 60 : key(t, [[0, 60], [4, 60], [5.6, 30], [7.8, 30], [9, 60]]);
    const front = hoops(g, m, P, {fa: .35}), L = loop(g, m, P, th, {I: 1, noMu: 1}), F = M.sides(1, th), K = .05;
    /* 위아래 변: 힘의 크기는 그림에서도 값에 비례 */
    [3, 1].forEach(i => { const y = L.a * (i === 3 ? 1 : -1), f = F[i].F[1] * K * a1, p = [0, y, 0]; if (abs(f) > .06) arrow3(g, P, p, [0, y + f, 0], '#66737f', small ? 4.5 : 8); });
    if (a1 > .9 && t < 8.4) { const p = P(0, L.a + abs(F[3].F[1]) * K, 0), q = P(0, -L.a - abs(F[1].F[1]) * K, 0); void q; faint(g, a1, () => pill(g, m, '위아래는 지워져요', p[0] + (small ? 12 : 22), p[1] + (small ? 2 : 6), '#56636f', {al: 'left', px: 15})); }
    [[0, L.b], [2, -L.b]].forEach(([i, u]) => { const f = F[i].F[2] * K * 1.05 * a2, p = [L.t[0] * u, 0, L.t[2] * u]; if (abs(f) > .06) { const q = arrow3(g, P, p, [p[0], 0, p[2] + f], TOR, small ? 5.5 : 10); void q; if (a2 > .95) { const s = P(...p), e = s[0] < P(0, 0, 0)[0] ? -1 : 1; pill(g, m, '25 mN', s[0] + e * (small ? 10 : 20), s[1] + (small ? 4 : 8) * (e < 0 ? -1 : 1), TOR, {al: e < 0 ? 'right' : 'left', px: 15}); } } });
    front();
  };

  /* 위에서 본 고리. cx, cy 가운데, z 1 cm 의 길이 */
  const top = (g, m, G, th, o = {}) => {
    const {small} = m, r = 2 * G.z * sqrt((o.A || 20) / 20), t = [-sin(th * RAD), cos(th * RAD)], n = [cos(th * RAD), sin(th * RAD)], p = e => [G.cx + e * t[0] * r, G.cy + e * t[1] * r], wr = small ? 8 : 14;
    if (o.mu) { const L = o.mu * G.z * 28; pen.arrow(g, G.cx, G.cy, G.cx + n[0] * L, G.cy + n[1] * L, MU, small ? 4.5 : 8); }
    pen.line(g, [p(1), p(-1)], CUD, small ? 6 : 11); pen.line(g, [p(1), p(-1)], CU, small ? 4 : 8);
    if (o.f) for (const e of [1, -1]) { const q = p(e); pen.arrow(g, q[0], q[1], q[0], q[1] + e * o.f, TOR, small ? 4.5 : 8); }
    cut(g, ...p(1), wr, -1); cut(g, ...p(-1), wr, 1); pen.dot(g, G.cx, G.cy, small ? 2.5 : 4, '#3a4650');
    return {p, n, r, wr};
  };
  const stripes = (g, m, B) => { const {small} = m; g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, 12); g.clip(); const n = 5; for (let i = 0; i < n; i++) { const y = B.y + B.h * (i + .5) / n; faint(g, .32, () => { pen.line(g, [[B.x, y], [B.x + B.w, y]], MAG, small ? 1.4 : 2.2); for (const u of [.12, .5, .88]) head(g, B.x + B.w * u, y, 0, small ? 5 : 8, MAG); }); } pen.text(g, 'B', B.x + B.w - (small ? 11 : 22), B.y + B.h * .3 - (small ? 9 : 15), small ? 14 : 18, {c: MAGT, w: 700}); g.restore(); };
  /* θ 에 따른 곡선. f 값, hi 세로 범위 */
  const graph = (g, m, B, o) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 30 : 54, r = small ? 10 : 24, pt = small ? 26 : 48, pb = small ? 30 : 50, X = v => B.x + l + (B.w - l - r) * (v - o.a) / (o.b - o.a), Y = v => B.y + B.h - pb - (B.h - pt - pb) * (v - o.lo) / (o.hi - o.lo);
    card(g, B.x, B.y, B.w, B.h); pen.text(g, o.name, B.x + (small ? 7 : 14), B.y + (small ? 13 : 23), px, {al: 'left', halo: 0, w: 600, c: o.c});
    for (const v of o.ys) { pen.line(g, [[X(o.a), Y(v)], [X(o.b), Y(v)]], v ? '#edf0f4' : '#b7c1cb', v ? 1.2 : 1.6); pen.text(g, num(v), X(o.a) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); }
    for (const v of o.xs) pen.text(g, `${num(v)}°`, X(v), B.y + B.h - pb + (small ? 10 : 16), px, {halo: 0, c: C.soft});
    pen.text(g, o.xn || '각 θ', B.x + B.w - (small ? 7 : 14), B.y + (small ? 13 : 23), px, {al: 'right', halo: 0, w: 600, c: ANG});
    const pts = (a, b) => Array.from({length: 121}, (_, i) => { const v = mix(a, b, i / 120); return [X(v), Y(o.f(v))]; });
    pen.line(g, pts(o.a, o.b), o.pale, small ? 2.4 : 4); if (o.to != null && o.to > o.a + .5) pen.line(g, pts(o.a, o.to), o.c, small ? 3 : 5);
    return {X, Y};
  };
  const arm = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .5 : .5), c = 9.6, t = still ? 4 : m.t % c, up = t < 7.8, th = still ? 90 : key(t, [[0, 2], [.7, 2], [2.8, 90], [5, 90], [7, 178], [8, 178], [c, 2]]), G = {cx: L.x + L.w / 2, cy: L.y + L.h * .43, z: small ? 20 : 46}, px = small ? 13 : 16;
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9'); stripes(g, m, L);
    const T = top(g, m, G, th, {f: small ? 30 : 62}), a = T.p(1), b = T.p(-1), y = L.y + L.h - (small ? 30 : 58);
    for (const q of [a, b]) pen.line(g, [[q[0], L.y + (small ? 26 : 46)], [q[0], y]], 'rgba(160,58,148,.55)', small ? 1.3 : 2, [5, 5]);
    top(g, m, G, th, {f: small ? 30 : 62});
    const w = 4 * sin(th * RAD); if (w > .25) pen.span(g, min(a[0], b[0]), y, max(a[0], b[0]), y, LEN, small ? 2.4 : 4, small ? 4 : 7); pill(g, m, `팔 ${num(w, 1)} cm`, G.cx, y + (small ? 15 : 27), LEN); pen.text(g, '위에서 본 고리', L.x + (small ? 8 : 16), L.y + (small ? 13 : 23), small ? 13 : 15, {al: 'left', c: C.soft, halo: 4});
    const D = graph(g, m, Q, {a: 0, b: 180, lo: 0, hi: 1.1, ys: [0, 1], xs: [0, 90, 180], f: v => sin(v * RAD), name: small ? '돌림힘' : '돌림힘 (mN·m)', c: TOR, pale: 'rgba(160,58,148,.26)', to: up ? th : 180});
    const v = sin(th * RAD); pen.line(g, [[D.X(th), D.Y(0)], [D.X(th), D.Y(v)]], GREY, 1.4, [4, 4]); pen.dot(g, D.X(th), D.Y(v), small ? 5 : 8, TOR); pill(g, m, `${num(v, 2)}`, clamp(D.X(th), D.X(0) + 24, D.X(180) - 24), D.Y(v) + (v > .5 ? (small ? 20 : 34) : -(small ? 16 : 28)), TOR, {px: 17});
  };

  /* 아무 모양이나 작은 네모로 채우기 */
  const BLOB = ['.11..', '1111.', '11111', '11111', '.111.', '..1..'];   // 20칸
  const CELL = BLOB.flatMap((r, j) => [...r].map((c, i) => [i, j, c]).filter(c => c[2] === '1').map(c => [c[0], c[1]])), RECT = Array.from({length: 20}, (_, k) => [k % 4, floor(k / 4)]);
  const order = L => L.map(c => [...c]).sort((a, b) => a[1] - b[1] || (a[1] % 2 ? b[0] - a[0] : a[0] - b[0]));
  /* 바깥 테두리를 한 바퀴 잇는다(시계 반대 방향) */
  const rimOf = L => { const S = new Set(L.map(c => c.join())), E = {}; for (const [i, j] of L) { const put = (a, b) => { E[a.join()] = b; }; if (!S.has([i, j + 1].join())) put([i, j + 1], [i + 1, j + 1]); if (!S.has([i + 1, j].join())) put([i + 1, j + 1], [i + 1, j]); if (!S.has([i, j - 1].join())) put([i + 1, j], [i, j]); if (!S.has([i - 1, j].join())) put([i, j], [i, j + 1]); } const s = Object.keys(E)[0].split(',').map(Number), P = [s]; let p = E[s.join()]; while (p && p.join() !== s.join() && P.length < 99) { P.push(p); p = E[p.join()]; } return P; };
  const TB = [order(CELL), rimOf(CELL)], TR = [order(RECT), rimOf(RECT)];
  const tiles = (g, m, B, [L, rim], z, k, name) => {
    const {small} = m, w = max(...L.map(c => c[0])) + 1, h = max(...L.map(c => c[1])) + 1, x0 = B.x + B.w / 2 - w * z / 2, y0 = B.y + B.h * .47 - h * z / 2, P = (i, j) => [x0 + i * z, y0 + j * z], A = L.map((_, i) => clamp(k - i, 0, 1)), at = new Map(L.map((c, i) => [c.join(), A[i]])), full = clamp(k - 20.4, 0, 1);
    L.forEach(([i, j], n) => { const a = A[n]; if (a < .01) return; const [x, y] = P(i, j); faint(g, a, () => { g.fillStyle = 'rgba(224,160,0,.16)'; g.fillRect(x, y, z, z); }); });
    /* 변마다 남는 전류: 이웃이 채워지면 서로 반대라 지워진다 */
    L.forEach(([i, j], n) => { const a = A[n]; if (a < .01) return; for (const [di, dj, p, q] of [[0, 1, [i, j + 1], [i + 1, j + 1]], [1, 0, [i + 1, j + 1], [i + 1, j]], [0, -1, [i + 1, j], [i, j]], [-1, 0, [i, j], [i, j + 1]]]) { const o = at.get([i + di, j + dj].join()) || 0, left = a * (1 - o); if (left < .02) { continue; } faint(g, left, () => pen.line(g, [P(...p), P(...q)], CUD, (small ? 3 : 5.5))); faint(g, left, () => pen.line(g, [P(...p), P(...q)], CU, (small ? 2 : 3.8))); } });
    L.forEach(([i, j], n) => { const a = A[n] * (1 - full * .8); if (a < .02) return; const [x, y] = P(i + .5, j + .5), r = z * .27; faint(g, a, () => { const s = .4 - n, Q = Array.from({length: 14}, (_, u) => [x + r * cos(s - u * .36), y + r * sin(s - u * .36)]); pen.line(g, Q, 'rgba(138,95,0,.75)', small ? 1.3 : 2); const e = Q[13], f = Q[12]; head(g, e[0], e[1], atan2(e[1] - f[1], e[0] - f[0]), small ? 3.6 : 6, AMP); }); });
    if (full > .02) { const N2 = rim.length; faint(g, full, () => { for (let b = 0; b < 12; b++) { const u = (((m.mem.ph || 0) * 1.0 + b / 12) % 1) * N2, i = floor(u), f = u - i, p = P(...rim[i % N2]), q = P(...rim[(i + 1) % N2]); bead(g, mix(p[0], q[0], f), mix(p[1], q[1], f), small ? 3 : 5.4); } }); }
    pill(g, m, `${name} ${num(min(20, floor(k + .01)))} cm²`, B.x + B.w / 2, B.y + B.h - (small ? 16 : 32), LEN);
  };
  const shapes = (g, m) => {
    const {small} = m, [L, Q] = split(m, .54), t = still ? 9 : m.t % 9, k = 21.5 * clamp((t - .5) / 4.4, 0, 1) * 1, f = 1 - ease((t - 8.4) / .6);
    for (const B of [L, Q]) card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9');
    const z = small ? 27 : min(60, L.h / 7.6); m.mem.cur = 2.2;
    faint(g, f, () => { tiles(g, m, L, TB, z, k, '울퉁불퉁'); tiles(g, m, Q, TR, z, k, '네모'); });
  };

  /* 에너지의 골짜기 */
  const valley = (g, m, B, th, I, o = {}) => {
    const hi = o.hi || 1.15, D = graph(g, m, B, {a: -180, b: 180, lo: -hi, hi, ys: o.ys || [-1, 0, 1], xs: [-180, 0, 180], f: v => -I * cos(v * RAD), name: m.small ? '에너지 mJ' : '에너지 (mJ)', c: EN, pale: '#c9ab62'}), {small} = m, r = small ? 6 : 11, u = -I * cos(th * RAD), s = I * sin(th * RAD) * RAD, sx = (D.X(1) - D.X(0)), sy = (D.Y(0) - D.Y(1)), a = atan2(s * sy, sx);
    pen.ball(g, D.X(th) - sin(a) * r, D.Y(u) - cos(a) * r, r, '#2f6fc4');
    return {...D, u, r};
  };
  const hill = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .46 : .46), S = swingOf(m, 172, 100, 2), c = 10, t = still ? 3.8 : m.t % c, th = still ? 120 : t < 3.4 ? key(t, [[0, 0], [.6, 0], [3.4, 172], [99, 172]]) : t < 3.8 ? 172 : t < 9.4 ? atS(S, (t - 3.8) / SLOW) : mix(atS(S, 5.6 / SLOW), 0, ease((t - 9.4) / .6)), hand = still || t < 3.8;
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9'); stripes(g, m, L);
    const G = {cx: L.x + L.w / 2, cy: L.y + L.h * .5, z: small ? 19 : 44}, T = top(g, m, G, th, {mu: .1});
    if (hand) { const e = G.z * 2.8 + (small ? 8 : 15), x = G.cx + T.n[0] * e, y = G.cy + T.n[1] * e, s = small ? 9 : 17; faint(g, still ? 1 : min(1, t * 3, (3.9 - t) * 6), () => { for (const d of [-.5, 0, .5]) pen.line(g, [[x + T.n[0] * s * 1.3 - T.n[1] * d * s, y + T.n[1] * s * 1.3 + T.n[0] * d * s], [x - T.n[0] * s * .3 - T.n[1] * d * s * .5, y - T.n[1] * s * .3 + T.n[0] * d * s * .5]], '#f0c39c', s * .42); pen.dot(g, x + T.n[0] * s * 1.5, y + T.n[1] * s * 1.5, s * .72, '#f0c39c'); }); }
    pen.text(g, small ? 'μ와 B의 각' : '위에서 본 고리', L.x + (small ? 8 : 16), L.y + (small ? 13 : 23), small ? 13 : 15, {al: 'left', c: C.soft, halo: 4}); pill(g, m, `${num(abs(th))}°`, L.x + L.w - (small ? 6 : 14), L.y + L.h - (small ? 16 : 28), ANG, {al: 'right'});
    const V = valley(g, m, Q, th, 1); if (hand && V.u > -.9) { const x = V.X(-90); pen.span(g, x, V.Y(-1), x, V.Y(V.u), TOR, small ? 2.4 : 4, small ? 4 : 7); if (V.u > -.2) pill(g, m, `한 일 ${num(V.u + 1, 1)}`, x, V.Y((V.u - 1) / 2), TOR, {px: 15}); }
    if (!hand) pill(g, m, '3배 느리게', L.x + (small ? 6 : 14), L.y + L.h - (small ? 16 : 28), C.soft, {al: 'left', px: 14});
  };

  /* 작은 흔들림과 큰 흔들림 */
  const TWO = [[15, C.green, '15°'], [120, '#c2560a', '120°']];
  const shake = (g, m) => {
    const {small} = m, [L, Q] = split(m, small ? .4 : .38), c = 8, t = still ? 5.9 : m.t % c, u = clamp((t - .5) / SLOW, 0, 1.9), back = ease((t - 7) / .9), px = small ? 13 : 15, hh = (L.h - (small ? 6 : 14)) / 2;
    const TH = TWO.map(([a]) => swingOf(m, a, 100, 0));
    TWO.forEach(([a, col, n], i) => { const B = {x: L.x, y: L.y + i * (hh + (small ? 6 : 14)), w: L.w, h: hh}, th = mix(atS(TH[i], u), a, back); card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9'); const G = {cx: B.x + B.w * (i ? .56 : .6), cy: B.y + B.h * .54, z: small ? 14 : min(27, B.h * .17)}; faint(g, .8, () => stripes(g, m, B)); top(g, m, G, th, {mu: .1}); pill(g, m, small ? n : `${n}에서 놓기`, B.x + (small ? 4 : 10), B.y + (small ? 14 : 24), col, {al: 'left', px}); });
    card(g, Q.x, Q.y, Q.w, Q.h); const l = small ? 12 : 26, r = small ? 10 : 24, X = v => Q.x + l + (Q.w - l - r) * v / 1.9, cy = Q.y + Q.h * .5, k = Q.h * (small ? .29 : .3), T0 = M.period0(1, 20), T1 = M.period(1, 20, 120);
    pen.text(g, small ? '처음 각과 견준 값' : '처음 각과 견준 지금 각', Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 23), px, {al: 'left', halo: 0, c: C.soft, w: 600}); pen.text(g, '시간', Q.x + Q.w - r, Q.y + Q.h - (small ? 10 : 18), px, {al: 'right', halo: 3, c: C.soft});
    pen.line(g, [[X(0), cy], [X(1.9), cy]], '#b7c1cb', 1.6);
    faint(g, 1 - back, () => TWO.forEach(([a, col], i) => { const n = max(2, round(u / .01)), P = Array.from({length: n + 1}, (_, j) => { const v = u * j / n; return [X(v), cy - k * atS(TH[i], v) / a]; }); pen.line(g, P, col, small ? 2.4 : 4); pen.dot(g, P[n][0], P[n][1], small ? 4 : 7, col); }));
    [[T0, C.green, '0.63초', -1], [T1, '#c2560a', '0.86초', 1]].forEach(([v, col, s, d]) => { if (u >= v && back < .5) { const y = cy - k; pen.line(g, [[X(v), y], [X(v), cy + d * k * (d > 0 ? 1.14 : 1.12)]], col, small ? 1.3 : 2, [4, 4]); if (d < 0) pill(g, m, s, X(v), cy - k * 1.12 - (small ? 8 : 16), col, {px: 15}); else pill(g, m, s, X(v), cy + k * 1.14 + (small ? 8 : 16), col, {px: 15}); } });
  };
  /* 문제의 장면들 */
  /* 비틀림을 재는 눈금판 */
  const dial = (g, m, cx, cy, r, v, hi, t) => { const {small} = m, A = u => PI + PI * clamp(u / hi, 0, 1); pen.dot(g, cx, cy, r * 1.16, '#5d6b78'); pen.dot(g, cx, cy, r * 1.06, '#fffdf9'); for (let i = 0; i <= 10; i++) { const a = A(hi * i / 10), q = i % 5 === 0; pen.line(g, [[cx + cos(a) * r * .95, cy + sin(a) * r * .95], [cx + cos(a) * r * (q ? .72 : .82), cy + sin(a) * r * (q ? .72 : .82)]], '#7c8893', q ? 2 : 1.2); } const a = A(v ?? 0); pen.line(g, [[cx - cos(a) * r * .15, cy - sin(a) * r * .15], [cx + cos(a) * r * .8, cy + sin(a) * r * .8]], TOR, small ? 2.4 : 4); pen.dot(g, cx, cy, small ? 3 : 5, '#3a4650'); pen.text(g, t, cx, cy + r * .5, small ? 13 : 17, {c: TOR, w: 600, halo: 0}); };
  const gauge = (g, m) => {
    const {small, s, ui} = m, R = room(m), B = {...R, w: R.w * (small ? .68 : .74)}, {P} = eye(m, B), go = !ui.wait, k = go ? (still ? 1 : ease(m.t / .9)) : 0, v = TQ(s) * k;
    m.mem.cur = s.I; const front = hoops(g, m, P), L = loop(g, m, P, s.th, {I: s.I, mu: MUU(s)}); peg(g, m, P, L, 1); front(); pill(g, m, `${num(s.th)}°`, L.tip[0] + (small ? 16 : 30), L.tip[1] + (small ? 13 : 22), ANG);
    dial(g, m, R.x + R.w - (small ? 56 : 104), R.y + R.h * (small ? .36 : .34), small ? 42 : 78, go ? v : 0, 2, go ? num(v, 2) : '?'); pen.text(g, '돌림힘 mN·m', R.x + R.w - (small ? 56 : 104), R.y + R.h * (small ? .36 : .34) + (small ? 62 : 112), small ? 13 : 15, {c: TOR, w: 600});
  };
  const work = (g, m, done) => {
    const {small} = m, R = room(m), sp = split(m, .46), L = done ? sp[0] : {...R, x: R.x + R.w * .22, w: R.w * .56}, th = still ? 180 : key(m.t, [[0, 60], [1, 60], [4, 180], [6.4, 180], [7.6, 60]]), G = {cx: L.x + L.w / 2, cy: L.y + L.h * .5, z: small ? 19 : 44};
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9'); stripes(g, m, L); const T = top(g, m, G, th, {mu: .1}); void T; pen.text(g, '위에서 본 고리', L.x + (small ? 8 : 16), L.y + (small ? 13 : 23), small ? 13 : 15, {al: 'left', c: C.soft, halo: 4}); pill(g, m, `${num(th)}°`, L.x + L.w - (small ? 6 : 14), L.y + L.h - (small ? 16 : 28), ANG, {al: 'right'});
    if (!done) return;
    const Q = sp[1], V = valley(g, m, Q, th, 2, {hi: 2.3, ys: [-2, -1, 0, 1, 2]}), x = V.X(20), y0 = V.Y(-1), y1 = V.Y(2); pen.line(g, [[V.X(60), y0], [x - 6, y0]], GREY, 1.4, [4, 4]); pen.line(g, [[V.X(180), y1], [x - 6, y1]], GREY, 1.4, [4, 4]); pen.span(g, x, y0, x, V.Y(V.u), TOR, small ? 2.6 : 4.5, small ? 4 : 7); if (V.u > 1.9) pill(g, m, '3 mJ', x + (small ? 0 : 0), V.Y(.5), TOR, {px: 18});
  };
  /* 같은 길이의 도선을 한 번, 두 번 감기 */
  const coils = (g, m, done) => {
    const {small} = m, R = room(m), gap = small ? 6 : 14, W = (R.h - gap) / 2, c = 7, t = still ? 5 : m.t % c, u = done ? 1 : still ? 1 : key(t, [[0, 0], [.6, 0], [3.2, 1], [6.3, 1], [7, 0]]), up = done ? (still ? 1 : ease(m.t / 1.2)) : 0; m.mem.cur = 2;
    [1, 2].forEach((n, i) => {
      const B = {x: R.x, y: R.y + i * (W + gap), w: R.w, h: W}; card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9');
      const LN = TAU * 1.55, k = min(B.w / 10.4, B.h / 3.15), P = cam(B.x + B.w / 2, B.y + B.h * .69, k, 0, 32), r1 = LN / (TAU * n), bend = max(.02, u);
      /* 곧은 도선을 조금씩 굽힌다: 굽은 정도 1/r 이 u 에 비례 */
      const pts = Array.from({length: 121}, (_, j) => { const s = (j / 120 - .5) * LN, kap = bend / r1, a = s * kap, y = (n > 1 ? (j / 120 - .5) * .34 : 0); return [sin(a) / kap, y, (cos(a) - 1) / kap + r1 * bend]; }), q = pts.map(p => P(...p));
      const mu = (n * r1 * r1) / (1.55 ** 2) * 2.3 * up; if (mu > .1) { pen.dot(g, ...P(0, 0, 0).slice(0, 2), small ? 3 : 5, MU); }
      const far = q.map((p, j) => [p, pts[j][2] < 0]); void far; copper(g, q, small ? 4 : 8);
      if (u > .98) for (let b = 0; b < 10; b++) { const v = (((m.mem.ph || 0) + b / 10) % 1) * 120, e = floor(v), p = q[e], w = q[min(120, e + 1)]; bead(g, mix(p[0], w[0], v - e), mix(p[1], w[1], v - e), small ? 2.4 : 4.4); }
      if (mu > .1) { const e = arrow3(g, P, [0, 0, 0], [0, mu, 0], MU, small ? 6 : 11); if (up > .9) pill(g, m, n > 1 ? '절반' : 'μ', e[0] + (small ? 26 : 48), e[1] + (small ? 9 : 16), MU, {px: 18}); }
      pen.text(g, n > 1 ? '두 번 감기' : '한 번 감기', B.x + (small ? 9 : 20), B.y + (small ? 15 : 30), small ? 14 : 18, {al: 'left', c: AMP, w: 600});
    });
  };
  /* 고르지 않은 자기장: 큰 고리에서 멀어질수록 벌어지는 자기력선 */
  const pullIn = (g, m, done) => {
    const {small, mem} = m, R = room(m), two = done ? 2 : 1, hh = (R.h - (two > 1 ? (small ? 6 : 14) : 0)) / two, x0 = R.x + (small ? 40 : 90), z = (R.x + R.w - x0) / 2.6, rl = small ? 16 : 34;
    if (!mem.gx) mem.gx = [1, -1].map(d => { const P = [1.25]; let x = 1.25, v = 0; for (let i = 0; i < 4000; i++) { const a = d * .55 * M.slope(x); v += a * .002; x += v * .002; if (x < .14 || x > 2.36) { P.push(clamp(x, .14, 2.36)); break; } P.push(x); } return P; });
    for (let i = 0; i < two; i++) {
      const B = {x: R.x, y: R.y + i * (hh + (small ? 6 : 14)), w: R.w, h: hh}, cy = B.y + B.h / 2, P = mem.gx[i], c = 6.6, t = still ? 2.2 : m.t % c, x = !done ? 1.25 : t < .6 ? 1.25 : t > c - .6 ? mix(P[P.length - 1], 1.25, ease((t - c + .6) / .6)) : P[min(P.length - 1, round((t - .6) / .002 * 1.1))], rl2 = two > 1 ? rl * .8 : rl * 1.25; card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9');
      g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, 12); g.clip();
      for (const e of [-1, -.5, 0, .5, 1]) { const L = Array.from({length: 41}, (_, j) => { const u = -.4 + 3.1 * j / 40; return [x0 + u * z, cy + e * rl2 * (1 + u * u) ** .75]; }); pen.line(g, L, MAG, small ? 1.4 : 2.2); const p = L[13], q = L[14]; head(g, q[0], q[1], atan2(q[1] - p[1], q[0] - p[0]), small ? 5 : 8, MAGT); }
      /* 큰 고리(옆에서) */
      const Rb = min(hh * .42, small ? 70 : 150); oval(g, x0, cy, small ? 7 : 15, Rb, 'rgba(200,121,65,.12)'); g.beginPath(); g.ellipse(x0, cy, small ? 7 : 15, Rb, 0, 0, 7); g.strokeStyle = CUD; g.lineWidth = small ? 6 : 11; g.stroke(); g.strokeStyle = CU; g.lineWidth = small ? 4 : 8; g.stroke();
      const X = x0 + x * z, r = small ? 13 : 26, d = i ? -1 : 1; g.beginPath(); g.ellipse(X, cy, r * .36, r, 0, 0, 7); g.strokeStyle = CUD; g.lineWidth = small ? 4.5 : 8; g.stroke(); g.strokeStyle = '#e0a060'; g.lineWidth = small ? 3 : 5.5; g.stroke(); pen.arrow(g, X, cy, X + d * (small ? 30 : 60), cy, MU, small ? 4.5 : 8);
      if (done && t > .5) { const f = d * M.slope(x) * (small ? 34 : 74); pen.arrow(g, X, cy - r - (small ? 7 : 14), X + f, cy - r - (small ? 7 : 14), TOR, small ? 4.5 : 8); }
      g.restore();
      if (done) pill(g, m, i ? '거꾸로 붙들면 약한 쪽으로' : '나란하면 센 쪽으로', B.x + B.w - (small ? 6 : 14), B.y + B.h - (small ? 15 : 26), TOR, {al: 'right', px: 15}); else { pill(g, m, '센 곳', x0 + (small ? 36 : 76), B.y + B.h - (small ? 16 : 30), MAGT); pill(g, m, '약한 곳', B.x + B.w - (small ? 5 : 14), B.y + B.h - (small ? 16 : 30), MAGT, {al: 'right'}); }
    }
  };
  const KP = m => { const [L] = split(m, m.small ? .58 : .56); return {L, ...eye(m, L)}; };

  const grip = m => { const {P} = KP(m), L = max(1.35, .6 + MUU(m.s) * 7.5), a = m.s.th * RAD, p = P(cos(a) * L, 0, sin(a) * L); return {id: 'th', x: p[0], y: p[1], r: m.small ? 30 : 42}; };

  const ring = {
    k: '전류 고리', nick: '전류 고리',
    s: {I: 1, A: 20, th: 60}, b: {I: 1, A: 20, th: 60}, act: 'th', cols: '1fr 1.15fr 1.15fr',
    n: {
      I: {i: 1, at: [0, 0], n: '고리의 전류 I', u: 'A', d: 1, min: 0, max: 2, step: .1, c: AMP},
      A: {i: 1, at: [0, 1], n: '고리의 넓이 A', u: 'cm²', min: 10, max: 30, step: 2, x0: 0, c: LEN},
      mu: {at: [1, 0], n: '자기 모멘트 μ', u: 'A·m²', d: 2, c: MU, f: MUU, fmt: v => num(v, 3).replace(/0$/, ''), e: s => `50번 × ${tint(AMP, num(s.I, 1) + ' A')} × ${tint(LEN, num(s.A / 1e4, 4) + ' m²')}`},
      th: {i: 1, at: [1, 1], n: 'μ와 B의 각 θ', u: '°', min: 0, max: 180, step: 5, c: ANG},
      T: {at: [2, 0], n: '돌림힘', u: 'mN·m', d: 2, c: TOR, f: TQ, lo: () => 0, hi: () => 3.3, e: s => `${tint(MU, num(MUU(s), 2))} × 10 mT × sin ${tint(ANG, num(s.th) + '°')}`},
      U: {at: [2, 1], n: '에너지', u: 'mJ', d: 2, c: EN, f: UU, lo: () => -3.3, hi: () => 3.3, tag: () => '', e: s => `−${tint(MU, num(MUU(s), 2))} × 10 mT × cos ${tint(ANG, num(s.th) + '°')}`},
    },
    l: [['I', 'mu', '전류 × 넓이'], ['A', 'mu'], ['mu', 'T', '비스듬할수록 돌려요'], ['mu', 'U'], ['th', 'T'], ['th', 'U', '나란하면 낮아요']],
    enter(m) { m.mem.own = 0; m.mem.cur = 1; },
    tick: spinUp,
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    knobs: m => (m.ui.k ? [grip(m)] : []),
    pull(m, id, x, y) { const {L, k} = KP(m), u = (x - L.x - L.w / 2) / k, v = (y - L.y - L.h * .51) / k / sin(EL * RAD), ca = cos(AZ * RAD), sa = sin(AZ * RAD), X = u * ca - v * sa, Z = u * sa + v * ca; let a = atan2(Z, X) / RAD; if (a < 0) a = a > -90 ? 0 : 180; m.mem.own = 1; m.set({th: clamp(round(a / 5) * 5, 0, 180)}, 'th'); },
    steps: [
      {
        k: '예상', h: '자기장 속의 고리에<br>전류를 흘리면요?', p: '큰 코일 한 쌍이 고른 자기장을 만들고, 그 사이에 네모 고리를 실로 매달았어요. 고리에 전류가 흐르는데 지금은 집게로 붙들고 있어요. 놓으면 어떻게 될까요?',
        s: {I: 1, A: 20, th: 60}, show: [], fix: 1, ui: {one: 1}, ask: ['한쪽 코일로 끌려간다', '제자리에서 돈다', '가만히 있다'],
        a: {h: '제자리에서 돌아<br>자기장과 나란해져요', show: [], ui: {one: 2}, p: ['고른 자기장에서는 어느 쪽으로도 끌려가지 않아요. 돌기만 해요. 파란 화살표가 나침반 바늘처럼 자기장 쪽을 찾아가지요.', '맞아요. 파란 화살표가 나침반 바늘처럼 자기장 쪽을 찾아가요. 왜 도는지 볼까요?', '고리의 네 변에 전류가 흐르니 저마다 힘을 받아요. 파란 화살표가 나침반 바늘처럼 돌아요.']},
        go: '왜 돌까요?',
      },
      {
        k: '짝힘', h: '네 힘을 더하면 0인데<br>고리는 돌아요', p: '위아래 변의 두 힘은 한 직선 위에서 서로 지워져요. 옆의 두 변은 25 mN씩 서로 반대로 밀리는데, 한 직선에 있지 않아서 고리를 돌려요. 이런 두 힘을 <b>짝힘</b>이라고 해요.',
        s: {I: 1, A: 20, th: 60}, show: [], lit: ['I'], fix: 1, ui: {pair: 1},
      },
      {
        k: '팔', h: '두 힘이 벌어질수록<br>세게 돌려요', p: '힘은 늘 25 mN인데 둘 사이의 팔이 4 cm × sin θ로 바뀌어요. 90°일 때 가장 벌어져서 25 mN × 4 cm = 1 mN·m예요. 0°와 180°에서는 팔이 없어요.',
        s: {I: 1, A: 20, th: 90}, b: {I: 1, A: 20, th: 90}, show: ['T'], lit: ['th', 'T'], fix: 1, ui: {arm: 1},
      },
      {
        k: '모양', h: '넓이만 같으면<br>모양이 달라도 똑같아요', p: '어떤 고리든 작은 네모로 채울 수 있어요. 맞닿은 변의 전류는 서로 반대라 지워지고 테두리만 남아요. 그래서 전류 × 넓이만 세면 돼요. 이것이 <b>자기 모멘트</b> μ예요.',
        s: {I: 1, A: 20, th: 90}, b: {I: 1, A: 20, th: 90}, act: 'A', show: ['mu', 'T'], lit: ['I', 'A', 'mu'], fix: 1, ui: {tile: 1},
      },
      {
        k: '에너지', h: '나란하면 골짜기,<br>거꾸로면 꼭대기예요', p: '고리를 거꾸로 돌려놓으려면 손이 일을 해야 해요. 그 일이 에너지로 쌓여요. 놓으면 골짜기로 굴러 내려가듯 나란한 쪽으로 돌아오지요. <b>U = −μB cos θ</b>',
        s: {I: 1, A: 20, th: 180}, b: {I: 1, A: 20, th: 180}, show: ['mu', 'T', 'U'], lit: ['th', 'U'], fix: 1, ui: {hill: 1},
      },
      {
        k: '진동', h: '살짝 돌렸다 놓으면<br>0.63초마다 오가요', p: '골짜기 바닥은 그릇처럼 생겨서 용수철처럼 흔들려요. T = 2π√(J/μB)이고 회전 관성 J는 10⁻⁵ kg·m²예요. 120°처럼 크게 돌리면 더 걸려요. 3배 느리게 보여 줘요.',
        s: {I: 1, A: 20, th: 15}, b: {I: 1, A: 20, th: 15}, show: ['mu', 'T', 'U'], lit: ['mu', 'T'], fix: 1, ui: {shake: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.I < .05 ? '전류가 없으면<br>돌지 않아요' : s.th === 0 ? '나란해서<br>더 돌지 않아요' : s.th === 180 ? '거꾸로 서 있어서<br>조금만 건드려도 돌아요' : `${num(s.th)}°에서는<br>${num(TQ(s), 2)} mN·m로 돌려요`), p: '파란 화살표의 끝을 잡아 고리를 돌려 보세요. 골짜기의 공이 지금의 에너지예요. <b>τ = μB sin θ, U = −μB cos θ</b>',
        s: {I: 1.5, A: 20, th: 60}, b: {I: 1, A: 20, th: 60}, act: 'th', ui: {free: 1, k: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '30°로 붙든 고리가<br>0.6 mN·m로 돌게 하세요', p: '50번 감은 20 cm² 고리이고, 자기장은 10 mT예요. 전류를 정하고 재어 보세요.',
            s: {I: .5, A: 20, th: 30}, b: {I: .5, A: 20, th: 30}, act: 'I', show: ['mu'], lit: ['I', 'mu', 'T'], fix: ['A', 'th'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '재어 보기', throw: () => 1.1,
            ok: ({s}) => abs(s.I - 1.2) < .01, yes: '맞았어요. 1.2 A예요', yp: 'sin 30° = 0.5이니 μB는 1.2 mN·m여야 해요. 1 A일 때 μB가 50 × 1 × 0.002 × 0.01 = 1 mN·m이니 1.2 A가 필요해요.',
            no: ({s}) => `${num(TQ(s), 2)} mN·m가 나왔어요. ${TQ(s) < .6 ? '조금 더 세게 돌려야 해요.' : '너무 세요.'}`,
          },
          {
            h: '60°에서 180°까지<br>천천히 돌리는 일은?', p: '이번에는 고리에 2 A가 흘러서 μB = 2 mJ이에요. 손으로 천천히 돌려 거꾸로 세워요.',
            s: {I: 2, A: 20, th: 60}, b: {I: 2, A: 20, th: 60}, show: ['mu'], lit: ['mu', 'U'], keep: 1, fix: 1, ui: {work: 1}, after: {work: 2}, then: m => { m.t = 0; }, ask: ['1 mJ', '3 mJ', '4 mJ'], ok: 1,
            yes: '맞았어요. 3 mJ이에요', yp: '60°의 에너지는 −2 × 0.5 = −1 mJ, 180°는 +2 mJ이에요. 둘의 차이인 3 mJ만큼 손이 일해요.',
            why: ['크기만 견주어 2 − 1로 셈한 값이에요. 60°의 에너지는 부호가 무엇일까요?', '', '0°에서 출발했을 때의 값이에요. 이번에는 60°에서 출발해요.'],
          },
          {
            h: '같은 길이의 도선을 두 번<br>감으면 모멘트는요?', p: '도선 한 가닥을 크게 한 번 감았을 때와, 작게 두 번 감았을 때를 견주어요. 흐르는 전류는 같아요.',
            s: {I: 1, A: 20, th: 90}, b: {I: 1, A: 20, th: 90}, show: [], lit: [], keep: 1, fix: 1, ui: {wind: 1}, after: {wind: 2}, then: m => { m.t = 0; }, ask: ['두 번 감은 쪽이 2배', '둘이 같다', '두 번 감은 쪽이 절반'], ok: 2,
            yes: '맞았어요. 절반이에요', yp: '두 번 감으면 반지름이 절반이라 넓이는 4분의 1이에요. 2번 × ¼ = ½이지요. 도선의 길이가 정해져 있으면 한 번 크게 감을 때 가장 커요.',
            why: ['감은 수는 2배가 맞아요. 반지름과 넓이도 그대로일까요?', '반지름이 절반이면 넓이는 몇 배가 될까요?', ''],
          },
          {
            h: '고르지 않은 자기장이면<br>나란한 고리는요?', p: '왼쪽의 큰 고리에 가까울수록 자기장이 세요. 작은 고리의 모멘트는 이미 자기장과 나란해요.',
            s: {I: 1, A: 20, th: 0}, b: {I: 1, A: 20, th: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {grad: 1}, after: {grad: 2}, then: m => { m.t = 0; }, ask: ['그대로 머문다', '센 쪽으로 끌려간다', '약한 쪽으로 밀려난다'], ok: 1,
            yes: '맞았어요. 센 쪽으로 가요', yp: 'U = −μB이니 B가 센 곳일수록 에너지가 낮아요. 거꾸로 붙들어 두면 반대로 밀려나요. 자석이 쇠붙이를 끌어당기는 것도 이 힘이에요.',
            why: ['고른 자기장이라면 맞아요. 이번에는 왼쪽과 오른쪽의 세기가 달라요.', '', '모멘트가 자기장과 거꾸로일 때의 이야기예요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small} = m;
      back(g, w, h); m.mem.cur = 1;
      if (ui.one) first(g, m, ui.one > 1);
      else if (ui.pair) four(g, m);
      else if (ui.arm) arm(g, m);
      else if (ui.tile) shapes(g, m);
      else if (ui.hill) hill(g, m);
      else if (ui.shake) shake(g, m);
      else if (ui.tune) gauge(g, m);
      else if (ui.work) work(g, m, ui.work > 1);
      else if (ui.wind) coils(g, m, ui.wind > 1);
      else if (ui.grad) pullIn(g, m, ui.grad > 1);
      else {
        const {L, P} = KP(m), Q = split(m, small ? .58 : .56)[1]; m.mem.cur = s.I;
        const front = hoops(g, m, P), D = loop(g, m, P, s.th, {I: s.I, A: s.A, mu: MUU(s), km: 7.5}), F = M.sides(s.I, s.th)[0].F[2] * sqrt(s.A / 20) * .03;
        for (const e of [1, -1]) { const p = [D.t[0] * D.b * e, 0, D.t[2] * D.b * e]; if (F > .06) arrow3(g, P, p, [p[0], 0, p[2] + e * F], TOR, small ? 4 : 7); }
        front(); const K = grip(m); pen.line(g, [D.tip, [K.x, K.y]], 'rgba(35,96,196,.35)', small ? 1.6 : 2.4, [4, 4]); pen.knob(g, K.x, K.y, ANG, atan2(D.n[2] * 1, -D.n[0] * 2.4) - PI / 2, m.hot === 'th' || m.hold === 'th', small ? 11 : 14);
        pill(g, m, `${num(s.th)}°`, K.x, K.y + (small ? 24 : 38), ANG);
        valley(g, m, Q, s.th, MUU(s) * 10, {hi: 3.4, ys: [-3, 0, 3]}); void L;
      }
      veil(g, m, BG);
    },
  };

  /* ══ 2. 도는 전하 ══ */
  const NM = ['고리', '원판', '공'], MUK = s => M.mu(s.k, s.w), LK = s => M.ang(s.k, s.w);
  /* 전하들의 자리: 고리는 둘레에, 원판은 넓이에 고르게, 공은 속까지 고르게 */
  const SPOT = [
    Array.from({length: 12}, (_, i) => [1, 0, i * TAU / 12]),
    Array.from({length: 26}, (_, i) => [sqrt((i + .6) / 26) * .95, 0, i * 2.39996]),
    Array.from({length: 34}, (_, i) => { const r = ((i * .618 + .3) % 1) ** (1 / 3) * .94, c = 1 - 2 * (i + .5) / 34; return [r * sqrt(1 - c * c), r * c, i * 2.39996]; }),
  ];
  const plus = (g, x, y, r, neg) => { pen.dot(g, x, y, r, neg ? NEGA : POSI); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', max(1, r * .26)); if (!neg) pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', max(1, r * .26)); };
  /* 도는 물체. up 축의 방향(단위 벡터), ph 돈 각. 위에서 보아 시계 반대 방향으로 돈다 */
  const body = (g, m, P, k, ph, o = {}) => {
    const {small} = m, R = o.R || 1, u = o.up || [0, 1, 0], ref = abs(u[1]) > .999 ? [1, 0, 0] : [u[1], -u[0], 0], lr = hypot(...ref), a = ref.map(v => v / lr), b = M.cross(u, a), at = (r, y, t) => { const c = r * R * cos(t), s = r * R * sin(t), h = y * R; return P(a[0] * c + b[0] * s + u[0] * h, a[1] * c + b[1] * s + u[1] * h, a[2] * c + b[2] * s + u[2] * h); };
    const rim = (r, y = 0) => Array.from({length: 73}, (_, i) => at(r, y, i * TAU / 72)), br = o.br || (small ? 4 : 7), O = P(0, 0, 0);
    if (k === 0) { const q = rim(1); pen.line(g, q, '#8f9aa8', small ? 7 : 13); pen.line(g, q, '#cdd5de', small ? 5 : 9); }
    if (k === 1) { const q = rim(1); pen.area(g, q.map(p => [p[0], p[1] + (small ? 3 : 6)]), '#98a4b2'); pen.area(g, q, '#d9dfe7'); pen.line(g, q, '#aab4c0', small ? 1.4 : 2.2); pen.line(g, rim(.5), '#c3ccd6', 1.2); }
    if (k === 2) { const e = P(0, 0, 0), z = hypot(at(1, 0, 0)[0] - e[0], at(1, 0, 0)[1] - e[1]), r = o.pr || z; const s = g.createRadialGradient(O[0] - r * .35, O[1] - r * .4, r * .1, O[0], O[1], r); s.addColorStop(0, '#fff'); s.addColorStop(.5, 'rgba(217,224,233,.85)'); s.addColorStop(1, 'rgba(160,172,187,.85)'); pen.dot(g, O[0], O[1], r, s); pen.line(g, rim(1).filter((_, i) => at(1, 0, i * TAU / 72)[2] >= O[2] - .02), 'rgba(110,124,140,.5)', 1.2); }
    const L = (o.spots || SPOT[k]).map(([r, y, t]) => at(r, y, t + ph)).sort((x, y) => x[2] - y[2]); const late = [];
    for (const p of L) { if (k === 0 && o.split && p[2] > O[2]) late.push(p); else plus(g, p[0], p[1], br * (k === 2 ? .85 : 1), o.neg); }
    return {at, front: () => late.forEach(p => plus(g, p[0], p[1], br, o.neg)), O};
  };
  /* 모멘트와 각운동량 화살표: 가운데에서 축을 따라. 둘을 살짝 벌려 그린다 */
  const pairUp = (g, m, P, u, mu, L, o = {}) => { const {small} = m, d = .09, w = small ? 5 : 9; if (L > .03) arrow3(g, P, [d, 0, 0], [d + u[0] * L, u[1] * L, u[2] * L], LA, w); if (abs(mu) > .03) arrow3(g, P, [-d, 0, 0], [-d + u[0] * mu, u[1] * mu, u[2] * mu], MU, w); void o; };
  const rotSign = (g, m, P, R, y = 0) => { const Q = Array.from({length: 17}, (_, i) => { const a = -PI * .72 + i * .085; return P(R * cos(a), y, -R * sin(a)); }); pen.line(g, Q, ANG, m.small ? 2 : 3.4); const e = Q[16], f = Q[15]; head(g, e[0], e[1], atan2(e[1] - f[1], e[0] - f[0]), m.small ? 5.5 : 10, ANG); };
  const cell = (m, i, n) => { const R = room(m), gap = m.small ? 6 : 16, w = (R.w - gap * (n - 1)) / n; return {x: R.x + i * (w + gap), y: R.y, w, h: R.h}; };
  const seat = (B, o = {}) => { const k = min(B.w / (o.w || 2.9), B.h / (o.h || 3.4)); return {k, P: cam(B.x + B.w / 2, B.y + B.h * (o.y || .66), k, 0, o.el || 28)}; };

  const race = (g, m, done) => {
    const {small, mem} = m, up = done ? (still ? 1 : ease((m.t - .4) / 1.4)) : 0; mem.w = 1.5;
    [0, 1].forEach(k => { const B = cell(m, k, 2), {P} = seat(B); card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9'); body(g, m, P, k, mem.rot || 0); rotSign(g, m, P, 1.24);
      const h = M.mu(k, 100) * 3.1 * up; if (h > .05) { const e = arrow3(g, P, [0, 0, 0], [0, h, 0], MU, small ? 7 : 13); if (up > .95) pill(g, m, k ? '절반' : 'μ', e[0] + (small ? 26 : 50), e[1] + (small ? 10 : 18), MU, {px: 18}); }
      pen.text(g, NM[k], B.x + (small ? 10 : 20), B.y + (small ? 16 : 30), small ? 15 : 20, {al: 'left', w: 600, halo: 0}); });
  };
  /* 문을 지나는 전하를 센다 */
  const gate = (g, m) => {
    const {small, mem} = m, [L, Q] = split(m, small ? .58 : .6), {P} = seat(L, {w: 2.9, h: 2.7, y: .56}), px = small ? 13 : 16, per = 4.8, t = still ? 4.1 : m.t, ph = t / per * TAU, n = 8, spots = Array.from({length: n}, (_, i) => [1, 0, i * TAU / n]);
    mem.w = 0; card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9');
    /* 문은 앞쪽 가운데. 전하는 왼쪽에서 오른쪽으로 지난다 */
    const a0 = -PI / 2, turns = ph / TAU * n, last = (turns % 1), cnt = floor(turns) % n || (turns >= 1 ? n : 0), flash = still ? 0 : max(0, 1 - last * 2.2) * (turns >= 1 ? 1 : 0);
    const p = P(0, 0, 1), gw = small ? 15 : 28, gh = small ? 50 : 96; const B = body(g, m, P, 0, ph + a0, {spots, br: small ? 6 : 11}); void B;
    g.save(); g.shadowColor = 'rgba(40,40,80,.2)'; g.shadowBlur = 6; for (const e of [-1, 1]) pen.box(g, p[0] + e * gw - (small ? 3 : 6), p[1] - gh * .62, small ? 6 : 12, gh, 2, '#56636f'); pen.box(g, p[0] - gw - (small ? 3 : 6), p[1] - gh * .62 - (small ? 7 : 13), gw * 2 + (small ? 6 : 12), small ? 8 : 15, 3, flash > .05 ? `rgb(${round(mix(86, 240, flash))},${round(mix(99, 170, flash))},${round(mix(111, 40, flash))})` : '#56636f'); g.restore();
    rotSign(g, m, P, 1.3, 0); note(g, m, '훨씬 느리게', L.x + L.w - (small ? 8 : 14), L.y + (small ? 13 : 22));
    card(g, Q.x, Q.y, Q.w, Q.h); const bx = Q.x + Q.w * (small ? .2 : .22), bw = small ? 30 : 62, by = Q.y + Q.h - (small ? 40 : 76), bh = Q.h - (small ? 92 : 170); pen.text(g, '문을 지난 전하', Q.x + Q.w / 2, Q.y + (small ? 14 : 27), px, {halo: 0, w: 600, c: POSI});
    pen.box(g, bx - 2, by - bh - 2, bw + 4, bh + 4, 5, '#eef1f5'); for (let i = 0; i < cnt; i++) plus(g, bx + bw / 2, by - bh * (i + .5) / n, min(bw * .4, bh / n * .44));
    pen.text(g, `${trim(cnt / n, 2)} μC`, bx + bw + (small ? 9 : 22), by - bh * .5, small ? 16 : 26, {al: 'left', halo: 0, w: 600, c: POSI}); pen.text(g, '한 바퀴에 1 μC', Q.x + Q.w / 2, by + (small ? 17 : 32), px, {halo: 0, c: C.soft}); if (!small) pen.text(g, '1초에 15.9바퀴 → 15.9 μA', Q.x + Q.w / 2, Q.y + (small ? 32 : 58), px, {halo: 0, c: AMP, w: 600});
  };
  /* 원판을 고리 다섯으로 */
  const five = (g, m) => {
    const {small, mem} = m, [L, Q] = split(m, .5), {P} = seat(L, {w: 2.5, h: 2.6, y: .52, el: 42}), S = M.rings(5, 100), c = 9, t = still ? 7 : m.t % c, k = clamp((t - .5) / .95, 0, 5), f = 1 - ease((t - 8.4) / .6), px = small ? 13 : 15, now = min(4, floor(k));
    mem.w = 1.1; card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9'); const el = r => Array.from({length: 61}, (_, i) => P(r * cos(i * TAU / 60), 0, r * sin(i * TAU / 60)));
    const COL = ['#dfe6f3', '#c3d3ef', '#9dbae6', '#6f99d9', '#3f75c6']; for (let i = 4; i >= 0; i--) { const on = clamp(k - i, 0, 1) * f; pen.area(g, el(S[i].b), '#e6eaf0'); faint(g, on, () => pen.area(g, el(S[i].b), COL[i])); pen.line(g, el(S[i].b), '#fff', small ? 1.4 : 2.4); }
    SPOT[1].forEach(([r, y, a]) => { const q = P(r * cos(a + mem.rot), 0, -r * sin(a + mem.rot)); plus(g, q[0], q[1], small ? 3.6 : 6); });
    pen.text(g, '고리 다섯으로 나눈 원판', L.x + L.w / 2, L.y + L.h - (small ? 14 : 28), px, {c: C.soft, halo: 3});
    card(g, Q.x, Q.y, Q.w, Q.h); const l = small ? 12 : 28, by = Q.y + Q.h - (small ? 30 : 54), bh = Q.h - (small ? 74 : 130), hi = .27, n = 6.4, W = (Q.w - 2 * l) / n, Y = v => by - bh * v / hi; pen.text(g, small ? '모멘트 (μA·m²)' : '고리마다의 모멘트 (μA·m²)', Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: MU}); pen.line(g, [[Q.x + l - 4, by], [Q.x + Q.w - l + 4, by]], '#b7c1cb', 1.6);
    let sum = 0; S.forEach((r, i) => { const on = clamp(k - i, 0, 1) * f, x = Q.x + l + W * i, h = r.mu * on; pen.box(g, x + W * .14, Y(h), W * .72, by - Y(h), 2, COL[i]); pen.box(g, Q.x + l + W * 5.4, Y(sum + h), W * .9, max(0, Y(sum) - Y(sum + h)), 0, COL[i]); sum += h; });
    pen.text(g, '안쪽', Q.x + l + W * .5, by + (small ? 12 : 20), px, {halo: 0, c: C.soft}); pen.text(g, '바깥', Q.x + l + W * 4.4, by + (small ? 12 : 20), px, {halo: 0, c: C.soft}); pen.text(g, '합', Q.x + l + W * 5.85, by + (small ? 12 : 20), px, {halo: 0, c: MU, w: 600}); if (sum > .02) pen.text(g, num(sum, 2), Q.x + l + W * 5.85, Y(sum) - (small ? 10 : 16), px, {halo: 3, c: k > 4.98 ? MU : '#8ba7d2', w: 600}); void now;
  };
  /* μ 와 L 의 그래프: 모두 한 직선 위 */
  const line2 = (g, m, B, pts, o = {}) => {
    const {small} = m, px = small ? 13 : 15, l = small ? 30 : 56, pb = small ? 32 : 54, pt = small ? 28 : 50, X = v => B.x + l + (B.w - l - (small ? 10 : 24)) * v / 25, Y = v => B.y + B.h - pb - (B.h - pt - pb) * v / 1.25;
    card(g, B.x, B.y, B.w, B.h); pen.text(g, small ? 'μ (μA·m²)' : '모멘트 μ (μA·m²)', B.x + (small ? 7 : 14), B.y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: MU}); pen.text(g, small ? 'L (g·m²/s)' : '각운동량 L (g·m²/s)', B.x + B.w - (small ? 7 : 14), B.y + B.h - (small ? 9 : 16), px, {al: 'right', halo: 0, w: 600, c: LA});
    for (const v of [.5, 1]) { pen.line(g, [[X(0), Y(v)], [X(25), Y(v)]], '#edf0f4', 1.2); pen.text(g, num(v, 1), X(0) - (small ? 5 : 9), Y(v), px, {al: 'right', halo: 0, c: C.soft}); } for (const v of [10, 20]) pen.text(g, `${v}`, X(v), Y(0) + (small ? 9 : 14), px, {halo: 0, c: C.soft});
    pen.line(g, [[X(0), Y(1.25)], [X(0), Y(0)], [X(25), Y(0)]], '#8b97a2', 1.8); pen.line(g, [[X(0), Y(0)], [X(25), Y(1.25)]], 'rgba(160,58,148,.38)', small ? 2.4 : 4); if (small) pen.text(g, '기울기 q/2m', B.x + B.w - 7, Y(.17), px, {al: 'right', c: TOR, w: 600}); else pen.text(g, '기울기 q/2m', X(15.5), Y(.775) + 34, px, {al: 'left', c: TOR, w: 600});
    for (const [k, w, a] of pts) { const x = X(M.ang(k, w)), y = Y(M.mu(k, w)); faint(g, a ?? 1, () => { pen.dot(g, x, y, small ? 6 : 10, '#fff'); pen.dot(g, x, y, small ? 4.8 : 8, KC[k]); }); if ((a ?? 1) > .9) pen.text(g, NM[k], x + (k > 1 ? 1 : -1) * (small ? 8 : 14), y + (k > 1 ? 1 : -1) * (small ? 9 : 15), px, {al: k > 1 ? 'left' : 'right', c: KC[k], w: 600}); }
    void o;
  };
  const KC = ['#b34f05', '#1d6f7a', '#8a3f9c'];
  const same = (g, m) => {
    const {small, mem} = m, [L, Q] = split(m, small ? .42 : .44), w = still ? 200 : key(m.t, [[0, 60], [.8, 60], [3.4, 240], [5.4, 240], [7.6, 60]]), hh = L.h / 3; mem.w = w / 70; card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9');
    [0, 1, 2].forEach(k => { const k0 = min(hh / 2.6, L.w / 5.4), P = cam(L.x + L.w * .4, L.y + hh * (k + .53), k0, 0, 26); body(g, m, P, k, mem.rot || 0, {br: small ? 2.6 : 4.6}); const u = [0, 1, 0], mu = M.mu(k, w) * 1.05, La = M.ang(k, w) * .0525; const x = L.x + L.w * .78, y = L.y + hh * (k + .8), q = hh * .6 / 1.26; void u; pen.arrow(g, x, y, x, y - mu * q, MU, small ? 4.5 : 8); pen.arrow(g, x + (small ? 15 : 30), y, x + (small ? 15 : 30), y - La * q, LA, small ? 4.5 : 8); pen.text(g, NM[k], L.x + (small ? 5 : 14), L.y + hh * k + (small ? 12 : 22), small ? 13 : 16, {al: 'left', c: KC[k], w: 600, halo: 3}); });
    pen.text(g, 'μ', L.x + L.w * .78, L.y + L.h - (small ? 8 : 14), small ? 13 : 16, {c: MU, w: 700, halo: 3}); pen.text(g, 'L', L.x + L.w * .78 + (small ? 15 : 30), L.y + L.h - (small ? 8 : 14), small ? 13 : 16, {c: LA, w: 700, halo: 3});
    line2(g, m, Q, [[2, w], [1, w], [0, w]]);
  };
  /* 자기장 속의 세차. 화살표 끝이 그리는 원 */
  const TILT = 34 * RAD;
  const gyro = (g, m, B, om, o = {}) => {
    const {small, mem} = m, {P} = seat(B, {w: o.w || 3.4, h: 3.5, y: o.y || .68, el: 24}), ph = (still ? .9 : m.t * om) + (o.p0 || .5), u = [sin(TILT) * cos(ph), cos(TILT), -sin(TILT) * sin(ph)], S = o.len || 1.75;
    for (const [x, z] of [[-1.35, -.5], [1.35, -.5], [-.55, -1], [.55, -1]]) faint(g, .5, () => { const a = P(x, -.75, z), b = P(x, o.hi || 2.05, z); pen.line(g, [a, b], MAG, small ? 1.4 : 2.2); head(g, b[0], b[1], -PI / 2, small ? 5 : 8, MAG); });
    const cir = Array.from({length: 73}, (_, i) => P(S * sin(TILT) * cos(i * TAU / 72), S * cos(TILT), -S * sin(TILT) * sin(i * TAU / 72))); pen.line(g, cir, 'rgba(31,127,76,.4)', small ? 1.4 : 2.2, [5, 5]);
    if (o.body != null) body(g, m, P, o.body, mem.rot || 0, {up: u, R: .78, neg: o.neg, br: small ? 3.4 : 6}); else { const p = P(0, 0, 0), r = (small ? 13 : 24); pen.ball(g, p[0], p[1], r, NEGA); pen.line(g, [[p[0] - r * .45, p[1]], [p[0] + r * .45, p[1]]], '#fff', small ? 2 : 3.4); }
    const mu = (o.neg ? -1 : 1) * (o.mu || .95); arrow3(g, P, [0, 0, 0], u.map(v => v * S), LA, small ? 5 : 9); arrow3(g, P, [0, 0, 0], u.map(v => v * mu), MU, small ? 5 : 9);
    const e = u.map(v => v * S), d = [u[2], 0, -u[0]].map(v => v * sign(om || 1) / sin(TILT) * .62); if (o.tq) { const q = arrow3(g, P, e, [e[0] + d[0], e[1], e[2] + d[2]], TOR, small ? 4.5 : 8); void q; }
    return {P, u, ph, cir};
  };
  const wobble = (g, m) => {
    const {small, mem} = m, R = room(m), B = {...R, x: R.x + R.w * .1, w: R.w * .8}; mem.w = 5;
    /* +전하: 위에서 보아 시계 방향으로 옆돈다 */
    const G = gyro(g, m, B, -1, {body: 0, tq: 1, w: 3.6}), a = G.P(...G.u.map(v => v * 1.75)); const px = small ? 13 : 17; void a;
    pen.text(g, 'B', G.P(1.35, 2.05, -.5)[0] + (small ? 11 : 20), G.P(1.35, 2.05, -.5)[1] + 4, small ? 15 : 20, {c: MAGT, w: 700});
    const lx = R.x + (small ? 8 : 22), ly = R.y + (small ? 16 : 32), dy = small ? 20 : 32; [['L 각운동량', LA], ['μ 모멘트', MU], ['돌림힘', TOR]].forEach(([t, c], i) => { pen.line(g, [[lx, ly + i * dy], [lx + (small ? 12 : 22), ly + i * dy]], c, small ? 4 : 7); pen.text(g, t, lx + (small ? 18 : 32), ly + i * dy, px, {al: 'left', c, w: 600}); });
  };
  const spinTwo = (g, m) => {
    const {small, mem} = m, om = .8, px = small ? 13 : 17; mem.w = 4;
    [[2, 1, '전하가 도는 공'], [null, 2, '전자의 스핀']].forEach(([b, k, t], i) => { const B = cell(m, i, 2); card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9'); const G = gyro(g, m, B, om * k, {body: b, neg: 1, w: 3.5, mu: .46 * k, hi: 1.7, y: .635}), P = G.P;
      /* 돈 만큼 부채꼴을 칠한다 */
      const tt = still ? 3.4 : m.t % (TAU / om), a = om * k * tt, n = 40, S = 1.75 * sin(TILT), y = 1.75 * cos(TILT), a1 = .5 + (still ? 0 : 0), q = Array.from({length: n + 1}, (_, j) => { const v = a1 + min(a, TAU) * j / n; return P(S * cos(v), y, -S * sin(v)); }); faint(g, .22 + (a > TAU ? .2 : 0), () => pen.area(g, [P(0, y, 0), ...q], LA));
      pen.text(g, t, B.x + B.w / 2, B.y + (small ? 15 : 28), px, {w: 600, halo: 3}); pill(g, m, `${num(a / TAU, 1)}바퀴`, B.x + B.w / 2, B.y + B.h - (small ? 16 : 30), LA, {px: 18}); });
  };
  /* 문제: 수소의 전자, 전하만 고리에 있는 원판, 거꾸로인 전하 */
  const bohrPic = (g, m, done) => {
    const {small} = m, R = room(m), {P} = seat(R, {w: 5, h: 3.1, y: done ? .62 : .55, el: 30}), px = small ? 14 : 18, a = (still ? .8 : m.t * 2.2), rim = Array.from({length: 73}, (_, i) => P(1.25 * cos(i * TAU / 72), 0, 1.25 * sin(i * TAU / 72))), e = P(1.25 * cos(a), 0, -1.25 * sin(a)), O = P(0, 0, 0), up = done ? (still ? 1 : ease(m.t / 1.2)) : 0;
    pen.line(g, rim, '#b9c4d8', small ? 1.6 : 2.4, [6, 5]); const nuc = () => plus(g, O[0], O[1], small ? 9 : 17), el = () => plus(g, e[0], e[1], small ? 7 : 13, 1); if (e[2] < O[2]) { el(); nuc(); } else { nuc(); }
    if (up > .05) { const q = arrow3(g, P, [0, 0, 0], [0, -.95 * up, 0], MU, small ? 6 : 11); void q; nuc(); if (up > .95) pill(g, m, '9.3 × 10⁻²⁴ A·m²', P(0, -.95, 0)[0] + (small ? 14 : 26), P(0, -.95, 0)[1] - (small ? 4 : 8), MU, {al: 'left', px: 18}); }
    if (e[2] >= O[2]) el(); const q = P(-1.25, 0, 0); pen.span(g, O[0], R.y + (small ? 20 : 40), q[0], R.y + (small ? 20 : 40), LEN, small ? 2 : 3); pen.text(g, '5.3 × 10⁻¹¹ m', q[0] - (small ? 8 : 16), R.y + (small ? 20 : 40), px - 1, {al: 'right', c: LEN, w: 600}); pen.text(g, '2.2 × 10⁶ m/s', P(1.25, 0, 0)[0] + (small ? 10 : 22), P(1.25, 0, 0)[1], px - 1, {al: 'left', c: ANG, w: 600});
  };
  const mixPic = (g, m, done) => {
    const {small, mem} = m, R = room(m), sp = split(m, .55), B = done ? sp[0] : {...R, x: R.x + R.w * .2, w: R.w * .6}, {P} = seat(B, {w: 2.9, h: 2.4, y: .55, el: 30}); mem.w = 1.5; card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9');
    const el = r => Array.from({length: 61}, (_, i) => P(r * cos(i * TAU / 60), 0, r * sin(i * TAU / 60))), th = small ? 7 : 14; pen.area(g, el(1).map(p => [p[0], p[1] + th]), '#6c7887'); pen.area(g, el(1), '#aab5c2'); pen.line(g, el(.9), '#98a4b2', 1.4); for (let i = 0; i < 6; i++) { const a = mem.rot + i * PI / 3; pen.line(g, [P(.12 * cos(a), 0, -.12 * sin(a)), P(.82 * cos(a), 0, -.82 * sin(a))], '#98a4b2', small ? 1.2 : 2); } SPOT[0].map(([r, y, a]) => P(.95 * cos(a + mem.rot), 0, -.95 * sin(a + mem.rot))).sort((a, b) => a[2] - b[2]).forEach(p => plus(g, p[0], p[1], small ? 5 : 9)); rotSign(g, m, P, 1.24);
    pen.text(g, '전하는 테두리에만', B.x + B.w / 2, B.y + (small ? 15 : 28), small ? 13 : 16, {c: POSI, w: 600, halo: 3}); pen.text(g, '질량은 원판에 고르게', B.x + B.w / 2, B.y + B.h - (small ? 14 : 26), small ? 13 : 16, {c: '#56636f', w: 600, halo: 3});
    if (!done) return; const Q = sp[1], up = still ? 1 : ease(m.t / 1.4), px = small ? 13 : 16, by = Q.y + Q.h - (small ? 34 : 60), bh = Q.h - (small ? 84 : 150), bw = Q.w * .2; card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, '비율 μ/L', Q.x + Q.w / 2, Q.y + (small ? 14 : 26), px, {halo: 0, c: TOR, w: 600}); pen.line(g, [[Q.x + Q.w * .12, by], [Q.x + Q.w * .88, by]], '#b7c1cb', 1.6);
    [[.32, 1, '#c3a9c6', small ? '둘 다 원판' : '둘 다 원판일 때', 'q/2m'], [.7, 2, TOR, small ? '이번' : '이번 물체', 'q/m']].forEach(([x, v, c, t, n]) => { const X = Q.x + Q.w * x, h = bh * v / 2.2 * up; pen.box(g, X - bw / 2, by - h, bw, h, 3, c); pen.text(g, t, X, by + (small ? 13 : 24), px, {halo: 0, c: C.soft}); if (up > .9) pen.text(g, n, X, by - h - (small ? 10 : 18), px + 1, {halo: 0, w: 600, c: TOR}); });
  };
  const negPic = (g, m, done) => {
    const {small, mem} = m, R = room(m), {P} = seat(R, {w: 5, h: 3.5, y: .5, el: 28}), up = done ? (still ? 1 : ease(m.t / 1.3)) : 1, px = small ? 15 : 20; mem.w = 1.6;
    const d = done ? up : 0; if (d > .03) arrow3(g, P, [0, 0, 0], [0, -1.15 * d, 0], MU, small ? 7 : 13);
    const b = body(g, m, P, 0, mem.rot || 0, {neg: 1, split: 1}); arrow3(g, P, [0, 0, 0], [0, 1.35, 0], LA, small ? 7 : 13); b.front(); rotSign(g, m, P, 1.28);
    const p = P(0, 1.35, 0); pen.text(g, 'L 각운동량', p[0] + (small ? 14 : 26), p[1] + (small ? 6 : 12), px, {al: 'left', c: LA, w: 600}); if (d > .9) { const q = P(0, -1.15, 0); pen.text(g, 'μ 모멘트', q[0] + (small ? 14 : 26), q[1] - (small ? 6 : 12), px, {al: 'left', c: MU, w: 600}); }
  };

  const turn = {
    k: '도는 전하', nick: '도는 전하',
    s: {k: 0, w: 100}, b: {k: 0, w: 100}, act: 'w', cols: '1fr 1.1fr 1.1fr',
    n: {
      k: {i: 1, at: [0, 0], n: '전하와 질량의 모양', opts: NM, c: '#4a5a68'},
      w: {i: 1, at: [0, 1], n: '도는 빠르기 ω', u: 'rad/s', min: 20, max: 240, step: 10, x0: 0, c: ANG},
      mu: {at: [1, 0], n: '자기 모멘트 μ', u: 'μA·m²', d: 2, c: MU, f: MUK, e: s => `${['½', '¼', '⅕'][s.k]} × 1 μC × ${tint(ANG, num(s.w))} × (0.1 m)²`},
      L: {at: [1, 1], n: '각운동량 L', u: 'g·m²/s', d: 1, c: LA, f: LK, e: s => `${['1', '½', '⅖'][s.k]} × 10 g × (0.1 m)² × ${tint(ANG, num(s.w))}`},
      g: {at: [2, .5], n: '비율 μ/L', u: 'μC/kg', c: TOR, f: s => M.ratio(s.k, s.w), lo: () => 0, hi: () => 80, e: s => `${tint(MU, num(MUK(s), 2))} ÷ ${tint(LA, num(LK(s), 1))} × 1000`},
    },
    l: [['k', 'mu'], ['k', 'L'], ['w', 'mu'], ['w', 'L'], ['mu', 'g', '둘을 나누면'], ['L', 'g']],
    enter(m) { m.mem.own = 0; m.mem.w = 1; if (m.mem.rot == null) m.mem.rot = 0; },
    tick: spinUp,
    touch(m) { m.mem.own = 1; if (m.ui.tune) m.ui.wait = 1; },
    steps: [
      {
        k: '예상', h: '고리와 원판을 똑같이<br>돌리면 어느 쪽이 셀까요?', p: '둘 다 전하 1 μC, 질량 10 g, 반지름 10 cm이고 1초에 100 rad로 돌아요. 도는 전하는 전류라서 둘 다 자석이 돼요. 어느 쪽의 자기 모멘트가 클까요?',
        s: {k: 0, w: 100}, show: [], fix: 1, ui: {race: 1}, ask: ['고리', '원판', '둘이 같다'],
        a: {h: '고리가<br>2배 세요', show: ['mu'], ui: {race: 2}, p: ['맞아요. 고리는 전하가 모두 가장 먼 곳에서 돌아요. 모멘트에는 넓이가 들어가니 멀리서 돌수록 커요.', '전하의 양이 같아도 안쪽 전하는 작은 원을 돌아요. 모멘트에는 도는 원의 넓이가 들어가요.', '전하의 양도 빠르기도 같지만 도는 원의 넓이가 달라요.']},
        go: '왜 그럴까요?',
      },
      {
        k: '전류', h: '도는 전하는<br>고리 전류와 같아요', p: '한 바퀴마다 1 μC이 문을 지나요. 100 rad/s면 1초에 15.9바퀴이니 15.9 μA예요. 여기에 고리의 넓이를 곱하면 0.5 μA·m²이 나와요. <b>μ = ½qωR²</b>',
        s: {k: 0, w: 100}, show: ['mu'], lit: ['w', 'mu'], fix: 1, ui: {gate: 1},
      },
      {
        k: '원판', h: '안쪽 전하는<br>조금밖에 못 보태요', p: '원판을 고리 다섯으로 나누어 더해요. 안쪽은 전하도 적고 도는 원도 작아서 거의 보태지 못해요. 모두 더하면 고리의 절반인 0.25 μA·m²이에요.',
        s: {k: 1, w: 100}, b: {k: 0, w: 100}, act: 'k', show: ['mu'], lit: ['k', 'mu'], fix: 1, ui: {five: 1},
      },
      {
        k: '비율', h: '모양이 달라도<br>한 직선 위에 있어요', p: '모멘트와 각운동량은 둘 다 질량이나 전하에 반지름의 제곱을 곱해 더한 값이에요. 그래서 전하와 질량이 같은 모양으로 퍼져 있으면 비율은 언제나 <b>q/2m</b>이에요.',
        s: {k: 0, w: 100}, show: ['mu', 'L', 'g'], lit: ['mu', 'L', 'g'], fix: 1, ui: {same: 1},
      },
      {
        k: '세차', h: '자기장 속에서는<br>팽이처럼 옆돌아요', p: '자기장이 모멘트를 세우려고 하지만, 돌림힘이 늘 각운동량에 수직이라 기운 각은 그대로이고 옆으로 돌기만 해요. 옆도는 빠르기는 비율 × B예요. 실제로는 아주 느려서 빨리 감아 보여 줘요.',
        s: {k: 0, w: 100}, show: ['mu', 'L', 'g'], lit: ['L', 'mu', 'g'], fix: 1, ui: {wob: 1},
      },
      {
        k: '스핀', h: '전자의 스핀은<br>비율이 2배예요', p: '같은 자기장에서 전자는 도는 공보다 2배 빨리 옆돌아요. 정말 공처럼 돈다고 치면 겉면이 빛보다 백 배 넘게 빨라야 해요. 스핀은 도는 공이 아니라 전자가 본래 지닌 성질이에요.',
        s: {k: 2, w: 100}, b: {k: 2, w: 100}, show: ['mu', 'L', 'g'], lit: ['g'], fix: 1, ui: {spin: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `μ는 ${num(MUK(s), 2)}, L은 ${num(LK(s), 1)},<br>비율은 그대로 50이에요`, p: '모양과 도는 빠르기를 바꿔 보세요. 점은 직선을 따라 오갈 뿐 벗어나지 않아요. 그림은 훨씬 느리게 돌려요. <b>μ = (q/2m)L</b>',
        s: {k: 1, w: 160}, b: {k: 0, w: 100}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '원판의 모멘트를<br>고리와 같게 해 보세요', p: '왼쪽 고리는 100 rad/s로 돌아 0.5 μA·m²이에요. 오른쪽 원판의 빠르기를 정하고 재어 보세요.',
            s: {k: 1, w: 100}, b: {k: 1, w: 100}, act: 'w', show: [], lit: ['w', 'mu'], fix: ['k'], ui: {tune: 1, wait: 1}, after: {wait: 0}, btn: '재어 보기', throw: () => 1.3,
            ok: ({s}) => s.w === 200, yes: '맞았어요. 200 rad/s예요', yp: '원판은 같은 빠르기에서 절반이에요. ¼qωR²이 ½q × 100 × R²과 같으려면 ω = 200 rad/s여야 해요. 이때 각운동량도 고리와 같아져요.',
            no: ({s}) => `원판은 ${num(M.mu(1, s.w), 2)} μA·m²이에요. ${s.w < 200 ? '더 빨리 돌려야 해요.' : '너무 빨라요.'}`,
          },
          {
            h: '수소의 전자가 만드는<br>자기 모멘트는?', p: '전자 1.6 × 10⁻¹⁹ C이 반지름 5.3 × 10⁻¹¹ m인 원을 2.2 × 10⁶ m/s로 돈다고 보아요(보어의 모형).',
            s: {k: 0, w: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {bohr: 1}, after: {bohr: 2}, then: m => { m.t = 0; }, ask: ['4.7 × 10⁻²⁴ A·m²', '9.3 × 10⁻²⁴ A·m²', '1.9 × 10⁻²³ A·m²'], ok: 1,
            yes: '맞았어요. 9.3 × 10⁻²⁴이에요', yp: '전류는 ev/2πr, 넓이는 πr²이라 μ = evr/2예요. 1.6 × 10⁻¹⁹ × 2.2 × 10⁶ × 5.3 × 10⁻¹¹ ÷ 2이지요. 이 값을 <b>보어 자석</b>이라고 해요.',
            why: ['½을 두 번 곱한 값이에요. 원판이 아니라 고리 하나예요.', '', 'evr까지만 셈한 값이에요. 전류 ev/2πr에 넓이 πr²을 곱하면 무엇이 남나요?'],
          },
          {
            h: '전하가 테두리에만 있으면<br>비율 μ/L은요?', p: '질량은 원판에 고르게 퍼져 있는데, 전하는 모두 테두리에 모여 있어요. 둘 다 원판처럼 퍼져 있을 때와 견주어 보세요.',
            s: {k: 1, w: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {mix: 1}, after: {mix: 2}, then: m => { m.t = 0; }, ask: ['그대로 q/2m', '2배인 q/m', '절반인 q/4m'], ok: 1,
            yes: '맞았어요. 2배예요', yp: 'μ는 고리처럼 ½qωR²인데 L은 원판처럼 ½mR²ω이에요. 나누면 q/m이지요. q/2m은 전하와 질량이 같은 모양으로 퍼져 있을 때만 맞아요.',
            why: ['그 비율은 전하와 질량이 같은 모양으로 퍼져 있을 때의 값이에요.', '', '전하가 바깥에 모이면 μ는 커질까요, 작아질까요? L은 그대로예요.'],
          },
          {
            h: '−전하가 이렇게 돌면<br>모멘트는 어느 쪽일까요?', p: '위에서 보아 시계 반대 방향으로 돌아서 각운동량은 위쪽이에요.',
            s: {k: 0, w: 100}, show: [], lit: [], keep: 1, fix: 1, ui: {neg: 1}, after: {neg: 2}, then: m => { m.t = 0; }, ask: ['L과 같은 위쪽', 'L과 반대인 아래쪽', '모멘트가 없다'], ok: 1,
            yes: '맞았어요. 아래쪽이에요', yp: '−전하가 도는 쪽의 반대로 전류가 흘러요. 그래서 전자는 각운동량과 모멘트가 늘 서로 반대쪽을 가리켜요.',
            why: ['+전하라면 맞아요. 전류의 방향은 −전하가 움직이는 쪽과 같을까요?', '', '−전하가 돌아도 전류는 흘러요. 방향만 달라요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, s, small, mem} = m;
      back(g, w, h);
      if (ui.race) race(g, m, ui.race > 1);
      else if (ui.gate) gate(g, m);
      else if (ui.five) five(g, m);
      else if (ui.same) same(g, m);
      else if (ui.wob) wobble(g, m);
      else if (ui.spin) spinTwo(g, m);
      else if (ui.bohr) bohrPic(g, m, ui.bohr > 1);
      else if (ui.mix) mixPic(g, m, ui.mix > 1);
      else if (ui.neg) negPic(g, m, ui.neg > 1);
      else if (ui.tune) {
        const go = !ui.wait, up = go ? (still ? 1 : ease(m.t / 1)) : 0;
        [0, 1].forEach(k => { const B = cell(m, k, 2), {P} = seat(B, {h: 3.5, y: .7}), v = k ? s.w : 100, ph = (mem.rk = mem.rk || [0, 0])[k]; mem.wk = [100, s.w]; card(g, B.x, B.y, B.w, B.h, 12, '#fffdf9'); body(g, m, P, k, ph); rotSign(g, m, P, 1.24); const u = M.mu(k, v), h2 = u * 3.1 * (k ? up : 1); if (h2 > .05) { const e = arrow3(g, P, [0, 0, 0], [0, h2, 0], MU, small ? 7 : 13); if (!k || up > .95) pill(g, m, num(u, 2), e[0] + (small ? 28 : 50), e[1] + (small ? 10 : 18), MU, {px: 18}); } if (k && !go) pill(g, m, '?', P(0, 0, 0)[0], P(0, .9, 0)[1], MU, {px: 20}); pen.text(g, `${NM[k]} ${num(v)} rad/s`, B.x + (small ? 8 : 20), B.y + (small ? 15 : 30), small ? 13 : 17, {al: 'left', w: 600, halo: 3}); });
      } else {
        const [L, Q] = split(m, .5), {P} = seat(L, {w: 2.8, h: 3.6, y: .69}), kk = s.k; mem.w = s.w / 70; card(g, L.x, L.y, L.w, L.h, 12, '#fffdf9'); const b = body(g, m, P, kk, mem.rot || 0, {split: 1}); const tp = MUK(s) * 1.9; pairUp(g, m, P, [0, 1, 0], tp, tp); b.front(); const q = P(0, tp, 0); pill(g, m, 'μ', q[0] - (small ? 24 : 42), q[1] + (small ? 4 : 8), MU, {px: 18}); pill(g, m, 'L', q[0] + (small ? 24 : 42), q[1] + (small ? 4 : 8), LA, {px: 18}); rotSign(g, m, P, 1.24);
        line2(g, m, Q, [...[0, 1, 2].filter(k => k !== kk).map(k => [k, s.w, .35]), [kk, s.w, 1]]);
      }
      veil(g, m, BG);
    },
  };
  const spin0 = turn.tick; turn.tick = (m, e) => { spin0(m, e); if (m.mem.rk && m.mem.wk) m.mem.rk = m.mem.rk.map((v, i) => v + e * m.mem.wk[i] / 70); };

  Flow.add('X23-02', {parts: [ring, turn]});
})();
