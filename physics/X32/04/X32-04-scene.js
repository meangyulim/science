/* X32-04 에너지 등분배와 비열: ① 온도에 따라 깨어나는 기체의 자유도(날기 · 돌기 · 떨기) ② 칸을 오르내리는 고체의 진동자(아인슈타인 모형).
   온도 축은 지수 눈금이다. 분자와 원자의 크기, 빠르기, 떨림은 보기 좋게 바꿨다. 계산은 X32-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, times, tint, clamp, mix, still} = Flow, M = window.X32_04;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, exp, hypot} = Math, TAU = PI * 2;
  const SHADE = 'rgba(90,45,35,.16)', BGA = '251,233,226', BGB = '255,250,247';
  const TEMP = C.red, FLY = C.blue, ROT = C.plum, VIB = C.green, CAP = C.orange, CAPT = C.orangeT, KIND = '#7b5a2e', GREY = '#8b97a2', COLD = '#2f6fc0';
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  const frame = (g, x, y, w, h, r, c, lw) => { g.beginPath(); g.roundRect(x, y, w, h, r); g.strokeStyle = c; g.lineWidth = lw; g.stroke(); };
  const oval = (g, x, y, a, b, c, q = 0) => { g.beginPath(); g.ellipse(x, y, max(0, a), max(0, b), q, 0, 7); g.fillStyle = c; g.fill(); };
  const ring = (g, x, y, r, c, w, dash) => { g.beginPath(); g.arc(x, y, max(0, r), 0, 7); g.strokeStyle = c; g.lineWidth = w; g.setLineDash(dash || []); g.stroke(); g.setLineDash([]); };
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const lerp = (p, q, k) => `rgb(${[0, 1, 2].map(i => round(mix(p[i], q[i], clamp(k, 0, 1)))).join()})`;
  /* 바탕. 넓은 화면에서 글이 놓이는 쪽은 아래 색으로 덮는다 */
  const back = (g, w, h, m, a = BGA, b = BGB) => {
    pen.fade(g, 0, 0, w, h, `rgb(${a})`, `rgb(${b})`);
    const x0 = m.A.x0;
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 70, 0, x0 + 8, 0);
    s.addColorStop(0, `rgba(${b},1)`); s.addColorStop(1, `rgba(${b},0)`);
    g.fillStyle = `rgb(${b})`; g.fillRect(0, 0, x0 - 69, h); g.fillStyle = s; g.fillRect(x0 - 70, 0, 78, h);
  };
  /* 그림이 들어갈 자리. tall 은 판을 그리는 높이의 위 끝(넓은 화면에서 너무 길쭉해지지 않게) */
  const room = (m, tall = 999) => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 14), y1 = h - (small ? 6 : 24), H = min(tall, y1 - y0); return {x, y: y0 + (y1 - y0 - H) / 2, w: x1 - x, h: H}; };
  const split = (R, m, k) => { const gap = m.small ? 6 : 16, a = (R.w - gap) * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const px = m => (m.small ? 13 : 15);
  /* 위첨자가 있는 글: 10^{23}, 아래첨자: T_{c} */
  const cut = t => t.split(/([\^_]\{[^}]*\})/).filter(Boolean).map(a => (/^[\^_]\{/.test(a) ? {t: a.slice(2, -1), up: a[0] === '^' ? -1 : 1} : {t: a}));
  const richW = (g, t, p, w = 600) => cut(t).reduce((z, a) => z + pen.wide(g, a.t, a.up ? p * .7 : p, w), 0);
  const rich = (g, t, x, y, p, o = {}) => {
    const W = richW(g, t, p, o.w || 400), L = cut(t);
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    for (const a of L) { const q = a.up ? p * .7 : p; pen.text(g, a.t, X, a.up ? y + p * (a.up < 0 ? -.34 : .28) : y, q, {...o, al: 'left'}); X += pen.wide(g, a.t, q, o.w || 400); }
    return W;
  };
  const pill = (g, m, t, x, y, c, o = {}) => {
    const p = m.small ? o.ps || 13 : o.px || 16, W = richW(g, t, p) + p * 1.1, h = p * 1.75;
    let X = o.al === 'left' ? x : o.al === 'right' ? x - W : x - W / 2;
    X = clamp(X, 5, m.w - W - 5);
    g.save(); g.shadowColor = SHADE; g.shadowBlur = 6; g.shadowOffsetY = 1.5; pen.box(g, X, y - h / 2, W, h, h * .26, '#fff'); g.restore();
    rich(g, t, X + p * .55, y + .5, p, {al: 'left', w: 600, halo: 0, c});
    return {x: X, w: W, h};
  };
  const note = (g, m, t, x, y, al = 'right') => rich(g, t, x, y, m.small ? 13 : 14, {al, c: C.soft, halo: 4});
  /* 그래프 판. o: x [처음, 끝], y [처음, 끝], xt·yt 눈금 [[값, 글]], xn·yn 축 이름, xc·yc 색 */
  const axes = (g, m, Q, o) => {
    const {small} = m, p = px(m), l = o.l ?? (small ? 30 : 54), r = small ? 12 : 26, t = o.t ?? (small ? 27 : 50), b = o.b ?? (small ? 36 : 54), [x0, x1] = o.x, [y0, y1] = o.y;
    const X = v => Q.x + l + (Q.w - l - r) * (v - x0) / (x1 - x0), Y = v => Q.y + Q.h - b - (Q.h - t - b) * (v - y0) / (y1 - y0);
    if (!o.bare) card(g, Q.x, Q.y, Q.w, Q.h);
    for (const [v, s] of o.yt || []) { pen.line(g, [[X(x0), Y(v)], [X(x1), Y(v)]], '#ebeaee', 1.2); rich(g, s, X(x0) - (small ? 5 : 9), Y(v), p, {al: 'right', halo: 0, c: C.soft}); }
    for (const [v, s] of o.xt || []) { pen.line(g, [[X(v), Y(y0)], [X(v), Y(y0) + 4]], '#98a2ac', 1.4); rich(g, s, X(v), Y(y0) + (small ? 11 : 17), p, {halo: 0, c: C.soft}); }
    pen.line(g, [[X(x0), Y(y1)], [X(x0), Y(y0)], [X(x1), Y(y0)]], '#8b97a2', 1.8);
    if (o.yn) rich(g, o.yn, Q.x + (small ? 7 : 14), Q.y + (small ? 13 : 24), p, {al: 'left', halo: 0, w: 600, c: o.yc || C.soft});
    if (o.xn) rich(g, o.xn, Q.x + Q.w - (small ? 7 : 14), Q.y + Q.h - (small ? 9 : 15), p, {al: 'right', halo: 0, w: 600, c: o.xc || C.soft});
    /* f 를 a 부터 b 까지 촘촘히 잇는다 */
    const path = (f, a, c, n = 160) => Array.from({length: n + 1}, (_, i) => { const v = a + (c - a) * i / n; return [X(v), Y(f(v))]; });
    return {X, Y, path, x0: X(x0), x1: X(x1), y0: Y(y0), y1: Y(y1)};
  };
  const mark = (g, m, x, y, c, r = 1) => { const q = (m.small ? 5 : 8.5) * r; pen.dot(g, x, y, q, '#fff'); pen.dot(g, x, y, q * .74, c); };
  /* 탄성 충돌하는 알갱이들(질량이 같은 공). v 는 대표 빠르기(px/초), now 는 장면의 시각. wall 이 1 이면 가운데에 칸막이가 있다 */
  const swarm = (m, id, W, H, n, r, v, now, wall) => {
    const k = `${n}|${round(r)}|${m.small}`, rn = (i, q) => { const z = sin(i * 12.9898 + q * 78.233 + 4.1) * 43758.5453; return z - floor(z); };
    let G = m.mem[id];
    if (!G || G.k !== k) {
      const c = wall ? n / 2 : max(1, round(sqrt(n * W / H))), q = Math.ceil(n / c);
      G = m.mem[id] = {k, t: now, L: Array.from({length: n}, (_, i) => { const a = rn(i, 3) * 6.2832, s = .55 + .9 * rn(i, 4); return {x: clamp(W * ((i % c) + .5 + .5 * (rn(i, 1) - .5)) / c, r, max(r, W - r)), y: clamp(H * (floor(i / c) + .5 + .5 * (rn(i, 2) - .5)) / q, r, max(r, H - r)), u: cos(a) * s, w: sin(a) * s, i}; })};
    }
    let e = clamp(now - G.t, 0, .06);
    G.t = now;
    for (; e > 1e-6; e -= .02) {
      const d = min(e, .02) * v;
      for (const p of G.L) { p.x += p.u * d; p.y += p.w * d; if (p.x < r) { p.x = r; p.u = abs(p.u); } if (p.x > W - r) { p.x = W - r; p.u = -abs(p.u); } if (p.y < r) { p.y = r; p.w = abs(p.w); } if (p.y > H - r) { p.y = H - r; p.w = -abs(p.w); } if (wall) { if (!p.s) p.s = p.x < W / 2 ? -1 : 1; if (p.s < 0 && p.x > W / 2 - r) { p.x = W / 2 - r; p.u = -abs(p.u); } if (p.s > 0 && p.x < W / 2 + r) { p.x = W / 2 + r; p.u = abs(p.u); } } else p.s = 0; }
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) { const a = G.L[i], b = G.L[j], x = b.x - a.x, y = b.y - a.y, D = x * x + y * y; if (D > 4 * r * r || D < 1e-6) continue; const s = sqrt(D), nx = x / s, ny = y / s, q = (a.u - b.u) * nx + (a.w - b.w) * ny, o = (2 * r - s) / 2; a.x -= nx * o; a.y -= ny * o; b.x += nx * o; b.y += ny * o; if (q > 0) { a.u -= q * nx; a.w -= q * ny; b.u += q * nx; b.w += q * ny; } }
    }
    return G.L;
  };
  const heat = T => { const q = Math.log10(T); return q < 2.5 ? lerp([58, 118, 205], [188, 78, 130], (q - 1.3) / 1.2) : lerp([188, 78, 130], [232, 92, 26], (q - 2.5) / 1); };
  const tri = u => abs(2 * (u - floor(u)) - 1), rnd = M.rnd, J = v => `${num(v, 1)} J`;
  const TK = T => `${num(T)} K`;
  /* 분자: 공 둘과 그 사이의 결합. a 는 화면에서 본 방향, tilt 는 보는 쪽으로 누운 정도(0~1), st 는 늘어난 정도 */
  const mol = (g, x, y, r, a, c, o = {}) => {
    const d = r * (o.spring ? 1.25 : .92) * (1 + (o.st || 0)), z0 = o.spring ? .66 : .74, q = sqrt(1 - (o.tilt || 0) ** 2), u = cos(a) * d * q, v = sin(a) * d * q;
    if (o.spring) { const n = 9, L = [[x - u, y - v]]; for (let i = 1; i < n; i++) { const k = (i / n * 2 - 1) * .62, s = (i % 2 ? 1 : -1) * r * .24; L.push([x + u * k - sin(a) * s, y + v * k + cos(a) * s]); } L.push([x + u, y + v]); pen.line(g, L, o.hot ? VIB : '#7c8a97', max(1.4, r * .14)); }
    else pen.line(g, [[x - u, y - v], [x + u, y + v]], '#7c8a97', r * .5);
    const z = (o.tilt || 0) * .22; pen.ball(g, x - u, y - v, r * z0 * (1 - z), c); pen.ball(g, x + u, y + v, r * z0 * (1 + z), c);
  };
  const flame = (g, x, y, s, t) => [[1, '#f0862b'], [.62, '#ffcf4a']].forEach(([k, c], i) => { const H = 46 * s * k * (1 + .08 * sin(t * 9 + i * 2 + x)), W = 15 * s * k; g.beginPath(); g.moveTo(x - W, y); g.bezierCurveTo(x - W * 1.3, y - H * .45, x - W * .2, y - H * .6, x + W * .1 * sin(t * 6 + x), y - H); g.bezierCurveTo(x + W * .4, y - H * .6, x + W * 1.3, y - H * .4, x + W, y); g.closePath(); g.fillStyle = c; g.fill(); });
  const vessel = (g, x, y, w, h, c, k) => { pen.box(g, x - 7 * k, y - 7 * k, w + 14 * k, h + 14 * k, 12 * k, '#a9b8c5'); pen.box(g, x, y, w, h, 7 * k, '#fdfdfe'); g.save(); g.globalAlpha = .13; pen.box(g, x, y, w, h, 7 * k, c); g.restore(); };

  /* ══ 1. 기체 ══ */
  const TT = s => M.temp(s.T), CV = s => M.cv(TT(s), s.gas);
  /* 1-1. 찬 통과 상온의 통 */
  const tanks = (g, m, done) => {
    const {small, mem} = m, R = room(m, 560), k = small ? .55 : 1, u = done ? (still ? 1 : ease(m.t / 1.3)) : 0, bh = small ? 20 : 34;
    split(R, m, .5).forEach((Q, i) => {
      const T = i ? 300 : 50, c = heat(T), lh = small ? 21 : 42, tw = Q.w - 24 * k, tx = Q.x + 12 * k, ty = Q.y + lh, by = Q.y + Q.h - bh - (small ? 1 : 4), th = by - ty - (small ? 28 : 60), n = small ? 7 : 11, r1 = small ? 8 : 15, r = mix(small ? 3.6 : 6, r1, u);
      vessel(g, tx, ty, tw, th, c, k); g.save(); g.beginPath(); g.rect(tx, ty, tw, th); g.clip();
      for (const p of swarm(m, 'tank' + i, tw, th, n, r1 * 1.6, sqrt(T / 300) * th * .34, mem.ph)) { const x = tx + p.x, y = ty + p.y, j = p.i; if (u < .02) pen.ball(g, x, y, r, c); else mol(g, x, y, r, rnd(j, 5) * TAU + (i ? mem.ph * (1.2 + rnd(j, 6)) * (j % 2 ? 1 : -1) : 0), c); }
      g.restore(); pen.text(g, `수소 ${T} K`, Q.x + Q.w / 2, Q.y + (small ? 6 : 14), small ? 14 : 19, {halo: 0, w: 600, c: i ? TEMP : COLD});
      /* 1 K 데우는 열 */
      const C0 = M.cv(T, 0), full = i || done, q = i ? 1 : u, x0 = Q.x + 12 * k, W = Q.w - 24 * k, v = C0 * q; pen.text(g, small ? '1 K 데우는 열' : '1몰을 1 K 데우는 열', x0, by - (small ? 9 : 17), px(m), {al: 'left', c: CAPT, w: 600, halo: 0}); pen.box(g, x0, by, W, bh, 5, 'rgba(255,255,255,.85)'); frame(g, x0, by, W, bh, 5, '#e6cfc4', 1.5); if (full) pen.box(g, x0, by, max(3, W * v / 30), bh, 5, CAP); pen.text(g, full ? (q > .97 ? J(C0) : '') : '?', full ? x0 + W * v / 30 / 2 : x0 + W / 2, by + bh / 2 + 1, small ? 15 : 21, {halo: 0, w: 700, c: full ? '#fff' : CAPT});
    });
  };
  /* 1-2. 열로 흔들리는 골짜기의 공 */
  const DT = .02, NS = 3000, BALLS = 8, sets = [7.5, 3.2].map((w, i) => Array.from({length: BALLS}, (_, b) => M.jitter(11 + i * 20 + b, w, NS, DT, .9)));
  const runs = sets.map(S => { let a = 0; return Array.from({length: NS}, (_, j) => { a += S.reduce((z, L) => z + L[j][0] ** 2, 0) / BALLS; return a / (j + 1); }); });
  const valley = (g, m) => {
    const {small} = m, R = room(m, 520), t = still ? 9 : m.t, j = floor(t / DT) % NS, f = t / DT - floor(t / DT);
    split(R, m, .5).forEach((Q, i) => {
      card(g, Q.x, Q.y, Q.w, Q.h); const bw = small ? 30 : 50, cx = Q.x + (Q.w - bw - (small ? 10 : 26)) / 2 + (small ? 2 : 4), y0 = Q.y + Q.h - (small ? 30 : 58), H = (y0 - Q.y - (small ? 32 : 66)), kT = H / 3.4, sg = [.095, .2][i] * Q.w, r = small ? 5 : 9.5, Y = x => y0 - kT * .5 * x * x;
      const top = 2.55, V = Array.from({length: 61}, (_, q) => { const x = (q / 30 - 1) * (i ? 1.42 : top); return [cx + x * sg, Y(x)]; }); pen.area(g, [...V, [V[60][0], y0 + 9], [V[0][0], y0 + 9]], '#f3e2d8'); pen.line(g, V, '#b98b72', small ? 2.4 : 4); pen.line(g, [[Q.x + (small ? 7 : 16), y0 - kT / 2], [Q.x + Q.w - (small ? 6 : 14), y0 - kT / 2]], TEMP, small ? 1.5 : 2.2, [5, 4]);
      sets[i].forEach((L, b) => { const a = L[j], c = L[(j + 1) % NS], x = clamp(mix(a[0], c[0], f), i ? -1.42 : -top, i ? 1.42 : top), d = [2 * x * kT * .5 / sg, 1], n = hypot(...d); faint(g, b ? .45 : 1, () => pen.ball(g, cx + x * sg - d[0] / n * r * (x ? 1 : 0), Y(x) - r / n, r * (b ? .8 : 1.1), b ? '#d99a82' : TEMP)); });
      const av = still ? 1 : runs[i][j], bx = Q.x + Q.w - bw - (small ? 8 : 20), e = kT * .5 * av; pen.box(g, bx, y0 - H, bw, H, 4, '#f2f0f2'); pen.box(g, bx, y0 - e, bw, e, 3, `rgba(217,100,12,${.35 + .55 * ease(t / 7)})`); pen.text(g, '평균', bx + bw / 2, y0 + (small ? 11 : 20), px(m), {halo: 0, c: CAPT, w: 600}); pen.text(g, i ? '넓은 골짜기' : '좁은 골짜기', cx, y0 + (small ? 18 : 34), small ? 13 : 17, {halo: 0, w: 600});
      pen.text(g, '½kT', bx + bw / 2, y0 - kT / 2 - (small ? 10 : 15), px(m) + (small ? 0 : 3), {halo: 0, w: 600, c: TEMP});
    });
  };
  /* 1-3. 일곱 몫 */
  const WAY = [['좌우로', FLY], ['위아래로', FLY], ['앞뒤로', FLY], ['이렇게 돌고', ROT], ['저렇게 돌고', ROT], ['떠는 빠르기', VIB], ['늘어난 결합', VIB]];
  /* 분자의 움직임 하나: 자리, 방향, 누움, 늘어남을 돌려준다 */
  const act = (i, t) => ({x: i === 0 ? sin(t * 3.6) : 0, y: i === 1 ? sin(t * 3.6) : 0, z: i === 2 ? sin(t * 3.6) : 0, a: i === 3 ? t * 3.2 : 0, b: i === 4 ? t * 3.2 : 0, st: i > 4 ? .34 * sin(t * 7) : 0});
  const seven = (g, m) => {
    const {small} = m, R = room(m, 560), [L, Q] = split(R, m, small ? .47 : .5), t = still ? 8 : m.t % 9, i = min(7, floor(t / .95)), v = t - i * .95, one = L.h < L.w ? L.h : L.w, S = one * .34, r = one * .095, cx = L.x + L.w / 2, cy = L.y + L.h * .46, p = act(i, still ? 0 : v);
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc');
    for (const [u, w, j] of [[1, 0, 0], [0, 1, 1], [.66, -.66, 2]]) for (const d of [-1, 1]) pen.arrow(g, cx, cy, cx + u * S * d * 1.15, cy + w * S * d * 1.15, i === j ? FLY : '#dfe6f1', (small ? 2.6 : 5) * (i === j ? 1.3 : 1));
    const big = 1 + p.z * .22, X = cx + p.x * S * .8 + p.z * S * -.3, Y = cy + p.y * S * .7 + p.z * S * .3, mv = i === 7 && !still;
    const a = mv ? m.t * 2 : p.a + .0, tl = i === 4 ? abs(sin(p.b)) : 0; if (i === 3 || i === 4) { g.beginPath(); g.ellipse(cx, cy, r * 2.9, r * (i === 3 ? 2.9 : .95), 0, .35, 5.6); g.strokeStyle = ROT; g.lineWidth = small ? 2.4 : 4.5; g.stroke(); const e = [cx + r * 2.9 * cos(5.6), cy + r * (i === 3 ? 2.9 : .95) * sin(5.6)]; pen.arrow(g, e[0] - 3, e[1] - (i === 3 ? 9 : 5), e[0] + 7, e[1] + (i === 3 ? 9 : 5), ROT, small ? 2.4 : 4.5); }
    mol(g, X, Y, r * big * 1.25, i === 4 && cos(p.b) < 0 ? PI : a, '#d06a5c', {tilt: tl * .98, st: mv ? .2 * sin(m.t * 6) : p.st, spring: 1, hot: i > 5});
    if (i === 5) { const s = cos(v * 7) * r * 2.2; for (const d of [-1, 1]) { const q = cx + d * r * 1.56 * (1 + p.st); pen.arrow(g, q, cy - r * 1.6, q + d * s, cy - r * 1.6, VIB, small ? 3 : 5); } }
    if (i < 7) pen.text(g, `${i + 1}. ${WAY[i][0]}`, cx, L.y + L.h - (small ? 13 : 30), small ? 14 : 20, {halo: 0, w: 600, c: WAY[i][1]}); else pen.text(g, '모두 일곱', cx, L.y + L.h - (small ? 13 : 30), small ? 14 : 20, {halo: 0, w: 600});
    /* 블록 */
    card(g, Q.x, Q.y, Q.w, Q.h); const n = min(7, i + (i < 7 ? 1 : 0)), x0 = Q.x + (small ? 34 : 64), bw = small ? 38 : 88, yb = Q.y + Q.h - (small ? 9 : 26), hh = (yb - Q.y - (small ? 26 : 56)) / 7, YY = q => yb - hh * q / (M.R / 2);
    pen.text(g, small ? '1 K 데우는 열 (J)' : '1몰을 1 K 데우는 열 (J)', Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 26), px(m), {al: 'left', halo: 0, w: 600, c: CAPT});
    for (let q = 0; q < 7; q++) { const on = q < n, grow = q === i ? ease(v / .35) : 1; pen.box(g, x0, yb - hh * (q + 1) + 1.5, bw, hh - 3, 3, '#f3f1f3'); if (on) faint(g, grow, () => pen.box(g, x0, yb - hh * (q + 1) + 1.5, bw, hh - 3, 3, WAY[q][1])); }
    for (const [T, lab, c] of [[50, '50 K', COLD], [300, '300 K', TEMP]]) { const y = YY(M.cv(T, 0)); pen.line(g, [[x0 - 6, y], [x0 + bw + (small ? 8 : 26), y]], c, small ? 2 : 3); pen.text(g, `${lab} 잰 값`, x0 + bw + (small ? 11 : 32), y - (small ? 8 : 11), px(m), {al: 'left', halo: 0, c, w: 600}); pen.text(g, num(M.cv(T, 0), 1), x0 + bw + (small ? 11 : 32), y + (small ? 7 : 10), small ? 13 : 17, {al: 'left', halo: 0, c, w: 600}); }
    for (const q of [3, 5, 7]) pen.text(g, num(q * M.R / 2, 1), x0 - (small ? 4 : 9), yb - hh * q + (small ? 7 : 10), px(m), {al: 'right', halo: 0, c: C.soft});
    if (i === 7 || still) pen.text(g, '셈한 값 29.1', x0 + bw + (small ? 11 : 32), YY(29.1) + (small ? 7 : 10), px(m), {al: 'left', halo: 0, w: 600, c: VIB});
  };
  /* 1-4. 돌기의 한 칸: 느린 충돌과 빠른 충돌 */
  const kick = (g, m) => {
    const {small} = m, R = room(m, 540), [L, Q] = split(R, m, .54), T = 9, t = still ? 8 : m.t % T, hot = t >= 4.4, v = hot ? t - 4.4 : t, c = heat(hot ? 300 : 50), hitAt = hot ? .75 : 1.6, after = v > hitAt, z = max(0, v - hitAt);
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc'); g.save(); g.beginPath(); g.roundRect(L.x, L.y, L.w, L.h, 12); g.clip();
    const r = min(L.w, L.h) * .105, cx = L.x + L.w * .56, cy = L.y + L.h * .56, sp = L.w * .46 / hitAt, dx = after ? z * sp * (hot ? .035 : .1) : 0, w = hot && after ? z * 5.2 : 0;
    const hx = cx - r * 1.2, hy = cy - r * 1.55, px0 = after ? hx - (hot ? .3 : .55) * sp * z : hx - sp * (hitAt - v), py0 = hy - (after ? sp * .12 * z : 0);
    mol(g, cx + dx, cy, r * 1.3, PI / 2 + w, '#d06a5c'); mol(g, px0, py0, r * .9, .7, c);
    if (after && z < .45) for (let i = 0; i < 7; i++) { const a = PI * .5 + PI * (i + .5) / 7; pen.line(g, [[hx + r * .8 + cos(a) * r * .6, hy + sin(a) * r * .6], [hx + r * .8 + cos(a) * r * (1.1 + z), hy + sin(a) * r * (1.1 + z)]], `rgba(236,150,40,${1 - z / .45})`, small ? 2 : 3.4); }
    if (hot && after) { g.beginPath(); g.arc(cx + dx, cy, r * 2.7, w * .5, w * .5 + 1.9); g.strokeStyle = ROT; g.lineWidth = small ? 2.4 : 4; g.stroke(); }
    if (!after) pen.arrow(g, px0 - r * .4, py0 - r * 1.75, px0 - r * .4 + (hot ? r * 3.2 : r * 1.1), py0 - r * 1.75, c, small ? 3.4 : 6);
    g.restore(); pill(g, m, hot ? '300 K의 빠른 분자' : '50 K의 분자', L.x + L.w / 2, L.y + (small ? 16 : 30), hot ? TEMP : COLD, {px: 17}); if (after && z > .5 || still) pen.text(g, hot ? '돌기 시작해요' : '밀리기만 해요', L.x + L.w / 2, L.y + L.h - (small ? 13 : 28), small ? 14 : 19, {halo: 0, w: 600, c: hot ? ROT : C.soft});
    /* 도는 에너지의 칸 */
    card(g, Q.x, Q.y, Q.w, Q.h); const x0 = Q.x + Q.w * (small ? .42 : .38), x1 = Q.x + Q.w - (small ? 9 : 26), yb = Q.y + Q.h - (small ? 13 : 34), top = Q.y + (small ? 28 : 62), Y = e => yb - (yb - top) * e / 1080, lv = [0, 1, 2, 3].map(q => q * (q + 1) * 85); pen.text(g, small ? '도는 에너지 ÷ k' : '도는 에너지의 칸 (÷ k)', Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 26), px(m), {al: 'left', halo: 0, w: 600, c: ROT});
    lv.forEach((e, q) => { const y = Y(e), odd = q % 2; pen.line(g, [[x0, y], [x1, y]], odd ? '#d9c6d6' : ROT, small ? 2.4 : 4.5, odd ? [5, 4] : 0); pen.text(g, `${num(e)} K`, x0 - (small ? 5 : 10), y, px(m), {al: 'right', halo: 0, c: odd ? GREY : ROT, w: odd ? 400 : 600}); });
    const E = hot ? 900 : 80, bx = x0 + (x1 - x0) * (small ? .3 : .28), bw = small ? 13 : 26, grow = after ? ease(z / .5) : 0, up = hot ? ease((z - .55) / .6) : 0, e0 = E * grow; if (grow > 0) { pen.box(g, bx - bw / 2, Y(e0), bw, yb - Y(e0), 2, 'rgba(217,100,12,.85)'); if (grow >= 1) pen.text(g, `${E} K`, bx, Y(e0) - (small ? 9 : 14), px(m), {c: CAPT, w: 600}); }
    const mx = x0 + (x1 - x0) * .73, my = Y(510 * up); if (hot && up > 0) pen.arrow(g, mx, yb - 4, mx, Y(510) + (small ? 12 : 22), ROT, small ? 2.6 : 4.5); pen.ball(g, mx, my - (small ? 7 : 12), small ? 6.5 : 12, '#d06a5c');
  };
  /* 1-5. 떨기의 한 칸 */
  const shaky = (g, m) => {
    const {small, mem} = m, R = room(m, 560), [L, Q] = split(R, m, small ? .3 : .32), q = still ? 1 : key(m.t, [[0, 0], [1.9, 0], [3.3, 1], [5.2, 1], [6.4, 2], [8.6, 2], [9, 0]]), T = q < 1 ? 300 * (2000 / 300) ** q : 2000 * 3 ** (q - 1), c = heat(T);
    card(g, L.x, L.y, L.w, L.h); const yb = L.y + L.h - (small ? 24 : 46), top = L.y + (small ? 26 : 60), Y = e => yb - (yb - top) * e / 6300, bw = L.w * .3, x1 = L.x + L.w * .12, x2 = L.x + L.w * .58;
    pen.box(g, x1, Y(6300), bw, yb - Y(6300), 3, VIB); pen.box(g, x2, Y(T), bw, yb - Y(T), 2, TEMP); pen.line(g, [[L.x + 8, yb], [L.x + L.w - 8, yb]], '#8b97a2', 1.8); pen.text(g, small ? '6300' : '6300 K', x1 + bw / 2, Y(6300) - (small ? 10 : 17), px(m), {halo: 0, w: 600, c: VIB}); pen.text(g, small ? num(T) : TK(T), x2 + bw / 2, Y(T) - (small ? 10 : 17), px(m), {halo: 0, w: 600, c: TEMP}); pen.text(g, '한 칸', x1 + bw / 2, yb + (small ? 12 : 22), px(m), {halo: 0, c: VIB}); pen.text(g, '온도', x2 + bw / 2, yb + (small ? 12 : 22), px(m), {halo: 0, c: TEMP});
    card(g, Q.x, Q.y, Q.w, Q.h, 12, '#fffdfc'); const nx = small ? 10 : 12, ny = small ? 7 : 8, N = nx * ny, p = M.excited(T, 0), W = (Q.w - (small ? 8 : 24)) / nx, H = (Q.h - (small ? 30 : 64)) / ny, r = min(W, H) * .22, k = floor(mem.ph / 1.2);
    for (let i = 0; i < N; i++) { const on = rnd(i, 3 + (k + floor(rnd(i, 9) * 4)) % 7) < p, x = Q.x + (small ? 4 : 12) + W * (i % nx + .5), y = Q.y + (small ? 26 : 56) + H * (floor(i / nx) + .5); mol(g, x, y, r, rnd(i, 2) * PI, on ? '#3aa169' : '#e3b3a9', {spring: 1, hot: on, st: on ? .42 * sin(mem.ph * 11 + i) : 0}); }
    pen.text(g, small ? '떠는 분자' : '떨고 있는 분자', Q.x + (small ? 8 : 18), Q.y + (small ? 13 : 28), small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: VIB}); pen.text(g, p < 1e-4 ? '거의 0' : `${num(p * 100, p < .01 ? 1 : 0)}%`, Q.x + Q.w - (small ? 8 : 18), Q.y + (small ? 13 : 28), small ? 14 : 20, {al: 'right', halo: 0, w: 600, c: VIB});
  };
  /* 몰비열과 온도의 그래프. 가로는 log T */
  const lg = Math.log10, L0 = lg(20);
  const plot = (g, m, Q, gas, i, o = {}) => {
    const {small} = m, D = axes(g, m, Q, {x: [L0, 4], y: [0, 33], xt: [[L0, '20'], [2, '100'], [lg(300), '300'], [3, '1000'], [4, small ? '' : '10000']], yt: [[3 * M.R / 2, '12.5'], [5 * M.R / 2, '20.8'], [7 * M.R / 2, '29.1']], yn: small ? '몰비열' : '몰비열 (J/(mol·K))', yc: CAPT, xn: '온도 (K)', xc: TEMP, l: small ? 33 : 54}), f = v => M.cv(10 ** v, gas);
    if (o.band) [[0, 3, '날기 셋', FLY], [3, 5, '돌기 둘', ROT], [5, 7, '떨기 둘', VIB]].forEach(([a, b, s, c]) => { const y0 = D.Y(a * M.R / 2), y1 = D.Y(b * M.R / 2); g.globalAlpha = .08; g.fillStyle = c; g.fillRect(D.x0, y1, D.x1 - D.x0, y0 - y1); g.globalAlpha = 1; pen.text(g, s, a ? D.x0 + (small ? 6 : 12) : D.x1 - (small ? 6 : 12), a ? (y0 + y1) / 2 : D.Y(9.6), px(m), {al: a ? 'left' : 'right', halo: 0, w: 600, c}); });
    if (!o.bare) { pen.line(g, D.path(f, L0, 4), 'rgba(217,100,12,.25)', small ? 2 : 3.4); const L = D.path(f, L0, i); if (i > L0 + .002) pen.line(g, L, CAP, small ? 2.8 : 4.6); }
    if (o.dots) for (const [T, c] of M.H2) { const v = lg(T); if (v <= i + .005) { pen.dot(g, D.X(v), D.Y(c), small ? 2.8 : 5, '#fff'); ring(g, D.X(v), D.Y(c), small ? 2.6 : 4.6, C.ink, small ? 1.3 : 2); } }
    return {...D, x: D.X(i), y: D.Y(f(i))};
  };
  const SWEEP = [[0, L0], [.5, L0], [6.3, 4], [8.5, 4], [9, L0]];
  /* 그 온도에서 분자가 하는 일: 날기, 깨어난 만큼의 돌기와 떨기 */
  const doing = (g, m, L, gas, T) => {
    const {small, mem} = m, a = M.spin(T, gas) / 2, b = M.shake(T, gas) / 2, c = heat(T), rows = [['날기', 1, FLY], ['돌기', a, ROT], ['떨기', b, VIB]], H = L.h / 3, r = min(H * .2, L.w * .1); card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc');
    rows.forEach(([n, v, col], j) => { const y = L.y + H * (j + .5), cx = L.x + L.w * (small ? .52 : .53), x = j ? cx : cx + sin(mem.ph * 1.7) * L.w * .1; if (j) pen.line(g, [[L.x + 10, L.y + H * j], [L.x + L.w - 10, L.y + H * j]], '#f0e6e1', 1.4); mol(g, x, y, r * (j === 2 ? 1.05 : 1.25), j === 1 ? mem.sp : j === 2 ? 0 : .5, v > .04 ? c : '#c9ced4', {spring: j === 2, hot: j === 2 && v > .04, st: j === 2 ? .3 * sqrt(v) * sin(mem.ph * 9) : 0}); pen.text(g, n, L.x + (small ? 7 : 18), y, small ? 13 : 17, {al: 'left', halo: 0, w: 600, c: v > .04 ? col : GREY}); const h = H * .62, bx = L.x + L.w - (small ? 13 : 28), bw = small ? 7 : 13; pen.box(g, bx - bw / 2, y - h / 2, bw, h, 3, '#eeecef'); if (v > .01) pen.box(g, bx - bw / 2, y + h / 2 - h * v, bw, h * v, 3, col); });
  };
  const stairs = (g, m) => { const {small, mem} = m, R = room(m, 580), [L, Q] = split(R, m, small ? .36 : .34), i = still ? lg(1500) : key(m.t, SWEEP), T = 10 ** i; mem.sT = T; doing(g, m, L, 0, T); const D = plot(g, m, Q, 0, i, {band: 1, dots: 1}); mark(g, m, D.x, D.y, CAP); pill(g, m, TK(M.temp(round(M.index(T * 1.0001)))), clamp(D.x, D.x0 + (small ? 30 : 46), D.x1 - (small ? 26 : 46)), D.Y(small ? 4 : 2.6), TEMP, {px: 15}); };
  const view = m => split(room(m, 580), m, m.small ? .36 : .34);
  const grip = m => { const Q = view(m)[1], {small} = m, l = small ? 33 : 54, r = small ? 12 : 26, t = small ? 27 : 50, b = small ? 36 : 54; return {id: 'T', x: Q.x + l + (Q.w - l - r) * (lg(TT(m.s)) - L0) / (4 - L0), y: Q.y + Q.h - b - (Q.h - t - b) * CV(m.s) / 33, r: small ? 30 : 42, X: x => M.index(10 ** clamp(L0 + (4 - L0) * (x - Q.x - l) / (Q.w - l - r), L0, 4))}; };
  const play = (g, m) => { const {s} = m, [L, Q] = view(m), T = TT(s); m.mem.sT = T; doing(g, m, L, s.gas, T); const D = plot(g, m, Q, s.gas, lg(T), {band: 1}); pen.line(g, D.path(v => M.cv(10 ** v, s.gas), L0, 4), 'rgba(217,100,12,.5)', m.small ? 2 : 3); const K = grip(m); pen.line(g, [[D.x, D.y], [D.x, D.y0]], 'rgba(194,58,43,.5)', 1.6, [4, 4]); pen.knob(g, K.x, K.y, CAP, 'x', m.hot === 'T' || m.hold === 'T', m.small ? 11 : 14); };
  /* 문제 1: 두 계단의 한가운데 */
  const half = (g, m) => {
    const {s, small, ui} = m, [L, Q] = view(m), T = TT(s), go = !ui.wait; m.mem.sT = go ? T : 20; const D = plot(g, m, Q, 0, lg(T), {bare: 1}), y = D.Y(2 * M.R); pen.line(g, [[D.x0, y], [D.x1, y]], VIB, small ? 2 : 3, [6, 5]); pen.text(g, '목표 16.6', D.x1 - 2, y - (small ? 10 : 16), px(m), {al: 'right', c: VIB, w: 600}); card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc'); const k = small ? .5 : 1, tw = L.w - 36 * k, th = L.h - (small ? 64 : 130); vessel(g, L.x + 18 * k, L.y + 18 * k, tw, th, heat(T), k); const r = small ? 6.5 : 12; for (const p of swarm(m, 'half', tw, th, small ? 6 : 9, r * 1.6, sqrt(T / 300) * th * .3, m.mem.ph)) mol(g, L.x + 18 * k + p.x, L.y + 18 * k + p.y, r, rnd(p.i, 5) * TAU, heat(T));
    pen.text(g, '수소', L.x + L.w / 2, L.y + L.h - (small ? 32 : 76), small ? 13 : 17, {halo: 0, c: KIND, w: 600}); pen.text(g, TK(T), L.x + L.w / 2, L.y + L.h - (small ? 14 : 40), small ? 17 : 26, {halo: 0, c: TEMP, w: 600});
    if (go) { const u = still ? 1 : ease(m.t / .8), yy = mix(D.y0, D.y, u); pen.line(g, [[D.x, D.y0], [D.x, yy]], 'rgba(217,100,12,.5)', small ? 2 : 3); mark(g, m, D.x, yy, CAP, 1.15); } else pen.text(g, '?', D.x, D.Y(4), small ? 20 : 32, {c: CAPT, w: 700});
  };
  /* 문제 2: 표면에 붙은 원자 */
  const sheet = (g, m, done) => {
    const {small, mem} = m, R = room(m, 520), k = small ? .5 : 1, P = (x, z, y = 0) => [R.x + R.w * (.5 + (x - .5) * (.62 + .36 * z)), R.y + R.h * (.27 + .62 * z) - y], n = 9, q = done ? (still ? 1 : ease(m.t / 1.2)) : 0;
    pen.area(g, [P(0, 0), P(1, 0), P(1, 1), P(0, 1)], '#e3d6cb'); const B = []; for (let i = 0; i < n; i++) for (let j = 0; j < 6; j++) B.push([(i + .5 + (j % 2 ? .25 : -.25)) / n, (j + .5) / 6]); B.sort((a, b) => a[1] - b[1]).forEach(([x, z]) => { const p = P(x, z), r = R.w / 9 * (.62 + .36 * z) * .47; oval(g, p[0], p[1], r, r * .62, '#cdbcae'); oval(g, p[0] - r * .2, p[1] - r * .18, r * .5, r * .26, '#e4d8cc'); });
    const A = swarm(m, 'skate', 100, 60, small ? 6 : 8, 6, 15, mem.ph).map(p => ({x: p.x / 100, z: .04 + .92 * p.y / 60, i: p.i})).sort((a, b) => a.z - b.z);
    for (const a of A) { const r = (small ? 9 : 17) * (.8 + .35 * a.z), p = P(a.x, a.z), y = r * 1.75 + r * .45 * sin(mem.ph * 7 + a.i * 2); oval(g, p[0], p[1], r * .9, r * .34, 'rgba(70,45,35,.22)'); const L = Array.from({length: 8}, (_, j) => [p[0] + (j === 0 || j === 7 ? 0 : (j % 2 ? 1 : -1) * r * .34), p[1] - (y - r * .7) * j / 7]); pen.line(g, L, VIB, small ? 1.4 : 2.2); pen.ball(g, p[0], p[1] - y, r, '#d06a5c'); }
    const y = R.y + (small ? 14 : 30); if (!done) { pen.text(g, '위아래로는 용수철처럼 떨어요', R.x + R.w * .5, y, small ? 14 : 19, {halo: 0, w: 600, c: VIB}); return; }
    const L = [['미끄러지기 둘', 2, FLY], ['떠는 빠르기', 1, VIB], ['용수철', 1, VIB]], W = R.w * (small ? .96 : .8), x0 = R.x + (R.w - W) / 2; let x = x0; for (const [s, c, col] of L) { const w = W * c / 4 * q; pen.box(g, x + 1, y - (small ? 12 : 20), max(1, w - 2), small ? 24 : 40, 4, col); if (q > .9) pen.text(g, s, x + w / 2, y + 1, small ? 13 : 17, {halo: 0, c: '#fff', w: 600}); x += w; }
  };
  /* 문제 3: 축 둘레로 돌기 */
  const axis = (g, m, done) => {
    const {small, mem} = m, R = room(m, 520), [L, Q] = done ? split(R, m, .5) : [R, null], cx = L.x + L.w / 2, cy = L.y + L.h * .5, r = min(L.w * .105, L.h * .17), t = mem.ph, far = r * 1.5; card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc');
    pen.line(g, [[cx - r * 4, cy], [cx + r * 4, cy]], GREY, small ? 1.6 : 2.6, [7, 5]); pen.line(g, [[cx - far, cy], [cx + far, cy]], '#7c8a97', r * .5); for (const d of [-1, 1]) { const x = cx + d * far; pen.ball(g, x, cy, r, '#d06a5c'); for (let i = 0; i < 3; i++) { const a = t * 2.4 + i * TAU / 3; if (cos(a) > -.1) oval(g, x, cy + sin(a) * r * .72, r * .17, r * .1, 'rgba(110,30,25,.55)'); } }
    for (const d of [-1, 1]) { const x = cx + d * r * 3.3; g.beginPath(); g.ellipse(x, cy, r * .26, r * .8, 0, -1.2, 3.7); g.strokeStyle = ROT; g.lineWidth = small ? 2.4 : 4.4; g.stroke(); pen.arrow(g, x - r * .2, cy + r * .1 - r * .55, x - r * .12, cy - r * .95, ROT, small ? 2.4 : 4.4); } pen.text(g, '축 둘레로 돌기', cx, L.y + L.h - (small ? 14 : 32), small ? 14 : 19, {halo: 0, w: 600, c: ROT});
    if (!done) return; const u = still ? 1 : ease(m.t / 2.2); card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, '첫 칸의 높이 (÷ k)', Q.x + Q.w / 2, Q.y + (small ? 14 : 28), px(m), {halo: 0, w: 600, c: C.soft}); const yb = Q.y + Q.h - (small ? 24 : 50), H = yb - Q.y - (small ? 48 : 92), bw = Q.w * .24, a = Q.x + Q.w * .27, b = Q.x + Q.w * .72; pen.line(g, [[Q.x + 12, yb], [Q.x + Q.w - 12, yb]], '#8b97a2', 1.8); pen.box(g, a - bw / 2, yb - max(2, H * .005), bw, max(2, H * .005), 0, ROT); pen.text(g, '510 K', a, yb - (small ? 13 : 22), small ? 13 : 17, {halo: 0, w: 600, c: ROT}); pen.box(g, b - bw / 2, yb - H * u, bw, H * u, 3, GREY); if (u > .95) pen.text(g, small ? '10만 K 넘게' : '약 10만 K가 넘어요', b - (small ? 4 : 10), yb - H - (small ? 10 : 18), small ? 13 : 17, {halo: 0, w: 600}); pen.text(g, '아령처럼', a, yb + (small ? 12 : 24), px(m), {halo: 0}); pen.text(g, '축 둘레로', b, yb + (small ? 12 : 24), px(m), {halo: 0});
  };

  /* ══ 2. 고체 ══ */
  const MC = [['#8b94a3', '#5f6878', '#b9c0cb'], ['#c97a43', '#96512a', '#eeb488'], ['#a9cfe6', '#5f9cc4', '#eaf6fd']], MN = M.MAT.map(v => v.n), MT = ['#566072', '#a04f22', '#2b7fb0'], SU = i => M.temp(i);
  /* 덩어리: 한 변의 길이를 실제 비율로 그린 정육면체. 다이아몬드는 깎은 보석 */
  const lump = (g, x, yb, s, mat) => {
    const [a, b, c] = MC[mat];
    if (mat === 2) { const w = s * 1.15, h = s * 1.1, y = yb - h; pen.area(g, [[x - w * .62, y + h * .34], [x - w * .36, y], [x + w * .36, y], [x + w * .62, y + h * .34], [x, yb]], a); pen.area(g, [[x - w * .62, y + h * .34], [x - w * .22, y + h * .34], [x, yb]], b); pen.area(g, [[x - w * .22, y + h * .34], [x + w * .22, y + h * .34], [x, yb]], c); pen.area(g, [[x - w * .36, y], [x + w * .36, y], [x + w * .22, y + h * .34], [x - w * .22, y + h * .34]], '#f7fcff'); pen.area(g, [[x - w * .62, y + h * .34], [x - w * .36, y], [x - w * .22, y + h * .34]], c); return y; }
    const d = s * .34; pen.area(g, [[x - s / 2, yb - s], [x + s / 2, yb - s], [x + s / 2 + d, yb - s - d], [x - s / 2 + d, yb - s - d]], c); pen.area(g, [[x + s / 2, yb], [x + s / 2 + d, yb - d], [x + s / 2 + d, yb - s - d], [x + s / 2, yb - s]], b); pen.area(g, [[x - s / 2, yb], [x + s / 2, yb], [x + s / 2, yb - s], [x - s / 2, yb - s]], a); return yb - s - d;
  };
  const blocks = (g, m, done) => {
    const {small} = m, R = room(m, 540), k = small ? .52 : 1, W = R.w / 3, yb = R.y + R.h - (small ? 57 : 86), cm = min(W * .17, (R.h - 120 * k) / 4.6), u = done ? (still ? 1 : ease((m.t - .3) / 2.4)) : 0;
    pen.box(g, R.x, yb, R.w, 14 * k, 4, '#5c6672'); [0, 1, 2].forEach(i => {
      const x = R.x + W * (i + .34), s = M.side(i) * cm, dT = 100 / M.solid(300, i); for (const d of [-.16, .16]) flame(g, x + d * W, yb + 14 * k + 30 * k, .6 * k, m.t); lump(g, x, yb, s, i);
      const tx = R.x + W * (i + .82), hh = R.h - (small ? 94 : 176), ty = R.y + (small ? 26 : 58), r = 9 * k + 2; pen.box(g, tx - r * .62, ty, r * 1.24, hh, r * .6, '#fff'); frame(g, tx - r * .62, ty, r * 1.24, hh, r * .6, '#a9b6c2', 1.6); const q = (hh - r) * (.1 + .78 * dT * u / 18); pen.box(g, tx - r * .36, ty + hh - q, r * .72, q + r * .6, r * .3, TEMP); pen.dot(g, tx, ty + hh + r * .6, r * 1.15, '#a9b6c2'); pen.dot(g, tx, ty + hh + r * .6, r * .85, TEMP);
      pill(g, m, done ? `+${num(dT * u, dT * u < 9.95 ? 1 : 0)} K` : '?', tx, R.y + (small ? 12 : 30), TEMP, {px: 18, ps: 14}); pen.text(g, MN[i], x, R.y + R.h - (small ? 22 : 24), small ? 13.5 : 18, {halo: 0, w: 600, c: MT[i]}); if (!small) pen.text(g, `${num(M.MAT[i].M)} g`, x + W * .3, R.y + R.h - 24, 15, {halo: 0, c: C.soft}); else pen.text(g, `${num(M.MAT[i].M)} g`, x, R.y + R.h - 7, 13, {halo: 0, c: C.soft});
    });
    /* 들어가는 열 */
    if (!still) [0, 1, 2].forEach(i => { const x = R.x + W * (i + .34); for (let j = 0; j < 4; j++) { const z = (m.t * .5 + j / 4) % 1; if (!done || m.t < 3) faint(g, sin(z * PI) * .9, () => pen.dot(g, x + (j - 1.5) * 13 * k, yb + 10 * k - z * 30 * k, 3.4 * k, '#ffb26b')); } });
  };
  /* 비스듬히 본 3차원 */
  const iso = (cx, cy, s) => (x, y, z) => [cx + (x * .92 - z * .5) * s, cy + (x * .2 + z * .36 - y) * s];
  const coil = (g, a, b, c, w, amp) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = hypot(dx, dy) || 1, n = 10, P = [a]; for (let i = 1; i < n; i++) { const q = i / n, s = (i % 2 ? 1 : -1) * amp; P.push([a[0] + dx * q - dy / L * s, a[1] + dy * q + dx / L * s]); } P.push(b); pen.line(g, P, c, w); };
  const SH = [0, 1, 2].map(i => M.jitter([169, 900, 245][i], 4.2, NS, DT, .7)), SRUN = [0, 1].map(q => SH.map(L => { let a = 0; return L.map((p, j) => (a += p[q] ** 2) / (j + 1)); })), J0 = 350;   // 앞서 흔들리던 7초를 평균에 넣고 시작한다
  const cage = (g, m) => {
    const {small} = m, R = room(m, 540), [L, Q] = split(R, m, .5), t = still ? 0 : m.t, j = (J0 + floor(t / DT)) % (NS - 1), f = t / DT - floor(t / DT), p = SH.map(a => (still ? .4 : mix(a[j][0], a[j + 1][0], f))), v = SH.map(a => (still ? 1 : mix(a[j][1], a[j + 1][1], f))), s = min(L.w / 2.9, L.h / 2.7), P = iso(L.x + L.w / 2, L.y + L.h * .52, s), o = P(...p.map(q => q * .13)), rb = s * .17;
    card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc'); const nb = [[0, 0, -1], [-1, 0, 0], [0, -1, 0], [0, 1, 0], [1, 0, 0], [0, 0, 1]]; nb.forEach((n, i) => { const a = P(...n), c = [FLY, VIB, ROT][n[0] ? 0 : n[1] ? 1 : 2]; coil(g, a, o, c, small ? 1.8 : 3, s * .05); if (i < 3) pen.ball(g, a[0], a[1], rb * .8, '#c7cdd6'); }); pen.ball(g, o[0], o[1], rb * 1.25, '#d06a5c'); nb.slice(3).forEach(n => { const a = P(...n); pen.ball(g, a[0], a[1], rb * .95, '#aab2be'); });
    card(g, Q.x, Q.y, Q.w, Q.h); const yb = Q.y + Q.h - (small ? 36 : 74), H = yb - Q.y - (small ? 28 : 62), kT = H / 3, lw = small ? 27 : 48, w = (Q.w - lw - (small ? 8 : 18)) / 6, Y = q => yb - min(H, kT * q / 2);
    pen.text(g, '몫마다 가진 에너지', Q.x + (small ? 7 : 16), Q.y + (small ? 13 : 26), px(m), {al: 'left', halo: 0, w: 600, c: CAPT});
    for (let i = 0; i < 6; i++) { const ax = i % 3, c = [FLY, VIB, ROT][ax], e = (i < 3 ? v : p)[ax] ** 2, av = still ? 1 : SRUN[i < 3 ? 1 : 0][ax][j], x = Q.x + lw + w * i; pen.box(g, x + w * .14, yb - H, w * .72, H, 3, '#f4f2f4'); faint(g, .32, () => pen.box(g, x + w * .14, Y(e), w * .72, max(1, yb - Y(e)), 2, c)); pen.line(g, [[x + w * .1, Y(av)], [x + w * .9, Y(av)]], c, small ? 3 : 5); }
    pen.line(g, [[Q.x + 8, Y(1)], [Q.x + Q.w - 8, Y(1)]], TEMP, small ? 1.4 : 2.2, [5, 4]); pen.text(g, '½kT', Q.x + (small ? 3 : 10), Y(1) - (small ? 10 : 15), px(m) + (small ? 0 : 2), {al: 'left', c: TEMP, w: 600, halo: 4}); pen.line(g, [[Q.x + 8, yb], [Q.x + Q.w - 8, yb]], '#8b97a2', 1.8); pen.text(g, '빠르기 셋', Q.x + lw + w * 1.5, yb + (small ? 12 : 24), px(m), {halo: 0, w: 600}); pen.text(g, '용수철 셋', Q.x + lw + w * 4.5, yb + (small ? 12 : 24), px(m), {halo: 0, w: 600}); pen.text(g, '굵은 금은 지금까지의 평균', Q.x + Q.w / 2, yb + (small ? 27 : 50), small ? 13 : 14, {halo: 0, c: C.soft});
  };
  /* 칸을 오르내리는 원자. 오르내리는 빈도는 볼츠만 분포가 나오는 비율로 정한다 */
  const hop = (L, x, e, k = 1.1) => { const q = exp(-x); for (const a of L) { const up = (a.n + 1) * q, dn = a.n, z = (up + dn) * k * e; if (Math.random() < z) a.n += Math.random() * (up + dn) < up ? 1 : -1; a.y += (a.n - a.y) * min(1, e * 9); } };
  const crew = (n, x, seed) => Array.from({length: n}, (_, i) => { const a = floor(-Math.log(1 - rnd(i, seed) * .985) / x); return {n: a, y: a}; });
  const ladders = (g, m) => {
    const {small, mem} = m, R = room(m, 560), gap = small ? 5 : 14, W = (R.w - gap * 2) / 3, TOP = 128, kT = M.kT(300);
    [0, 1, 2].forEach(i => {
      const x = R.x + i * (W + gap), hw = M.hw(i), yb = R.y + R.h - (small ? 34 : 74), top = R.y + (small ? 24 : 54), Y = e => yb - (yb - top) * e / TOP; card(g, x, R.y, W, R.h); pen.text(g, MN[i], x + W / 2, R.y + (small ? 12 : 26), small ? 14 : 19, {halo: 0, w: 600, c: MT[i]});
      g.fillStyle = 'rgba(194,58,43,.09)'; g.fillRect(x + 6, Y(kT), W - 12, yb - Y(kT)); for (let n = 0; n * hw < TOP; n++) pen.line(g, [[x + W * .07, Y(n * hw)], [x + W * .93, Y(n * hw)]], n ? MT[i] : '#55606c', n ? (small ? 1.2 : 2) : small ? 2 : 3);
      pen.line(g, [[x + 6, Y(kT)], [x + W - 6, Y(kT)]], TEMP, small ? 1.4 : 2.2, [5, 4]); mem.crew[i].forEach((a, j) => { const X = x + W * (.15 + .7 * (j + .5) / 9), r = small ? 4.2 : 8.5; if (a.y * hw < TOP - 2) pen.ball(g, X, Y(a.y * hw) - r, r, MC[i][1]); });
      pen.text(g, `한 칸 ${num(hw, hw < 30 ? 1 : 0)} meV`, x + W / 2, yb + (small ? 11 : 24), small ? 13 : 16, {halo: 0, w: 600, c: MT[i]}); pen.text(g, small ? ['무겁고 무름', '중간', '가볍고 단단'][i] : ['무겁고 무르다', '중간', '가볍고 단단하다'][i], x + W / 2, yb + (small ? 26 : 50), small ? 13 : 15, {halo: 0, c: C.soft});
    });
    const Q = R.x + gap * 2 + W * 2.5, yy = R.y + R.h - (small ? 34 : 74) - (R.h - (small ? 58 : 128)) * kT / TOP; pen.text(g, small ? 'kT (300 K)' : 'kT (300 K), 25.9 meV', Q, yy - (small ? 9 : 15), px(m), {c: TEMP, w: 600});
  };
  /* 평균 에너지의 곡선과 기울기 */
  const UT = [[0, .02], [1, .02], [6.2, 2.4], [8.2, 2.4], [8.8, .02]];
  const meanE = (g, m) => {
    const {small, mem} = m, R = room(m, 560), [L, Q] = split(R, m, small ? .42 : .42), u = still ? 1.6 : key(m.t, UT); mem.u = u; card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc'); const cx = L.x + L.w * .5, yb = L.y + L.h - (small ? 12 : 30), top = L.y + (small ? 12 : 26), hi = 5.6, Y = e => yb - (yb - top) * e / hi, sg = L.w * .42 / sqrt(hi), V = Array.from({length: 61}, (_, i) => { const x = (i / 30 - 1) * sqrt(hi); return [cx + x * sg, Y(x * x)]; }); pen.area(g, V, '#fbf1ec'); pen.line(g, V, '#b98b72', small ? 2.2 : 3.6);
    for (let n = 0; n < 5; n++) { const e = n + .5, x = sqrt(e) * sg; pen.line(g, [[cx - x, Y(e)], [cx + x, Y(e)]], n ? '#b7c1cb' : VIB, n ? 1.6 : small ? 2.4 : 4); } mem.one.forEach((a, j) => { const e = a.y + .5, x = sqrt(max(.5, e)) * sg * .84, r = small ? 4 : 7.5; if (e < 5.2) pen.ball(g, cx + x * ((j + .5) / 8 * 2 - 1) + (still ? 0 : sin(mem.ph * 6 + j) * 1.2), Y(e) - r, r, '#d06a5c'); }); pen.text(g, '½ħω', cx, Y(.5) + (small ? 9 : 17), px(m), {halo: 0, c: VIB, w: 600});
    const D = axes(g, m, Q, {x: [0, 2.6], y: [0, 2.8], xt: [[0, '0'], [1, '1'], [2, '2']], yt: [[.5, '½'], [1, '1'], [2, '2']], yn: small ? '평균 에너지 ÷ ħω' : '진동자의 평균 에너지 ÷ ħω', yc: CAPT, xn: 'kT ÷ ħω', xc: TEMP, l: small ? 24 : 44}), F = M.mean;
    pen.line(g, [[D.X(0), D.Y(0)], [D.X(2.6), D.Y(2.6)]], GREY, small ? 1.4 : 2.2, [6, 5]); pen.line(g, D.path(F, 0, 2.6), 'rgba(217,100,12,.25)', small ? 2 : 3.4); pen.line(g, D.path(F, 0, u), CAP, small ? 2.8 : 4.6); const sl = M.osc(1 / u), d = .55, a = [max(0, u - d), F(u) - sl * min(d, u)], b = [min(2.6, u + d), F(u) + sl * min(d, 2.6 - u)]; pen.line(g, [[D.X(a[0]), D.Y(a[1])], [D.X(b[0]), D.Y(b[1])]], C.ink, small ? 1.8 : 2.8); mark(g, m, D.X(u), D.Y(F(u)), CAP);
    pen.text(g, '고전 kT', D.X(1.15), D.Y(.72), px(m), {al: 'left', halo: 4, c: C.soft}); pill(g, m, `기울기 ${num(sl, 2)}`, D.X(small ? .9 : .8), D.Y(2.45), C.ink, {px: 17});
  };
  /* 세 곡선이 한 줄로 */
  const fold = (g, m) => {
    const {small} = m, Q = room(m, 540), q = still ? 1 : key(m.t, [[0, 0], [1.6, 0], [4, 1], [7.8, 1], [8.6, 0]]), on = q > .5, aT = clamp(1 - q * 3, 0, 1), bT = clamp(q * 3 - 2, 0, 1), D = axes(g, m, Q, {x: [0, 1], y: [0, 29], yt: [[12.5, '12.5'], [24.9, '24.9']], yn: small ? '몰비열' : '몰비열 (J/(mol·K))', yc: CAPT, xn: on ? 'T ÷ 특성 온도' : '온도 T (K)', xc: on ? VIB : TEMP, l: small ? 34 : 56}), yy = D.y0 + (small ? 11 : 17);
    faint(g, aT, () => [0, 300, 600, 900, 1200].forEach(v => pen.text(g, num(v), D.X(v / 1300), yy, px(m), {halo: 0, c: C.soft}))); faint(g, bT, () => [0, .5, 1].forEach(v => pen.text(g, num(v, v % 1 ? 1 : 0), D.X(v / 1.3), yy, px(m), {halo: 0, c: C.soft}))); pen.line(g, [[D.x0, D.Y(24.94)], [D.x1, D.Y(24.94)]], GREY, 1.6, [6, 5]);
    const pos = (T, i) => mix(T / 1300, T / M.MAT[i].th / 1.3, q); g.save(); g.beginPath(); g.rect(D.x0, Q.y, D.x1 - D.x0 + 2, Q.h); g.clip(); [0, 1, 2].forEach(i => { const P = []; for (let j = 0; j <= 240; j++) { const T = 1300 * (j / 240) ** 1.7 * (i === 2 ? 1.4 : 1), x = pos(T, i); P.push([D.X(x), D.Y(T ? M.solid(T, i) : 0)]); if (x > 1.02) break; } pen.line(g, P, MC[i][1], (small ? 2.6 : 4.4) + (on ? (2 - i) * (small ? 1.4 : 2.4) : 0)); });
    for (const [T, c] of M.CU) { const x = pos(T, 1); if (x < 1) { pen.dot(g, D.X(x), D.Y(c), small ? 2.6 : 4.6, '#fff'); ring(g, D.X(x), D.Y(c), small ? 2.4 : 4.2, MT[1], small ? 1.3 : 2); } } g.restore();
    faint(g, aT, () => [[0, 560, 27.3], [1, 300, 20.2], [2, 620, 14.2]].forEach(([i, T, y]) => pen.text(g, MN[i], D.X(T / 1300) + (i ? 6 : 0), D.Y(y) + (i === 1 ? 4 : 0), small ? 13 : 17, {al: 'left', c: MT[i], w: 600}))); faint(g, bT, () => pill(g, m, '셋 모두 한 곡선', D.X(.62), D.Y(14), VIB, {px: 18})); pen.text(g, small ? '동그라미는 잰 구리' : '동그라미는 실제로 잰 구리의 값', D.x1, D.Y(small ? 3 : 2), small ? 13 : 14, {al: 'right', c: C.soft});
  };
  /* 따로 떠는 원자와 함께 물결치는 원자 */
  const waves = (g, m) => {
    const {small, mem} = m, R = room(m, 560), [L, Q] = split(R, m, small ? .47 : .5), hh = (L.h - (small ? 6 : 16)) / 2, t = still ? .6 : mem.ph;
    [0, 1].forEach(i => { const y = L.y + i * (hh + (small ? 6 : 16)); card(g, L.x, y, L.w, hh, 12, '#fffdfc'); const n = 9, x0 = L.x + L.w * .07, dx = L.w * .86 / (n - 1), cy = y + hh * (small ? .6 : .58), r = min(dx * .3, hh * .15), A = hh * .15; pen.text(g, i ? (small ? '이웃과 이어진 원자' : '실제: 이웃과 이어진 원자') : small ? '따로 떠는 원자' : '아인슈타인: 저마다 따로', L.x + (small ? 7 : 16), y + (small ? 13 : 26), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: i ? VIB : CAPT}); const P = Array.from({length: n}, (_, j) => [x0 + dx * j, cy + (i ? A * sin(TAU * j / (n - 1) - t * 1.5) : 0)]);
      if (i) for (let j = 1; j < n; j++) coil(g, P[j - 1], P[j], VIB, small ? 1.3 : 2.2, r * .28); else P.forEach(p => { pen.line(g, [[p[0] - dx * .3, cy + hh * .3], [p[0] + dx * .3, cy + hh * .3]], '#b6a79d', small ? 2 : 3.4); coil(g, [p[0], cy + hh * .3], p, '#a08c80', small ? 1.3 : 2.2, r * .3); }); P.forEach(p => pen.ball(g, p[0], p[1], r, i ? MC[1][0] : '#c9b3a6')); });
    const D = axes(g, m, Q, {x: [0, 42], y: [0, 4], xt: [[10, '10'], [20, '20'], [30, '30'], [40, '40']], yt: [[1, '1'], [2, '2'], [3, '3']], yn: small ? '구리의 몰비열' : '구리의 몰비열 (J/(mol·K))', yc: CAPT, xn: '온도 (K)', xc: TEMP, l: small ? 22 : 42}), T = still ? 20 : key(m.t, [[0, 41], [.8, 41], [6, 5], [8.4, 5], [9, 41]]), fC = M.copper;
    const L1 = D.path(v => M.solid(max(v, 1), 1), 0, 42), L2 = D.path(v => min(4, fC(v)), 0, 41.2); pen.line(g, L1, CAP, small ? 2.4 : 4); pen.line(g, L2, VIB, small ? 2.4 : 4); for (const [q, c] of M.CU) if (q <= 40) { pen.dot(g, D.X(q), D.Y(c), small ? 3 : 5.4, '#fff'); ring(g, D.X(q), D.Y(c), small ? 2.8 : 5, MT[1], small ? 1.4 : 2.2); }
    pen.line(g, [[D.X(T), D.y0], [D.X(T), D.y1]], 'rgba(194,58,43,.4)', 1.6, [4, 4]); pen.dot(g, D.X(T), D.Y(min(4, M.solid(T, 1))), small ? 3.4 : 6, CAP); pen.dot(g, D.X(T), D.Y(min(4, fC(T))), small ? 3.4 : 6, VIB); pen.text(g, '잰 값', D.X(small ? 15 : 21), D.Y(small ? 2.2 : 2.1), px(m), {c: VIB, w: 600}); pen.text(g, '모형', D.X(36.5), D.Y(.55), px(m), {c: CAPT, w: 600, halo: 4});
  };
  const lg10 = Math.log10, sview = m => split(room(m, 560), m, m.small ? .37 : .36), SL = s => (s ? 34 : 56), LM = lg10(1500);
  const sgrip = m => { const Q = sview(m)[1], {small} = m, l = SL(small), r = small ? 12 : 26, t = small ? 27 : 50, b = small ? 36 : 54; return {id: 'T', x: Q.x + l + (Q.w - l - r) * (lg10(SU(m.s.T)) - 1) / (LM - 1), y: Q.y + Q.h - b - (Q.h - t - b) * M.solid(SU(m.s.T), m.s.mat) / 28, r: small ? 30 : 42, X: x => M.index(10 ** clamp(1 + (LM - 1) * (x - Q.x - l) / (Q.w - l - r), 1, LM))}; };
  const grid = (g, m, L, mat, T) => { const {small, mem} = m; card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc'); const n = 4, W = min(L.w * .84, L.h * (small ? .66 : .72)), x0 = L.x + (L.w - W) / 2, y0 = L.y + (L.h - W) * (small ? .3 : .4), d = W / (n - 1), A = d * .125 * sqrt(max(0, M.quanta(M.ratio(T, mat))) + .06) * (mat === 2 ? 1.3 : 1) / (1 + .25 * (mat === 0)); const P = (i, j) => { const q = i * 4 + j, a = min(A, d * .34), w = [5, 8, 13][mat]; return [x0 + d * i * .92 + d * .12 + a * sin(mem.ph * w * .55 + q * 1.9), y0 + d * j * .92 + d * .12 + a * cos(mem.ph * w * .47 + q * 2.7)]; }; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = P(i, j); if (i < n - 1) coil(g, p, P(i + 1, j), '#b9ab9f', small ? 1.1 : 1.8, d * .05); if (j < n - 1) coil(g, p, P(i, j + 1), '#b9ab9f', small ? 1.1 : 1.8, d * .05); } for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const p = P(i, j); pen.ball(g, p[0], p[1], d * [.21, .18, .15][mat], MC[mat][0]); } pen.text(g, `${MN[mat]} ${TK(T)}`, L.x + L.w / 2, L.y + L.h - (small ? 14 : 32), small ? 14 : 20, {halo: 0, w: 600, c: MT[mat]}); };
  const splot = (g, m, Q) => axes(g, m, Q, {x: [1, LM], y: [0, 28], xt: [[1, '10'], [2, '100'], [lg10(300), '300'], [3, '1000']], yt: [[12.5, '12.5'], [24.9, '24.9']], yn: m.small ? '몰비열' : '몰비열 (J/(mol·K))', yc: CAPT, xn: '온도 (K)', xc: TEMP, l: SL(m.small)});
  const splay = (g, m) => { const {s, small} = m, [L, Q] = sview(m), T = SU(s.T); grid(g, m, L, s.mat, T); const D = splot(g, m, Q); pen.line(g, [[D.x0, D.Y(24.94)], [D.x1, D.Y(24.94)]], GREY, 1.6, [6, 5]); [0, 1, 2].forEach(i => { if (i !== s.mat) pen.line(g, D.path(v => M.solid(10 ** v, i), 1, LM), 'rgba(139,151,162,.35)', small ? 1.6 : 2.6); }); pen.line(g, D.path(v => M.solid(10 ** v, s.mat), 1, LM), MC[s.mat][1], small ? 2.8 : 4.4); const K = sgrip(m); pen.line(g, [[K.x, K.y], [K.x, D.y0]], 'rgba(194,58,43,.5)', 1.6, [4, 4]); pen.knob(g, K.x, K.y, CAP, 'x', m.hot === 'T' || m.hold === 'T', small ? 11 : 14); };
  /* 문제들 */
  const shalf = (g, m) => { const {s, small, ui} = m, [L, Q] = sview(m), T = SU(s.T), go = !ui.wait; grid(g, m, L, 1, T); const D = splot(g, m, Q), y = D.Y(12.47); pen.line(g, [[D.x0, y], [D.x1, y]], VIB, small ? 2 : 3, [6, 5]); pen.text(g, '목표 12.5', D.x1 - 2, y - (small ? 10 : 16), px(m), {al: 'right', c: VIB, w: 600}); if (go) { const yy = mix(D.y0, D.Y(M.solid(T, 1)), still ? 1 : ease(m.t / .8)); pen.line(g, [[D.X(lg10(T)), D.y0], [D.X(lg10(T)), yy]], 'rgba(217,100,12,.5)', small ? 2 : 3); mark(g, m, D.X(lg10(T)), yy, CAP, 1.15); } else pen.text(g, '?', D.X(lg10(T)), D.Y(3), small ? 20 : 32, {c: CAPT, w: 700}); };
  const weigh = (g, m, done) => {
    const {small} = m, R = room(m, 520), Q = R, n = small ? 6 : 7, u = done ? (still ? 1 : ease(m.t / 1.4)) : 1, yb = Q.y + Q.h - (small ? 18 : 48), top = Q.y + (small ? 24 : 58), step = (yb - top) / (n - 1), x0 = Q.x + Q.w * (small ? .2 : .22), W = Q.w * (small ? .5 : .46), t = still ? 9 : m.t; card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, small ? '칸마다 있을 비율' : '칸마다 있을 비율 (한 칸 오를 때마다 ½배)', x0, Q.y + (small ? 12 : 26), px(m), {al: 'left', halo: 0, w: 600, c: ROT});
    for (let i = 0; i < n; i++) { const y = yb - step * i, w = W * .5 ** i; pen.text(g, `${['½', '1½', '2½', '3½', '4½', '5½', '6½'][i]} ħω`, x0 - (small ? 6 : 14), y, px(m), {al: 'right', halo: 0, c: C.soft}); pen.line(g, [[x0, y], [x0 + W, y]], '#e4e2e8', 1.4); const g0 = done ? 1 : ease((t % 7) * 1.6 - i * .55); pen.box(g, x0, y - step * .3, max(1, w * g0), step * .6, 2, 'rgba(160,58,148,.75)'); if (i < 3 && g0 > .9) pen.text(g, `${num(50 * .5 ** i, i === 2 ? 1 : 0)}%`, x0 + w + (small ? 5 : 10), y, px(m), {al: 'left', halo: 3, c: ROT, w: 600}); }
    if (done) { const y = mix(yb, yb - step, u), X = Q.x + Q.w - (small ? 8 : 30); pen.arrow(g, X, y, x0 + W + (small ? 2 : 12), y, CAP, small ? 3 : 5.5); pen.text(g, '평균 1½ ħω', X, y - (small ? 11 : 20), small ? 14 : 20, {al: 'right', w: 600, c: CAPT}); }
  };
  const zero = (g, m, done) => {
    const {small, mem} = m, R = room(m, 520), [L, Q] = split(R, m, .58), T = done ? 0 : still ? 40 : key(m.t, [[0, 120], [.6, 120], [5.2, 4], [7, 4], [7.8, 120]]), cx = L.x + L.w / 2, yb = L.y + L.h * .8, H = L.h * .62, sg = L.w * .15; card(g, L.x, L.y, L.w, L.h, 12, '#fffdfc'); const V = Array.from({length: 61}, (_, i) => { const x = (i / 30 - 1) * 2.7; return [cx + x * sg, yb - H * x * x / 7.3]; }); pen.area(g, V, '#fbf1ec'); pen.line(g, V, '#b98b72', small ? 2.4 : 4); const r = small ? 9 : 18;
    if (!done) { const A = sg * 2 * sqrt(T / 120), x = still ? .5 : sin(mem.ph * 5) * A / sg; pen.ball(g, cx + x * sg, yb - H * x * x / 7.3 - r, r, '#d06a5c'); }
    else { const y = yb - H * 1 / 7.3, u = still ? 1 : ease(m.t / 1.2), br = still ? 1 : 1 + .04 * sin(m.t * 3); pen.line(g, [[cx - sg, y], [cx + sg, y]], VIB, small ? 2.4 : 4); for (let i = -40; i <= 40; i++) { const x = i / 40 * 2.6, a = exp(-x * x); g.fillStyle = `rgba(208,106,92,${.62 * a * u})`; g.fillRect(cx + x * sg * br - sg * .034, y - H * .62 * a - 1, sg * .07, H * .62 * a + 1); } pen.text(g, '½ħω', cx + sg * 1.9, y + (small ? 1 : 2), small ? 15 : 22, {c: VIB, w: 600}); pen.text(g, '있을 만한 자리의 구름', cx, L.y + L.h - (small ? 12 : 30), px(m), {halo: 0, c: C.soft}); }
    card(g, Q.x, Q.y, Q.w, Q.h); const tx = Q.x + Q.w * .36, ty = Q.y + (small ? 20 : 44), hh = Q.h - (small ? 58 : 120), rr = small ? 9 : 17; pen.box(g, tx - rr * .6, ty, rr * 1.2, hh, rr * .6, '#fff'); frame(g, tx - rr * .6, ty, rr * 1.2, hh, rr * .6, '#a9b6c2', 1.8); const q = (hh - rr) * (.02 + .9 * T / 130); pen.box(g, tx - rr * .34, ty + hh - q, rr * .68, q + rr * .5, rr * .3, COLD); pen.dot(g, tx, ty + hh + rr * .6, rr * 1.15, '#a9b6c2'); pen.dot(g, tx, ty + hh + rr * .6, rr * .86, COLD); pen.text(g, done ? '0 K' : TK(T), tx + rr * 1.6, ty + hh - q * .9, small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: COLD}); if (!done) pen.text(g, '0 K이면?', Q.x + Q.w / 2, Q.y + Q.h - (small ? 9 : 24), px(m), {halo: 0, c: C.soft});
  };
  const cubes = (g, m, done) => {
    const {small} = m, R = room(m, 520), u = done ? (still ? 1 : ease(m.t / 1.6)) : 0, s = min(R.w * .17, R.h * (small ? .235 : .27)), q = (x, y, z, e, c) => { const d = e * .36; pen.area(g, [[x, y - e], [x + e, y - e], [x + e + d, y - e - d], [x + d, y - e - d]], c[2]); pen.area(g, [[x + e, y], [x + e + d, y - d], [x + e + d, y - e - d], [x + e, y - e]], c[1]); pen.area(g, [[x, y], [x + e, y], [x + e, y - e], [x, y - e]], c[0]); void z; }, K = MC[1], yb = R.y + R.h * .8, xa = R.x + R.w * .11, xb = R.x + R.w * .67, d = s * .36, sp = 1 + .06 * (still ? 0 : sin(m.t * 2) * .5 + .5);
    for (const [k, j, i] of [[1, 0, 0], [1, 0, 1], [1, 1, 0], [1, 1, 1], [0, 0, 0], [0, 0, 1], [0, 1, 0], [0, 1, 1]]) q(xa + (i * s + k * d) * sp, yb - (j * s + k * d) * sp, 0, s, K); pen.text(g, '20 K에서', xa + s + d * .5, R.y + R.h * .8 + (small ? 15 : 32), small ? 14 : 20, {halo: 0, w: 600, c: TEMP}); pen.text(g, '10 K에서', xb + s * .6, R.y + R.h * .8 + (small ? 15 : 32), small ? 14 : 20, {halo: 0, w: 600, c: COLD}); pill(g, m, '0.46 J', xa + s + d * .5, yb - s * 2 - d * 2 - (small ? 14 : 34), CAPT, {px: 19, ps: 14});
    if (done) { faint(g, u, () => q(xb, yb, 0, s, K)); if (u > .9) pill(g, m, '0.056 J', xb + s * .6, yb - s - d - (small ? 16 : 34), CAPT, {px: 19, ps: 14}); } else pen.text(g, '?', xb + s * .6, yb - s * .7, small ? 34 : 64, {halo: 0, w: 700, c: CAPT}); pen.arrow(g, xa + s * 2.9, yb - s * .7, xb - s * .35, yb - s * .7, GREY, small ? 3.4 : 6);
  };

  const ten = v => num(v, v < .1 ? 3 : v < 1 ? 2 : v < 9.95 ? 1 : 0);
  const gas = {
    k: '기체', nick: '계단처럼 오르는 비열',
    s: {T: 15, gas: 0}, b: {T: 15, gas: 0}, act: 'T', cols: '1fr 1.15fr 1.25fr',
    n: {
      T: {i: 1, at: [0, 0], n: '온도 T', u: 'K', min: 3, max: 30, step: 1, x0: 3, c: TEMP, fmt: v => num(M.temp(v)), tag: (s, b) => (s.T === b.T ? '' : times(TT(s) / TT(b)))},
      gas: {i: 1, at: [0, 1], n: '기체 1몰', opts: ['수소', '질소'], c: KIND, tag: () => ''},
      rot: {at: [1, 0], n: '깨어난 돌기', u: '/ 2', d: 1, c: ROT, f: s => M.spin(TT(s), s.gas), lo: () => 0, hi: () => 2.3, e: s => `${tint(TEMP, TK(TT(s)))} ÷ ${tint(ROT, (s.gas ? '2.88' : '85') + ' K')} = ${ten(TT(s) / M.GAS[s.gas].rot)}`, tag: () => ''},
      vib: {at: [1, 1], n: '깨어난 떨기', u: '/ 2', d: 1, c: VIB, f: s => M.shake(TT(s), s.gas), lo: () => 0, hi: () => 2.3, e: s => `${tint(TEMP, TK(TT(s)))} ÷ ${tint(VIB, (s.gas ? '3390' : '6300') + ' K')} = ${ten(TT(s) / M.GAS[s.gas].vib)}`, tag: () => ''},
      C: {at: [2, .5], n: '몰비열', u: 'J/(mol·K)', d: 1, c: CAP, t: CAPT, f: CV, lo: () => 0, hi: () => 32, e: s => `(${tint(FLY, '3')} + ${tint(ROT, num(M.spin(TT(s), s.gas), 1))} + ${tint(VIB, num(M.shake(TT(s), s.gas), 1))}) × ½ × 8.31`},
    },
    l: [['T', 'rot', '돌기의 칸을 넘으면'], ['T', 'vib'], ['gas', 'rot'], ['gas', 'vib', '떨기의 칸을 넘으면'], ['rot', 'C', '몫마다 ½R'], ['vib', 'C']],
    enter(m) { const q = m.mem; q.ph = q.ph ?? 2; q.sp = q.sp || .6; q.sT = 20; },
    tick(m, e) { const q = m.mem; if (still) return; q.ph = (q.ph || 0) + e; q.sp = (q.sp || 0) + e * 3.6 * sqrt(M.spin(max(20, q.sT || 20), m.s.gas) / 2); },
    touch(m) { if (m.ui.half) m.ui.wait = 1; },
    knobs: m => (m.ui.play ? [grip(m)] : []),
    pull(m, id, x) { m.set({T: clamp(round(grip(m).X(x)), 3, 30)}, 'T'); },
    steps: [
      {
        k: '예상', h: '아주 차가운 수소는<br>1 K 데우는 데 열이 얼마나 들까요?', p: '부피를 묶어 둔 300 K 수소 1몰을 1 K 데우려면 20.5 J이 들어요. 50 K까지 식힌 수소 1몰이라면 얼마나 들까요?',
        s: {T: 15, gas: 0}, show: [], fix: 1, ui: {tanks: 1}, ask: ['똑같이 20.5 J', '더 적은 12.5 J', '더 많은 28.5 J'],
        a: {h: '찬 수소는<br>12.5 J이면 돼요', show: [], ui: {tanks: 2}, p: ['같은 수소이니 똑같을 것 같지요. 그런데 찬 수소의 분자는 날기만 하고 돌지 않아요.', '맞아요. 분자를 크게 보면 찬 쪽은 날기만 하고 돌지 않아요. 원자 하나짜리 헬륨과 똑같은 값이에요.', '반대예요. 찬 수소의 분자는 날기만 하고 돌지 않아서 열을 나눠 줄 곳이 적어요.']},
        go: '왜 돌지 않을까요?',
      },
      {
        k: '½kT씩', h: '좁은 골짜기든 넓은 골짜기든<br>공의 평균 높이는 같아요', p: '열로 흔들리는 공들이에요. 에너지가 ½kx²처럼 제곱으로 커지면, 골짜기가 좁든 넓든 평균은 ½kT예요. ½mv²과 도는 ½Iω²도 제곱이라 똑같이 ½kT씩이에요. 이것이 <b>에너지 등분배</b>예요.',
        s: {T: 15, gas: 0}, show: [], lit: ['T'], fix: 1, ui: {valley: 1},
      },
      {
        k: '일곱 몫', h: '세어 보면 일곱 몫인데<br>잰 값은 그보다 적어요', p: '수소 분자는 세 방향으로 날고, 두 방향으로 돌고, 용수철처럼 떨어요. 몫마다 ½R = 4.16 J이면 29.1 J이어야 해요. 그런데 300 K에서는 다섯, 50 K에서는 셋만큼만 재져요.',
        s: {T: 15, gas: 0}, show: ['C'], lit: ['C'], fix: 1, ui: {seven: 1},
      },
      {
        k: '돌기', h: '한 칸만큼 얻지 못하면<br>아예 돌지 못해요', p: '도는 에너지는 J(J + 1) × 85 K처럼 띄엄띄엄해요(k로 나누어 온도로 적었어요). 이 85 K가 돌기의 <b>특성 온도</b>예요. 수소는 똑같은 원자핵 둘이라 두 칸씩만 오르내려서 첫걸음이 510 K나 돼요.',
        s: {T: 15, gas: 0}, b: {T: 6, gas: 0}, show: ['rot', 'C'], lit: ['T', 'rot'], fix: 1, ui: {kick: 1},
      },
      {
        k: '떨기', h: '떨기의 한 칸은<br>상온의 21배나 높아요', p: '첫 칸이 약 6300 K라서 300 K에서는 10억 개에 하나쯤만 떨어요. 2000 K면 4%, 6000 K면 35%가 떨어요. 떨림은 크고 느리게 그렸어요.',
        s: {T: 15, gas: 0}, show: ['rot', 'vib', 'C'], lit: ['T', 'vib'], fix: 1, ui: {shaky: 1},
      },
      {
        k: '합치기', h: '칸을 넘을 만큼 뜨거워질 때마다<br>계단이 하나씩 올라요', p: '날기의 칸은 너무 촘촘해서 언제나 깨어 있어요. 돌기는 100 K 넘어서, 떨기는 1000 K 넘어서 깨어나요. 동그라미는 실제로 잰 값이에요. 1000 K 위에서 조금 더 큰 것은 크게 늘어난 결합이 물러져서예요.',
        s: {T: 15, gas: 0}, fix: 1, ui: {stairs: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${['수소', '질소'][s.gas]}는 ${TK(TT(s))}에서<br>${trim(M.awake(TT(s), s.gas), 1)}몫이 깨어 있어요`, p: '손잡이를 끌어 온도를 바꿔 보세요. 질소는 무거워서 칸이 낮아요. 아주 묽은 기체로 보고, 얼거나 쪼개지는 것은 넣지 않았어요. <b>⟨E⟩ = (f/2)kT</b>',
        s: {T: 18, gas: 0}, b: {T: 15, gas: 0}, ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '수소의 비열을 두 계단의<br>한가운데로 맞춰 보세요', p: '12.5와 20.8의 한가운데는 16.6이에요. 온도를 골라 0.5 안쪽으로 맞으면 돼요.',
            s: {T: 8, gas: 0}, b: {T: 8, gas: 0}, show: [], fix: ['gas'], ui: {half: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return 1; }, ok: m => abs(CV(m.s) - 2 * M.R) < .5,
            yes: '맞았어요. 150 K예요', yp: '이 온도에서 돌기가 절반쯤 깨어나요. 첫걸음 510 K보다 훨씬 낮은데도, 분자들 가운데 빠른 것들이 칸을 넘기 시작해요.',
            no: m => (CV(m.s) < 2 * M.R ? `${num(CV(m.s), 1)}이에요. 아직 도는 분자가 적어요.` : `${num(CV(m.s), 1)}이에요. 이미 너무 많이 돌아요.`),
          },
          {
            h: '표면에 붙은 원자 1몰을<br>1 K 데우는 데 드는 열은?', p: '원자가 표면을 따라서는 마음대로 미끄러지고, 위아래로는 용수철처럼 떨어요. 충분히 뜨거워서 모든 몫이 깨어 있어요. ½R = 4.16 J이에요.',
            s: {T: 15, gas: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {sheet: 1}, after: {sheet: 2}, then: m => { m.t = 0; }, ask: ['12.5 J', '16.6 J', '20.8 J'], ok: 1,
            yes: '맞았어요. 16.6 J이에요', yp: '미끄러지는 방향 둘에 둘, 위아래 떨기는 빠르기와 용수철을 합쳐 둘이에요. 모두 네 몫이니 4 × 4.16 = 16.6 J(2R)이에요.',
            why: ['위아래로 떨 때 용수철에도 에너지가 담겨요. 그 몫을 빠뜨렸어요.', '', '몫이 다섯이면 이 값이에요. 미끄러지는 방향은 몇 개인가요?'],
          },
          {
            h: '분자가 제 축 둘레로 도는 몫은<br>왜 세지 않을까요?', p: '날기 셋, 돌기 둘만 셌어요. 팽이처럼 축 둘레로 도는 것은 왜 빠졌을까요?',
            s: {T: 15, gas: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {axis: 1}, after: {axis: 2}, then: m => { m.t = 0; }, ask: ['마찰로 곧 멈춰서', '첫 칸이 너무 높아서', '날기에 이미 들어 있어서'], ok: 1,
            yes: '맞았어요. 칸이 너무 높아요', yp: '질량이 축에 몰려 있으면 돌리기 쉬운 대신 한 칸이 아주 커요. 축 둘레로는 10만 K가 넘어야 깨어나서, 그 전에 분자가 쪼개져요.',
            why: ['분자끼리는 마찰이 없어요. 부딪칠 때마다 에너지를 얻기도 해요.', '', '날기는 분자 전체가 옮겨 가는 것이라 제자리에서 도는 것과 따로예요.'],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.tanks) tanks(g, m, ui.tanks === 2); else if (ui.valley) valley(g, m); else if (ui.seven) seven(g, m); else if (ui.kick) kick(g, m); else if (ui.shaky) shaky(g, m); else if (ui.stairs) stairs(g, m); else if (ui.half) half(g, m); else if (ui.sheet) sheet(g, m, ui.sheet === 2); else if (ui.axis) axis(g, m, ui.axis === 2); else play(g, m); },
  };

  const X2 = s => M.ratio(SU(s.T), s.mat), NB = s => M.quanta(X2(s)), CS = s => M.solid(SU(s.T), s.mat);
  const solid = {
    k: '고체', nick: '고체의 비열',
    s: {mat: 1, T: 15}, b: {mat: 1, T: 15}, act: 'T', cols: '1.05fr 1fr 1fr 1.1fr',
    n: {
      mat: {i: 1, at: [0, 0], n: '고체 1몰', opts: ['납', '구리', '다이아'], c: KIND, tag: () => ''},
      T: {i: 1, at: [0, 1], n: '온도 T', u: 'K', min: 0, max: 22, step: 1, x0: 0, c: TEMP, fmt: v => num(M.temp(v), M.temp(v) % 1 > .01 && M.temp(v) < 20 ? 1 : 0), tag: (s, b) => (s.T === b.T ? '' : times(SU(s.T) / SU(b.T)))},
      hw: {at: [1, 0], n: '진동의 한 칸 ħω', u: 'meV', d: 1, c: VIB, f: s => M.hw(round(s.mat)), e: s => `k × ${tint(VIB, M.MAT[round(s.mat)].th + ' K')}`},
      kT: {at: [1, 1], n: '열의 크기 kT', u: 'meV', d: 1, c: TEMP, f: s => M.kT(SU(s.T)), e: s => `0.0862 × ${tint(TEMP, num(SU(s.T)) + ' K')}`},
      n: {at: [2, .5], n: '평균 몇 칸', u: '칸', d: 2, c: ROT, f: NB, lo: () => 0, e: s => `1 ÷ (e<sup>${num(X2(s), X2(s) < 10 ? 2 : 0)}</sup> − 1)`},
      C: {at: [3, .5], n: '몰비열', u: 'J/(mol·K)', d: 1, c: CAP, t: CAPT, f: CS, lo: () => 0, hi: () => 28, e: s => `24.9 × ${num(M.osc(X2(s)), 2)}`},
    },
    l: [['mat', 'hw', '단단하고 가벼우면 높다'], ['T', 'kT'], ['hw', 'n', '나누면 ħω/kT'], ['kT', 'n'], ['n', 'C', '온도를 올리며 느는 만큼']],
    enter(m) { const q = m.mem; q.ph = q.ph ?? 2; q.crew = [0, 1, 2].map(i => crew(9, M.ratio(300, i), 3 + i)); q.one = crew(8, still ? 1 / 1.6 : 9, 5); q.u = .02; },
    tick(m, e) { const q = m.mem; if (still) return; q.ph = (q.ph || 0) + e; if (m.ui.ladders && q.crew) q.crew.forEach((L, i) => hop(L, M.ratio(300, i), e, [.5, .9, 1.4][i])); if (m.ui.meanE && q.one) hop(q.one, 1 / max(.02, q.u), e, 2.2); },
    touch(m) { if (m.ui.half) m.ui.wait = 1; },
    knobs: m => (m.ui.play ? [sgrip(m)] : []),
    pull(m, id, x) { m.set({T: clamp(round(sgrip(m).X(x)), 0, 22)}, 'T'); },
    steps: [
      {
        k: '예상', h: '원자의 수가 같은 세 덩어리에<br>열 100 J씩, 어느 것이 더 뜨거워질까요?', p: '납, 구리, 다이아몬드를 1몰씩 놓았어요. 덩어리의 크기도 실제 비율대로예요. 모두 300 K에서 시작해요.',
        s: {mat: 1, T: 15}, act: 'mat', show: [], fix: 1, ui: {blocks: 1}, ask: ['무거운 납', '다이아몬드', '모두 똑같다'],
        a: {h: '다이아몬드만<br>유난히 뜨거워져요', show: ['C'], ui: {blocks: 2}, p: ['무거운 납이 더 뜨거워질 것 같지만 구리와 비슷한 4 K예요. 다이아몬드는 16 K나 올라요.', '맞아요. 납과 구리는 약 4 K인데 다이아몬드는 약 16 K나 올라요. 받은 열을 담아 둘 곳이 적다는 뜻이에요.', '납과 구리는 정말 거의 똑같아요. 그런데 다이아몬드는 16 K나 올라요.']},
        go: '왜 다이아몬드만?',
      },
      {
        k: '여섯 몫', h: '고체의 원자는<br>여섯 몫을 가져요', p: '원자는 이웃에 용수철로 매달려 흔들려요. 세 방향마다 빠르기와 용수철이 ½kT씩이라 여섯 몫, 1몰이면 3R = 24.9 J이에요. 상온의 고체가 거의 이 값이에요(<b>뒬롱–프티 법칙</b>).',
        s: {mat: 1, T: 15}, show: ['C'], lit: ['C'], fix: 1, ui: {cage: 1},
      },
      {
        k: '칸', h: '가볍고 단단할수록<br>한 칸이 높아요', p: '흔들리는 에너지도 ħω씩 띄엄띄엄해요. 300 K에서 납의 원자는 여러 칸을 오르내리는데, 다이아몬드의 원자는 첫 칸이 kT의 4배라 거의 바닥에 있어요. 진동수를 하나로 본 <b>아인슈타인 모형</b>이에요.',
        s: {mat: 2, T: 15}, b: {mat: 0, T: 15}, act: 'mat', show: ['hw', 'kT'], lit: ['mat', 'hw', 'kT'], fix: 1, ui: {ladders: 1},
      },
      {
        k: '기울기', h: '차가우면 데워도<br>에너지가 거의 늘지 않아요', p: '온도를 조금 올릴 때 평균 에너지가 느는 만큼, 곧 곡선의 기울기가 비열이에요. 차면 바닥 칸의 ½ħω에 붙어 기울기가 0이고, 뜨거우면 고전 값과 나란해져 기울기가 1이 돼요.',
        s: {mat: 1, T: 15}, show: ['hw', 'kT', 'n'], lit: ['hw', 'kT', 'n'], fix: 1, ui: {meanE: 1},
      },
      {
        k: '한 곡선', h: '특성 온도로 나누어 재면<br>세 물질이 한 곡선이에요', p: '여기서는 ħω ÷ k가 <b>특성 온도</b>예요. 납은 약 73 K, 구리는 240 K, 다이아몬드는 1320 K예요. 다이아몬드에게 300 K는 납의 17 K만큼 추운 셈이에요.',
        s: {mat: 2, T: 15}, act: 'T', fix: 1, ui: {fold: 1},
      },
      {
        k: '더 차게', h: '아주 찬 곳에서는 실제 비열이<br>더 천천히 줄어요', p: '이웃과 이어진 원자들은 길게 함께 물결칠 수 있어요. 긴 물결은 한 칸이 아주 낮아서 차가워도 깨어 있어요. 그래서 실제로는 T³으로 줄고, 진동수가 하나뿐인 모형은 너무 빨리 줄어요.',
        s: {mat: 1, T: 3}, b: {mat: 1, T: 10}, fix: 1, ui: {waves: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const q = M.osc(X2(s)); return `${MN[round(s.mat)]}는 ${TK(SU(s.T))}에서<br>${q > .97 ? '고전 값 그대로예요' : q < .01 ? '거의 잠들어 있어요' : `고전 값의 ${num(q * 100)}%예요`}`; }, p: '물질과 온도를 바꿔 보세요. 녹거나 다른 물질로 바뀌는 것은 넣지 않았어요. <b>⟨E⟩ = ½ħω + ħω/(e<sup>ħω/kT</sup> − 1)</b>',
        s: {mat: 2, T: 18}, b: {mat: 2, T: 15}, ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '구리의 비열을<br>고전 값의 절반으로 낮춰 보세요', p: '절반이면 12.5 J/(mol·K)이에요. 구리의 특성 온도는 240 K예요. 절반이 되는 때는 kT가 한 칸의 약 3분의 1일 때예요.',
            s: {mat: 1, T: 15}, b: {mat: 1, T: 15}, show: [], fix: ['mat'], ui: {half: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return 1; }, ok: m => abs(CS(m.s) - M.DP / 2) < 1,
            yes: '맞았어요. 80 K예요', yp: '240 ÷ 3 = 80 K예요. 실제로 잰 구리의 값도 80 K에서 12.9 J이라 잘 맞아요.',
            no: m => (CS(m.s) < M.DP / 2 ? `${num(CS(m.s), 1)} J이에요. 너무 차가워서 대부분 잠들었어요.` : `${num(CS(m.s), 1)} J이에요. 아직 많이 깨어 있어요.`),
          },
          {
            h: '한 칸 오를 때마다 절반으로 준다면<br>평균 에너지는 얼마일까요?', p: '진동자 하나의 에너지는 ½ħω, 1½ħω, 2½ħω로 올라가요. 온도가 T = ħω/(k ln 2)라서 칸마다 있을 비율이 절반씩 줄어요.',
            s: {mat: 1, T: 15}, show: [], lit: [], keep: 1, fix: 1, ui: {weigh: 1}, after: {weigh: 2}, then: m => { m.t = 0; }, ask: ['ħω', '1½ ħω', '2 ħω'], ok: 1,
            yes: '맞았어요. 1½ ħω예요', yp: 'e<sup>ħω/kT</sup> = 2이니 평균 칸 수는 1/(2 − 1) = 1칸이에요. 여기에 바닥의 ½ħω를 더하면 1½ ħω예요.',
            why: ['평균 칸 수는 1칸이 맞아요. 바닥 칸의 에너지를 빠뜨렸어요.', '', '바닥 칸은 ħω가 아니라 ½ħω예요.'],
          },
          {
            h: '절대 영도가 되면<br>고체의 원자는 완전히 멈출까요?', p: '비열은 0으로 가요. 그렇다면 원자에게 남은 에너지도 0일까요?',
            s: {mat: 1, T: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {zero: 1}, after: {zero: 2}, then: m => { m.t = 0; }, ask: ['완전히 멈춘다', '바닥 칸의 ½ħω가 남는다', '상온의 절반이 남는다'], ok: 1,
            yes: '맞았어요. ½ħω가 남아요', yp: '비열이 0인 것은 에너지가 더 줄지 않는다는 뜻이에요. 바닥 칸에서도 자리와 운동량이 함께 정해질 수 없어서 원자는 조금 퍼져 있어요.',
            why: ['비열이 0이라는 것은 에너지가 0이라는 뜻이 아니라 더 변하지 않는다는 뜻이에요.', '', '온도와 비례해 남는 에너지가 아니에요. 바닥 칸의 에너지를 떠올려 보세요.'],
          },
          {
            h: '구리를 20 K에서 10 K로 식히면<br>실제 비열은 몇 분의 1이 될까요?', p: '20 K에서 잰 구리의 몰비열은 0.46 J/(mol·K)이에요. 이렇게 찬 곳에서는 원자들이 함께 길게 물결쳐요.',
            s: {mat: 1, T: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {cubes: 1}, after: {cubes: 2}, then: m => { m.t = 0; }, ask: ['2분의 1', '4분의 1', '8분의 1'], ok: 2,
            yes: '맞았어요. 8분의 1이에요', yp: 'T³에 비례하니 (½)³ = ⅛이에요. 0.46 ÷ 8 = 0.058이고 실제로 잰 값은 0.056이에요. 남은 차이는 금속 속 전자의 몫까지 섞여 있어서예요.',
            why: ['온도에 그대로 비례한다고 본 값이에요. 깨어 있는 물결의 수도 함께 줄어요.', '물결이 평면에만 퍼질 때의 값이에요. 고체는 세 방향이에요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.blocks) blocks(g, m, ui.blocks === 2); else if (ui.cage) cage(g, m); else if (ui.ladders) ladders(g, m); else if (ui.meanE) meanE(g, m); else if (ui.fold) fold(g, m); else if (ui.waves) waves(g, m); else if (ui.half) shalf(g, m); else if (ui.weigh) weigh(g, m, ui.weigh === 2); else if (ui.zero) zero(g, m, ui.zero === 2); else if (ui.cubes) cubes(g, m, ui.cubes === 2); else splay(g, m); },
  };

  Flow.add('X32-04', {parts: [gas, solid]});
})();
