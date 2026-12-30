/* G2-10 변위 전류와 맥스웰 방정식: 충전하는 축전기의 틈, 네 가지 식의 그림. 계산은 G2-10-model.js
   그림의 1 은 판의 반지름 10 cm. x 는 전류가 가는 쪽, y 위, z 앞. 전류가 +x 로 흐르면 자기장은 위에서 앞으로, 앞에서 아래로 돈다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still, times} = Flow, M = window.G2_10;
  const {min, max, abs, round, floor, PI, sin, cos, atan, atan2, hypot, sqrt} = Math, RAD = PI / 180, TAU = 2 * PI;
  const CUR = C.orange, CURT = C.orangeT, EF = C.plum, DIS = C.green, MAG = C.blue, DIST = '#2b7f86', POS = '#d2473a', NEG = '#3b6cc0', GREY = '#76838f', CU = '#c98a4e', METAL = '#aeb9c4';
  const ease = q => { const k = clamp(q, 0, 1); return k * k * (3 - 2 * k); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, max(.1, a), max(.1, b), 0, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, dash, a0 = 0, a1 = 7) => { g.beginPath(); g.arc(x, y, max(.1, r), a0, a1); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'butt'; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(60,45,110,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const veil = (g, m, h, c = '252,251,254') => {
    const x = m.A.x0;
    if (!x) return;
    const s = g.createLinearGradient(x - 60, 0, x + 30, 0);
    s.addColorStop(0, `rgba(${c},1)`); s.addColorStop(1, `rgba(${c},0)`);
    g.fillStyle = `rgb(${c})`; g.fillRect(0, 0, x - 59, h);
    g.fillStyle = s; g.fillRect(x - 60, 0, 90, h);
  };
  const tip = (g, a, b, c, s) => { const t = atan2(b[1] - a[1], b[0] - a[0]); pen.area(g, [[b[0] + cos(t) * s * .6, b[1] + sin(t) * s * .6], [b[0] - cos(t - .75) * s, b[1] - sin(t - .75) * s], [b[0] - cos(t + .75) * s, b[1] - sin(t + .75) * s]], c); };
  const plus = (g, x, y, r, neg) => { pen.dot(g, x, y, r, neg ? NEG : POS); pen.line(g, [[x - r * .5, y], [x + r * .5, y]], '#fff', max(1, r * .3)); if (!neg) pen.line(g, [[x, y - r * .5], [x, y + r * .5]], '#fff', max(1, r * .3)); };
  const room = (g, w, h, m, y, col = ['#ebe6f7', '#faf8fe']) => { pen.fade(g, 0, 0, w, y, ...col); pen.fade(g, 0, y, w, h - y, '#e2d5c0', '#d6c5a8'); g.fillStyle = '#c4b08d'; g.fillRect(0, y, w, m.small ? 2 : 3); veil(g, m, h); };

  /* ══ 입체 ══ */
  const eye = (x, y, z, a, e) => {
    const c = cos(a), s = sin(a), ce = cos(e), se = sin(e), V = p => { const X = p[0] * c + p[2] * s, Z = -p[0] * s + p[2] * c; return [x + X * z, y - (p[1] * ce - Z * se) * z, Z * ce + p[1] * se]; };
    V.z = z;
    return V;
  };
  /* x 축을 두른 동그라미. 각은 위에서 앞으로 돌며 커진다(+x 전류의 자기장이 도는 쪽) */
  const hoop = (V, x, r, a0 = 0, a1 = TAU, n = 40) => Array.from({length: n + 1}, (_, i) => { const q = a0 + (a1 - a0) * i / n; return V([x, r * cos(q), r * sin(q)]); });
  /* 자기장 고리의 반쪽: back 이면 뒤쪽 */
  const swirl = (g, V, x, r, w, back, o = {}) => {
    const a0 = back ? PI : 0, c = o.c || MAG;
    pen.line(g, hoop(V, x, r, a0, a0 + PI, 26), back ? 'rgba(35,96,196,.38)' : c, w);
    for (const k of o.at || [.3, .75]) { const p = hoop(V, x, r, a0 + PI * k - .06, a0 + PI * k, 1); tip(g, p[0], p[1], back ? '#92aedd' : c, w * 2.4 + 3); }
  };
  const D = 1.15;   // 틈의 너비
  const plate = (g, V, x, o = {}) => {
    const k = .05, z = V.z;
    pen.area(g, hoop(V, x - k, 1), o.glass ? 'rgba(120,138,156,.35)' : '#7d8a97');
    pen.area(g, hoop(V, x + k, 1), o.glass ? 'rgba(190,204,218,.42)' : '#c3cdd7');
    pen.line(g, hoop(V, x + k, 1), o.glass ? '#8593a1' : '#93a0ad', max(1, z * .014));
    if (!o.glass) pen.line(g, hoop(V, x + k, .82, 3.6, 5.2, 14), 'rgba(255,255,255,.7)', max(1.2, z * .03));
  };
  /* 판의 점들: 전하와 전기장 화살표가 놓이는 자리. 뒤쪽부터 */
  const SPOT = [[.02, 0], ...Array.from({length: 6}, (_, i) => [.48, i * PI / 3 + .3]), ...Array.from({length: 10}, (_, i) => [.84, i * PI / 5])].map(([r, a], i) => [r * cos(a), r * sin(a), (i * 7) % 17]);
  const field = (g, V, q, small, o = {}) => {
    const n = q * SPOT.length;
    for (const [y, z, k] of [...SPOT].sort((a, b) => a[1] - b[1])) {
      const u = clamp(n - k, 0, 1);
      if (u <= .05) continue;
      const a = V([-D / 2 + .1, y, z]), b = V([mix(-D / 2 + .1, D / 2 - .1, u), y, z]);
      g.save(); g.globalAlpha = o.a || .85; pen.arrow(g, a[0], a[1], b[0], b[1], EF, small ? 1.8 : 3); g.restore();
    }
  };
  const piles = (g, V, q, x, neg, small) => { const n = q * SPOT.length; for (const [y, z, k] of SPOT) if (n - k > .1) { const p = V([x, y, z]); plus(g, p[0], p[1], small ? 3.4 : 6, neg); } };
  /* 나침반: 누워 있는 바늘. ang 는 도선 쪽(+x)에서 앞(+z)으로 돈 각 */
  const compass = (g, V, p, r, ang, o = {}) => {
    const c = V(p), P = (a, k) => V([p[0] + cos(a) * k, p[1], p[2] + sin(a) * k]), rim = (k, dy = 0) => Array.from({length: 41}, (_, i) => { const q = P(i / 40 * TAU, k); return [q[0], q[1] + dy]; });
    pen.area(g, rim(r * 1.12, V.z * .035), 'rgba(50,60,80,.35)'); pen.area(g, rim(r * 1.12, V.z * .02), '#8a6a3a'); pen.area(g, rim(r * 1.12), '#c9a56a'); pen.area(g, rim(r * .97), '#fffdf7');
    for (let i = 0; i < 12; i++) pen.line(g, [P(i * PI / 6, r * .8), P(i * PI / 6, r * .93)], '#a99b80', max(1, V.z * .008));
    if (o.ask) return pen.text(g, '?', c[0], c[1], V.z * .34, {halo: 0, c: MAG, w: 600});
    pen.line(g, [P(0, -r * .7), P(0, r * .7)], 'rgba(110,120,135,.45)', max(1, V.z * .012), [4, 4]);
    pen.area(g, [P(ang, r * .82), P(ang + PI / 2, r * .15), P(ang - PI / 2, r * .15)], '#cf3b30'); pen.area(g, [P(ang + PI, r * .82), P(ang + PI / 2, r * .15), P(ang - PI / 2, r * .15)], '#5f6f80');
    pen.dot(g, c[0], c[1], max(1.6, V.z * .022), '#f2d9a0');
  };
  const turn = I => atan(I * .5);                                   // 크게 그린 바늘의 각

  /* ══ 1. 극판 사이 ══ */
  const LONG = 2.95;
  const geo = m => { const {w, h, A, small, ui} = m, W = w - A.x0, H = h - A.y0, c = ui.comp, z = min(W / 5.75, H / (c ? 3.85 : 3.6)), x = A.x0 + W * .5, y = A.y0 + (c ? z * 1.98 : z * 1.72) + max(0, H - z * (c ? 3.85 : 3.6)) / 2; return {W, H, z, x, y, V: eye(x, y, z, -32 * RAD, (c ? 25 : 13) * RAD)}; };
  /* 도선을 따라 가는 전하. on 0 이면 멈춘다 */
  const stream = (g, V, a, b, k, small, n) => { for (let i = 0; i < n; i++) { const u = ((i + k) / n) % 1, p = V([mix(a, b, (u + 1) % 1), 0, 0]); plus(g, p[0], p[1], small ? 3.6 : 6.4); } };
  /* 실험대: 전원과 도선과 두 판. o {q 쌓인 정도, on 전류, comp 나침반, ask, ribbon, loops} */
  const bench = (g, w, h, m, o) => {
    const {small, fs} = m, G = geo(m), {V, z} = G, I = m.s.I, k = (m.mem.c || 0) * 1, ty = V([0, -1.5, .3])[1];
    room(g, w, h, m, ty - (small ? 6 : 14));
    const X = D / 2, lw = small ? 4 : 8, W = (p, c = CU, q = lw) => pen.line(g, p, c, q);
    /* 전원 장치 */
    const s = z * .32, px = V([-LONG, 0, 0])[0] + s * .2, py = ty + s * .62;
    const wl = V([-LONG, 0, 0]), wr = V([LONG, 0, 0]);
    W([wr, [wr[0], py + s * .35], [px + s * 1.1, py + s * .35]], '#5a6b7d', lw * .7);
    pen.box(g, px - s * 1.1, py - s * .75, s * 2.4, s * 1.45, s * .16, '#4d5b69'); pen.box(g, px - s * .95, py - s * .6, s * 1.25, s * .6, s * .08, '#cfe8d8'); pen.text(g, `${trim(o.on === 0 ? 0 : I)} A`, px - s * .33, py - s * .29, max(13, s * .42), {halo: 0, w: 600, c: '#1e5e3c'});
    pen.dot(g, px + s * .85, py - s * .3, s * .22, '#dfe6ec'); pen.line(g, [[px + s * .85, py - s * .3], [px + s * .98, py - s * .44]], '#4d5b69', max(1, s * .07));
    W([[wl[0], py - s * .7], wl], POS, lw * .7);
    /* 받침대 */
    for (const x of [-X, X]) { const a = V([x, -.95, 0]), b = V([x, -1.5, 0]); pen.line(g, [a, b], 'rgba(150,190,215,.9)', z * .1); oval(g, b[0], b[1], z * .34, z * .1, '#93a7b8'); }
    const loops = o.loops || [];
    for (const [x, r] of loops) swirl(g, V, x, r, small ? 2.2 : 3.6, 1);
    if (o.ribbon) W([V([-LONG, 0, 0]), V([-X, 0, 0])], 'rgba(217,100,12,.26)', z * .34);
    W([wl, V([-X, 0, 0])]); if (o.on !== 0) stream(g, V, -LONG, -X, k, small, 6);
    plate(g, V, -X); piles(g, V, o.q, -X + .06, 0, small);
    if (o.ribbon) { const a = V([-X + .08, 0, 0]), b = V([X - .08, 0, 0]); W([a, b], 'rgba(31,127,76,.34)', z * .34); field(g, V, o.q, small, {a: .55}); for (let i = 0; i < 3; i++) { const u = (i + k * .7) / 3 % 1, p = V([mix(-X + .15, X - .2, u), 0, 0]), q = V([mix(-X + .15, X - .2, u) + .14, 0, 0]); tip(g, p, q, DIS, z * .13); } } else field(g, V, o.q, small);
    const mid = loops.filter(l => abs(l[0]) < X);
    for (const [x, r] of mid) swirl(g, V, x, r, small ? 2.2 : 3.6, 0);
    piles(g, V, o.q, X - .06, 1, small); plate(g, V, X, {glass: 1});
    if (o.ribbon) W([V([X, 0, 0]), V([LONG, 0, 0])], 'rgba(217,100,12,.26)', z * .34);
    W([V([X, 0, 0]), wr]); if (o.on !== 0) stream(g, V, X, LONG, k, small, 6);
    for (const [x, r] of loops) if (abs(x) >= X) swirl(g, V, x, r, small ? 2.2 : 3.6, 0);
    if (o.comp) {
      const y = 1.27, x1 = -1.95, sh = [[x1 - .58, y - .03, -.44], [.6, y - .03, -.44], [.6, y - .03, .44], [x1 - .58, y - .03, .44]].map(V);
      pen.area(g, sh, 'rgba(150,195,225,.34)'); pen.line(g, [...sh, sh[0]], 'rgba(95,150,190,.75)', small ? 1.2 : 2);
      const a = o.on === 0 ? 0 : turn(I);
      compass(g, V, [x1, y, 0], .4, a); compass(g, V, [0, y, 0], .4, a, {ask: o.ask});
      const p = V([x1, y, 0]), q = V([0, y, 0]), Y = z * .27;
      if (!small) { pen.chip(g, '도선 위', p[0], p[1] - Y - 6, fs, {W: w}); pen.chip(g, '틈 위', q[0], q[1] - Y - 6, fs, {W: w}); }
    }
    return G;
  };
  /* 충전의 때: 6초 동안 고르게 쌓고 잠깐 쉰다 */
  const fill = m => (still ? .62 : clamp(m.t % 7 / 5.6, 0, 1));

  /* 전하 하나에 전기력선 하나 */
  const tally = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, N = 8, T = 1.05, t = still ? 5.4 : (m.t % (N * T + 1.6)) / T, n = min(N, floor(t)), u = t - n, x0 = A.x0 + W * (small ? .3 : .31), x1 = A.x0 + W * (small ? .7 : .69), y0 = A.y0 + H * .05, y1 = A.y0 + H * .72, cy = (y0 + y1) / 2, pw = small ? 14 : 26, lw = small ? 6 : 11, r = small ? 6.5 : 13;
    pen.fade(g, 0, 0, w, h, '#ece7f7', '#fbf9fe'); veil(g, m, h);
    pen.line(g, [[A.x0, cy], [x0 - pw, cy]], CU, lw); pen.line(g, [[x1 + pw, cy], [w, cy]], CU, lw);
    pen.box(g, x0 - pw, y0, pw, y1 - y0, pw * .3, METAL); pen.box(g, x1, y0, pw, y1 - y0, pw * .3, METAL);
    const slot = i => y0 + (y1 - y0) * ([3, 5, 1, 7, 2, 6, 0, 4][i] + .5) / N;
    for (let i = 0; i < N; i++) {
      const y = slot(i), k = i < n - 1 ? 1 : i === n - 1 ? ease(min(1, u * 1.6)) : 0;
      if (i < n) {
        pen.arrow(g, x0 + r * .4, y, mix(x0 + r * .4 + 6, x1 - r * .9, k), y, EF, small ? 2.6 : 5);
        plus(g, x0 - pw / 2, y, r); if (k > .6) plus(g, x1 + pw / 2, y, r, 1);
        /* 오른쪽 판에서 밀려난 전하 */
        if (i === n - 1 && k > .5 && u < .98) plus(g, mix(x1 + pw, w + 20, (u - .3) / .7), cy, r);
      } else if (i === n && n < N) { const q = u; plus(g, q < .7 ? mix(A.x0 - 10, x0 - pw / 2, q / .7) : x0 - pw / 2, q < .7 ? cy : mix(cy, y, (q - .7) / .3), r); }
    }
    /* 세어 보기 */
    const Y = A.y0 + H * (small ? .8 : .82), X = A.x0 + W * (small ? .3 : .34), st = small ? 24 : 46;
    [['쌓인 전하', 0], ['전기력선', 1]].forEach(([t, j]) => {
      const y = Y + j * (small ? 23 : 42);
      pen.text(g, t, X - (small ? 10 : 22), y, fs + (small ? 0 : 1), {al: 'right', halo: 0, w: 600, c: j ? EF : POS});
      for (let i = 0; i < N; i++) { const x = X + st * (i + .4); if (i < n) j ? pen.arrow(g, x - st * .34, y, x + st * .34, y, EF, small ? 2.4 : 4.4) : plus(g, x, y, small ? 6 : 11); else pen.dot(g, x, y, small ? 2 : 3.4, '#d3ccdf'); }
      pen.text(g, `${n}`, X + st * (N + .3), y, fs + (small ? 2 : 6), {halo: 0, w: 600, c: j ? EF : POS});
    });
    if (!small) pen.text(g, '건너가는 전하는 없어요', (x0 + x1) / 2, y1 + 18, 15, {halo: 4, c: C.soft});
  };

  /* 같은 고리에 씌운 두 면. k 0 납작한 면, 1 부풀려 틈 속으로 지나가는 면 */
  const RX = -1.75, R1 = .92;
  const film = (g, V, k, part, small) => {
    const S = 15, prof = s => {
      const X = -.02, bx = s < .25 ? mix(RX, RX + .5, ease(s / .25)) : s < .68 ? mix(RX + .5, X - .16, (s - .25) / .43) : X - .16 * (1 - ease((s - .68) / .2)), br = s < .25 ? mix(R1, 1.22, ease(s / .25)) : s < .68 ? 1.22 : 1.22 * sqrt(max(0, 1 - ((s - .68) / .32) ** 2));
      return [mix(RX, bx, k), mix(R1 * (1 - s), br, k)];
    };
    for (let i = 0; i < S; i++) { const [x, r] = prof(i / S), n = prof((i + 1) / S); if (part === 'fill') { const a = hoop(V, x, r, 0, TAU, 30), b = hoop(V, n[0], n[1], 0, TAU, 30); g.beginPath(); a.forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); b.slice().reverse().forEach((p, j) => (j ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fillStyle = 'rgba(43,150,130,.10)'; g.fill(); pen.line(g, a, 'rgba(43,127,120,.24)', small ? .8 : 1.2); } }
    if (part === 'fill') for (let j = 0; j < 12; j++) pen.line(g, Array.from({length: 19}, (_, i) => { const [x, r] = prof(i / 18), q = j * PI / 6; return V([x, r * cos(q), r * sin(q)]); }), 'rgba(43,127,120,.24)', small ? .8 : 1.2);
    return prof;
  };
  const bagWhen = m => { const t = still ? 6 : m.t % 10; return {t, k: ease((t - 2.8) / 1.5) - ease((t - 9.2) / .8)}; };
  const surfaces = (g, w, h, m, o) => {
    const {small, fs, A} = m, {W, H} = geo(m), graph = o.graph, z = min(W / (graph ? (small ? 6.9 : 7.4) : small ? 5.4 : 5.9), H / (small ? 3.2 : 3.5)), V = eye(A.x0 + W * (graph ? (small ? .4 : .34) : .5), A.y0 + H * (graph ? .5 : small ? .56 : .55), z, -32 * RAD, 13 * RAD), I = m.s.I, c = m.mem.c || 0, X = D / 2;
    pen.fade(g, 0, 0, w, h, '#e9eef6', '#fbfafd'); veil(g, m, h);
    const B = bagWhen(m), k = graph ? 1 : B.k, q = graph ? (still ? .7 : clamp(m.t % 8 / 6, .04, 1)) : .5, lw = small ? 4 : 7, L0 = graph ? -2.4 : -LONG, L1 = graph ? 1.8 : LONG;
    pen.line(g, hoop(V, RX, R1, PI, TAU, 24), 'rgba(43,127,134,.75)', small ? 2.4 : 4);
    pen.line(g, [V([L0, 0, 0]), V([-X, 0, 0])], CU, lw); stream(g, V, L0, -X, c, small, graph ? 4 : 5);
    plate(g, V, -X); piles(g, V, q, -X + .06, 0, small);
    field(g, V, q, small, {a: graph ? .9 : .5});
    film(g, V, k, 'fill', small);
    piles(g, V, q, X - .06, 1, small); plate(g, V, X, {glass: 1});
    pen.line(g, [V([X, 0, 0]), V([L1, 0, 0])], CU, lw); stream(g, V, X, L1, c, small, graph ? 3 : 5);
    /* 고리 */
    pen.line(g, hoop(V, RX, R1, 0, PI, 24), DIST, small ? 3 : 5.5);
    /* 면을 뚫는 곳의 반짝임 */
    if (graph) { for (const [y, zz, n] of SPOT) if (q * SPOT.length - n > .5) { const p = V([-.02, y, zz]); ring(g, p[0], p[1], small ? 3 : 5.5, DIS, small ? 1.4 : 2.4); } } else if (k < .05) { const p = V([RX, 0, 0]); ring(g, p[0], p[1], (small ? 8 : 15) * (1 + .15 * sin(m.t * 7)), CUR, small ? 2 : 3.4); }
    const p = V([RX, -R1, 0]);
    pen.chip(g, '고리', p[0] - (small ? 2 : 4), p[1] + (small ? 13 : 24), fs, {c: DIST, W: w});
    if (!graph) {
      const cw = small ? 126 : 206, ch = small ? 40 : 66, y = A.y0 + (small ? -2 : 6), x2 = w - (small ? 6 : 30) - cw, x1 = x2 - cw - (small ? 6 : 14), on = k < .5;
      [[x1, '납작한 면', `${num(I)} A`, on, CURT], [x2, '부풀린 면', '0 A', !on, C.red]].forEach(([x, t, v, a, col]) => { g.save(); g.globalAlpha = a || still ? 1 : .42; card(g, x, y, cw, ch, 10); pen.text(g, t, x + (small ? 8 : 16), y + ch / 2, small ? 13 : 16, {al: 'left', halo: 0, w: 600}); pen.text(g, v, x + cw - (small ? 8 : 16), y + ch / 2, small ? 16 : 24, {al: 'right', halo: 0, w: 600, c: col}); g.restore(); });
      if (!small) pen.text(g, '면을 지나는 전류', x1 + 2, y + ch + 18, 14.5, {al: 'left', c: C.soft});
    } else {
      /* 쌓인 전하와 ε₀ × 전기 선속 */
      const x0 = A.x0 + W * (small ? .6 : .625), gx = w - x0 - (small ? 6 : 30), y0 = A.y0 + (small ? 0 : 8), gh = H - (small ? 8 : 36), l = small ? 26 : 46, b = small ? 32 : 50, PX = u => x0 + l + (gx - l - (small ? 10 : 24)) * u, PY = u => y0 + gh - b - (gh - b - (small ? 44 : 78)) * u;
      card(g, x0, y0, gx, gh);
      for (const u of [.5, 1]) { pen.line(g, [[PX(0), PY(u)], [PX(1), PY(u)]], '#ebe7f2', 1.2); pen.text(g, `${20 * u}`, PX(0) - (small ? 4 : 8), PY(u), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
      pen.line(g, [[PX(0), PY(1.08)], [PX(0), PY(0)], [PX(1.04), PY(0)]], '#8b97a2', 1.6);
      pen.text(g, small ? '10 ns' : '10 ns', PX(1), PY(0) + (small ? 11 : 17), small ? 13 : 15, {al: small ? 'right' : 'center', halo: 0, c: C.soft}); pen.text(g, '시간', PX(.45), PY(0) + (small ? 11 : 17), small ? 13 : 15, {halo: 0, c: C.soft});
      pen.line(g, [[PX(0), PY(0)], [PX(q), PY(q)]], '#f2a566', small ? 8 : 13); pen.line(g, [[PX(0), PY(0)], [PX(q), PY(q)]], DIS, small ? 2.6 : 4.4);
      pen.dot(g, PX(q), PY(q), small ? 4 : 7, DIS);
      pen.text(g, small ? '전하 (nC)' : '판에 쌓인 전하 (nC)', x0 + (small ? 7 : 16), y0 + (small ? 12 : 22), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: CURT}); pen.text(g, small ? 'ε₀ × 선속' : 'ε₀ × 면을 뚫은 전기 선속', x0 + (small ? 7 : 16), y0 + (small ? 29 : 47), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: DIS});
      if (!small && q > .45) { const a = .12, e = .37; pen.line(g, [[PX(a), PY(a)], [PX(e), PY(a)], [PX(e), PY(e)]], C.ink, 1.8, [5, 4]); pen.text(g, '1초에 2 C씩', PX(e) + 9, PY((a + e) / 2), 15, {al: 'left', w: 600}); }
    }
  };

  /* 정면에서 본 판과 고리. 전기장과 전류가 나를 향해 온다. 자기장은 반시계로 돈다 */
  const face = m => { const {w, h, A, small} = m, W = w - A.x0, H = h - A.y0, u = min((H - (small ? 14 : 34)) / 34, W * (small ? .52 : .53) / 33.6); return {W, H, u, x: A.x0 + (small ? 4 : 10) + u * 16.8, y: A.y0 + (H - (small ? 4 : 18)) / 2}; };
  const front = (g, w, h, m) => {
    const {s, b, ui, small, fs, A} = m, {W, H, u, x, y} = face(m), r = s.r, B = M.gap(s.I, r / 100) * 1e6, Rp = 10 * u, k = still ? .7 : .35 + .65 * (m.t % 5 / 5);
    pen.fade(g, 0, 0, w, h, '#e9eef6', '#fbfafd'); veil(g, m, h);
    pen.dot(g, x + 3, y + (small ? 3 : 6), Rp, 'rgba(60,70,95,.16)'); pen.dot(g, x, y, Rp, '#cdd6df'); ring(g, x, y, Rp, '#94a2b0', small ? 1.6 : 2.6); ring(g, x, y, Rp * .96, 'rgba(255,255,255,.6)', small ? 1 : 1.6);
    /* 고리 속의 전기장만 칠한다 */
    pen.dot(g, x, y, min(r, 10) * u, 'rgba(31,127,76,.2)');
    const st = 3.15;
    for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const X = i * st + (j % 2 ? st / 2 : 0), Y = j * st * .87, q = hypot(X, Y); if (q > 9.3) continue; const on = q < r, R = (small ? 2.4 : 4.6) * (.55 + .6 * k); ring(g, x + X * u, y + Y * u, R + (small ? 1.6 : 3), on ? EF : '#a9b0c2', small ? 1 : 1.8); pen.dot(g, x + X * u, y + Y * u, R * .55, on ? EF : '#a9b0c2'); }
    /* 고리와 자기장 화살표 */
    ring(g, x, y, r * u, DIST, small ? 2 : 3, [6, 5]);
    if (!ui.hide) { const n = r < 5 ? 4 : r < 12 ? 6 : 8, L = B * (small ? 6.2 : 13) * (ui.k2 ? .6 : 1); for (let i = 0; i < n; i++) { const a = -(i + .5) / n * TAU, c = cos(a), q = sin(a), X = x + c * r * u, Y = y + q * r * u; pen.arrow(g, X - q * L / 2, Y + c * L / 2, X + q * L / 2, Y - c * L / 2, MAG, small ? 3 : 5); } }
    if (!ui.graph) { if (ui.lab !== 0) pen.chip(g, `가운데에서 ${num(r)} cm`, x, y + max(r, 10) * u + (small ? -12 : -14), fs, {c: DIST, W: w}); }
    if (ui.graph) {
      const top = ui.k2 ? 10.5 : 4.6 * s.I / 2, x0 = x + u * 16.8 + (small ? 6 : 16), gx = w - x0 - (small ? 6 : 30), y0 = A.y0 + (small ? 0 : 8), gh = H - (small ? 8 : 36), l = small ? 24 : 44, bb = small ? 34 : 54, PX = v => x0 + l + (gx - l - (small ? 9 : 22)) * v / 16, PY = v => y0 + gh - bb - (gh - bb - (small ? 26 : 50)) * v / top;
      card(g, x0, y0, gx, gh);
      g.fillStyle = 'rgba(31,127,76,.08)'; g.fillRect(PX(0), PY(top), PX(10) - PX(0), PY(0) - PY(top));
      pen.text(g, small ? '자기장 (μT)' : '둘레의 자기장 (μT)', x0 + (small ? 7 : 16), y0 + (small ? 13 : 24), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: MAG});
      const ticks = ui.k2 ? [5, 10] : [2, 4].map(v => v * s.I / 2);
      for (const v of ticks) { pen.line(g, [[PX(0), PY(v)], [PX(16), PY(v)]], '#e6e3ee', 1.2); pen.text(g, trim(v), PX(0) - (small ? 4 : 8), PY(v), small ? 13 : 15, {al: 'right', halo: 0, c: C.soft}); }
      for (const v of [5, 10, 15]) pen.text(g, `${v}`, PX(v), PY(0) + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft});
      pen.text(g, small ? '가운데에서 (cm)' : '가운데에서 떨어진 거리 (cm)', x0 + gx - (small ? 7 : 16), y0 + gh - (small ? 9 : 14), small ? 13 : 15, {al: 'right', halo: 0, c: DIST, w: 600});
      pen.line(g, [[PX(0), PY(top)], [PX(0), PY(0)], [PX(16), PY(0)]], '#8b97a2', 1.6);
      pen.line(g, [[PX(10), PY(0)], [PX(10), PY(top)]], '#7da28f', 1.4, [5, 5]);
      const cv = I => Array.from({length: 49}, (_, i) => [PX(i / 3), PY(i ? M.gap(I, i / 300) * 1e6 : 0)]);
      if (ui.k2 && abs(b.I - s.I) > .01) pen.line(g, cv(b.I), '#b2bbc5', small ? 2 : 3);
      pen.line(g, cv(s.I), MAG, small ? 2.6 : 4.4);
      pen.line(g, [[PX(r), PY(0)], [PX(r), PY(B)]], MAG, 1.4, [4, 4]); pen.dot(g, PX(r), PY(B), small ? 4.6 : 8, '#fff'); pen.dot(g, PX(r), PY(B), small ? 3.4 : 6, MAG);
      if (!small) { pen.text(g, '판 안쪽', PX(5), PY(top) + 14, 14, {halo: 0, c: DIS, w: 600}); pen.text(g, '판 바깥', PX(13), PY(top) + 14, 14, {halo: 0, c: C.soft, w: 600}); }
    }
  };
  const micro = v => `${trim(v * 1e6, 1)} μT`;
  const Bg = s => M.gap(s.I, s.r / 100), Dg = s => M.disp(s.I, s.r / 100), Ag = s => M.area(s.r / 100);

  const gapPart = {
    k: '극판 사이', nick: '극판 사이', s: {I: 2, r: 10}, b: {I: 2, r: 10}, act: 'I', cols: '1fr 1.25fr 1.15fr 1.15fr',
    n: {
      I: {i: 1, at: [0, 0], n: '충전 전류', u: 'A', min: 1, max: 5, step: 1, x0: 0, c: CUR, t: CURT},
      r: {i: 1, at: [0, 1], n: '가운데에서 잰 거리', u: 'cm', min: 2, max: 16, step: 1, x0: 0, c: DIST},
      G: {at: [1, 0], n: '전기장의 변화', u: '× 10¹² V/(m·s)', d: 1, c: EF, f: s => M.rate(s.I) / 1e12, lo: () => 0, e: s => `${tint(CURT, num(s.I) + ' A')} ÷ (ε₀ × 판 넓이)`},
      S: {at: [1, 1], n: '고리 속 넓이', u: 'cm²', c: '#7b5a2e', f: s => Ag(s) * 1e4, lo: () => 0, e: s => (s.r > 10 ? '판 넓이까지만 π × 10²' : `π × (${tint(DIST, num(s.r) + ' cm')})²`)},
      D: {at: [2, .5], n: '고리 속 변위 전류', u: 'A', d: 2, fmt: v => trim(v, 2), c: DIS, f: Dg, lo: () => 0, e: s => `ε₀ × ${tint(EF, num(M.rate(s.I) / 1e12, 1) + ' × 10¹²')} × ${tint('#7b5a2e', num(Ag(s), 4))}`},
      B: {at: [3, .5], n: '둘레의 자기장', u: 'μT', d: 1, fmt: v => trim(v), c: MAG, f: s => Bg(s) * 1e6, lo: () => 0, e: s => `2 × 10⁻⁷ × ${tint(DIS, trim(Dg(s), 2))} ÷ ${tint(DIST, trim(s.r / 100, 2) + ' m')}`},
    },
    l: [['I', 'G', '전하가 쌓여요'], ['r', 'S', '판 밖엔 전기장이 없어요'], ['G', 'D'], ['S', 'D'], ['D', 'B', '전류처럼 둘러요']],
    steps: [
      {
        k: '예상', h: '전하가 건너가지 않는 틈,<br>그 위의 나침반도 돌까요?', p: '축전기를 충전하고 있어요. 도선에 전류가 흐르니 그 위의 나침반이 돌았어요. 두 판 사이는 비어 있어서 전하가 건너가지 못해요.',
        s: {I: 2, r: 10}, show: [], fix: 1, ui: {bench: 1, comp: 1, ask: 1}, ask: ['돌지 않는다', '반대로 돈다', '똑같이 돈다'],
        a: {h: '틈 위의 나침반도<br>똑같이 돌아요', show: [], ui: {bench: 1, comp: 1}, p: ['전류가 없으니 그럴 것 같지요. 그런데 틈에서는 다른 것이 변하고 있어요.', '도는 것은 맞지만 방향도 크기도 도선 위와 똑같아요.', '맞아요. 전하가 없는 틈에서 무엇이 나침반을 돌렸을까요?']},
        go: '무엇이 돌렸을까요?',
      },
      {
        k: '전기장', h: '전하가 하나 쌓일 때마다<br>전기력선이 하나 늘어요', p: '왼쪽 판에는 +전하가 쌓이고, 오른쪽 판에서는 같은 만큼 빠져나가 −전하가 남아요. 틈을 건너간 전하는 없지만 틈의 전기장은 점점 커져요.',
        s: {I: 2, r: 10}, show: ['G'], lit: ['I', 'G'], fix: 1, ui: {tally: 1},
      },
      {
        k: '두 면', h: '같은 고리에 씌운 두 면의<br>답이 달라졌어요', p: '암페어 법칙은 고리에 씌운 면을 지나는 전류를 세요. 납작한 면은 도선이 뚫으니 2 A예요. 틈으로 지나가게 부풀리면 0 A가 돼요. 고리는 그대로인데 답이 둘이면 안 되지요.',
        s: {I: 2, r: 10}, show: ['G'], lit: [], fix: 1, ui: {bag: 1},
      },
      {
        k: '새 전류', h: '변하는 전기장이<br>전류 노릇을 해요', p: '판에 전하가 쌓이는 만큼, 부풀린 면을 뚫는 전기 선속도 늘어요. ε₀을 곱하면 두 선이 꼭 겹쳐요. 기울기도 2 A로 같아요. 맥스웰은 이것을 <b>변위 전류</b>라고 불렀어요. <b>I = ε₀ × ΔΦ/Δt</b>',
        s: {I: 2, r: 10}, show: ['G', 'S', 'D'], lit: ['G', 'S', 'D'], fix: 1, ui: {bag: 1, plot: 1},
      },
      {
        k: '안과 밖', h: '자기장은 판의 가장자리에서<br>가장 세요', p: '판을 정면에서 본 모습이에요. 안쪽 고리는 전기장을 일부만 둘러싸요. 거리가 절반이면 넓이는 4분의 1, 자기장은 절반이에요. 판 밖에서는 더 둘러쌀 것이 없어 멀수록 약해져요.',
        s: {I: 2, r: 10}, b: {I: 2, r: 10}, act: 'r', lit: ['r', 'S', 'D', 'B'], fix: 1, ui: {front: 1, graph: 1, sway: 1},
      },
      {
        k: '합치기', h: '전류가 끊기지 않고<br>이어지는 것과 같아요', p: '도선에는 2 A의 전류, 틈에는 2 A의 변위 전류가 있어요. 그래서 10 cm 떨어진 둘레의 자기장은 어디서나 2 × 10⁻⁷ × 2 ÷ 0.1 = 4 μT예요.',
        s: {I: 2, r: 10}, fix: 1, ui: {bench: 1, ribbon: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.r < 9.5 ? `판 안쪽 ${num(s.r)} cm에서는<br>${micro(Bg(s))}예요` : s.r > 10.5 ? `판 바깥 ${num(s.r)} cm에서는<br>${micro(Bg(s))}예요` : `판의 가장자리에서는<br>${micro(Bg(s))}예요`), p: '청록색 고리를 끌어 키우고 줄여 보세요. 전류가 셀수록 전기장이 빨리 커져요. 판의 반지름은 10 cm예요. <b>∮B·dl = μ₀(I + ε₀ dΦ/dt)</b>',
        s: {I: 3, r: 6}, b: {I: 2, r: 10}, act: 'r', ui: {front: 1, graph: 1, k: 1, k2: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '가운데에서 5 cm 떨어진 곳의<br>자기장은 얼마일까요?', p: '반지름이 10 cm인 판을 4 A로 충전하고 있어요. 자기장 = 2 × 10⁻⁷ × (고리 속 변위 전류) ÷ 거리예요.',
            s: {I: 4, r: 5}, b: {I: 4, r: 5}, act: 'r', show: [], fix: 1, ui: {front: 1, hide: 1}, after: {hide: 0, graph: 1}, ask: ['4 μT', '8 μT', '16 μT'], ok: 0,
            yes: '맞았어요. 4 μT예요', yp: '고리의 넓이는 판의 4분의 1이라서 고리 속 변위 전류는 4 A의 4분의 1인 1 A예요. 2 × 10⁻⁷ × 1 ÷ 0.05 = 4 × 10⁻⁶ T, 곧 4 μT예요.',
            why: ['', '판의 가장자리에서 잰 값이에요. 안쪽 고리는 전기장을 얼마나 둘러쌀까요?', '4 A가 모두 고리 속에 있다고 본 값이에요. 고리의 넓이는 판의 몇 분의 1일까요?'],
          },
          {
            h: '자기장이 가장 센 곳을<br>찾아 재 보세요', p: '충전 전류는 2 A로 그대로예요. 청록색 고리를 끌어 잴 자리를 정하고 단추를 눌러요.',
            s: {I: 2, r: 4}, b: {I: 2, r: 4}, act: 'r', show: [], fix: ['I'], ui: {front: 1, k: 1, hide: 1}, btn: '여기서 재기', after: {hide: 0, graph: 1, k: 0},
            ok: m => m.s.r === 10, yes: '맞았어요. 판의 가장자리예요', yp: '10 cm에서 4 μT예요. 안쪽에서는 고리가 커질수록 둘러싼 변위 전류가 빨리 늘고, 밖에서는 2 A 그대로인데 거리만 멀어져요.',
            no: ({s}) => `${num(s.r)} cm에서는 ${micro(Bg(s))}예요. ${s.r < 10 ? '고리를 키우면 전기장을 더 둘러쌀 수 있어요.' : '둘러싼 전기장은 그대로인데 거리만 멀어졌어요.'}`,
          },
          {
            h: '충전이 끝나 전기장이 가장 셀 때<br>틈 둘레의 자기장은?', p: '판이 가득 차서 전류가 멈췄어요. 두 판 사이의 전기장은 충전하는 동안보다 세요.',
            s: {I: 2, r: 10}, b: {I: 2, r: 10}, show: [], lit: [], keep: 1, fix: 1, ui: {bench: 1, comp: 1, full: 1, ask: 1}, after: {ask: 0}, ask: ['가장 세다', '충전할 때와 같다', '0이다'], ok: 2,
            yes: '맞았어요. 0이에요', yp: '전기장이 아무리 세도 변하지 않으면 자기장을 두르지 못해요. 전기장이 <b>변하는 빠르기</b>가 자기장을 만들어요.',
            why: ['전기장의 세기가 아니라 다른 것이 자기장을 만들어요. 지금 전기장은 변하고 있나요?', '충전할 때는 전기장이 커지고 있었어요. 지금은 어떤가요?', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem.c = m.mem.c || 0; },
    tick(m, e) {
      m.mem.c = (m.mem.c || 0) + e * m.s.I * .42;
      if (m.ui.sway && !m.tw) { const t = still ? 6 : m.t % 9, r = 2 + 14 * (.5 - .5 * cos(PI * clamp((t - .4) / 7.4, 0, 1))); if (abs(r - m.s.r) > 1e-6) { m.s.r = r; m.dirty = true; } }
    },
    knobs(m) { if (!m.ui.k) return []; const F = face(m), a = -.7; return [{id: 'r', x: F.x + cos(a) * m.s.r * F.u, y: F.y + sin(a) * m.s.r * F.u, r: 36}]; },
    pull(m, id, x, y) { const F = face(m); m.set({r: clamp(round(hypot(x - F.x, y - F.y) / F.u), 2, 16)}, 'r'); },
    draw(g, w, h, m) {
      const {ui, small, A, s} = m;
      if (ui.tally) return tally(g, w, h, m);
      if (ui.bag) return surfaces(g, w, h, m, {graph: ui.plot});
      if (ui.bench) {
        const q = ui.full ? 1 : fill(m), rest = !ui.full && !still && m.t % 7 > 5.6, R = [-2.35, -1.45, 0, 1.45, 2.3];
        const G = bench(g, w, h, m, {q, on: ui.full ? 0 : 1, comp: ui.comp, ask: ui.ask, ribbon: ui.ribbon, loops: ui.ribbon ? R.map(x => [x, 1.0]) : 0});
        if (ui.ribbon) {
          const c = [[-1.95, '도선 2 A', CURT], [0, '변위 전류 2 A', DIS], [1.95, '도선 2 A', CURT]];
          c.forEach(([x, t, col]) => { const p = G.V([x, 1.0, 0]); pen.chip(g, small ? t.replace('도선 ', '').replace('변위 전류 ', '변위 ') : t, p[0], p[1] - (small ? 13 : 26), m.fs, {c: col, W: w}); });
        }
        if (!small) pen.text(g, '눈 깜짝할 새보다 훨씬 짧은 순간을 늘려 보여 줘요', w - 30, h - 16, 13.5, {al: 'right', c: C.soft, w: 400});
        else if (ui.comp) { /* 폰에서는 나침반 이름만 */ const p = G.V([-1.95, 1.27, 0]), q2 = G.V([0, 1.27, 0]); pen.text(g, '도선 위', p[0], p[1] - 24, 13, {c: C.ink, w: 600}); pen.text(g, '틈 위', q2[0], q2[1] - 24, 13, {c: C.ink, w: 600}); }
        return;
      }
      front(g, w, h, m);
      for (const k of gapPart.knobs(m)) pen.knob(g, k.x, k.y, DIST, -.7, m.hot === k.id || m.hold === k.id, small ? 11 : 14);
    },
  };
  /* ══ 2. 네 가지 식 ══ 0 전하 → 전기장이 나간다, 1 자석 → 나간 만큼 들어온다, 2 변하는 자기장 → 전기장이 돈다, 3 전류와 변하는 전기장 → 자기장이 돈다 */
  const law = s => (s.k ? (s.w ? 3 : 2) : s.w ? 1 : 0), LC = [EF, MAG, EF, MAG];
  /* 막대자석의 자기력선: 두 극에서 나오는 장을 따라 짧게 이어 간다. 극은 (±1, 0) */
  const lore = {};
  const magLines = n => lore[n] || (lore[n] = Array.from({length: n}, (_, i) => {
    const a = (i + .5) / n * TAU, p = [[1 + .1 * cos(a), .1 * sin(a)]];
    for (let j = 0; j < 900; j++) { const [x, y] = p[p.length - 1], r = hypot(x - 1, y) ** 3, q = hypot(x + 1, y) ** 3, u = (x - 1) / r - (x + 1) / q, v = y / r - y / q, l = hypot(u, v) || 1; if (hypot(x + 1, y) < .1 || hypot(x, y) > 6) break; p.push([x + u / l * .035, y + v / l * .035]); }
    return p;
  }).flatMap(p => { const e = p[p.length - 1]; return hypot(e[0] + 1, e[1]) < .2 ? [p] : [p, p.map(([a, b]) => [-a, b]).reverse()]; }));
  const bar = (g, x, y, l, h, small, a = 0) => { g.save(); g.translate(x, y); g.rotate(a); pen.box(g, -l / 2, -h / 2, l, h, h * .12, '#3b6cc0'); g.beginPath(); g.roundRect(0, -h / 2, l / 2, h, [0, h * .12, h * .12, 0]); g.fillStyle = '#d2473a'; g.fill(); g.fillStyle = 'rgba(255,255,255,.22)'; g.fillRect(-l / 2 + 2, -h / 2 + h * .1, l - 4, h * .16); if (h > 13) { pen.text(g, 'N', l * .3, h * .03, min(h * .62, 26), {halo: 0, c: '#fff', w: 600}); pen.text(g, 'S', -l * .3, h * .03, min(h * .62, 26), {halo: 0, c: '#fff', w: 600}); } g.restore(); };
  const bubble = (g, x, y, r) => { const s = g.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r); s.addColorStop(0, 'rgba(255,255,255,.55)'); s.addColorStop(1, 'rgba(43,150,130,.16)'); pen.dot(g, x, y, r, s); ring(g, x, y, r, 'rgba(43,127,120,.75)', max(1.2, r * .018)); g.beginPath(); g.ellipse(x, y, r, r * .26, 0, 0, 7); g.strokeStyle = 'rgba(43,127,120,.35)'; g.lineWidth = max(1, r * .012); g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); };
  /* 누운 고리. d 1 이면 위에서 보아 시계 방향, −1 이면 반시계 방향 */
  const flat = (g, x, y, r, c, w, d, ph, part, a = 1) => {
    const P = q => [x + cos(q) * r, y + sin(q) * r * .34], a0 = part ? 0 : PI;
    g.save(); g.globalAlpha *= part ? a : a * .5;
    pen.line(g, Array.from({length: 25}, (_, i) => P(a0 + PI * i / 24)), c, w);
    for (let i = 0; i < 6; i++) { const q = ((d * ph + i * TAU / 6) % TAU + TAU) % TAU; if ((q < PI) === !!part) tip(g, P(q - d * .08), P(q), c, w * 2 + 3); }
    g.restore();
  };
  /* 법칙 하나의 그림. (x, y) 가운데, z 크기, v 원인의 크기 */
  const pic = (g, L, x, y, z, v, t, o = {}) => {
    const thin = z < 60, n = max(0, round(v)), W = thin ? 1.8 : 3.4;
    if (L === 0) {
      bubble(g, x, y, z * .82);
      const N = n * 4;
      for (let i = 0; i < N; i++) { const a = (i + .5) / N * TAU, u = still ? 1 : 1, p = q => [x + cos(a) * z * q, y + sin(a) * z * q]; pen.arrow(g, ...p(.2), ...p(1.12 * u), EF, W * .8); pen.dot(g, ...p(.82), thin ? 2.2 : 4.4, C.green); }
      plus(g, x, y, z * .15);
      return [N, 0];
    }
    if (L === 1) {
      const k = z * .5, R = z * .82, N = n * 4;
      let out = 0, inn = 0;
      bubble(g, x, y, R);
      g.save(); g.beginPath(); g.rect(x - z * 1.9, y - z * 1.12, z * 3.8, z * 2.24); g.clip();
      for (const p of magLines(max(4, N))) {
        const q = p.map(([a, b]) => [x + a * k, y + b * k]);
        pen.line(g, q, MAG, W * .7);
        const j = floor(q.length * (hypot(...p[p.length - 1]) > 5 || hypot(...p[0]) > 5 ? (p[0][0] > 0 ? .16 : .84) : .5)); if (q.length > 40) tip(g, q[j - 2], q[j], MAG, W * 2.4);
        for (let i = 1; i < q.length; i++) { const a = hypot(q[i - 1][0] - x, q[i - 1][1] - y) - R, b = hypot(q[i][0] - x, q[i][1] - y) - R; if (a * b < 0) { pen.dot(g, ...q[i], thin ? 2.4 : 5, a < 0 ? C.green : C.red); if (a < 0) out++; else inn++; } }
      }
      g.restore();
      bar(g, x, y, k * 2.1, k * .52, thin);
      return [out, inn];
    }
    const ph = still ? .4 : t * (.35 + .3 * v), grow = still ? .7 : v ? (t * (.12 + .13 * v)) % 1 : .5, al = v ? clamp(.25 + v * .16, 0, 1) : 0, rw = (thin ? 1.6 : 2.4) + v * (thin ? .25 : .7);
    if (L === 2) {
      /* 위로 커지는 자기장, 위에서 보아 시계 방향으로 도는 전기장 */
      const H = z * (.55 + .95 * grow), Y = y + z * .6;
      oval(g, x, y, z * .62, z * .21, 'rgba(35,96,196,.12)');
      flat(g, x, y, z * 1.12, EF, rw, 1, ph, 0, al); flat(g, x, y, z * .78, EF, rw * .8, 1, ph, 0, al);
      for (const [a, b] of [[-.32, -.1], [.32, -.1], [0, -.13], [-.48, .02], [.48, .02], [-.16, .1], [.2, .11]]) pen.arrow(g, x + a * z, Y + b * z * .6, x + a * z, Y + b * z * .6 - H, MAG, W);
      flat(g, x, y, z * .78, EF, rw * .8, 1, ph, 1, al); flat(g, x, y, z * 1.12, EF, rw, 1, ph, 1, al);
    } else {
      /* 위로 흐르는 전류와 위로 커지는 전기장, 위에서 보아 반시계로 도는 자기장 */
      const pr = z * .62, py = z * .19, gp = z * .36, wire = (a, b) => pen.line(g, [[x, a], [x, b]], CU, thin ? 3.4 : 7), run = (a, b) => { if (v) for (let i = 0; i < 3; i++) { const u = ((i + (still ? .4 : t * (.3 + .25 * v))) / 3) % 1; plus(g, x, mix(a, b, u), thin ? 2.8 : 6); } };
      const disc = (Y, c) => { oval(g, x, Y + z * .05, pr, py, '#8593a1'); oval(g, x, Y, pr, py, c); };
      const lo = y + z * .82, hi = y - z * .82;
      flat(g, x, lo, z * .72, MAG, rw, -1, ph, 0, al); wire(y + z * 1.2, y + gp); run(y + z * 1.2, y + gp);
      disc(y + gp, '#c3cdd7'); flat(g, x, y, z * .98, MAG, rw, -1, ph, 0, al);
      for (const [a, b] of [[-.3, -.05], [.3, -.05], [0, -.07], [-.42, .02], [.42, .02], [-.12, .07], [.16, .07]]) { const u = .35 + .65 * grow; pen.arrow(g, x + a * z, y + gp + b * z, x + a * z, y + gp + b * z - (gp * 2 - z * .06) * u, EF, W * .9); }
      flat(g, x, y, z * .98, MAG, rw, -1, ph, 1, al);
      disc(y - gp, 'rgba(195,205,215,.72)'); flat(g, x, hi, z * .72, MAG, rw, -1, ph, 0, al); wire(y - gp, y - z * 1.2); run(y - gp, y - z * 1.2);
      flat(g, x, hi, z * .72, MAG, rw, -1, ph, 1, al); flat(g, x, lo, z * .72, MAG, rw, -1, ph, 1, al);
    }
    return [0, 0];
  };
  const page = (g, w, h, m) => { pen.fade(g, 0, 0, w, h, '#ece8f7', '#fbfafe'); veil(g, m, h); };
  /* 자석 쪼개기 */
  const split = (g, w, h, m) => {
    const {A, small, fs, ui} = m, W = w - A.x0, H = h - A.y0, x = A.x0 + W * .5, L = min(W * .74, H * 1.5), bh = min(H * .15, L * .13), done = ui.split === 2, t = still ? 99 : m.t;
    room(g, w, h, m, A.y0 + H * .97);
    const row = (n, y, a, sp) => { g.save(); g.globalAlpha = a; const l = L / n, gp = (small ? 12 : 26) * sp; for (let i = 0; i < n; i++) bar(g, x + (i - (n - 1) / 2) * (l + gp * .9) * (n > 1 ? .93 : 1), y, l * .92, bh * (n > 4 ? .85 : 1), small); g.restore(); };
    const Y = i => A.y0 + H * ((done ? .15 : .27) + i * .235);
    row(1, Y(0), 1, 0);
    if (!done) {
      /* 가운데를 자르기 직전: 빈 조각에 물음표 */
      const c = x, y = Y(0), q = still ? 1 : .5 + .5 * sin(t * 2.4);
      pen.line(g, [[c, y - bh * .9], [c, y + bh * .9]], '#fff', small ? 2 : 4); pen.line(g, [[c, y - bh * (.75 + .25 * q)], [c, y + bh * .95]], C.ink, small ? 1.6 : 2.6, [6, 5]);
      for (const s of [-1, 1]) { const X = x + s * L * .27, yy = Y(1) + H * .12; pen.arrow(g, x + s * L * .2, Y(0) + bh * .9, X, yy - bh * .9, GREY, small ? 3 : 5); pen.box(g, X - L * .21, yy - bh / 2, L * .42, bh, bh * .12, s > 0 ? '#ead1cd' : '#cfdaec'); pen.text(g, s > 0 ? 'N만?' : 'S만?', X, yy, min(26, bh * .62), {halo: 0, c: s > 0 ? '#a63428' : '#2d559c', w: 600}); }
      return;
    }
    [2, 4, 8].forEach((n, i) => { const u = ease((t - .5 - i * 1.3) / .8); if (u > 0) { for (let j = 0; j < 2; j++) pen.arrow(g, x + (j ? 1 : -1) * L * .16, Y(i) + bh * .75, x + (j ? 1 : -1) * L * .19, Y(i + 1) - bh * .75, '#b9b3c9', small ? 2 : 3.4); row(n, Y(i + 1), u, u); } });
  };
  /* 닫힌 면을 나간 선과 들어온 선 세기 */
  const count = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0 - (small ? 12 : 40), H = h - A.y0 - (small ? 8 : 28), gp = small ? 8 : 18, cw = (W - gp) / 2;
    page(g, w, h, m);
    [0, 1].forEach(L => {
      const x = A.x0 + (small ? 6 : 8) + L * (cw + gp), y = A.y0 + (small ? 0 : 6), z = min(cw * (L ? .4 : .4), H * .36);
      card(g, x, y, cw, H); g.save(); g.beginPath(); g.roundRect(x, y, cw, H, 12); g.clip();
      const [o, i] = pic(g, L, x + cw / 2, y + H * .42, z, 3, m.t); g.restore();
      const Y = y + H - (small ? 26 : 50), f = small ? 13 : 16;
      pen.box(g, x + 1, Y - (small ? 16 : 32), cw - 2, H - (Y - y) + (small ? 15 : 31), 11, 'rgba(255,255,255,.94)');
      pen.dot(g, x + cw * .13, Y - (small ? 4 : 8), small ? 4 : 6, C.green); pen.text(g, `나간 선 ${o}`, x + cw * .13 + (small ? 8 : 14), Y - (small ? 4 : 8), f, {al: 'left', halo: 0, c: C.green, w: 600});
      pen.dot(g, x + cw * .56, Y - (small ? 4 : 8), small ? 4 : 6, C.red); pen.text(g, `들어온 선 ${i}`, x + cw * .56 + (small ? 8 : 14), Y - (small ? 4 : 8), f, {al: 'left', halo: 0, c: C.red, w: 600});
      pen.text(g, L ? '합은 언제나 0' : '전하만큼 나가요', x + cw / 2, Y + (small ? 14 : 24), f + (small ? 0 : 2), {halo: 0, w: 600});
    });
  };
  /* 인덕션 레인지: 유리판 아래 코일의 자기장이 뒤집힐 때마다 냄비 바닥에 전기장이 둘러진다 */
  const cook = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, z = min(W / 5.4, H / 2.75), x = A.x0 + W * .5, y = A.y0 + H * .62, t = still ? .4 : m.t * 1.7, B = cos(t), dB = -sin(t);
    room(g, w, h, m, y - z * .52, ['#eceaf5', '#fbfafe']);
    /* 상판: 앞을 잘라 코일이 보인다 */
    pen.area(g, [[x - z * 2.1, y - z * .5], [x + z * 2.1, y - z * .5], [x + z * 2.45, y + z * .62], [x - z * 2.45, y + z * .62]], '#2b323c'); pen.area(g, [[x - z * 2.45, y + z * .62], [x + z * 2.45, y + z * .62], [x + z * 2.45, y + z * .76], [x - z * 2.45, y + z * .76]], '#4b5563');
    for (const r of [1.18, 1.32]) { g.beginPath(); g.ellipse(x, y, z * r, z * r * .3, 0, 0, 7); g.strokeStyle = 'rgba(255,255,255,.24)'; g.lineWidth = 1.4; g.stroke(); }
    for (let i = 0; i < 6; i++) { const r = .3 + i * .13; g.beginPath(); g.ellipse(x, y + z * .04, z * r, z * r * .3, 0, 0, 7); g.strokeStyle = '#d08a4c'; g.lineWidth = small ? 2 : 4; g.stroke(); }
    /* 냄비: 속이 비치는 몸통과 달아오른 바닥 */
    const ph = z * 1.12, pr = z * 1.02, by = y - z * .1, glow = .35 + .5 * abs(dB);
    oval(g, x, by, pr, pr * .3, '#6f7c89'); oval(g, x, by, pr * .97, pr * .285, `rgba(226,84,40,${.25 + .4 * glow})`);
    const P = q => [x + cos(q) * pr * .62, by + sin(q) * pr * .19];
    for (const [r, a] of [[.42, 1], [.72, 1], [.96, .9]]) { flat(g, x, by, pr * r, '#f7c9f1', small ? 2 : 3.6, dB > 0 ? 1 : -1, still ? .4 : (sin(t) * .0 + abs(1 - cos(t)) * .5), 0, abs(dB) * a * 1.6); flat(g, x, by, pr * r, '#fbe0f7', small ? 2.2 : 4, dB > 0 ? 1 : -1, still ? .4 : abs(1 - cos(t)) * .5, 1, abs(dB) * a); }
    /* 자기장 */
    for (const a of [-.6, -.3, 0, .3, .6]) { const l = B * z * .62; if (abs(l) > 6) pen.arrow(g, x + a * z, by + l * .45, x + a * z, by - l * .75, '#4f8bea', small ? 3 : 5.5); }
    g.save(); g.globalAlpha = .34; pen.area(g, [[x - pr, by], [x - pr, by - ph], [x + pr, by - ph], [x + pr, by]], '#b9c5d1'); g.restore();
    pen.line(g, [[x - pr, by], [x - pr, by - ph]], '#7d8a97', small ? 2.4 : 4); pen.line(g, [[x + pr, by], [x + pr, by - ph]], '#7d8a97', small ? 2.4 : 4);
    g.beginPath(); g.ellipse(x, by, pr, pr * .3, 0, 0, PI); g.strokeStyle = '#7d8a97'; g.lineWidth = small ? 2.4 : 4; g.stroke();
    oval(g, x, by - ph, pr, pr * .24, 'rgba(150,196,226,.75)'); g.beginPath(); g.ellipse(x, by - ph, pr, pr * .24, 0, 0, 7); g.strokeStyle = '#7d8a97'; g.lineWidth = small ? 2.4 : 4.4; g.stroke();
    for (const s of [-1, 1]) pen.line(g, [[x + s * pr, by - ph * .72], [x + s * (pr + z * .3), by - ph * .72], [x + s * (pr + z * .3), by - ph * .54], [x + s * pr, by - ph * .54]], '#4b5563', small ? 4 : 8);
    for (let i = 0; i < 3; i++) { const q = (still ? .5 : m.t * .3 + i / 3) % 1; pen.line(g, Array.from({length: 13}, (_, j) => [x + (i - 1) * z * .45 + sin(j * .7 + m.t * 1.5 + i) * z * .05, by - ph - q * z * .22 - j / 12 * z * .26]), `rgba(150,165,185,${.5 * (1 - q)})`, small ? 2 : 4); }
    const X = x + pr + z * (small ? .42 : .5);
    pen.chip(g, small ? '전기장' : '바닥에 둘러진 전기장', X, by - z * .02, fs, {al: 'left', c: EF, W: w}); pen.chip(g, small ? '자기장' : B * dB > 0 ? '커지는 자기장' : '줄어드는 자기장', x - pr - z * (small ? .42 : .5), by - z * .02, fs, {al: 'right', c: MAG, W: w});
    if (!small) pen.text(g, '실제로는 1초에 몇만 번씩 뒤집혀요', w - 30, h - 16, 13.5, {al: 'right', c: C.soft, w: 400});
  };
  /* 도선과 틈: 전류와 변하는 전기장이 자기장을 두른다 */
  const piece = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, z = min(W * .3, H * (small ? .4 : .4)), x = A.x0 + W * (small ? .4 : .42), y = A.y0 + H * .5;
    page(g, w, h, m); pic(g, 3, x, y, z, 3, m.t);
    const X = x + z * 1.12;
    pen.chip(g, '전류', X - z * .16, y - z * .82, fs, {al: 'left', c: CURT, W: w}); pen.chip(g, '전류', X - z * .16, y + z * .82, fs, {al: 'left', c: CURT, W: w});
    const b = pen.chip(g, '변하는 전기장', X, y - (small ? 0 : 14), fs + (small ? 0 : 1), {al: 'left', c: EF, W: w}); if (!small) pen.text(g, '맥스웰이 더한 조각', b.x + 4, y + 20, 15, {al: 'left', c: C.ink, w: 600});
    else pen.text(g, '맥스웰의 조각', b.x + 2, y + 20, 13, {al: 'left', c: C.ink, w: 600});
  };
  /* 네 그림 */
  const CAP = ['전하가 있으면 나가요', '나간 만큼 들어와요', '자기장이 변하면 돌아요', '전류나 변하는 전기장이 둘러요'], CAPS = ['전하에서 나가요', '언제나 합이 0', '자기장이 변하면', '전류 · 전기장 변화'];
  const table = (g, w, h, m, pick) => {
    const {A, small, fs} = m, hx = small ? 24 : 40, hy = small ? 17 : 26, x0 = A.x0 + (small ? 4 : 8) + hx, y0 = A.y0 + (small ? -4 : 0) + hy, gp = small ? 5 : 12, cw = (w - (small ? 5 : 30) - x0 - gp) / 2, ch = (h - (small ? 5 : 18) - y0 - gp) / 2;
    page(g, w, h, m);
    ['나가기', '돌기'].forEach((t, i) => pen.text(g, t, x0 + cw / 2 + i * (cw + gp), y0 - hy / 2, small ? 13 : 17, {halo: 0, w: 600, c: C.ink}));
    ['전기장', '자기장'].forEach((t, i) => { const X = x0 - hx / 2, Y = y0 + ch / 2 + i * (ch + gp), c = i ? MAG : EF; [...t].forEach((q, j) => pen.text(g, q, X, Y + (j - 1) * (small ? 16 : 22), small ? 13 : 17, {halo: 0, w: 600, c})); });
    [0, 1, 2, 3].forEach(L => {
      const col = L > 1 ? 1 : 0, row = L % 2, x = x0 + col * (cw + gp), y = y0 + row * (ch + gp), z = min(cw * (L === 2 ? .38 : .3), (ch - (small ? 18 : 30)) * [.4, .41, .5, .37][L]), on = pick === L;
      card(g, x, y, cw, ch, 10); if (on) { g.beginPath(); g.roundRect(x, y, cw, ch, 10); g.strokeStyle = C.ink; g.lineWidth = small ? 2.4 : 4; g.stroke(); }
      g.save(); g.beginPath(); g.roundRect(x, y, cw, ch, 10); g.clip();
      if (pick != null && !on) g.globalAlpha = .55;
      pic(g, L, x + cw / 2, y + (ch - (small ? 18 : 30)) / 2 + (small ? 1 : 3), z, L === 1 ? 2 : 2, m.t); g.globalAlpha = 1;
      if (L === 3 && pick == null && !small) { pen.chip(g, '맥스웰의 조각', x + cw / 2 + z * 1.06, y + (ch - 30) / 2 + 3, 14, {al: 'left', c: EF, W: x + cw}); }
      if (pick == null) pen.text(g, small ? CAPS[L] : CAP[L], x + cw / 2, y + ch - (small ? 10 : 17), small ? 13 : 16, {halo: 4, c: LC[L], w: 600});
      g.restore();
    });
  };
  /* 헤르츠의 불꽃 실험과 연표 */
  const hertz = (g, w, h, m) => {
    const {A, small, fs} = m, W = w - A.x0, H = h - A.y0, z = small ? .5 : clamp(W / 800, .8, 1.05), ty = A.y0 + H * .9, t = still ? 1.45 : m.t % 2.6;
    room(g, w, h, m, ty, ['#dfe3f0', '#f4f4fa']);
    const xa = A.x0 + W * .2, xb = A.x0 + W * .82, y = A.y0 + H * (small ? .6 : .6);
    /* 연표 */
    const X = [.13, .48, .84].map(q => A.x0 + W * q), Y = A.y0 + (small ? 10 : 20);
    pen.line(g, [[X[0], Y], [X[2], Y]], '#a89fc4', small ? 2 : 3);
    [['1831', '패러데이', '전자기 유도'], ['1865', '맥스웰', '빛은 전자기파'], ['1888', '헤르츠', '불꽃으로 확인']].forEach(([a, b, c], i) => { pen.dot(g, X[i], Y, small ? 4 : 7, i === 1 ? EF : '#7a6fa3'); pen.text(g, `${a} ${b}`, X[i], Y + (small ? 15 : 24), small ? 13 : 17, {halo: 0, w: 600}); if (!small) pen.text(g, c, X[i], Y + 46, 15, {halo: 0, c: C.soft}); });
    /* 나아가는 파동 */
    if (t > .35) for (let i = 0; i < 4; i++) { const r = (t - .35) * 420 * z * (small ? 1.05 : 1) - i * 30 * z; if (r > 24 * z && xa + r < xb + 90 * z) ring(g, xa, y, r, `rgba(160,58,148,${.7 - i * .13})`, (small ? 2 : 4) * (1 - i * .14), 0, -.42, .42); }
    /* 보내는 쪽: 큰 공 둘과 가운데 틈 */
    const L = 78 * z, gp = 7 * z;
    pen.box(g, xa - 34 * z, ty - 46 * z, 68 * z, 46 * z, 5 * z, '#6b4a2f'); pen.box(g, xa - 28 * z, ty - 40 * z, 56 * z, 16 * z, 3 * z, '#c98a4e'); for (let i = 0; i < 7; i++) pen.line(g, [[xa - 24 * z + i * 8 * z, ty - 40 * z], [xa - 24 * z + i * 8 * z, ty - 24 * z]], '#8a5a2c', 1.4);
    for (const s of [-1, 1]) { pen.line(g, [[xa, y + s * gp], [xa, y + s * L]], CU, 5 * z); pen.ball(g, xa, y + s * L, 17 * z, '#d9a53f'); pen.ball(g, xa, y + s * gp * 1.5, 5.5 * z, '#d9a53f'); pen.line(g, [[xa, y + s * gp * 2.4], [xa - 26 * z, y + s * gp * 2.4], [xa - 26 * z, ty - 44 * z]], '#5a6b7d', 2 * z); }
    const zap = (x, y0, y1, a, c) => { const n = 7, p = Array.from({length: n + 1}, (_, i) => [x + (i % n ? sin(i * 9.1 + floor(m.t * 22) * 2.3) * a : 0), mix(y0, y1, i / n)]); pen.dot(g, x, (y0 + y1) / 2, a * 5, 'rgba(120,150,255,.22)'); pen.line(g, p, c, max(1.6, 3 * z)); pen.line(g, p, '#fff', max(.8, 1.2 * z)); };
    if (t < .5 || still) zap(xa, y - gp, y + gp, 5 * z, '#6d7bff');
    /* 받는 쪽: 틈이 있는 고리 */
    const R = 58 * z; ring(g, xb, y, R, CU, 6 * z, 0, PI + .1, PI * 3 - .1); for (const s of [-1, 1]) pen.ball(g, xb - R, y + s * 6 * z, 5 * z, '#d9a53f');
    pen.line(g, [[xb, y + R], [xb, ty]], '#8a6a46', 7 * z); pen.box(g, xb - 24 * z, ty - 7 * z, 48 * z, 7 * z, 2, '#6b4a2f');
    const hit = .35 + (xb - R - xa) / (420 * z * (small ? 1.05 : 1)); if (t > hit && t < hit + .5) zap(xb - R, y - 5 * z, y + 5 * z, 3.4 * z, '#6d7bff');
    if (!small) { pen.chip(g, '불꽃을 튀기는 쪽', xa + 34 * z, y + L * .95, fs, {al: 'left', W: w}); pen.chip(g, '멀리 놓인 고리에도 불꽃', xb, y + R + 26, fs, {W: w}); }
    else pen.text(g, '고리에도 불꽃', xb - 2, y + R + 13, 13, {w: 600});
  };
  const RN = ['나가는 전기 선속', '나가는 자기 선속', '한 바퀴 전압', '한 바퀴 자기장'], RU = ['V·m', 'Wb', 'V', 'μT·m'], VN = ['전하의 양', '자석의 세기', '1초에 변한 자기선속', '전류와 변위 전류'], VU = ['nC', '', 'Wb', 'A'];
  const Rv = s => [M.gauss(s.v * 1e-9), 0, M.faraday(s.v), M.ampere(s.v) * 1e6][law(s)];
  const four = {
    k: '네 식', nick: '맥스웰의 네 식', s: {w: 0, k: 0, v: 2}, b: {w: 0, k: 0, v: 2}, act: 'v', cols: '1.05fr 1.2fr 1.2fr',
    n: {
      w: {i: 1, at: [0, 0], n: '어떤 장', opts: ['전기장', '자기장'], c: C.ink},
      k: {i: 1, at: [0, 1], n: '선의 모양', opts: ['나가기', '돌기'], c: '#2b7f78'},
      S: {at: [1, 0], n: '만드는 것', u: '', c: '#7b5a2e', plain: 1, f: s => law(s), fmt: (v, s) => ['전하', '없음', '자기장 변화', '전기장 변화'][law(s)], tag: () => '', e: s => ['멈춰 있는 전하도 만들어요', '혼자 있는 N극은 못 찾았어요', '빨리 변할수록 세요', '전류도 자기장을 둘러요'][law(s)]},
      v: {i: 1, at: [1, 1], n: s => VN[law(s)], un: s => VU[law(s)], min: 0, max: 5, step: 1, x0: 0, c: CUR, t: CURT},
      R: {at: [2, .5], n: s => RN[law(s)], un: s => RU[law(s)], c: EF, col: s => LC[law(s)], f: Rv, d: 1, fmt: v => trim(v, abs(v) < 20 ? 2 : 0), tag: (s, b) => (s.w === b.w && s.k === b.k && s.v !== b.v && b.v && law(s) !== 1 ? times(s.v / b.v) : ''), e: s => { const v = tint(CURT, `${trim(s.v, 1)}${VU[law(s)] ? ' ' + VU[law(s)] : ''}`); return [`${v} ÷ ε₀`, '나간 선 − 들어온 선', `${v} ÷ 1초`, `μ₀ × ${v}`][law(s)]; },
        pic: (g, w, h, m) => {
          const L = law(m.s), P = {l: 7, r: 8, t: 8, b: 8}, X = v => P.l + (w - P.l - P.r) * v / 5, Y = q => h - P.b - (h - P.t - P.b) * q, q = L === 1 ? 0 : m.s.v / 5;
          pen.line(g, [[P.l, P.t - 3], [P.l, h - P.b], [w - P.r, h - P.b]], C.line, 1.6); pen.line(g, [[X(0), Y(0)], [X(5), Y(L === 1 ? 0 : 1)]], LC[L], 3); pen.dot(g, X(m.s.v), Y(q), 7, '#fff'); pen.dot(g, X(m.s.v), Y(q), 5.2, LC[L]);
        }},
    },
    l: [['w', 'S'], ['k', 'S', '두 가지씩 묻기'], ['S', 'R'], ['v', 'R']],
    steps: [
      {
        k: '예상', h: '자석을 자꾸 쪼개면<br>N극만 남길 수 있을까요?', p: '+전하와 −전하는 따로 떼어 놓을 수 있어요. 막대자석도 가운데를 자르면 N극과 S극이 따로 떨어질까요?',
        show: [], fix: 1, ui: {split: 1}, ask: ['N극만 남는다', '조각마다 두 극이다', '자석이 아니게 된다'],
        a: {h: '아무리 쪼개도<br>N극과 S극이 함께예요', show: [], ui: {split: 2}, p: ['전하처럼 나뉠 것 같지요. 그런데 자른 자리에 새 극이 생겨요.', '맞아요. 자른 자리마다 새 극이 생겨서 언제나 짝이 돼요.', '작아져도 자석이에요. 그리고 자른 자리에 새 극이 생겨요.']},
        go: '선을 세어 볼까요?',
      },
      {
        k: '나가기', h: '전기력선은 전하에서 나가고<br>자기력선은 되돌아와요', p: '둘레를 풍선처럼 감싸고 뚫는 선을 세어요. 전하를 감싸면 전하만큼 나가요. 자석을 감싸면 나간 만큼 들어와서 합이 0이에요. 이렇게 식이 둘 나와요.',
        s: {w: 0, k: 0, v: 3}, b: {w: 0, k: 0, v: 3}, show: [], lit: ['w', 'k'], fix: 1, ui: {count: 1},
      },
      {
        k: '돌기', h: '자기장이 변하면<br>전기장이 그 둘레를 돌아요', p: '인덕션 레인지 속 코일의 자기장이 뒤집힐 때마다 냄비 바닥에 전기장이 둘러져요. 이 전기장이 전류를 흐르게 해서 바닥이 뜨거워져요. 패러데이가 찾은 세 번째 식이에요.',
        s: {w: 0, k: 1, v: 2}, b: {w: 0, k: 1, v: 2}, show: ['S', 'R'], lit: ['S', 'v', 'R'], fix: 1, ui: {cook: 1},
      },
      {
        k: '새 조각', h: '전류도, 변하는 전기장도<br>자기장을 둘러요', p: '전류가 자기장을 두른다는 것은 앙페르가 알아냈어요. 맥스웰은 거기에 변하는 전기장을 더했어요. 이 조각이 있어야 틈에서도 식이 맞아요. 이렇게 네 번째 식이 완성돼요.',
        s: {w: 1, k: 1, v: 2}, b: {w: 1, k: 1, v: 2}, show: ['S', 'R'], lit: ['S', 'v', 'R'], fix: 1, ui: {piece: 1},
      },
      {
        k: '합치기', h: '전기장과 자기장에<br>두 가지씩 물으면 넷이에요', p: '「나가는가, 도는가」를 전기장과 자기장에 물은 답이 <b>맥스웰 방정식</b> 넷이에요. 전기와 자기에 관한 현상은 모두 이 네 그림에서 나와요.',
        s: {w: 0, k: 0, v: 2}, show: [], lit: ['w', 'k'], fix: 1, ui: {table: 1},
      },
      {
        k: '전자기파', h: '마지막 조각을 더하자<br>빛이 나왔어요', p: '변하는 자기장이 전기장을, 변하는 전기장이 자기장을 만들며 퍼져요. 맥스웰은 1865년에 이 파동의 속력이 빛의 속력과 같다고 발표했어요. 헤르츠는 1887~1888년의 실험으로 확인했어요.',
        s: {w: 0, k: 0, v: 2}, show: [], lit: [], fix: 1, ui: {hertz: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.v < .5 && law(s) !== 1 ? ['전하가 없으면<br>나가는 선도 없어요', '', '자기장이 그대로면<br>도는 전기장이 없어요', '전류도 변화도 없으면<br>도는 자기장이 없어요'][law(s)] : [`전하가 ${num(s.v)} nC이면<br>${num(Rv(s))} V·m이 나가요`, '자석이 아무리 세도<br>나간 합은 0이에요', `1초에 ${num(s.v)} Wb씩 변하면<br>한 바퀴에 ${num(s.v)} V예요`, `${num(s.v)} A를 두른 자기장은<br>한 바퀴에 ${trim(Rv(s), 2)} μT·m예요`][law(s)]),
        p: ({s}) => ['전기장과 자기장, 나가기와 돌기를 바꿔 가며 견주어 보세요. <b>∮E·dA = q/ε₀</b>', '전기장과 자기장, 나가기와 돌기를 바꿔 가며 견주어 보세요. <b>∮B·dA = 0</b>', '도는 방향은 자기장의 변화를 막는 쪽이에요. <b>∮E·dl = −dΦ/dt</b>', '도선 둘레와 틈 둘레의 자기장이 똑같이 돌아요. <b>∮B·dl = μ₀(I + ε₀ dΦ/dt)</b>'][law(s)],
        s: {w: 0, k: 1, v: 3}, b: {w: 0, k: 1, v: 2}, ui: {big: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '0.02초 동안 자기선속이<br>0.06 Wb 줄면 몇 V일까요?', p: '고리 하나를 지나던 자기선속이 고르게 줄어 0이 됐어요. 고리를 한 바퀴 도는 전압은 1초에 변하는 자기선속과 같아요.',
            s: {w: 0, k: 1, v: 3}, b: {w: 0, k: 1, v: 3}, show: ['S'], fix: 1, ui: {big: 1, down: 1}, ask: ['0.0012 V', '0.06 V', '3 V'], ok: 2,
            yes: '맞았어요. 3 V예요', yp: '0.06 ÷ 0.02 = 3이에요. 1초에 3 Wb씩 변하는 빠르기라서 한 바퀴에 3 V가 생겨요.',
            why: ['두 수를 곱한 값이에요. 같은 양이 더 짧은 시간에 변하면 전압은 커질까요, 작아질까요?', '변한 양만 적은 값이에요. 얼마 동안 변했는지도 따져야 해요.', ''],
          },
          {
            h: '전하가 없는 빈 곳에서도<br>전기장을 만들어 보세요', p: '빛이 빈 우주를 지나려면 전하 없이도 전기장이 생겨야 해요. 네 칸 가운데 알맞은 칸을 아래 단추로 골라 보세요.',
            s: {w: 1, k: 0, v: 2}, b: {w: 1, k: 0, v: 2}, act: 'w', show: [], fix: ['v'], ui: {table: 1, pick: 1}, btn: '이 칸으로 할래요', after: {big: 1, table: 0},
            ok: m => m.s.w === 0 && m.s.k === 1, yes: '맞았어요. 변하는 자기장이에요', yp: '전하가 없어도 자기장이 변하면 전기장이 둘러져요. 그 전기장이 변하면 또 자기장이 둘러져서 빈 곳으로 퍼져 나가요.',
            no: ({s}) => (s.w ? '자기장에 관한 칸이에요. 만들어야 할 것은 전기장이에요.' : '이 칸은 전하가 있어야 해요. 빈 곳에는 전하가 없어요.'),
          },
          {
            h: 'N극만 있는 알갱이를 찾는다면<br>고쳐야 할 식은 무엇일까요?', p: '물리학자들은 지금도 N극이나 S극만 있는 알갱이를 찾고 있어요. 아직 찾지 못했어요.',
            s: {w: 1, k: 0, v: 2}, b: {w: 1, k: 0, v: 2}, show: [], lit: [], keep: 1, fix: 1, ui: {mono: 1}, after: {mono: 2}, ask: ['전기장이 나가는 식', '자기장이 나가는 식', '자기장이 도는 식'], ok: 1,
            yes: '맞았어요. 자기장이 나가는 식이에요', yp: '그 알갱이를 감싸면 자기력선이 나가기만 해서 합이 0이 아니에요. 0이던 자리에 전하처럼 「자기의 양」을 적어야 해요.',
            why: ['이 식은 전하와 전기장에 관한 식이에요. N극에서 나가는 선은 무엇일까요?', '', '도는 자기장은 전류가 만들어요. N극만 있으면 자기력선은 돌까요, 나갈까요?'],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, small, A, s, fs} = m, W = w - A.x0, H = h - A.y0;
      if (ui.split) return split(g, w, h, m);
      if (ui.count) return count(g, w, h, m);
      if (ui.cook) return cook(g, w, h, m);
      if (ui.piece) return piece(g, w, h, m);
      if (ui.table) return table(g, w, h, m, ui.pick ? law(s) : null);
      if (ui.hertz) return hertz(g, w, h, m);
      page(g, w, h, m);
      const x = A.x0 + W * .48, y = A.y0 + H * .5;
      if (ui.mono) {
        const z = min(W * .3, H * .44); bubble(g, x, y, z * .82); for (let i = 0; i < 12; i++) { const a = (i + .5) / 12 * TAU, p = q => [x + cos(a) * z * q, y + sin(a) * z * q]; if (ui.mono > 1) { pen.arrow(g, ...p(.24), ...p(1.12), MAG, small ? 2.4 : 4); pen.dot(g, ...p(.82), small ? 3 : 5, C.green); } }
        pen.ball(g, x, y, z * .2, '#d2473a'); pen.text(g, 'N', x, y + 1, z * .22, {halo: 0, c: '#fff', w: 600}); if (ui.mono > 1) pen.chip(g, '들어오는 선이 없어요', x + z * 1.05, y + z * .8, fs, {al: 'left', c: MAG, W: w}); return;
      }
      const L = law(s), v = s.v, z = min(W * .3, H * (L === 3 ? .4 : .43));
      if (ui.down) {
        /* 줄어드는 자기장: 전기장은 거꾸로, 위에서 보아 반시계로 돈다 */
        const q = still ? .5 : 1 - m.t % 3 / 3, k = z, Y = y + k * .6; for (const r of [1.12, .78]) flat(g, x, y, k * r, EF, small ? 3 : 5, -1, still ? .4 : m.t * 1.2, 0, .8); for (const [a, b] of [[-.32, -.1], [.32, -.1], [0, -.13], [-.48, .02], [.48, .02], [-.16, .1], [.2, .11]]) pen.arrow(g, x + a * k, Y + b * k * .6, x + a * k, Y + b * k * .6 - k * 1.5 * q, MAG, small ? 2.6 : 5); for (const r of [.78, 1.12]) flat(g, x, y, k * r, EF, small ? 3 : 5, -1, still ? .4 : m.t * 1.2, 1, .8);
        pen.chip(g, '줄어드는 자기장', x + z * .62, y - z * .82, fs, {al: 'left', c: MAG, W: w}); return;
      }
      const [o, i] = pic(g, L, x, y, z, v, m.t), X = x + z * (L === 1 ? 1.1 : 1.22);
      const lab = [['뚫고 나간 선', `${o}`, C.green], ['나간 선 − 들어온 선', `${o} − ${i} = 0`, MAG], ['위로 커지는 자기장', '', MAG], ['위로 커지는 전기장', '', EF]][L];
      if (L < 2) pen.chip(g, small ? lab[1] : `${lab[0]} ${lab[1]}`.replace('들어온 선 ', '들어온 선 : '), x + z * .62, y + z * (L ? .92 : .9), fs, {al: 'left', c: lab[2], W: w});
      else if (v > .5) { pen.chip(g, L === 2 ? '커지는 자기장' : '커지는 전기장', L === 2 ? x + z * .64 : X, y - z * (L === 2 ? .7 : .22), fs, {al: 'left', c: lab[2], W: w}); pen.chip(g, L === 2 ? '도는 전기장' : '도는 자기장', X, y + z * (L === 2 ? .2 : .22), fs, {al: 'left', c: LC[L], W: w}); }
    },
  };
  Flow.add('G2-10', {parts: [gapPart, four]});
})();
