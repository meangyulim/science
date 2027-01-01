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
    const N = max(10, round(n * 10)); g.moveTo(x - u * L, y - w * L);
    for (let i = 1; i <= N; i++) { const k = i / N, s = sin(k * n * TAU) * sin(k * PI) * A; g.lineTo(x - u * L * (1 - k) - w * s, y - w * L * (1 - k) + u * s); }
  };
  const shine = (g, L, l, A, c, w) => { g.beginPath(); for (const p of L) { const q = clamp(2.7 / p.e, .62, 1.7); wavelet(g, p.x, p.y, p.u, p.w, l * 2.5 * q, 2.5, A); } g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  /* 검은 벽 상자 속의 빛. need 는 이 온도와 부피에서 있을 수 */
  const cavity = (m, id, W, H, need, v, raw) => {
    const now = m.mem.ph || 0; let P = m.mem[id];
    const fresh = i => { const a = rn(i, 3) * TAU; return {x: rn(i, 1) * W, y: rn(i, 2) * H, u: cos(a), w: sin(a), e: M.pick(rn(i, 4))}; };
    if (still) return Array.from({length: round(need)}, (_, i) => fresh(i));
    if (!P || P.H !== round(H)) P = m.mem[id] = {H: round(H), t: now, n: 0, q: 0, L: Array.from({length: round(need)}, (_, i) => fresh(i))};
    const dt = clamp(now - P.t, 0, .06), per = 2 * (W + H), n = P.L.length; P.t = now;
    P.q += need / (W * H) * v / PI * per * dt * (raw ? 1 : clamp(1 + 2 * (need - n) / max(need, 4), 0, 3));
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
  const lightIn = (g, m, id, I, T, need, v, raw) => { const L = cavity(m, id, I.w, I.h, need, v ?? (m.small ? 90 : 170), raw), l = (m.small ? 13 : 20) * 1000 / T; g.save(); g.beginPath(); g.rect(I.x, I.y, I.w, I.h); g.clip(); g.translate(I.x, I.y); shine(g, L, l, m.small ? 2.4 : 4, warmth(T), m.small ? 1.5 : 2.2); g.restore(); return L.length; };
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
    card(g, L.x, L.y, L.w, L.h); const B = {x: L.x + q, y: L.y + (small ? 34 : 74), w: L.w - q * 2 - (small ? 8 : 16), h: L.h - (small ? 62 : 138)}, c = warmth(1500), col = hot > .5 ? c : 'rgb(140,120,104)', I = cylinder(g, m, B, 1, hot, col), n = lightIn(g, m, 'fill', I, 1500, hot > .5 ? N : 0, small ? 110 : 230, 1);
    pen.text(g, hot > .5 ? '벽 1500 K' : '차가운 벽', L.x + (small ? 9 : 22), L.y + (small ? 15 : 30), small ? 14 : 19, {al: 'left', halo: 0, w: 600, c: hot > .5 ? TEMP : C.soft}); pen.text(g, small ? '아주 느리게 본 모습' : '아주 느리게 본 모습이에요', L.x + L.w / 2, L.y + L.h - (small ? 12 : 27), px(m), {halo: 0, c: C.soft});
    const D = axes(g, m, Q, {x: [0, 9], y: [0, 80], xt: [], yt: [], yn: small ? '빛 조각의 수' : '상자 속 빛 조각의 수', yc: UT, xn: '시간', l: small ? 14 : 30, b: small ? 26 : 46});
    const h = mem.hist || (mem.hist = []); if (!still) { if (t < mem.ht) h.length = 0; mem.ht = t; if (!h.length || t - h[h.length - 1][0] > .08) h.push([t, n]); } pen.line(g, [[D.x0, D.Y(N)], [D.x1, D.Y(N)]], TEMP, 1.6, [6, 5]); pen.text(g, '나온 만큼 삼켜요', D.x1 - 4, D.Y(74), px(m), {al: 'right', halo: 4, w: 600, c: TEMP});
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
      rows.forEach(([n, v, s, a], k) => { const Y = y + (small ? 4 : 13) + rh * (k + .5), h = min(rh * .3, 26), f = ease((t - a) / .9) * gone; pen.text(g, n, x0, Y - h * .5 - (small ? 4 : 5), small ? 13 : 16, {al: 'left', halo: 0, w: 600, c: k === 2 ? PC : C.soft}); const by = Y + (small ? 4 : 7); pen.box(g, x0, by, W, h, 3, '#f3eee4'); pen.box(g, x0, by, max(0, u * v * f), h, 3, k === 2 ? PC : k ? rgba(i ? UC : GAS, .6) : rgba(i ? UC : GAS, .9)); faint(g, f, () => pen.text(g, s, x0 + W + (small ? 20 : 38), by + h / 2, small ? 16 : 24, {halo: 0, w: 700, c: k === 2 ? PC : tc})); });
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
    const {small, mem} = m, R = room(m, 590), [L, Q] = split(R, m, small ? .42 : .42), T = o.T || (still ? M.tie : 10 ** key(m.t, [[0, 7.176], [1.2, 7.176], [5, 8.282], [7.6, 8.282], [8.8, 7.176]])), lt = M.lightP(T), gs = M.gasP(T), part = lt / (lt + gs), cx = L.x + L.w / 2, r = min(L.w * .33, L.h * .2), cy = L.y + (small ? 30 : 58) + r, hot = clamp((log10(T) - 7.176) / 1.1, 0, 1);
    card(g, L.x, L.y, L.w, L.h); pen.text(g, small ? '별의 한가운데' : '태양의 한가운데에서', cx, L.y + (small ? 14 : 28), px(m), {halo: 0, w: 600, c: C.soft}); const z = g.createRadialGradient(cx, cy, r * .05, cx, cy, r); z.addColorStop(0, '#fff8d8'); z.addColorStop(.28, lerp([255, 205, 92], [214, 226, 255], hot)); z.addColorStop(1, '#ef8a24'); pen.dot(g, cx, cy, r, z); ring(g, cx, cy, r * .26, '#8a4a10', small ? 1.4 : 2, [4, 3]);
    for (let i = 0; i < 10; i++) { const a = i * TAU / 10 + (mem.ph || 0) * .05, b = r * (1.05 + .03 * sin((mem.ph || 0) * 1.1 + i * 2)); pen.line(g, [[cx + cos(a) * b, cy + sin(a) * b], [cx + cos(a) * b * 1.07, cy + sin(a) * b * 1.07]], '#ef9d3e', small ? 1.6 : 3); }
    const y = cy + r * 1.16 + (small ? 13 : 26), bw = L.w - (small ? 20 : 52), bx = L.x + (L.w - bw) / 2, bh = small ? 16 : 28; pen.text(g, `${T / 1e4 < 9999.5 ? num(round(T / 1e6) * 100) : num(T / 1e8, 1)}${T / 1e4 < 9999.5 ? '만' : '억'} K`, cx, y, small ? 15 : 23, {halo: 0, w: 700, c: TEMP}); const by = y + (small ? 30 : 50); pen.text(g, '압력의 몫', bx, by - (small ? 9 : 14), px(m), {al: 'left', halo: 0, c: C.soft}); pen.box(g, bx, by, bw, bh, 4, rgba(GAS, .55)); pen.box(g, bx, by, max(2, bw * part), bh, 4, UC); pen.text(g, `빛 ${num(part * 100, part < .0095 ? 2 : part < .095 ? 1 : 0)}%`, bx, by + bh + (small ? 12 : 22), small ? 14 : 19, {al: 'left', halo: 0, w: 700, c: UT}); pen.text(g, '기체', bx + bw, by + bh + (small ? 12 : 22), small ? 14 : 17, {al: 'right', halo: 0, w: 600, c: '#41607f'});
    const D = axes(g, m, Q, {x: [7, 8.6], y: [12, 19.4], xt: small ? [[7, '10^{7}'], [8, '10^{8}']] : [[7, '10^{7}'], [7.5, '3 × 10^{7}'], [8, '10^{8}'], [8.5, '3 × 10^{8}']], yt: [13, 15, 17, 19].map(v => [v, `10^{${v}}`]), yn: '압력 (Pa)', yc: PC, xn: small ? 'K' : '온도 (K)', xc: TEMP, l: small ? 34 : 62}), lx = log10(T), f = v => log10(M.lightP(10 ** v)), h = v => log10(M.gasP(10 ** v));
    pen.line(g, D.path(h, 7, 8.6, 2), rgba(GAS, .35), small ? 2 : 3); pen.line(g, D.path(f, 7, 8.6, 2), rgba(UC, .3), small ? 2 : 3); pen.line(g, D.path(h, 7.176, max(7.18, lx), 2), GAS, small ? 3 : 5); pen.line(g, D.path(f, 7.176, max(7.18, lx), 2), UC, small ? 3 : 5); mark(g, m, D.X(lx), D.Y(h(lx)), GAS, .85); mark(g, m, D.X(lx), D.Y(f(lx)), UC, .85);
    pen.text(g, '기체', D.X(7.1), D.Y(h(7.1)) - (small ? 19 : 26), small ? 14 : 18, {al: 'left', halo: 4, w: 600, c: '#41607f'}); pen.text(g, '빛', D.X(7.55), D.Y(f(7.55)) + (small ? 15 : 26), small ? 14 : 18, {al: 'left', halo: 4, w: 600, c: UT});
  };
  /* 1-7. 바꿔 보기: 피스톤을 끈다 */
  const VMAX = 4, pbox = m => { const {small} = m, R = room(m, 590), q = small ? 9 : 16, rw = small ? 92 : 210; return {R, rw, B: {x: R.x + q, y: R.y + (small ? 32 : 60), w: R.w - rw - q * 2 - (small ? 8 : 22), h: R.h - (small ? 60 : 124)}}; };
  const pgrip = m => { const {B} = pbox(m); return {id: 'V', x: B.x + B.w * m.s.V / VMAX + (m.small ? 4 : 8), y: B.y + B.h / 2, r: m.small ? 30 : 42, V: x => (x - B.x) / B.w * VMAX}; };
  const play1 = (g, m) => {
    const {s, small, ui} = m, {R, rw, B} = pbox(m), I = cylinder(g, m, B, s.V / VMAX, .5 + s.T / 4000, warmth(s.T)), n = need(s.T, s.V), hide = ui.wait; lightIn(g, m, 'play', I, s.T, n);
    pill(g, m, `벽 ${num(s.T)} K`, B.x, B.y - (small ? 19 : 34), TEMP, {al: 'left'}); pill(g, m, `${num(s.V, 1)} L`, B.x + B.w + (small ? 8 : 16), B.y - (small ? 19 : 34), VC, {al: 'right'}); pen.text(g, small ? '한 조각이 광자 약 1.7조 개' : '물결 한 조각이 광자 약 1.7조 개예요. 색은 온도를 나타내는 표시예요', B.x + B.w / 2, B.y + B.h + (small ? 18 : 38), px(m), {c: C.soft, halo: 4});
    const x = R.x + R.w - rw, mid = x + rw / 2, base = R.y + R.h - (small ? 40 : 74), H = base - R.y - (small ? 48 : 92), cw = rw / 2.3, U = M.energy(s.T, s.V) / M.energy(1000, 1), P = s.T ** 4 / 1e12, um = ui.match ? 16 : 64; card(g, x, R.y, rw, R.h); pen.text(g, small ? '처음의 몇 배' : '1000 K, 1 L의 몇 배', mid, R.y + (small ? 14 : 28), px(m), {halo: 0, c: C.soft}); pen.line(g, [[x + 8, base], [x + rw - 8, base]], '#8b97a2', 1.6);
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

  /* ══ 2. 식은 우주 ══ */
  const AC = C.blue, LC = C.plum, VV = '#3f7d5a', NN = C.orange, LG = log10(1100);
  const hue = T => (T > 1000 ? warmth(T) : lerp([176, 44, 30], [122, 70, 120], (3 - log10(T)) / 2.6));
  /* 온도계: 아래에서 위로 k(0~1) */
  const thermo = (g, m, x, y0, y1, k, c, t) => { const w = m.small ? 11 : 18; pen.box(g, x - w / 2, y0, w, y1 - y0, w / 2, '#efe8da'); const y = mix(y1 - w, y0 + w, clamp(k, 0, 1)); pen.box(g, x - w / 2, y, w, y1 - y, w / 2, c); pen.dot(g, x, y1, w * .95, c); if (t) pen.text(g, t, x, y0 - (m.small ? 12 : 22), m.small ? 14 : 21, {halo: 4, w: 700, c: TEMP}); };
  const glass = (g, x, y, w, h, c = '#7f95ab', f = '#fbfaf6') => { g.save(); g.shadowColor = SHADE; g.shadowBlur = 10; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, 4, f); g.restore(); frame(g, x, y, w, h, 4, '#dfe7ee', 9); frame(g, x - 1, y - 1, w + 2, h + 2, 5, c, 2.4); };
  /* 네모 상자 속의 빛. 한 변이 처음의 a 배면 물결도 a 배 */
  const lit = (g, m, id, cx, cy, s, a, n, T) => { glass(g, cx - s / 2, cy - s / 2, s, s); const L = mirror(m, id, s, s, n, m.small ? 70 : 140, a); g.save(); g.beginPath(); g.rect(cx - s / 2, cy - s / 2, s, s); g.clip(); g.translate(cx - s / 2, cy - s / 2); shine(g, L, (m.small ? 6 : 11) * a, m.small ? 2.4 : 4.2, hue(T), m.small ? 1.6 : 2.5); g.restore(); };
  /* 2-1. 거울 상자를 늘린다 */
  const inflate = (g, m, done) => {
    const {small} = m, R = room(m, 590), S = min(R.h * (small ? .82 : .8), R.w * .56), cx = R.x + R.w * (done ? .4 : .5), cy = R.y + R.h / 2 + (small ? 6 : 14), a = done ? (still ? 2 : key(m.t, [[0, 1], [.7, 1], [4, 2], [7.4, 2], [8.6, 1]])) : 1, T = 3000 / a; card(g, R.x, R.y, R.w, R.h);
    g.beginPath(); g.rect(cx - S / 2, cy - S / 2, S, S); g.strokeStyle = '#9aa4ad'; g.lineWidth = 2; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]); if (!done) { const q = still ? 1 : key(m.t, [[0, 0], [.6, 0], [2.2, 1], [4, 1], [4.6, 0]]), h = S / 4; faint(g, q, () => [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([u, v]) => pen.arrow(g, cx + u * (h + 8), cy + v * (h + 8), cx + u * mix(h + 14, S / 2 - 4, q), cy + v * mix(h + 14, S / 2 - 4, q), AC, small ? 3 : 5))); }
    lit(g, m, 'inf', cx, cy, S * a / 2, a, 22, T); pen.text(g, done ? '빛은 22조각 그대로' : '안쪽이 거울인 상자', R.x + (small ? 9 : 22), R.y + (small ? 15 : 30), small ? 13 : 17, {al: 'left', halo: 4, w: 600, c: C.soft}); if (!done) { pen.text(g, '한 변을 2배로', R.x + R.w - (small ? 9 : 22), R.y + (small ? 15 : 30), small ? 13 : 17, {al: 'right', halo: 4, w: 600, c: AC}); pen.text(g, '3000 K', R.x + R.w - (small ? 9 : 22), R.y + R.h - (small ? 15 : 32), small ? 15 : 22, {al: 'right', halo: 4, w: 700, c: TEMP}); return; }
    thermo(g, m, R.x + R.w * (small ? .87 : .85), R.y + (small ? 44 : 96), R.y + R.h - (small ? 24 : 54), T / 3300, hue(T), `${num(round(T / 50) * 50)} K`);
  };
  /* 2-2. 물러나는 거울: 부딪칠 때마다 파장이 (1 + β)/(1 − β)배. 상자의 길이도 부딪칠 때마다 같은 비로 길어져 있다 */
  const BETA = (2 ** .2 - 1) / (2 ** .2 + 1), STEP = 2 ** .2;
  const run = z => { let t = 0, l = 1; const W = [[1, 1]]; for (;;) { const a = (1 + BETA * t) / (1 - BETA), L = a; if (t + a > z) return {x: z - t, d: 1, l, W, L: 1 + BETA * z}; l *= STEP; W.push([L, l]); if (t + 2 * a > z) return {x: 2 * a + t - z, d: -1, l, W, L: 1 + BETA * z}; t += 2 * a; } };
  const redden = (g, m) => {
    const {small} = m, R = room(m, 590), END = 1 / BETA, t = still ? 8 : m.t % 9.6, z = clamp((t - .4) / 7, 0, 1) * END, P = run(min(z, END - 1e-6)), top = R.h * (small ? .36 : .38), u = (R.w - (small ? 36 : 90)) / 2, x0 = R.x + (small ? 14 : 32), y = R.y + top * .58, h = top * (small ? .36 : .42); card(g, R.x, R.y, R.w, top); pen.text(g, small ? '물러나는 거울' : '거울이 빛 빠르기의 7%로 물러나요(크게 과장)', R.x + R.w - (small ? 9 : 22), R.y + (small ? 14 : 27), px(m), {al: 'right', halo: 0, c: C.soft}); if (small) pen.text(g, '빠르기를 과장했어요', R.x + 9, R.y + 14, 13, {al: 'left', halo: 0, c: C.soft});
    const w = P.L * u; pen.box(g, x0, y - h / 2, w, h, 0, '#fff7ea'); pen.line(g, [[x0, y - h / 2], [x0, y + h / 2]], STEEL, small ? 4 : 7); pen.box(g, x0 + w, y - h / 2 - 4, small ? 6 : 12, h + 8, 3, '#7f95ab'); pen.line(g, [[x0 + w + 1, y - h / 2 - 3], [x0 + w + 1, y + h / 2 + 3]], '#dfe7ee', 2); if (t > .4 && t < 7.4) pen.arrow(g, x0 + w + (small ? 7 : 14), y, x0 + w + (small ? 20 : 42), y, AC, small ? 3 : 5);
    const wl = (small ? 11 : 24) * P.l; g.save(); g.beginPath(); g.rect(x0 + 3, y - h / 2, w - 3, h); g.clip(); g.beginPath(); wavelet(g, x0 + clamp(P.x, 0, P.L) * u, y, P.d, 0, wl * 3, 3, h * .3); g.strokeStyle = hue(3000 / P.l); g.lineWidth = small ? 2.6 : 4.4; g.lineJoin = 'round'; g.stroke(); g.restore();
    const Q = {x: R.x, y: R.y + top + (small ? 6 : 14), w: R.w, h: R.h - top - (small ? 6 : 14)}, D = axes(g, m, Q, {x: [1, 2.06], y: [.9, 2.15], xt: [[1, '1배'], [1.5, '1.5배'], [2, '2배']], yt: [[1, '1배'], [2, '2배']], yn: '파장', yc: LC, l: small ? 38 : 64, t: small ? 24 : 44, b: small ? 24 : 34}); pen.text(g, '상자의 길이', D.x1 - 4, D.y0 - (small ? 10 : 16), px(m), {al: 'right', w: 600, c: AC}); pen.line(g, [[D.X(1), D.Y(1)], [D.X(2), D.Y(2)]], '#b9b1a1', 2, [6, 5]);
    const L = []; P.W.forEach(([a, b], i) => { if (i) L.push([D.X(a), L[L.length - 1][1]]); L.push([D.X(a), D.Y(b)]); }); L.push([D.X(P.L), D.Y(P.l)]); pen.line(g, L, LC, small ? 2.8 : 4.4); mark(g, m, D.X(P.L), D.Y(P.l), LC);
  };
  /* 2-3. 모두 똑같이 길어지면 플랑크 모양이 그대로 */
  const shape = (g, m) => {
    const {small, mem} = m, R = room(m, 580), a = still ? 2 : key(m.t, [[0, 1], [1.1, 1], [4.4, 2], [7.6, 2], [8.8, 1]]), D = axes(g, m, R, {x: [0, 9], y: [0, 1.42], xt: [], yt: [], yn: '광자의 수', yc: UT, xn: small ? '진동수(에너지)' : '진동수 f (광자 하나의 에너지)', xc: LC, l: small ? 16 : 34, b: small ? 28 : 48}), f = (x, k) => k * M.spec(max(1e-6, x * k));
    pen.line(g, D.path(x => f(x, 1), 0, 9, 200), 'rgba(217,150,40,.55)', small ? 2 : 3, [7, 5]); const P = D.path(x => f(x, a), 0, 9, 260); pen.area(g, [[D.x0, D.y0], ...P, [D.x1, D.y0]], hue(3000 / a).replace('rgb', 'rgba').replace(')', ',.12)'));
    const dots = mem.dots || (mem.dots = Array.from({length: 130}, (_, i) => { const x = M.pick((i + .5) / 130); return [x, M.spec(x) * (.06 + .86 * ((i * .618034) % 1))]; })); for (const [x, y] of dots) if (x / a < 8.95) pen.dot(g, D.X(x / a), D.Y(y * a), small ? 2.1 : 4, hue(3000 / a)); pen.line(g, P, hue(3000 / a), small ? 2.8 : 4.6);
    pill(g, m, '3000 K', D.X(small ? 5.1 : 4.6), D.Y(small ? .62 : .48), '#a86a08', {al: 'left'}); const k = ease((a - 1.5) / .4); faint(g, k, () => pill(g, m, '1500 K', D.X(small ? 2.5 : 2.2), D.Y(1.22), TEMP, {al: 'left'})); const X = D.X(6.3), Y = D.Y(1); faint(g, 1 - k, () => pill(g, m, '모두 반으로', X, Y, LC)); faint(g, k, () => pill(g, m, small ? '같은 꼴, 절반의 온도' : '모양은 같고 온도는 절반', X + (small ? 0 : 10), Y, LC));
  };
  /* 비스듬히 본 정육면체 */
  const cube = (g, cx, cy, s, c, f) => { const d = s * .3, x = cx - (s + d) / 2, y = cy - (s - d) / 2; pen.area(g, [[x, y], [x + d, y - d], [x + d + s, y - d], [x + s, y]], f[0]); pen.area(g, [[x + s, y], [x + s + d, y - d], [x + s + d, y - d + s], [x + s, y + s]], f[1]); pen.box(g, x, y, s, s, 0, f[2]); pen.line(g, [[x, y], [x + d, y - d], [x + d + s, y - d], [x + d + s, y - d + s], [x + s, y + s], [x, y + s], [x, y], [x + s, y], [x + s + d, y - d]], c, 2.2); pen.line(g, [[x + s, y], [x + s, y + s]], c, 2.2); return {x, y, s, d}; };
  const FC = ['#fbf3e2', '#f0e5cd', '#fffaf0'];
  const inCube = (g, m, B, a, n, id) => { const L = mirror(m, id, B.s, B.s, n, m.small ? 50 : 90, a); g.save(); g.beginPath(); g.rect(B.x, B.y, B.s, B.s); g.clip(); g.translate(B.x, B.y); shine(g, L, (m.small ? 5 : 9) * a, m.small ? 2.2 : 4, hue(3000 / a), m.small ? 1.5 : 2.4); g.restore(); };
  /* 2-4. V 는 8배, T³ 은 8분의 1 */
  const same = (g, m) => {
    const {small} = m, R = room(m, 590), [L, Q] = split(R, m, .52), a = still ? 2 : key(m.t, [[0, 1], [.8, 1], [4, 2], [7.4, 2], [8.6, 1]]), e = Math.log2(a), S = min(L.w * .66, (L.h - (small ? 56 : 120)) / 1.3); card(g, L.x, L.y, L.w, L.h); card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, '빛은 16조각 그대로', L.x + L.w / 2, L.y + (small ? 15 : 30), small ? 13 : 17, {halo: 0, w: 600, c: C.soft}); pen.text(g, `${num(round(3000 / a / 50) * 50)} K`, L.x + L.w / 2, L.y + L.h - (small ? 14 : 30), small ? 15 : 22, {halo: 0, w: 700, c: TEMP});
    const B = cube(g, L.x + L.w / 2, L.y + L.h / 2, S * a / 2, '#8a7350', FC); inCube(g, m, B, a, 16, 'cb'); const mid = Q.y + Q.h * .5, H = Q.h * .29, cw = Q.w / 3.2; pen.line(g, [[Q.x + 10, mid], [Q.x + Q.w - 10, mid]], '#8b97a2', 1.8); pen.text(g, small ? '처음의 몇 배' : '처음의 몇 배일까요? (칸마다 2배)', Q.x + Q.w / 2, Q.y + (small ? 15 : 30), px(m), {halo: 0, c: C.soft}); for (let i = -3; i <= 3; i++) if (i) pen.line(g, [[Q.x + 12, mid - i * H / 3], [Q.x + Q.w - 12, mid - i * H / 3]], '#f0ede6', 1.2);
    [[3 * e, VV, 'V', `${num(a ** 3, a < 1.02 || a > 1.99 ? 0 : 1)}배`], [-3 * e, C.red, 'T³', a > 1.99 ? '⅛배' : `${num(1 / a ** 3, a < 1.02 ? 0 : 2)}배`], [0, UC, 'VT³', '1배']].forEach(([v, c, n, t], i) => { const X = Q.x + Q.w / 2 + (i - 1) * cw, h = v * H / 3, w = cw * .56; pen.box(g, X - w / 2, h > 0 ? mid - h : mid, w, max(small ? 3 : 5, abs(h)), 3, c); const up = v >= 0; pen.text(g, t, X, mid + (up ? -abs(h) - (small ? 11 : 20) : abs(h) + (small ? 14 : 24)), small ? 14 : 21, {halo: 4, w: 700, c: i === 2 ? UT : c}); pen.text(g, n, X, up ? mid + (small ? 14 : 26) : mid - (small ? 12 : 22), small ? 15 : 21, {halo: 4, w: 600, c: i === 2 ? UT : c}); }); pen.text(g, '곱하면 늘 그대로', Q.x + Q.w / 2, Q.y + Q.h - (small ? 14 : 30), small ? 13 : 18, {halo: 0, w: 600, c: UT});
  };
  /* 2-5. 안개가 걷힌다: 자유 전자에 부딪치던 빛이 곧게 나아간다 */
  const clearing = (g, m) => {
    const {small, mem} = m, R = room(m, 590), CY = 10, t = still ? 8 : mem.ph % CY, T = still ? 2900 : key(t, [[0, 4000], [1.6, 4000], [5, 2900], [9.3, 2900], [CY, 4000]]), bind = still ? 1 : ease((t - 4) / 1.1) * (1 - ease((t - 9.3) / .6)), W = R.w, H = R.h, nx = small ? 5 : 7, ny = small ? 3 : 4, now = mem.ph || 0;
    g.save(); g.shadowColor = SHADE; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, R.x, R.y, W, H, 12, lerp([253, 232, 200], [253, 250, 243], bind)); g.restore(); g.save(); g.beginPath(); g.roundRect(R.x, R.y, W, H, 12); g.clip(); const top = small ? 26 : 52, r = small ? 5.5 : 11;
    for (let i = 0; i < nx * ny; i++) { const c = i % nx, l = floor(i / nx), X = R.x + W * (c + .5 + .22 * (rn(i, 1) - .5)) / nx + 3 * sin(now * .9 + i), Y = R.y + top + (H - top) * (l + .5 + .3 * (rn(i, 2) - .5)) / ny + 3 * cos(now * .7 + i * 2), fx = X + W / nx * .42 * sin(now * (1.1 + rn(i, 3)) + i * 3), fy = Y + (H - top) / ny * .44 * cos(now * (1 + rn(i, 4)) + i * 5), o = now * 2.2 + i, q = r * 2.1, ex = mix(fx, X + q * cos(o), bind), ey = mix(fy, Y + q * sin(o), bind); faint(g, bind, () => ring(g, X, Y, q, 'rgba(47,111,196,.35)', 1.4)); pen.ball(g, X, Y, r, C.red); pen.ball(g, ex, ey, r * .62, C.blue); }
    let P = mem.fog; if (!P || P.w !== round(W)) P = mem.fog = {w: round(W), t: now, n: 0, L: Array.from({length: small ? 5 : 8}, (_, i) => { const a = rn(i, 21) * TAU; return {x: rn(i, 22) * W, y: top + rn(i, 23) * (H - top), u: cos(a), w: sin(a), q: .2 + .5 * rn(i, 24), e: 2.7, tr: []}; })}; const dt = still ? 0 : clamp(now - P.t, 0, .06), v = small ? 120 : 240; P.t = now;
    for (const p of P.L) { p.q -= dt; if (p.q < 0) { if (bind < .5) { const a = rn(++P.n, 25) * TAU; p.u = cos(a); p.w = sin(a); } p.q = .28 + .4 * rn(P.n, 26); } p.x += p.u * v * dt; p.y += p.w * v * dt; const e = small ? 34 : 70; if (p.x < -e || p.x > W + e || p.y < -e || p.y > H + e) { p.tr = []; if (p.x < -e) p.x = W + e; else if (p.x > W + e) p.x = -e; if (p.y < -e) p.y = H + e; else if (p.y > H + e) p.y = -e; } if (dt) { p.tr.push([p.x, p.y]); if (p.tr.length > 50) p.tr.shift(); } }
    g.translate(R.x, R.y); for (const p of P.L) { const tr = still ? [[p.x - p.u * 90, p.y - p.w * 90], [p.x, p.y]] : p.tr; if (tr.length > 1) pen.line(g, tr, 'rgba(217,112,12,.3)', small ? 2 : 3.4); } shine(g, P.L, small ? 11 : 19, small ? 3 : 5.5, UT, small ? 2 : 3.4); g.restore();
    pill(g, m, `${num(round(T / 50) * 50)} K`, R.x + (small ? 8 : 20), R.y + (small ? 15 : 28), TEMP, {al: 'left'}); pill(g, m, bind > .5 ? (small ? '원자가 되었어요' : '전자가 양성자에 붙어 빛이 곧게 나아가요') : (small ? '전자에 부딪쳐요' : '떠다니는 전자에 자꾸 부딪쳐요'), R.x + W - (small ? 8 : 20), R.y + (small ? 15 : 28), bind > .5 ? C.blue : UT, {al: 'right'});
  };
  /* 우주 한 조각과 그 속의 빛. 늘어난 정도와 물결은 자릿수로 줄여 그린다 */
  const patch = (g, m, B, a) => {
    const {small, mem} = m, k = log10(a) / LG, T = 3000 / a, cx = B.x + B.w / 2, cy = B.y + B.h / 2, d = min(B.w, B.h) * mix(.13, .62, k), ph = mem.ph || 0, mid = k < .22 ? lerp([255, 224, 170], [132, 62, 66], k / .22) : lerp([132, 62, 66], [26, 34, 62], (k - .22) / .78);
    g.save(); g.beginPath(); g.roundRect(B.x, B.y, B.w, B.h, small ? 8 : 12); g.clip(); g.fillStyle = mid; g.fillRect(B.x, B.y, B.w, B.h); const nx = Math.ceil(B.w / d / 2) + 1, ny = Math.ceil(B.h / d / 2) + 1, lc = `rgba(255,255,255,${.5 - .24 * k})`;
    for (let i = -nx; i <= nx; i++) pen.line(g, [[cx + i * d, B.y], [cx + i * d, B.y + B.h]], lc, 1.2); for (let i = -ny; i <= ny; i++) pen.line(g, [[B.x, cy + i * d], [B.x + B.w, cy + i * d]], lc, 1.2);
    const l = d * 1.0, A = min(B.h * .13, d * .3), n = 220, c = lerp([176, 40, 16], [255, 226, 200], ease((k - .07) / .08)); pen.line(g, Array.from({length: n + 1}, (_, i) => { const x = B.x - 4 + (B.w + 8) * i / n; return [x, cy - A * sin(TAU * ((x - cx) / l) - ph * 3.2)]; }), c, small ? 2.6 : 4.4);
    g.restore();
  };
  const mm = l => (l < 1000 ? `${num(l, l < 9.95 ? 2 : l < 99.5 ? 1 : 0)} μm` : `${num(l / 1000, 2)} mm`), kel = T => `${num(T, T < 9.95 ? 2 : T < 99.5 ? 1 : 0)} K`, fold = a => `${num(a, a < 9.95 && abs(a - round(a)) > .03 ? 1 : 0)}배`;
  /* 파장의 띠: 0.3 μm 에서 10 mm 까지 자릿수로 */
  const ribbon = (g, m, B, l) => {
    const {small} = m, X = v => B.x + B.w * (log10(v) + .5229) / 4.5229, z = g.createLinearGradient(X(.4), 0, X(.75), 0); ['#6a3fc0', '#2f6fd0', '#2ca35a', '#e8c326', '#d5301f'].forEach((c, i) => z.addColorStop(i / 4, c)); pen.box(g, B.x, B.y, B.w, B.h, 4, '#efe7da'); g.fillStyle = 'rgba(194,58,43,.2)'; g.fillRect(X(.75), B.y, X(1000) - X(.75), B.h); g.fillStyle = 'rgba(35,96,196,.16)'; g.fillRect(X(1000), B.y, B.x + B.w - X(1000), B.h); g.fillStyle = z; g.fillRect(X(.4), B.y, X(.75) - X(.4), B.h);
    const p = px(m), ty = B.y + B.h + (small ? 12 : 21); const nar = B.w < 150; pen.text(g, nar ? '가시' : '가시광선', max(X(.55), B.x + p * (nar ? .9 : 2)), ty, p, {halo: 0, c: C.soft}); pen.text(g, '적외선', X(nar ? 40 : 25), ty, p, {halo: 0, c: C.soft}); pen.text(g, '전파', X(3300), ty, p, {halo: 0, c: C.soft}); const x = X(l); pen.line(g, [[x, B.y - 4], [x, B.y + B.h + 3]], LC, small ? 3 : 5); pill(g, m, mm(l), clamp(x, B.x + (small ? 30 : 44), B.x + B.w - (small ? 30 : 44)), B.y - (small ? 17 : 27), LC, {px: 18});
  };
  /* 2-6. 1100배 */
  const cosmic = (g, m) => {
    const {small} = m, R = room(m, 590), k = still ? 1 : key(m.t, [[0, 0], [1, 0], [5.6, 1], [8.6, 1], [9.4, 0]]), a = 10 ** (k * LG), bh = small ? 76 : 150, B = {x: R.x, y: R.y, w: R.w, h: R.h - bh - (small ? 6 : 14)}; patch(g, m, B, a); pill(g, m, fold(a), B.x + (small ? 8 : 18), B.y + (small ? 16 : 30), AC, {al: 'left', px: 19}); pill(g, m, kel(3000 / a), B.x + B.w - (small ? 8 : 18), B.y + (small ? 16 : 30), TEMP, {al: 'right', px: 19}); pill(g, m, small ? '늘어난 정도를 줄여 그렸어요' : '늘어난 정도와 파장은 줄여 그렸어요', B.x + B.w / 2, B.y + B.h - (small ? 15 : 28), C.soft, {px: 15});
    const y = R.y + R.h - bh; card(g, R.x, y, R.w, bh); ribbon(g, m, {x: R.x + (small ? 12 : 30), y: y + (small ? 32 : 66), w: R.w - (small ? 24 : 60), h: small ? 16 : 32}, M.peak(3000 / a));
  };
  /* 2-7. 바꿔 보기: 배수와 온도(가로와 세로 모두 자릿수) */
  const wview = m => split(room(m, 590), m, m.small ? .38 : .4), GO = m => ({x: [0, LG * 1.02], y: [0, 3.72], l: m.small ? 34 : 64});
  const wgrip = m => { const Q = wview(m)[1], {small, s} = m, l = small ? 34 : 64, r = small ? 12 : 26, t = small ? 27 : 50, b = small ? 36 : 54, a = M.grow(s.k), T = m.ui.wait ? 3.2 : 3000 / a, w = Q.w - l - r; return {id: 'k', x: Q.x + l + w * log10(a) / LG / 1.02, y: Q.y + Q.h - b - (Q.h - t - b) * log10(T) / 3.72, r: small ? 30 : 42, E: x => { const v = (x - Q.x - l) / w * LG * 1.02; let j = 0, d = 99; M.AS.forEach((A, i) => { const e = abs(log10(A) - v); if (e < d) { d = e; j = i; } }); return j; }}; };
  const play2 = (g, m) => {
    const {small, s, ui} = m, [L, Q] = wview(m), a = M.grow(s.k), T = 3000 / a, hide = ui.wait, bh = small ? 74 : 142, B = {x: L.x, y: L.y, w: L.w, h: L.h - bh - (small ? 6 : 14)}; patch(g, m, B, a); pill(g, m, fold(a), B.x + B.w / 2, B.y + (small ? 16 : 30), AC, {px: 19}); const y = L.y + L.h - bh; card(g, L.x, y, L.w, bh);
    if (hide) { pen.text(g, small ? '빛의 온도는' : '이때 빛의 온도는', L.x + L.w / 2, y + bh * .32, small ? 13 : 18, {halo: 0, c: C.soft}); pen.text(g, '? K', L.x + L.w / 2, y + bh * .68, small ? 19 : 30, {halo: 0, w: 700, c: '#b9b1a1'}); } else ribbon(g, m, {x: L.x + (small ? 7 : 20), y: y + (small ? 32 : 64), w: L.w - (small ? 14 : 40), h: small ? 15 : 30}, M.peak(T));
    const D = axes(g, m, Q, {...GO(m), xt: [[0, '1'], [1, '10'], [2, '100'], [3, '1000']], yt: [[0, '1'], [1, '10'], [2, '100'], [3, '1000']], yn: small ? '온도 (K)' : '빛의 온도 (K)', yc: TEMP, xn: small ? '늘어난 배수' : '우주가 늘어난 배수 a', xc: AC}), lx = log10(a); if (ui.goal) { pen.line(g, [[D.x0, D.Y(log10(30))], [D.x1, D.Y(log10(30))]], TEMP, 2.2, [7, 5]); pen.text(g, '30 K', D.x1 - 4, D.Y(log10(30)) - (small ? 11 : 19), small ? 14 : 19, {al: 'right', halo: 4, w: 700, c: TEMP}); }
    if (!hide) { pen.line(g, [[D.X(0), D.Y(log10(3000))], [D.X(LG), D.Y(log10(3000 / 1100))]], 'rgba(194,58,43,.28)', small ? 2 : 3); pen.line(g, [[D.X(0), D.Y(log10(3000))], [D.X(lx), D.Y(log10(T))]], TEMP, small ? 3 : 5); pen.line(g, [[D.X(lx), D.Y(log10(T))], [D.X(lx), D.y0]], AC, 1.6, [5, 4]); if (!ui.goal) { const X = D.X(lx), r = lx > 1.6; pill(g, m, kel(T), X + (r ? 0 : small ? 16 : 26), D.Y(log10(T)) - (small ? 26 : 44), TEMP, {al: r ? 'mid' : 'left', px: 19}); } } else pen.line(g, [[D.X(lx), D.Y(3.6)], [D.X(lx), D.y0]], AC, 1.6, [5, 4]);
    const G = wgrip(m); pen.knob(g, G.x, G.y, AC, 'x', m.hot === 'k' || m.hold === 'k', small ? 11 : 14);
  };
  /* 문제 2: 압력과 부피의 지수 */
  const slope = (g, m, done) => {
    const {small} = m, R = room(m, 580), [L, Q] = split(R, m, small ? .4 : .42), a = still ? 2 : key(m.t, [[0, 1], [.7, 1], [4, 2], [7, 2], [8.2, 1]]), S = min(L.w * .66, (L.h - (small ? 56 : 120)) / 1.3); card(g, L.x, L.y, L.w, L.h); const B = cube(g, L.x + L.w / 2, L.y + L.h / 2, S * a / 2, '#8a7350', FC); inCube(g, m, B, a, 16, 'sl'); pen.text(g, small ? '열을 막고' : '열을 막고 늘려요', L.x + L.w / 2, L.y + (small ? 15 : 30), small ? 13 : 17, {halo: 0, w: 600, c: C.soft}); pen.text(g, `부피 ${num(a ** 3, a < 1.02 || a > 1.99 ? 0 : 1)}배`, L.x + L.w / 2, L.y + L.h - (small ? 15 : 30), small ? 14 : 20, {halo: 0, w: 700, c: VV});
    const D = axes(g, m, Q, {x: [0, small ? 4.1 : 4.4], y: [-5.4, .5], xt: [[0, '1'], [1, '2'], [2, '4'], [3, '8']], yt: [[0, '1'], [-1, '½'], [-2, '¼'], [-3, '⅛'], [-4, small ? '1/16' : '1/16'], [-5, small ? '1/32' : '1/32']], yn: '압력 (배)', yc: PC, xn: '부피 (배)', xc: VV, l: small ? 38 : 64}), W = [[1, '1', GREY], [4 / 3, '4/3', UC], [5 / 3, '5/3', GAS]]; W.forEach(([q, n, c], i) => { const on = done && i === 1; if (!on) pen.line(g, [[D.X(0), D.Y(0)], [D.X(3), D.Y(-3 * q)]], rgba(c === UC ? '#a9a08e' : c === GREY ? '#a9a08e' : '#a9a08e', .7), small ? 2 : 2.6, [7, 5]); });
    W.forEach(([q, n], i) => pen.text(g, small ? n : `γ = ${n}`, D.X(3.16), D.Y(-3 * q), small ? 14 : 16, {al: 'left', halo: 4, w: 600, c: done && i === 1 ? UT : C.soft})); const e = 3 * Math.log2(a); if (done) { pen.line(g, [[D.X(0), D.Y(0)], [D.X(e), D.Y(-4 * e / 3)]], UC, small ? 3 : 5); mark(g, m, D.X(e), D.Y(-4 * e / 3), UC); } else mark(g, m, D.X(0), D.Y(0), PC);
  };
  /* 문제 3: 길이가 2배일 때 에너지 밀도 */
  const thin = (g, m, done) => {
    const {small} = m, R = room(m, 580), [L, Q] = split(R, m, small ? .46 : .5), a = still ? 2 : key(m.t, [[0, 1], [.7, 1], [3.6, 2], [7.4, 2], [8.4, 1]]), S = min(L.w * .7, (L.h - (small ? 56 : 120)) / 1.3); card(g, L.x, L.y, L.w, L.h); const B = cube(g, L.x + L.w / 2, L.y + L.h / 2, S * a / 2, '#8a7350', FC); inCube(g, m, B, a, 16, 'th'); pen.text(g, '우주 한 조각', L.x + L.w / 2, L.y + (small ? 15 : 30), small ? 13 : 17, {halo: 0, w: 600, c: C.soft}); pen.text(g, `한 변 ${num(a, a < 1.02 || a > 1.98 ? 0 : 1)}배`, L.x + L.w / 2, L.y + L.h - (small ? 15 : 30), small ? 14 : 20, {halo: 0, w: 700, c: AC}); card(g, Q.x, Q.y, Q.w, Q.h); pen.text(g, small ? '1 L에 든 것은?' : '같은 부피 1 L에 든 것은?', Q.x + Q.w / 2, Q.y + (small ? 15 : 30), small ? 13 : 17, {halo: 0, c: C.soft});
    const base = Q.y + Q.h - (small ? 42 : 80), H = base - Q.y - (small ? 54 : 100), cw = Q.w / 3.2; pen.line(g, [[Q.x + 10, base], [Q.x + Q.w - 10, base]], '#8b97a2', 1.6); [[a ** -3, rgba(C.blue, .7), ['광자', '수'], C.blue, '⅛'], [1 / a, rgba(C.red, .7), ['하나의', '에너지'], C.red, '½'], [a ** -4, UC, ['빛의', '에너지'], UT, '1/16']].forEach(([v, c, n, tc, f], i) => { const X = Q.x + Q.w / 2 + (i - 1) * cw; if (done) bar(g, m, X, base, cw * .58, H, v, c, a > 1.98 ? f : a < 1.02 ? '1' : '', n, {t: tc}); else { pen.box(g, X - cw * .29, base - H, cw * .58, H, 3, '#f1ece1'); pen.text(g, '?', X, base - H / 2, small ? 20 : 32, {halo: 0, w: 600, c: '#b9b1a1'}); n.forEach((q, j) => pen.text(g, q, X, base + (small ? 12 : 22) + j * (small ? 15 : 21), small ? 13 : 16, {halo: 0, w: 600, c: tc})); } });
  };
  const AF = s => M.grow(s.k), TF = s => 3000 / AF(s), big = v => (v >= 9.95e7 ? `${num(v / 1e8, v < 9.95e8 ? 1 : 0)}억 배` : v >= 9.95e3 ? `${num(v / 1e4, v < 9.95e4 ? 1 : 0)}만 배` : `${num(v, v < 9.95 && abs(v - round(v)) > .03 ? 1 : 0)}배`);
  const cosmos = {
    k: '식은 우주', nick: '늘어나며 식는 빛',
    s: {k: 0}, b: {k: 0}, act: 'k', cols: '1fr 1.1fr 1.1fr',
    n: {
      k: {i: 1, at: [0, .5], n: '늘어난 배수 a', min: 0, max: M.KM, step: 1, c: AC, fmt: x => fold(M.grow(x)), tag: () => ''},
      T: {at: [1, 0], n: '빛의 온도 T', c: TEMP, f: TF, fmt: kel, lo: () => 0, hi: () => 3200, e: s => `3000 K ÷ ${tint(AC, num(AF(s), AF(s) < 9.95 && abs(AF(s) - round(AF(s))) > .03 ? 1 : 0))}`, tag: () => ''},
      V: {at: [1, 1], n: '부피 V', c: VV, f: s => AF(s) ** 3, fmt: big, e: () => 'a³', tag: () => '', plain: 1},
      l: {at: [2, 0], n: '봉우리 파장', c: LC, f: s => M.peak(TF(s)), fmt: mm, lo: () => 0, e: s => `2898 μm·K ÷ ${tint(TEMP, kel(TF(s)))}`, tag: () => ''},
      N: {at: [2, 1], n: '그 속의 광자 수', c: NN, t: UT, f: s => M.many(AF(s)) / 1e8, fmt: v => `${num(round(v / 10) * 10)}억 개`, lo: () => 0, hi: () => 9000, e: () => 'VT³에 비례해요', tag: () => '그대로'},
    },
    l: [['k', 'T', '거꾸로'], ['k', 'V'], ['T', 'l'], ['T', 'N'], ['V', 'N', '곱은 그대로']],
    enter(m, st) { m.mem.ph = st && st.ui && st.ui.clearing ? 0 : m.mem.ph ?? 0; },
    tick(m, e) { if (!still) m.mem.ph = (m.mem.ph || 0) + e; },
    touch(m) { if (m.ui.goal) m.ui.wait = 1; },
    knobs: m => (m.ui.play ? [wgrip(m)] : []),
    pull(m, id, x) { if (m.ui.goal) m.ui.wait = 1; m.set({k: wgrip(m).E(x)}, 'k'); },
    steps: [
      {
        k: '예상', h: '거울 상자에 가둔 빛을 늘리면<br>빛의 온도는 어떻게 될까요?', p: '이번에는 벽이 거울이라 빛을 내지도 삼키지도 않아요. 열이 드나들지 못하게 막고 세 변을 모두 아주 천천히 2배로 늘려요.',
        s: {k: 0}, show: [], fix: 1, ui: {inflate: 1}, ask: ['그대로다', '절반이 된다', '8분의 1이 된다'],
        a: {h: '길이가 2배가 되면<br>온도는 절반이 돼요', show: [], ui: {inflate: 2}, p: ['벽이 빛을 새로 내던 상자와는 달라요. 거울 상자에서는 빛이 늘지 않고 파장만 2배로 길어져 절반의 온도가 돼요.', '맞아요. 빛은 새로 생기지 않고 파장만 길이와 함께 2배로 늘어나요. 그래서 온도는 절반이에요.', '8분의 1이 된 것은 광자의 빽빽하기예요. 온도는 파장을 따라가서 길이가 2배면 절반이에요.']},
        go: '왜 파장이 늘까요?',
      },
      {
        k: '파장', h: '물러나는 거울에 부딪칠 때마다<br>빛의 파장이 길어져요', p: '빛은 거울을 밀며 일을 하고 그만큼 에너지를 잃어요. 상자가 길어질수록 파장도 계단처럼 따라 늘어요. 아주 천천히 늘리면 계단이 점선에 붙어 <b>파장은 상자의 길이에 비례</b>해요.',
        s: {k: 1}, show: [], fix: 1, ui: {redden: 1},
      },
      {
        k: '모양', h: '모든 파장이 똑같이 길어지면<br>온도만 낮은 빛이 돼요', p: '점 하나가 광자예요. 에너지가 모두 절반이 되면 분포가 가로로 절반, 세로로 2배가 돼요. 수는 그대로이고, 그 모양이 꼭 절반의 온도에서 나오는 빛의 모양이에요.',
        s: {k: 1}, b: {k: 0}, show: ['k', 'T'], lit: ['k', 'T'], fix: 1, ui: {shape: 1},
      },
      {
        k: '그대로', h: '부피는 8배, T³은 8분의 1.<br>곱한 VT³은 그대로예요', p: '빛의 엔트로피 S = 4U/3T는 VT³에 비례해요. 열이 드나들지 않으면 엔트로피가 그대로라 VT³도 그대로예요. 광자의 수도 VT³에 비례해서 늘 같아요.',
        s: {k: 1}, b: {k: 0}, show: ['k', 'T', 'V', 'N'], lit: ['T', 'V', 'N'], fix: 1, ui: {same: 1},
      },
      {
        k: '맑아짐', h: '3000 K쯤으로 식자 우주가<br>맑아지고 빛이 풀려났어요', p: '빅뱅 뒤 약 38만 년까지 빛은 떠다니는 전자에 자꾸 부딪쳤어요. 전자가 양성자에 붙어 원자가 되자 곧게 나아가게 되었어요. 이 빛이 <b>우주 배경 복사</b>예요. 크기와 거리는 실제와 달라요.',
        s: {k: 0}, b: {k: 0}, show: ['k', 'T', 'V', 'N'], lit: ['T'], fix: 1, ui: {clearing: 1},
      },
      {
        k: '1100배', h: '그 뒤 우주가 약 1100배 늘어나<br>지금은 2.7 K의 전파예요', p: '거울은 없지만 공간이 고르게 늘어나며 모든 파장이 함께 길어졌어요. 그래서 온도가 배수에 반비례해요. 1 μm쯤이던 봉우리 파장이 이제 1 mm쯤이에요.',
        s: {k: 13}, b: {k: 0}, show: ['k', 'T', 'V', 'N', 'l'], lit: ['k', 'T', 'l'], fix: 1, ui: {cosmic: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `우주가 ${fold(AF(s))}${AF(s) < 1.02 ? '일 때' : '로 늘면'}<br>빛은 ${kel(TF(s))}이에요`, p: '점을 끌어 우주를 늘려 보세요. 두 축이 모두 자릿수라 온도가 곧은 선으로 내려가요. 부피는 처음 1 cm³이던 곳의 배수예요. <b>VT³ = 일정, T ∝ 1/a</b>예요.',
        s: {k: 4}, b: {k: 0}, ui: {play: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '배경 복사의 온도가 30 K이던<br>때의 배수를 맞춰 보세요', p: '빛이 풀려난 때는 3000 K, 1배예요.',
            s: {k: 0}, b: {k: 0}, show: ['k'], ui: {play: 1, goal: 1, wait: 1}, btn: '확인하기', throw: m => { m.ui.wait = 0; return .9; }, ok: m => abs(TF(m.s) - 30) < .5,
            yes: '맞았어요. 100배예요', yp: '3000 K ÷ 30 K = 100이에요. 지금은 1100배이니 그때의 우주는 길이가 지금의 11분의 1이었어요.',
            no: m => `${kel(TF(m.s))}이에요. ${TF(m.s) > 30 ? '더 늘어나야' : '덜 늘어나야'} 해요.`,
          },
          {
            h: '열을 막고 늘릴 때 PV<sup>γ</sup>이 그대로인<br>γ는 빛에서 얼마일까요?', p: 'P는 T⁴에 비례하고 VT³은 그대로예요. 그래프는 두 축이 모두 자릿수예요.',
            s: {k: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {slope: 1}, after: {slope: 2}, then: m => { m.t = 0; }, ask: ['γ = 1', 'γ = 4/3', 'γ = 5/3'], ok: 1,
            yes: '맞았어요. 4/3이에요', yp: 'T가 V<sup>−1/3</sup>에 비례하니 P는 T⁴, 곧 V<sup>−4/3</sup>에 비례해요. 부피가 8배면 압력은 16분의 1이에요. γ가 4/3인 기체의 단열 팽창과 같은 식이에요.',
            why: ['온도가 그대로인 이상 기체의 값이에요. 열을 막으면 온도도 내려가요.', '', '단원자 이상 기체의 값이에요. 빛은 P = ⅓U/V이라 덜 가파르게 내려가요.'],
          },
          {
            h: '우주의 길이가 2배로 늘면<br>빛의 에너지 밀도는?', p: '같은 부피에 든 배경 복사의 에너지를 견줘요.',
            s: {k: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {thin: 1}, after: {thin: 2}, then: m => { m.t = 0; }, ask: ['4분의 1', '8분의 1', '16분의 1'], ok: 2,
            yes: '맞았어요. 16분의 1이에요', yp: '광자가 8분의 1로 드물어지고, 파장이 2배라 하나의 에너지도 절반이 돼요. ⅛ × ½ = 1/16이고, T⁴으로 셈해도 (½)⁴ = 1/16이에요.',
            why: ['넓이처럼 센 값이에요. 부피는 길이의 세제곱이에요.', '광자가 드물어진 것만 센 값이에요. 물질이라면 맞지만 빛은 하나의 에너지도 줄어요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) { const {ui} = m; back(g, w, h, m); if (ui.inflate) inflate(g, m, ui.inflate === 2); else if (ui.redden) redden(g, m); else if (ui.shape) shape(g, m); else if (ui.same) same(g, m); else if (ui.clearing) clearing(g, m); else if (ui.cosmic) cosmic(g, m); else if (ui.slope) slope(g, m, ui.slope === 2); else if (ui.thin) thin(g, m, ui.thin === 2); else play2(g, m); },
  };
  Flow.add('X33-04', {parts: [box1, cosmos]});
})();
