/* X33-04 광자 기체: ① 벽의 온도가 정하는 만큼 차는 빛과 그 압력(P = U/3V, U ∝ VT⁴) ② 열이 드나들지 않고 늘어나는 빛과 식은 우주(T ∝ 1/a).
   상자 속 물결 조각은 벽에서 나와 곧게 가다 벽에 닿으면 삼켜진다. 나오는 빠르기를 수에 맞춰 두어 평균이 T³V 에 맞는다. 색은 온도를 나타내는 표시. 계산은 X33-04-model.js */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X33_04;
  const {min, max, abs, round, floor, PI, sin, cos, sqrt, log10, atan2} = Math, TAU = PI * 2;
  const TEMP = C.red, VC = C.blue, UC = C.orange, UT = C.orangeT, PC = C.plum, GAS = '#5f7f9f', WALL = '#6d5a48', STEEL = '#8d98a3', GREY = '#8b97a2';
  const SHADE = 'rgba(110,84,40,.17)', BGA = '247,238,220', BGB = '253,251,246';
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
  const rn = (i, q) => { const z = sin(i * 12.9898 + q * 78.233 + 1.7) * 43758.5453; return z - floor(z); };
  const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; };
  /* 온도를 나타내는 색: 1000 K 어두운 붉은색 → 2000 K 주황 → 3000 K 노랑 */
  const warmth = T => (T < 2000 ? lerp([176, 44, 30], [228, 112, 18], (T - 1000) / 1000) : lerp([228, 112, 18], [240, 164, 30], (T - 2000) / 1000));
  /* 물결 조각 하나: 머리 (x, y), 나아가는 쪽 (u, w), 길이 L, 물결 수 n, 높이 A */
  const wavelet = (g, x, y, u, w, L, n, A) => {
    const N = max(8, round(n * 7)); g.moveTo(x - u * L, y - w * L);
    for (let i = 1; i <= N; i++) { const k = i / N, s = sin(k * n * TAU) * sin(k * PI) * A; g.lineTo(x - u * L * (1 - k) - w * s, y - w * L * (1 - k) + u * s); }
  };
  const shine = (g, L, l, A, c, w) => { g.beginPath(); for (const p of L) { const q = clamp(2.7 / p.e, .62, 1.7); wavelet(g, p.x, p.y, p.u, p.w, l * 2.5 * q, 2.5, A); } g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  /* 검은 벽 상자 속의 빛. need 는 이 온도와 부피에서 있을 수 */
  const cavity = (m, id, W, H, need, v) => {
    const now = m.mem.ph || 0; let P = m.mem[id];
    const fresh = i => { const a = rn(i, 3) * TAU; return {x: rn(i, 1) * W, y: rn(i, 2) * H, u: cos(a), w: sin(a), e: M.pick(rn(i, 4))}; };
    if (still) return Array.from({length: round(need)}, (_, i) => fresh(i));
    if (!P || P.H !== round(H)) P = m.mem[id] = {H: round(H), t: now, n: 0, q: 0, L: Array.from({length: round(need)}, (_, i) => fresh(i))};
    const dt = clamp(now - P.t, 0, .06), per = 2 * (W + H), n = P.L.length; P.t = now;
    P.q += need / (W * H) * v / PI * per * dt * clamp(1 + 2 * (need - n) / max(need, 4), 0, 3);
    while (P.q >= 1) { P.q--; const i = ++P.n + 500, z = rn(i, 5) * per, s = 2 * rn(i, 6) - 1, c = sqrt(1 - s * s), e = M.pick(rn(i, 4)); P.L.push(z < W ? {x: z, y: 0, u: s, w: c, e} : z < 2 * W ? {x: z - W, y: H, u: s, w: -c, e} : z < 2 * W + H ? {x: 0, y: z - 2 * W, u: c, w: s, e} : {x: W, y: z - 2 * W - H, u: -c, w: s, e}); }
    for (const p of P.L) { p.x += p.u * v * dt; p.y += p.w * v * dt; }
    P.L = P.L.filter(p => p.x > -1 && p.x < W + 1 && p.y > -1 && p.y < H + 1);
    return P.L;
  };
  /* 눕힌 실린더. B 는 가장 큰 부피까지의 안쪽 자리, k 는 지금 부피의 비율. 안쪽 자리를 돌려준다 */
  const cylinder = (g, m, B, k, hot, c) => {
    const q = m.small ? 6 : 12, w = B.w * k;
    g.save(); g.shadowColor = SHADE; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.box(g, B.x - q, B.y - q, B.w + q * 2, B.h + q * 2, q, '#e6dfd2'); g.restore();
    pen.box(g, B.x, B.y - 1, B.w + q * 2, B.h + 2, 0, '#f6f2e9'); pen.box(g, B.x, B.y, w, B.h, 0, '#fff7ea');
    const gl = (x0, y0, x1, y1) => { const s = g.createLinearGradient(x0, y0, x1, y1); s.addColorStop(0, c.replace('rgb', 'rgba').replace(')', `,${.5 * hot})`)); s.addColorStop(1, c.replace('rgb', 'rgba').replace(')', ',0)')); return s; }, d = m.small ? 12 : 24;
    [[B.x, B.y, w, d, B.x, B.y, B.x, B.y + d], [B.x, B.y + B.h - d, w, d, B.x, B.y + B.h, B.x, B.y + B.h - d], [B.x, B.y, d, B.h, B.x, B.y, B.x + d, B.y], [B.x + w - d, B.y, d, B.h, B.x + w, B.y, B.x + w - d, B.y]].forEach(([x, y, a, b, ...z]) => { g.fillStyle = gl(...z); g.fillRect(x, y, a, b); });
    pen.line(g, [[B.x + w, B.y], [B.x, B.y], [B.x, B.y + B.h], [B.x + w, B.y + B.h]], c, m.small ? 3 : 5);
    /* 피스톤과 막대 */
    const px0 = B.x + w, pw = m.small ? 8 : 16, rod = m.small ? 5 : 11; pen.box(g, px0 + pw, B.y + B.h / 2 - rod / 2, B.w - w + q * 1.6, rod, rod / 2, STEEL); pen.box(g, px0, B.y + 1, pw, B.h - 2, 3, '#77838f'); pen.box(g, px0 + pw * .62, B.y + 1, pw * .2, B.h - 2, 1, '#a9b3bc'); pen.line(g, [[px0 + 1, B.y + 2], [px0 + 1, B.y + B.h - 2]], c, m.small ? 2.4 : 4);
    return {x: B.x, y: B.y, w, h: B.h, px: px0 + pw / 2};
  };
  const lightIn = (g, m, id, I, T, need, v) => { const L = cavity(m, id, I.w, I.h, need, v ?? (m.small ? 90 : 170)), l = (m.small ? 13 : 20) * 1000 / T; g.save(); g.beginPath(); g.rect(I.x, I.y, I.w, I.h); g.clip(); g.translate(I.x, I.y); shine(g, L, l, m.small ? 2.4 : 4, warmth(T), m.small ? 1.5 : 2.2); g.restore(); return L.length; };
  /* 세로 막대. v 는 0~1 */
  const bar = (g, m, x, base, w, H, v, c, top, name, o = {}) => { const h = max(0, H * v); pen.box(g, x - w / 2, base - h, w, h, 3, c); if (top) pen.text(g, top, x, base - h - (m.small ? 10 : 18), m.small ? 14 : o.px || 21, {halo: 4, w: 700, c: o.t || c}); (name || []).forEach((n, i) => pen.text(g, n, x, base + (m.small ? 12 : 22) + i * (m.small ? 15 : 21), m.small ? 13 : 16, {halo: 0, w: 600, c: o.t || C.soft})); };

  /* ══ 1. 빛으로 찬 상자 ══ */
  const DOT = 12;                                                   // 1000 K, 1 L 에 그리는 물결 조각 수
  const need = (T, V) => DOT * (T / 1000) ** 3 * V;
  /* 1-1. 기체와 빛을 함께 늘려 본다 */
  const stretch = (g, m, done) => {
    const {small, mem} = m, R = room(m, 590);
    if (!done) { const q = small ? 8 : 16, B = {x: R.x + q, y: R.y + R.h * .2, w: R.w - q * 3, h: R.h * .6}, I = cylinder(g, m, B, .5, 1, warmth(1500)); lightIn(g, m, 'one', I, 1500, 34); pen.line(g, [[B.x + B.w, B.y + 4], [B.x + B.w, B.y + B.h - 4]], '#9aa4ad', 2, [6, 5]); const y = B.y + B.h * .28, go = still ? 1 : key(m.t, [[0, 0], [.6, 0], [2.4, 1], [4, 1], [4.6, 0]]); faint(g, go, () => pen.arrow(g, I.px + (small ? 12 : 24), y, mix(I.px + (small ? 30 : 60), B.x + B.w - 10, go), y, VC, small ? 3.5 : 6)); pill(g, m, '벽 1500 K', B.x + (small ? 4 : 10), B.y - (small ? 19 : 34), TEMP, {al: 'left'}); pill(g, m, '부피를 2배로', B.x + B.w, B.y - (small ? 19 : 34), VC, {al: 'right'}); return; }
    const gap = small ? 7 : 16, hh = (R.h - gap) / 2, k = still ? 1 : key(m.t, [[0, 0], [.7, 0], [3.2, 1], [7.4, 1], [8.6, 0]]), V = 1 + k;
    [0, 1].forEach(i => {
      const y = R.y + i * (hh + gap), rw = small ? 84 : 190; card(g, R.x, y, R.w, hh); pen.text(g, i ? '빛' : '보통 기체', R.x + (small ? 9 : 22), y + (small ? 14 : 27), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: i ? UT : '#41607f'});
      const q = small ? 14 : 30, B = {x: R.x + q, y: y + (small ? 32 : 62), w: R.w - rw - q * 2, h: hh - (small ? 46 : 92)}, I = cylinder(g, m, B, V / 2, i, i ? warmth(1500) : 'rgb(141,152,163)'); let n = 18;
      if (i) { lightIn(g, m, 'two', I, 1500, 18 * V); n = round(18 * V); } else { const r = small ? 3.4 : 6; swarm(m, 'gas', I.w, I.h, 18, r, small ? 46 : 84, mem.ph || 0).forEach(p => pen.ball(g, I.x + p.x, I.y + p.y, r, GAS)); }
      const bx = R.x + R.w - rw / 2, base = y + hh - (small ? 22 : 46), H = hh - (small ? 56 : 116), v = i ? 1 : 1 / V; pen.line(g, [[bx - (small ? 32 : 60), base], [bx + (small ? 32 : 60), base]], '#8b97a2', 1.6); pen.line(g, [[bx - (small ? 32 : 60), base - H], [bx + (small ? 32 : 60), base - H]], GREY, 1.4, [4, 4]); bar(g, m, bx, base, small ? 30 : 56, H, v, i ? PC : rgba(GAS, .8), v > .97 ? '그대로' : v < .53 ? '절반' : '', ['압력'], {t: i ? PC : '#41607f'});
      pen.text(g, `${n}${i ? '조각' : '개'}`, B.x + B.w, y + (small ? 14 : 27), px(m), {al: 'right', halo: 0, w: 600, c: i ? UT : '#41607f'});
    });
  };
  /* 1-2. 비어 있던 상자가 찬다 */
  const filling = (g, m) => {
    const {small, mem} = m, R = room(m, 590), [L, Q] = split(R, m, small ? .5 : .5), CY = 9.4, t = still ? 8 : mem.ph % CY, hot = still ? 1 : clamp((t - .5) / .5, 0, 1) * clamp((9 - t) / .5, 0, 1), N = 60, q = small ? 12 : 26;
    card(g, L.x, L.y, L.w, L.h); const B = {x: L.x + q, y: L.y + (small ? 34 : 74), w: L.w - q * 2 - (small ? 8 : 16), h: L.h - (small ? 62 : 138)}, c = warmth(1500), col = hot > .5 ? c : 'rgb(140,120,104)', I = cylinder(g, m, B, 1, hot, col), n = lightIn(g, m, 'fill', I, 1500, hot > .5 ? N : 0);
    pen.text(g, hot > .5 ? '벽 1500 K' : '차가운 벽', L.x + (small ? 9 : 22), L.y + (small ? 15 : 30), small ? 14 : 19, {al: 'left', halo: 0, w: 600, c: hot > .5 ? TEMP : C.soft}); pen.text(g, small ? '아주 느리게 본 모습' : '아주 느리게 본 모습이에요', L.x + L.w / 2, L.y + L.h - (small ? 12 : 27), px(m), {halo: 0, c: C.soft});
    const D = axes(g, m, Q, {x: [0, 9], y: [0, 76], xt: [], yt: [], yn: small ? '빛 조각의 수' : '상자 속 빛 조각의 수', yc: UT, xn: '시간', l: small ? 14 : 30, b: small ? 26 : 46});
    const h = mem.hist || (mem.hist = []); if (!still) { if (t < mem.ht) h.length = 0; mem.ht = t; if (!h.length || t - h[h.length - 1][0] > .08) h.push([t, n]); } pen.line(g, [[D.x0, D.Y(N)], [D.x1, D.Y(N)]], TEMP, 1.6, [6, 5]); pen.text(g, '나온 만큼 삼켜요', D.x1 - 4, D.Y(N) - (small ? 11 : 20), px(m), {al: 'right', halo: 4, w: 600, c: TEMP});
    const P = still ? Array.from({length: 60}, (_, i) => [i * .14, N * (1 - Math.exp(-max(0, i * .14 - .8) * 1.1))]) : h; if (P.length > 1) { pen.line(g, P.map(([a, b]) => [D.X(min(9, a)), D.Y(min(75, b))]), UC, small ? 2.4 : 3.6); const z = P[P.length - 1]; mark(g, m, D.X(min(9, z[0])), D.Y(min(75, z[1])), UC, .8); }
  };
  /* 1-3. 온도 2배 */
  const hotter = (g, m) => {
    const {small} = m, R = room(m, 590), [L, Q] = split(R, m, small ? .48 : .5), T = still ? 2000 : key(m.t, [[0, 1000], [.9, 1000], [4, 2000], [7.2, 2000], [8.4, 1000]]), q = small ? 12 : 26, k = T / 1000;
    card(g, L.x, L.y, L.w, L.h); const B = {x: L.x + q, y: L.y + (small ? 34 : 74), w: L.w - q * 2 - (small ? 8 : 16), h: L.h - (small ? 62 : 138)}, I = cylinder(g, m, B, 1, .5 + k / 4, warmth(T)); lightIn(g, m, 'hot', I, T, need(T, 1)); pen.text(g, `벽 ${num(round(T / 20) * 20)} K`, L.x + (small ? 9 : 22), L.y + (small ? 15 : 30), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: TEMP}); pen.text(g, small ? '한 조각 = 약 1.7조 개' : '물결 한 조각이 광자 약 1.7조 개예요', L.x + L.w / 2, L.y + L.h - (small ? 12 : 27), px(m), {halo: 0, c: C.soft});
    card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, '1000 K의 몇 배?', Q.x + Q.w / 2, Q.y + (small ? 15 : 30), px(m), {halo: 0, w: 600, c: C.soft}); const base = Q.y + Q.h - (small ? 42 : 78), H = base - Q.y - (small ? 52 : 96), cw = Q.w / 3.25, X = i => Q.x + Q.w / 2 + (i - 1) * cw; pen.line(g, [[Q.x + 10, base], [Q.x + Q.w - 10, base]], '#8b97a2', 1.6);
    [[k ** 3, rgba(C.blue, .7), ['광자 수'], C.blue], [k, rgba(C.red, .7), ['하나의', '에너지'], C.red], [k ** 4, UC, ['빛의', '에너지'], UT]].forEach(([v, c, n, tc], i) => { bar(g, m, X(i), base, cw * .6, H, v / 16, c, `${num(v, v < 9.5 && abs(v - round(v)) > .06 ? 1 : 0)}배`, n, {t: tc}); if (i) pen.text(g, i === 1 ? '×' : '=', X(i) - cw / 2, base + (small ? 12 : 22), small ? 14 : 20, {halo: 0, w: 600, c: C.soft}); });
  };
  /* 1-4. ⅓: 방향마다 벽을 미는 몫 */
  const third = (g, m) => {
    const {small, mem} = m, R = room(m, 590), [L, Q] = split(R, m, small ? .46 : .48), K = [.1, .3, .5, .7, .9], st = 1.3, t = still ? 8 : m.t % 9.6, j = min(4, floor(t / st)), c = K[j], s = sqrt(1 - c * c), all = t > st * 5 - .15, v = small ? 190 : 400;
    card(g, L.x, L.y, L.w, L.h); pen.text(g, small ? '같은 빛, 다른 방향' : '세기가 같은 빛, 방향만 달라요', L.x + L.w / 2, L.y + (small ? 15 : 30), px(m), {halo: 0, w: 600, c: C.soft});
    const q = small ? 14 : 34, B = {x: L.x + q, y: L.y + (small ? 32 : 66), w: L.w - q * 2 - (small ? 22 : 50), h: L.h - (small ? 66 : 128)}; pen.box(g, B.x, B.y, B.w, B.h, 0, '#fff7ea'); pen.line(g, [[B.x + B.w, B.y], [B.x, B.y], [B.x, B.y + B.h], [B.x + B.w, B.y + B.h]], STEEL, small ? 3 : 5); pen.line(g, [[B.x + B.w + 2, B.y - 3], [B.x + B.w + 2, B.y + B.h + 3]], PC, small ? 5 : 9);
    const d = still ? B.w * .8 / c : (t - j * st + .25) * v, X0 = d * c, Y0 = B.h * .3 + d * s, fold = (z, W) => { const a = z % (2 * W); return a > W ? [2 * W - a, -1] : [a, 1]; }, [x, a] = fold(X0, B.w), [y, b] = fold(Y0, B.h);
    const tr = []; for (let i = 0; i <= 60; i++) { const e = max(0, d - (small ? 110 : 230) * (1 - i / 60)); tr.push([B.x + fold(e * c, B.w)[0], B.y + fold(B.h * .3 + e * s, B.h)[0]]); } pen.line(g, tr, 'rgba(217,100,12,.28)', small ? 2 : 3); g.beginPath(); wavelet(g, B.x + x, B.y + y, a * c, b * s, small ? 26 : 50, 2.5, small ? 4 : 7); g.strokeStyle = UC; g.lineWidth = small ? 2.2 : 3.6; g.stroke();
    const last = ((X0 + B.w) % (2 * B.w)) / c / v, near = X0 > B.w ? clamp(1 - last * 1.8, 0, 1) : 0, hy = fold(B.h * .3 + (X0 - ((X0 + B.w) % (2 * B.w))) * s / c, B.h)[0]; if (still || near > 0) faint(g, still ? 1 : near, () => pen.arrow(g, B.x + B.w + (small ? 4 : 8), B.y + (still ? B.h / 2 : hy), B.x + B.w + (small ? 4 : 8) + (small ? 26 : 54) * max(.18, c), B.y + (still ? B.h / 2 : hy), PC, small ? 3 : 6));
    pen.text(g, c < .2 ? '벽을 스쳐요' : c > .8 ? '거의 똑바로 부딪쳐요' : '비스듬히 부딪쳐요', L.x + L.w / 2, L.y + L.h - (small ? 15 : 30), small ? 13 : 18, {halo: 0, w: 600, c: PC});
    const D = axes(g, m, Q, {x: [0, 1], y: [0, 1.06], xt: [[0, '0'], [.5, '½'], [1, '1']], yt: [[1, '1']], yn: small ? '미는 몫 cos²θ' : '벽을 미는 몫 cos²θ', yc: PC, xn: small ? 'cosθ' : '벽을 향하는 정도 cosθ', l: small ? 20 : 42}); pen.line(g, D.path(z => z * z, 0, 1), rgba(PC, .35), small ? 2 : 3); let S = 0;
    K.forEach((z, i) => { if (i > j) return; const h = i < j || still ? 1 : ease((t - j * st) / .5); S += z * z * h; pen.area(g, [[D.X(z - .092), D.y0], [D.X(z - .092), D.Y(z * z * h)], [D.X(z + .092), D.Y(z * z * h)], [D.X(z + .092), D.y0]], rgba(PC, all ? .22 : i === j ? .75 : .42)); });
    const f = still ? 1 : ease((t - st * 5) / .8); faint(g, f, () => { pen.line(g, [[D.x0, D.Y(1 / 3)], [D.x1, D.Y(1 / 3)]], UC, small ? 3 : 5); pill(g, m, '평균 ⅓', D.X(.3), D.Y(1 / 3) - (small ? 21 : 36), UT, {px: 22, ps: 16}); }); if (f < .5) faint(g, 1 - 2 * f, () => pen.text(g, `지금까지 평균 ${num(S / (j + 1), 2)}`, D.X(.04), D.Y(.86), small ? 13 : 17, {al: 'left', halo: 4, c: C.soft}));
  };
  /* 1-5. 같은 에너지로 미는 정도: 보통 기체와 빛 */
  const versus = (g, m) => {
    const {small, mem} = m, R = room(m, 590), gap = small ? 7 : 16, hh = (R.h - gap) / 2, t = still ? 8 : m.t % 9.4, gone = 1 - ease((t - 9) / .4);
    [0, 1].forEach(i => {
      const y = R.y + i * (hh + gap), bw = min(R.w * (small ? .3 : .3), hh * 1.25), q = small ? 9 : 22, top = small ? 27 : 50, c = i ? UC : GAS, tc = i ? UT : '#41607f'; card(g, R.x, y, R.w, hh); pen.text(g, i ? '빛' : '보통 기체', R.x + q, y + (small ? 14 : 27), small ? 14 : 20, {al: 'left', halo: 0, w: 600, c: tc});
      const B = {x: R.x + q, y: y + top, w: bw, h: hh - top - (small ? 10 : 22)}; pen.box(g, B.x, B.y, B.w, B.h, 4, i ? '#fff7ea' : '#f1f5f8'); frame(g, B.x, B.y, B.w, B.h, 4, STEEL, small ? 2 : 3.4);
      if (i) { const L = mirror(m, 'vs', B.w, B.h, 14, small ? 90 : 170, 1); g.save(); g.beginPath(); g.rect(B.x, B.y, B.w, B.h); g.clip(); g.translate(B.x, B.y); shine(g, L, small ? 8 : 14, small ? 2.4 : 4, UC, small ? 1.5 : 2.4); g.restore(); } else { const r = small ? 3.2 : 6; swarm(m, 'gas2', B.w, B.h, 14, r, small ? 40 : 76, mem.ph || 0).forEach(p => pen.ball(g, B.x + p.x, B.y + p.y, r, GAS)); }
      const x0 = B.x + bw + (small ? 12 : 34), W = R.x + R.w - x0 - (small ? 42 : 84), u = W / 2, rows = [['에너지', 1, '1', .5], [small ? '운동량 × 빠르기' : '운동량 × 빠르기 (세게 × 자주)', i ? 1 : 2, i ? '1' : '2', 2.2], ['압력 (그 ⅓)', i ? 1 / 3 : 2 / 3, i ? '⅓' : '⅔', 4.2]], rh = (hh - (small ? 8 : 26)) / 3;
      rows.forEach(([n, v, s, a], k) => { const Y = y + (small ? 4 : 13) + rh * (k + .5), h = min(rh * .34, 30), f = ease((t - a) / .9) * gone; pen.text(g, n, x0, Y - h * .5 - (small ? 5 : 9), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: k === 2 ? PC : C.soft}); const by = Y + (small ? 4 : 5); pen.box(g, x0, by, W, h, 3, '#f3eee4'); pen.box(g, x0, by, max(0, u * v * f), h, 3, k === 2 ? PC : k ? rgba(i ? UC : GAS, .6) : rgba(i ? UC : GAS, .9)); faint(g, f, () => pen.text(g, s, x0 + W + (small ? 20 : 38), by + h / 2, small ? 16 : 24, {halo: 0, w: 700, c: k === 2 ? PC : tc})); });
    });
  };
  /* 거울 상자 속의 빛: 되튕기기만 해서 수가 늘 같다. k 는 처음에 견준 길이 */
  const mirror = (m, id, W, H, n, v, k) => {
    const now = m.mem.ph || 0; let P = m.mem[id];
    if (!P || P.n !== n) P = m.mem[id] = {n, t: now, L: Array.from({length: n}, (_, i) => { const a = (floor(i * 4 / n) + .18 + .64 * rn(i, 13)) * PI / 2; return {X: rn(i, 11), Y: rn(i, 12), a: cos(a), b: sin(a), e: M.pick((i + .5) / n)}; })};
    const d = still ? 0 : clamp(now - P.t, 0, .06) * v; P.t = now;
    for (const p of P.L) { p.X += p.a * d / W; p.Y += p.b * d / H; if (p.X < 0) { p.X = -p.X; p.a = abs(p.a); } if (p.X > 1) { p.X = 2 - p.X; p.a = -abs(p.a); } if (p.Y < 0) { p.Y = -p.Y; p.b = abs(p.b); } if (p.Y > 1) { p.Y = 2 - p.Y; p.b = -abs(p.b); } p.x = p.X * W; p.y = p.Y * H; p.u = p.a; p.w = p.b; }
    return P.L;
  };
  /* 1-6. 태양 한가운데의 온도를 올린다. 세로는 자릿수 */
  const starry = (g, m, o = {}) => {
    const {small, mem} = m, R = room(m, 590), [L, Q] = split(R, m, small ? .42 : .42), T = o.T || (still ? M.tie : 10 ** key(m.t, [[0, 7.176], [1.2, 7.176], [5, 8.29], [7.6, 8.29], [8.8, 7.176]])), lt = M.lightP(T), gs = M.gasP(T), part = lt / (lt + gs), cx = L.x + L.w / 2, r = min(L.w * .34, L.h * .25), cy = L.y + (small ? 32 : 62) + r, hot = clamp((log10(T) - 7.176) / 1.1, 0, 1);
    card(g, L.x, L.y, L.w, L.h); pen.text(g, small ? '별의 한가운데' : '태양의 한가운데에서', cx, L.y + (small ? 14 : 28), px(m), {halo: 0, w: 600, c: C.soft}); const z = g.createRadialGradient(cx, cy, r * .05, cx, cy, r); z.addColorStop(0, '#fff8d8'); z.addColorStop(.28, lerp([255, 205, 92], [214, 226, 255], hot)); z.addColorStop(1, '#ef8a24'); pen.dot(g, cx, cy, r, z); ring(g, cx, cy, r * .26, '#8a4a10', small ? 1.4 : 2, [4, 3]);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + (mem.ph || 0) * .05, b = r * (1.05 + .03 * sin((mem.ph || 0) * 1.1 + i * 2)); pen.line(g, [[cx + cos(a) * b, cy + sin(a) * b], [cx + cos(a) * b * 1.07, cy + sin(a) * b * 1.07]], '#ef9d3e', small ? 1.6 : 3); }
    const y = cy + r * 1.16 + (small ? 13 : 26), bw = L.w - (small ? 20 : 52), bx = L.x + (L.w - bw) / 2, bh = small ? 16 : 28; pen.text(g, `${num(T / 1e4 < 9999.5 ? round(T / 1e6) * 100 : round(T / 1e8 * 10) / 10)}${T / 1e4 < 9999.5 ? '만' : '억'} K`, cx, y, small ? 15 : 23, {halo: 0, w: 700, c: TEMP}); const by = y + (small ? 30 : 50); pen.text(g, '압력의 몫', bx, by - (small ? 9 : 14), px(m), {al: 'left', halo: 0, c: C.soft}); pen.box(g, bx, by, bw, bh, 4, rgba(GAS, .55)); pen.box(g, bx, by, max(2, bw * part), bh, 4, UC); pen.text(g, `빛 ${num(part * 100, part < .0095 ? 2 : part < .095 ? 1 : 0)}%`, bx, by + bh + (small ? 12 : 22), small ? 14 : 19, {al: 'left', halo: 0, w: 700, c: UT}); pen.text(g, '기체', bx + bw, by + bh + (small ? 12 : 22), small ? 14 : 17, {al: 'right', halo: 0, w: 600, c: '#41607f'});
    const D = axes(g, m, Q, {x: [7, 8.6], y: [12, 19.4], xt: small ? [[7, '10^{7}'], [8, '10^{8}']] : [[7, '10^{7}'], [7.5, '3 × 10^{7}'], [8, '10^{8}'], [8.5, '3 × 10^{8}']], yt: [13, 15, 17, 19].map(v => [v, `10^{${v}}`]), yn: '압력 (Pa)', yc: PC, xn: small ? 'K' : '온도 (K)', xc: TEMP, l: small ? 34 : 62}), lx = log10(T), f = v => log10(M.lightP(10 ** v)), h = v => log10(M.gasP(10 ** v));
    pen.line(g, D.path(h, 7, 8.6, 2), rgba(GAS, .35), small ? 2 : 3); pen.line(g, D.path(f, 7, 8.6, 2), rgba(UC, .3), small ? 2 : 3); pen.line(g, D.path(h, 7.176, max(7.18, lx), 2), GAS, small ? 3 : 5); pen.line(g, D.path(f, 7.176, max(7.18, lx), 2), UC, small ? 3 : 5); mark(g, m, D.X(lx), D.Y(h(lx)), GAS, .85); mark(g, m, D.X(lx), D.Y(f(lx)), UC, .85);
    pen.text(g, '기체', D.X(7.1), D.Y(h(7.1)) - (small ? 12 : 22), small ? 14 : 18, {al: 'left', halo: 4, w: 600, c: '#41607f'}); pen.text(g, '빛', D.X(7.55), D.Y(f(7.55)) + (small ? 15 : 26), small ? 14 : 18, {al: 'left', halo: 4, w: 600, c: UT});
  };
  /* 1-7. 바꿔 보기: 피스톤을 끈다 */
  const VMAX = 4, pbox = m => { const {small} = m, R = room(m, 590), q = small ? 9 : 16, rw = small ? 92 : 210; return {R, rw, B: {x: R.x + q, y: R.y + (small ? 32 : 60), w: R.w - rw - q * 2 - (small ? 8 : 22), h: R.h - (small ? 60 : 124)}}; };
  const pgrip = m => { const {B} = pbox(m); return {id: 'V', x: B.x + B.w * m.s.V / VMAX + (m.small ? 4 : 8), y: B.y + B.h / 2, r: m.small ? 30 : 42, V: x => (x - B.x) / B.w * VMAX}; };
  const play1 = (g, m) => {
    const {s, small, ui} = m, {R, rw, B} = pbox(m), I = cylinder(g, m, B, s.V / VMAX, .5 + s.T / 4000, warmth(s.T)), n = need(s.T, s.V), hide = ui.wait; lightIn(g, m, 'play', I, s.T, n);
    pill(g, m, `벽 ${num(s.T)} K`, B.x, B.y - (small ? 19 : 34), TEMP, {al: 'left'}); pill(g, m, `${num(s.V, 1)} L`, B.x + B.w + (small ? 8 : 16), B.y - (small ? 19 : 34), VC, {al: 'right'}); pen.text(g, small ? '한 조각이 광자 약 1.7조 개' : '물결 한 조각이 광자 약 1.7조 개예요. 색은 온도를 나타내는 표시예요', B.x + B.w / 2, B.y + B.h + (small ? 18 : 38), px(m), {c: C.soft, halo: 4});
    const x = R.x + R.w - rw, mid = x + rw / 2, base = R.y + R.h - (small ? 40 : 74), H = base - R.y - (small ? 48 : 92), cw = rw / 2.3, U = M.energy(s.T, s.V) / M.energy(1000, 1), P = s.T ** 4 / 1e12, um = ui.match ? 16 : 64; card(g, x, R.y, rw, R.h); pen.text(g, small ? '처음의' : '1000 K, 1 L의', mid, R.y + (small ? 14 : 28), px(m), {halo: 0, c: C.soft}); pen.line(g, [[x + 8, base], [x + rw - 8, base]], '#8b97a2', 1.6);
    [[P, 16, PC, '압력', PC, 16], [U, um, UC, '에너지', UT, 8]].forEach(([v, top, c, n, tc, goal], i) => { const X = mid + (i - .5) * cw; if (ui.match) { const y = base - H * goal / top; pen.line(g, [[X - cw * .42, y], [X + cw * .42, y]], tc, 2, [5, 4]); if (hide) pen.text(g, `${goal}배`, X, y - (small ? 10 : 17), small ? 14 : 20, {halo: 4, w: 700, c: tc}); } if (!hide) bar(g, m, X, base, cw * .6, H, min(1.06, v / top), c, `${num(v, v < 9.95 ? 1 : 0)}배`, [], {t: tc}); else pen.text(g, '?', X, base - (small ? 14 : 24), small ? 18 : 28, {halo: 0, w: 600, c: '#b9b1a1'}); pen.text(g, n, X, base + (small ? 18 : 32), small ? 13 : 17, {halo: 0, w: 600, c: tc}); });
    if (!hide || ui.match) { const G = pgrip(m); pen.knob(g, G.x, G.y, VC, 'x', m.hot === 'V' || m.hold === 'V', small ? 11 : 14); }
  };
  /* 문제 2: 태양에서 온도 2배 */
  const twice = (g, m, done) => {
    const {small, mem} = m, R = room(m, 560), ph = mem.ph || 0, cw = R.w / 2; card(g, R.x, R.y, R.w, R.h); const q = still ? 1 : done ? ease((m.t - .3) / 1.6) : key(ph, [[0, 0], [1, 0], [3, 1], [5, 1], [6, 0]]), base = R.y + R.h - (small ? 30 : 60), H = R.h * .56, r = min(cw * .3, R.h * .27), cx = R.x + cw * .5, cy = R.y + R.h * .46;
    const z = g.createRadialGradient(cx, cy, r * .05, cx, cy, r); z.addColorStop(0, '#fffbe8'); z.addColorStop(.2 + .25 * q, '#ffd468'); z.addColorStop(1, '#ef8a24'); pen.dot(g, cx, cy, r, z); pen.text(g, `${num(round(mix(15, 30, q)) * 100)}만 K`, cx, cy + r + (small ? 20 : 40), small ? 16 : 26, {halo: 0, w: 700, c: TEMP}); pen.text(g, '밀도는 그대로', cx, R.y + (small ? 15 : 32), px(m), {halo: 0, c: C.soft});
    [['기체의 압력', 2, GAS, '#41607f'], ['빛의 압력', 16, UC, UT]].forEach(([n, v, c, tc], i) => { const X = R.x + cw * (1.25 + .5 * i); pen.text(g, n, X, base + (small ? 14 : 28), small ? 13 : 18, {halo: 0, w: 600, c: tc}); pen.line(g, [[X - cw * .2, base], [X + cw * .2, base]], '#8b97a2', 1.8); if (done) bar(g, m, X, base, cw * .24, H, mix(1, v, q) / 16, c, `${num(mix(1, v, q))}배`, [], {t: tc, px: 26}); else pen.text(g, '몇 배?', X, base - H * .3, small ? 15 : 24, {halo: 0, w: 600, c: '#a9a08e'}); }); if (!done) pen.text(g, '둘의 비율은?', R.x + cw * 1.5, R.y + (small ? 15 : 32), px(m), {halo: 0, c: C.soft});
  };
  /* 문제 3: 온도를 그대로 두고 늘릴 때 벽이 주는 에너지 */
  const supply = (g, m, done) => {
    const {small} = m, R = room(m, 580), k = still ? 1 : key(m.t, [[0, 0], [.6, 0], [3, 1], [7.4, 1], [8.4, 0]]), rw = done ? (small ? 104 : 230) : 0, q = small ? 10 : 20, B = {x: R.x + q, y: R.y + (small ? 32 : 66), w: R.w - rw - q * 2 - (small ? 8 : 20), h: R.h - (small ? 58 : 130)}, I = cylinder(g, m, B, .5 + .5 * k, 1, warmth(1500)); lightIn(g, m, 'sup', I, 1500, 30 * (1 + k));
    pill(g, m, '벽 1500 K', B.x, B.y - (small ? 19 : 34), TEMP, {al: 'left'}); pen.text(g, done ? `상자 속 빛 ${num(3 * (1 + k), 1)} μJ` : '처음 빛 3 μJ, 부피를 2배로', B.x + B.w / 2, B.y + B.h + (small ? 17 : 38), small ? 14 : 20, {halo: 4, w: 600, c: UT});
    if (!done) return; const x = R.x + R.w - rw, mid = x + rw / 2, base = R.y + R.h - (small ? 18 : 36), H = base - R.y - (small ? 50 : 100), bw = rw * (small ? .3 : .3), X = x + rw * .3, h = H / 4; card(g, x, R.y, rw, R.h); pen.text(g, '벽이 준 에너지', mid, R.y + (small ? 15 : 30), small ? 13 : 18, {halo: 0, w: 600, c: TEMP}); pen.line(g, [[x + 8, base], [x + rw - 8, base]], '#8b97a2', 1.6);
    const a = 3 * k, b = k; pen.box(g, X - bw / 2, base - h * a, bw, h * a, 3, UC); pen.box(g, X - bw / 2, base - h * (a + b) - 2, bw, h * b, 3, PC); if (k > .6) { const f = ease((k - .6) / .3); faint(g, f, () => { const tx = X + bw / 2 + (small ? 6 : 12), p = small ? 13 : 17; pen.text(g, '새 빛', tx, base - h * 1.5 - p * .6, p, {al: 'left', halo: 0, c: UT, w: 600}); pen.text(g, '3 μJ', tx, base - h * 1.5 + p * .7, p, {al: 'left', halo: 0, c: UT, w: 600}); pen.text(g, '민 일', tx, base - h * 3.5 - p * .6, p, {al: 'left', halo: 0, c: PC, w: 600}); pen.text(g, '1 μJ', tx, base - h * 3.5 + p * .7, p, {al: 'left', halo: 0, c: PC, w: 600}); }); }
  };

  const X4 = v => num(v, v < .995 ? 3 : v < 9.95 ? 2 : 1);
  const box1 = {
    k: '빛 상자', nick: '빛으로 찬 상자',
    s: {T: 1000, V: 1}, b: {T: 1000, V: 1}, act: 'T', cols: '1.1fr 1.1fr 1fr',
    n: {
      T: {i: 1, at: [0, 0], n: '벽의 온도 T', u: 'K', min: 1000, max: 2000, step: 50, x0: 1000, c: TEMP},
      V: {i: 1, at: [0, 1], n: '부피 V', u: 'L', d: 1, min: .5, max: 4, step: .5, x0: .5, c: VC},
      u: {at: [1, 0], n: '1 L에 든 빛 u', u: 'μJ', d: 2, c: '#b9770b', t: '#8f5a05', f: s => M.dens(s.T), lo: () => 0, e: s => `aT⁴, T = ${tint(TEMP, num(s.T) + ' K')}`},
      P: {at: [2, 0], n: '빛의 압력 P', u: 'mPa', d: 2, c: PC, f: s => M.press(s.T), lo: () => 0, e: s => `${tint('#8f5a05', num(M.dens(s.T), 2))} ÷ 3`},
      U: {at: [2, 1], n: '빛의 에너지 U', u: 'μJ', d: 1, c: UC, t: UT, f: s => M.energy(s.T, s.V), lo: () => 0, e: s => `${tint('#8f5a05', num(M.dens(s.T), 2))} × ${tint(VC, num(s.V, 1) + ' L')}`},
    },
    l: [['T', 'u', '네제곱'], ['u', 'P', '3분의 1'], ['u', 'U'], ['V', 'U', '부피만큼']],
    enter(m, st) { m.mem.ph = m.mem.ph ?? 0; if (st && st.ui && st.ui.fill) { m.mem.ph = 0; m.mem.fill = null; m.mem.hist = []; m.mem.ht = 0; } },
    tick(m, e) { if (!still) m.mem.ph = (m.mem.ph || 0) + e; },
    touch(m) { if (m.ui.match) m.ui.wait = 1; },
    knobs: m => (m.ui.play ? [pgrip(m)] : []),
    pull(m, id, x) { if (m.ui.match) m.ui.wait = 1; m.set({V: clamp(round(pgrip(m).V(x) * 2) / 2, .5, 4)}, 'V'); },
    steps: [
      {
        k: '예상', h: '빛으로 찬 상자를 2배로 늘리면<br>빛의 압력은 어떻게 될까요?', p: '속이 검은 상자의 벽을 1500 K으로 데워 두면 벽에서 나온 빛이 상자를 채워요. 온도는 그대로 두고 피스톤만 천천히 빼요.',
        s: {T: 1500, V: 1}, b: {T: 1500, V: 1}, act: 'V', show: [], fix: 1, ui: {stretch: 1}, ask: ['절반이 된다', '그대로다', '2배가 된다'],
        a: {h: '빛은 새로 생겨서<br>압력이 그대로예요', show: [], ui: {stretch: 2}, p: ['알갱이 수가 정해진 보통 기체라면 절반이에요. 빛은 넓어진 만큼 벽에서 더 나와 빽빽하기가 그대로예요.', '맞아요. 보통 기체는 수가 정해져 있어 절반으로 줄지만, 빛은 넓어진 만큼 벽에서 더 나와 빽빽하기가 그대로예요.', '빛의 양은 2배가 되지만 부피도 2배라 빽빽하기가 그대로예요. 그래서 압력도 그대로예요.']},
        go: '왜 그만큼만 찰까요?',
      },
      {
        k: '차는 빛', h: '벽은 빛을 내놓고 또 삼켜요.<br>둘이 같아지면 수가 멈춰요', p: '벽이 내놓는 양은 온도가 정하고, 삼키는 양은 상자에 든 빛이 많을수록 늘어요. 이렇게 찬 빛을 <b>광자 기체</b>라고 해요. 광자의 수는 정해져 있지 않아서 화학 퍼텐셜이 0이에요.',
        s: {T: 1500, V: 1}, b: {T: 1500, V: 1}, show: ['T', 'V'], lit: ['T'], fix: 1, ui: {fill: 1},
      },
      {
        k: '네제곱', h: '온도가 2배면 광자는 8배,<br>빛의 에너지는 16배예요', p: '뜨거우면 광자가 많아질 뿐 아니라 하나하나의 파장이 짧아져 에너지도 커요. 둘을 곱해 1 L에 든 에너지가 T⁴에 비례해요. 이 온도의 빛은 거의 적외선이라 그림의 색은 표시예요.',
        s: {T: 2000, V: 1}, b: {T: 1000, V: 1}, show: ['T', 'V', 'u'], lit: ['T', 'u'], fix: 1, ui: {hot: 1},
      },
      {
        k: '3분의 1', h: '빛은 모든 방향으로 가니까<br>벽을 미는 몫은 평균 ⅓이에요', p: '비스듬한 빛은 벽을 cosθ만큼 약하게, 또 cosθ만큼 드물게 밀어요. 방향이 고르면 cosθ도 0에서 1까지 고르게 나오니 cos²θ의 평균은 ⅓이에요.',
        s: {T: 2000, V: 1}, b: {T: 2000, V: 1}, show: ['T', 'V', 'u', 'P'], lit: ['u', 'P'], fix: 1, ui: {third: 1},
      },
      {
        k: '견주기', h: '에너지가 같으면 빛은<br>보통 기체의 절반만큼 밀어요', p: '느린 기체 알갱이는 운동량 × 빠르기가 mv² 이라 에너지 ½mv²의 2배예요. 광자는 운동량이 E/c라서 꼭 E예요. 그래서 기체는 P = ⅔U/V, 빛은 <b>P = ⅓U/V</b>예요.',
        s: {T: 2000, V: 1}, b: {T: 2000, V: 1}, show: ['T', 'V', 'u', 'P', 'U'], lit: ['u', 'P', 'U'], fix: 1, ui: {versus: 1},
      },
      {
        k: '별 속', h: '태양에서는 빛의 압력이 작지만<br>더 뜨거우면 기체를 따라잡아요', p: '태양 한가운데의 1500만 K에서 빛의 압력은 기체의 약 2000분의 1이에요. 밀도를 그대로 두고 온도만 올리면 기체는 T, 빛은 T⁴으로 커져서 약 1억 9000만 K에서 같아져요.',
        s: {T: 2000, V: 1}, b: {T: 2000, V: 1}, show: [], fix: 1, ui: {star: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `압력은 처음의 ${num(s.T ** 4 / 1e12, s.T ** 4 / 1e12 < 9.95 ? 1 : 0)}배,<br>에너지는 ${num(s.T ** 4 / 1e12 * s.V, s.T ** 4 / 1e12 * s.V < 9.95 ? 1 : 0)}배예요`, p: '피스톤을 끌고 온도도 바꿔 보세요. 부피를 바꾸면 압력은 꼼짝하지 않고 에너지만 달라져요. <b>U = aVT⁴, P = U/3V</b>이고 a = 4σ/c예요.',
        s: {T: 1000, V: 1}, b: {T: 1000, V: 1}, act: 'V', ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '압력은 처음의 16배, 에너지는<br>8배가 되게 맞춰 보세요', p: '처음은 1000 K, 1 L예요. 온도와 부피를 모두 바꿔야 해요.',
            s: {T: 1000, V: 1}, b: {T: 1000, V: 1}, act: 'T', show: ['T', 'V'], ui: {play: 1, match: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return .9; }, ok: m => abs(m.s.T - 2000) < 1 && abs(m.s.V - .5) < .01,
            yes: '맞았어요. 2000 K, 0.5 L예요', yp: '압력은 온도만 정해요. 2⁴ = 16이니 온도가 2배예요. 에너지는 압력 × 부피에 비례하니 8 ÷ 16 = ½, 부피는 절반이에요.',
            no: m => { const P = (m.s.T / 1000) ** 4, U = P * m.s.V; return `압력은 ${num(P, P < 9.95 ? 1 : 0)}배, 에너지는 ${num(U, U < 9.95 ? 1 : 0)}배예요. ${abs(m.s.T - 2000) > 1 ? '압력은 온도만 보고 맞춰 보세요.' : '온도는 맞았어요. 부피를 바꿔 보세요.'}`; },
          },
          {
            h: '별 속의 온도가 2배가 되면<br>빛의 압력 ÷ 기체의 압력은?', p: '밀도는 그대로이고, 기체는 이상 기체로 봐요.',
            s: {T: 1000, V: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {twice: 1}, after: {twice: 2}, then: m => { m.t = 0; }, ask: ['2배', '8배', '16배'], ok: 1,
            yes: '맞았어요. 8배예요', yp: '빛의 압력은 T⁴이라 16배, 기체의 압력은 밀도가 같으면 T에 비례해 2배예요. 16 ÷ 2 = 8이에요.',
            why: ['기체의 압력이 커진 배수예요. 빛의 압력은 더 가파르게 커져요.', '', '빛의 압력만 센 값이에요. 그동안 기체의 압력도 커져요.'],
          },
          {
            h: '빛이 3 μJ 든 상자를 그 온도로<br>2배 늘릴 때 벽은 얼마를 줄까요?', p: '벽의 온도를 그대로 두고 피스톤을 아주 천천히 빼요. 벽이 빛에 준 에너지를 모두 셈해요.',
            s: {T: 1500, V: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {supply: 1}, after: {supply: 2}, then: m => { m.t = 0; }, ask: ['1 μJ', '3 μJ', '4 μJ'], ok: 2,
            yes: '맞았어요. 4 μJ이에요', yp: '빛이 3 μJ 더 생기고, 피스톤을 민 일이 PΔV = (U/3V) × V = 1 μJ이에요. 이상 기체라면 온도가 같을 때 민 일만큼만 주면 돼요. 4U/3을 T로 나눈 것이 빛의 엔트로피예요.',
            why: ['피스톤을 민 일만 센 값이에요. 이상 기체라면 맞지만 빛은 넓어진 곳도 채워야 해요.', '새로 생긴 빛만 센 값이에요. 빛은 피스톤을 밀며 일도 해요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.stretch) stretch(g, m, ui.stretch === 2); else if (ui.fill) filling(g, m); else if (ui.hot) hotter(g, m); else if (ui.third) third(g, m); else if (ui.versus) versus(g, m); else if (ui.star) starry(g, m); else if (ui.twice) twice(g, m, ui.twice === 2); else if (ui.supply) supply(g, m, ui.supply === 2); else play1(g, m); },
  };
  Flow.add('X33-04', box1);
})();
