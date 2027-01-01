/* X32-01 상태 수와 온도: ① 나누기(알갱이 건너뛰기, 늘어놓기, 칸막이, 넓이, 462칸 지도, 바늘 봉우리) ② 온도(숫자 띠, 기울기, 한 알, 마주 본 두 곡선, 미는 벽).
   원자마다 좌우로만 떠는 진동자, 에너지는 크기가 같은 알갱이(k × 208 K)로 센다. 계산은 X32-01-model.js */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X32_01;
  const {min, max, abs, floor, round, PI, sin, cos, exp, log, sqrt, hypot} = Math, TAU = PI * 2;
  const ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
  /* 되풀이하는 움직임: K = [[초, 값], …] 사이를 부드럽게 지난다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    return mix(K[i][1], K[i + 1][1], ease((u - K[i][0]) / (K[i + 1][0] - K[i][0])));
  };
  const faint = (g, a, f) => { if (a < .01) return; g.save(); g.globalAlpha *= min(1, a); f(); g.restore(); };
  const card = (g, x, y, w, h, r = 12, c = 'rgba(255,255,255,.97)') => { g.save(); g.shadowColor = 'rgba(110,60,50,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, c); g.restore(); };
  /* 그림이 들어갈 자리와 좌우로 나누기 */
  const room = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 6 : 14), y = A.y0 + (small ? 2 : 12); return {x, y, w: w - (small ? 6 : 24) - x, h: h - (small ? 8 : 22) - y}; };
  const split = (m, k, R = room(m)) => { const gap = m.small ? 6 : 16, a = R.w * k; return [{...R, w: a}, {x: R.x + a + gap, y: R.y, w: R.w - a - gap, h: R.h}]; };
  const stack = (m, k, R = room(m)) => { const gap = m.small ? 6 : 14, a = R.h * k; return [{...R, h: a}, {x: R.x, y: R.y + a + gap, w: R.w, h: R.h - a - gap}]; };
  const pill = (g, m, t, x, y, c, o = {}) => pen.chip(g, t, x, y, m.small ? 13 : o.px || 16, {c, W: m.w, al: o.al, bg: o.bg});
  const word = (g, m, t, x, y, c = C.soft, o = {}) => pen.text(g, t, x, y, m.small ? o.ps || 13 : o.px || 15, {al: o.al, c, halo: o.halo ?? 0, w: o.w ?? 600, hc: o.hc});
  const poly = (f, a, b, n = 60) => Array.from({length: n + 1}, (_, i) => f(a + (b - a) * i / n));
  const rnd = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7) * 43758.5453; return v - floor(v); };
  const LC = C.plum, RC = C.green, TOT = C.blue, EN = '#a86400', ATOM = '#7b5a2e', HOT = C.red, GREY = '#8b97a2';
  const back = (g, w, h) => pen.fade(g, 0, 0, w, h, '#fbeeea', '#fdf9f6');
  const hex = (c, a) => { const v = parseInt(c.slice(1), 16); return `rgba(${v >> 16},${v >> 8 & 255},${v & 255},${a})`; };
  const coin = (g, x, y, r) => { pen.dot(g, x, y, r, '#b86f00'); pen.dot(g, x, y, r * .86, '#ffbf36'); if (r > 3) pen.dot(g, x - r * .3, y - r * .32, r * .24, '#fff1c4'); };
  const numb = v => (v >= 1e4 ? `${trim(v / 1e4, 1)}만` : num(v));

  /* ══ 1. 나누기 ══ 원자 한 줄: 기둥마다 용수철에 매인 원자 하나, 그 위에 가진 알갱이를 쌓는다 */
  const bed = (B, n, most, o = {}) => {
    const cw = min(B.w / n, o.cw || 84), W = cw * n, x0 = B.x + (B.w - W) / 2, base = max(4, cw * .09), yb = B.y + B.h - base, rb = min(cw * .2, B.h * .1), ym = yb - rb * 1.45, rc = min(cw * .25, (ym - rb - 4 - B.y - 4) / (2.06 * most)), top = ym - rb - 3 - rc * (2.06 * most + 1.2), cut = max(0, top - B.y); if (cut > 6 && !o.tall) return bed({...B, y: B.y + cut * .5, h: B.h - cut}, n, most, {...o, tall: 1});
    return {B, n, cw, W, x0, base, yb, rb, ym, rc, X: i => x0 + cw * (i + .5), Y: l => ym - rb - 3 - rc * (2.06 * l + 1)};
  };
  const tray = (g, G, i0, i1, c) => {
    const a = G.x0 + G.cw * i0, b = G.x0 + G.cw * i1, p = max(1, G.cw * .035);
    pen.box(g, a + p, G.B.y, b - a - 2 * p, G.B.h, G.cw * .14, hex(c, .1)); pen.box(g, a + p, G.yb, b - a - 2 * p, G.base, G.base * .4, c);
    for (let i = i0; i <= i1; i++) { const x = clamp(G.x0 + G.cw * i, a + p * 2, b - p * 2); pen.line(g, [[x, G.yb], [x, G.ym - G.rb * .9]], hex(c, .75), max(1.6, G.cw * .05)); }
  };
  const atom = (g, G, i, n, t, c = ATOM) => {
    const x0 = G.X(i), A = G.cw * .2 * sqrt((n + .12) / 6.12), x = x0 + (still ? 0 : A * sin(6.2 * t + i * 2.1)), y = G.ym, r = G.rb, e = G.cw * .46, N = 7, z = r * .42;
    for (const d of [-1, 1]) { const u = x0 + d * e, v = x + d * r * .8; pen.line(g, Array.from({length: N + 1}, (_, k) => [mix(u, v, k / N), y + (k === 0 || k === N ? 0 : k % 2 ? z : -z)]), '#93a0ab', max(1.1, G.cw * .024)); }
    pen.dot(g, x, y, r, c); pen.dot(g, x - r * .3, y - r * .32, r * .34, 'rgba(255,255,255,.6)');
  };
  /* q: n 원자마다의 알갱이, fly 건너가는 알갱이 [i, j, 지난 몫] */
  const coins = (g, G, q) => {
    const late = G.X ? Array(G.n).fill(0) : []; for (const f of q.fly || []) late[f[1]]++;
    for (let i = 0; i < G.n; i++) for (let l = 0; l < q.n[i] - late[i]; l++) coin(g, G.X(i), G.Y(l), G.rc);
    for (const [i, j, u, a, b] of q.fly || []) { const k = ease(u); coin(g, mix(G.X(i), G.X(j), k), mix(G.Y(a), G.Y(b), k) - sin(PI * k) * G.rc * 2.2, G.rc); }
  };
  const row = (g, G, q, t, cut) => { for (let i = 0; i < G.n; i++) atom(g, G, i, q.n[i], t); coins(g, G, q); void cut; };
  const pair = (g, G, L, q, t) => { tray(g, G, 0, L, LC); tray(g, G, L, G.n, RC); row(g, G, q, t); };
  const sum = (n, a, b) => { let s = 0; for (let i = a; i < b; i++) s += n[i]; return s; };
  /* 아무 원자에서나 아무 원자로: 줄 알갱이가 없으면 그대로(그것도 한 번으로 센다) */
  const pick = (n, lo, hi) => { const i = lo + floor(Math.random() * (hi - lo)), j0 = lo + floor(Math.random() * (hi - lo - 1)), j = j0 >= i ? j0 + 1 : j0; if (hi - lo < 2 || !n[i]) return null; n[i]--; n[j]++; return [i, j]; };
  const deal = (L, R, a, q = 6) => { const n = Array(L + R).fill(0); for (let k = 0; k < a; k++) n[(k * 2) % L]++; for (let k = 0; k < q - a; k++) n[L + (k * 2 + 1) % R]++; return n; };
  const start = (m, n) => { m.mem.q = {n: n.slice(), fly: []}; m.mem.c = 0; };
  const jump = (m, e, P, zones, each) => {
    const q = m.mem.q; if (!q) return; for (const f of q.fly) f[2] += e / min(.34, P * .8); q.fly = q.fly.filter(f => f[2] < 1);
    m.mem.c += e; if (m.mem.c < P) return; m.mem.c -= P;
    for (let k = 0; k < 12; k++) { const z = zones[floor(Math.random() * zones.length)], r = pick(q.n, z[0], z[1]); if (r) { q.fly.push([r[0], r[1], 0, q.n[r[0]], q.n[r[1]] - 1]); break; } }
    if (each) each(q);
  };
  /* 막대: 왼쪽이 가진 알갱이마다 */
  const bars = (g, m, Q, v, o = {}) => {
    const {small} = m, px = small ? 13 : 15, n = v.length, pl = small ? 8 : 20, pt = small ? 32 : 58, pb = small ? 34 : 56, W = Q.w - pl * 2, bw = W / n, y0 = Q.y + Q.h - pb, H = Q.h - pt - pb, hi = o.hi || max(...v), X = i => Q.x + pl + bw * (i + .5), Y = k => y0 - H * k / hi;
    card(g, Q.x, Q.y, Q.w, Q.h); word(g, m, o.title, Q.x + (small ? 8 : 18), Q.y + (small ? 14 : 26), o.tc || TOT, {al: 'left'});
    v.forEach((k, i) => {
      const on = o.on === i, c = o.on == null || on ? TOT : hex(TOT, .34); if (o.slot) pen.box(g, X(i) - bw * .36, Y(o.slot[i]), bw * .72, y0 - Y(o.slot[i]), 2, '#edf0f4'); if (k > 0) pen.box(g, X(i) - bw * .36, Y(k), bw * .72, y0 - Y(k), 2, c);
      pen.text(g, `${i}`, X(i), y0 + (small ? 9 : 15), px, {halo: 0, c: on ? EN : C.soft, w: on ? 700 : 500});
      if (o.val && k > 0 && (o.val === 2 || on || !o.few)) pen.text(g, o.val === 2 ? o.txt(i) : numb(k), X(i), Y(k) - (small ? 8 : 12), px, {halo: 3, c: TOT, w: 600});
    });
    pen.line(g, [[Q.x + pl, y0], [Q.x + Q.w - pl, y0]], GREY, 1.6); word(g, m, small ? '왼쪽의 알갱이' : '왼쪽이 가진 알갱이 (개)', Q.x + Q.w / 2, Q.y + Q.h - (small ? 10 : 18), EN);
    return {X, Y, bw, y0};
  };
  const WAY = (s, a = round(s.a)) => M.ways(round(s.L), a) * M.ways(3, 6 - a), ALL = s => M.all(round(s.L), 3, 6);
  const names = (g, m, G, L) => { const y = G.B.y - (m.small ? 11 : 18); word(g, m, '왼쪽', (G.x0 + G.X(L - 1) + G.cw / 2) / 2, y, LC, {px: 16}); word(g, m, '오른쪽', (G.X(L) - G.cw / 2 + G.x0 + G.W) / 2, y, RC, {px: 16}); };
  const pairBox = (m, B, k = .78) => { const h = min(B.h * (m.small ? .84 : k), m.small ? 200 : 330); return {x: B.x, y: B.y + (B.h - h) / 2 + (m.small ? 9 : 14), w: B.w, h: h - (m.small ? 4 : 10)}; };

  /* 1-1. 알갱이가 건너뛴다. 답: 200쌍을 함께 세기 */
  const first = (g, m, done) => {
    const {small, mem} = m, R = room(m), [A, B] = done ? split(m, small ? .5 : .52) : [R], G = bed(pairBox(m, A), 6, 6, {cw: small ? 46 : 92}); pair(g, G, 3, mem.q, m.t); names(g, m, G, 3);
    if (done) { const H = mem.hist; bars(g, m, B, H, {title: small ? '5000쌍을 센 수' : '같은 짝 5000쌍을 함께 센 횟수', hi: max(60, ...H), on: null}); }
  };
  /* 1-2. 나누는 방법을 하나씩 */
  const NINE = M.list(6, 6), TEN = M.list(3, 3), spots = n => n.flatMap((k, i) => Array.from({length: k}, (_, l) => [i, l]));
  const mini = (g, x, y, w, h, n, c, on, most = 3) => { const k = n.length, cw = w / (k + .5), r = min(cw * .4, h * .8 / (2 * (most + .6))), yb = y + h * .88; pen.box(g, x, y, w, h, 5, on ? '#fff3d6' : '#fff'); n.forEach((v, i) => { const X = x + cw * (i + .75); pen.box(g, X - cw * .4, yb, cw * .8, max(2, h * .035), 1, c); for (let l = 0; l < v; l++) coin(g, X, yb - r * (2.05 * l + 1) - 1, r); }); };
  const listing = (g, m) => {
    const {small} = m, R = room(m), [A, B] = split(m, small ? .34 : .36), P = .62, u = still ? 99 : m.t % (P * 10 + 2.4), k = min(9, floor(u / P)), z = still ? 1 : ease((u - k * P) / (P * .55)), G = bed(pairBox(m, A, .62), 3, 3, {cw: small ? 42 : 92}); tray(g, G, 0, 3, LC);
    const now = TEN[k], from = spots(TEN[max(0, k - 1)]), to = spots(now); now.forEach((n, i) => atom(g, G, i, n, m.t)); to.forEach((p, c) => { const q = from[c]; coin(g, mix(G.X(q[0]), G.X(p[0]), z), mix(G.Y(q[1]), G.Y(p[1]), z) - sin(PI * z) * G.rc * (q[0] === p[0] && q[1] === p[1] ? 0 : 1.6), G.rc); });
    const pt = small ? 30 : 52, gp = small ? 5 : 12, cw = (B.w - gp * 6) / 5, ch = min((B.h - pt - gp * 2) / 2, cw * 1.3); B.h = pt + 2 * (ch + gp) + (small ? 2 : 6); B.y = R.y + (R.h - B.h) / 2; card(g, B.x, B.y, B.w, B.h); word(g, m, '나누는 방법', B.x + gp * 1.5, B.y + pt / 2, LC, {al: 'left'}); pen.text(g, `${k + 1}가지`, B.x + B.w - gp * 1.5, B.y + pt / 2, small ? 15 : 20, {al: 'right', halo: 0, c: k < 9 ? hex(LC, .55) : LC, w: 700});
    TEN.forEach((n, i) => { const x = B.x + gp + (cw + gp) * (i % 5), y = B.y + pt + (ch + gp) * floor(i / 5); pen.box(g, x - 1.2, y - 1.2, cw + 2.4, ch + 2.4, 6, i === k ? '#f0a020' : '#ebe3ea'); if (i <= k) mini(g, x, y, cw, ch, n, LC, i === k); else pen.box(g, x, y, cw, ch, 5, '#faf7fa'); });
  };
  /* 1-3. 한 줄로 세운 알갱이와 칸막이 */
  const CUTS = [[1, 1, 1], [2, 0, 1], [0, 2, 1], [0, 0, 3], [1, 2, 0], [3, 0, 0]];
  const slots = n => { const o = [], w = []; let p = 0; n.forEach((v, i) => { for (let k = 0; k < v; k++) o.push(p++); if (i < n.length - 1) w.push(p++); }); return {o, w}; };
  const cutting = (g, m) => {
    const {small} = m, R = room(m), P = 1.5, t = still ? .9 * P : m.t % (P * 6), k = floor(t / P), z = ease((t - k * P) / .55), a = CUTS[(k + 5) % 6], b = CUTS[k], A = slots(a), D = slots(b), s = min((R.w - 20) / 5.6, R.h * (small ? .26 : .22), 92), x0 = R.x + R.w / 2 - s * 2.5, y = R.y + s * .5 + (small ? 24 : 58), X = p => x0 + s * (p + .5), zz = still ? 1 : z;
    const wl = A.w.map((p, i) => X(mix(p, D.w[i], zz))), gy = y + s * .5, top = gy + (small ? 30 : 58), G = bed({x: R.x, y: top, w: R.w, h: R.y + R.h - top}, 3, 3, {cw: small ? 66 : 120});
    const ed = [x0, ...wl, x0 + s * 5]; for (let i = 0; i < 3; i++) pen.area(g, [[ed[i], gy], [ed[i + 1], gy], [G.X(i) + G.cw * .45, top], [G.X(i) - G.cw * .45, top]], hex('#f0a020', i % 2 ? .13 : .22));
    for (let i = 0; i < 5; i++) { pen.box(g, X(i) - s * .46, y - s * .46, s * .92, s * .92, 7, '#fff'); g.strokeStyle = '#dccbc6'; g.lineWidth = 1.5; g.stroke(); }
    tray(g, G, 0, 3, LC); b.forEach((n, i) => atom(g, G, i, n, m.t)); const from = spots(a), to = spots(b); to.forEach((p, c) => { const q = from[c]; coin(g, mix(G.X(q[0]), G.X(p[0]), zz), mix(G.Y(q[1]), G.Y(p[1]), zz), G.rc); });
    A.o.forEach((p, i) => coin(g, X(mix(p, D.o[i], zz)), y, s * .28)); wl.forEach((x, i) => { const up = A.w[i] === D.w[i] ? 0 : sin(PI * zz) * s * .24; pen.box(g, x - s * .09, y - s * .44 - up, s * .18, s * .88, 3, LC); });
    word(g, m, small ? '칸막이 2개의 자리' : '다섯 자리 중 칸막이 2개의 자리 고르기', R.x + R.w / 2, R.y + (small ? 7 : 12), LC, {px: 17});
    if (!small || G.x0 > 80) word(g, m, '원자마다의 몫', G.x0 - (small ? 8 : 22), G.yb - G.B.h * .5, EN, {al: 'right', px: 16});
  };
  /* 1-4. 가지 수를 곱하면 네모의 넓이 */
  const area = (g, m) => {
    const {small} = m, [A, B] = split(m, small ? .52 : .46), P = .98, t = still ? 3.9 : m.t % (P * 7 + 2), k = min(6, floor(t / P)), z = still ? 1 : ease((t - k * P) / .42), v = M.all(3, 3, 6), pa = i => M.ways(3, i), pb = i => M.ways(3, 6 - i), j = max(0, k - 1), cw = mix(pa(j), pa(k), z), ch = mix(pb(j), pb(k), z), pt = small ? 50 : 84, s = min((A.h - pt - (small ? 8 : 20)) / 28, (A.w - (small ? 24 : 50)) / 28), x = A.x + (A.w - 28 * s) / 2 + (small ? 4 : 8), y = A.y + pt;
    card(g, A.x, A.y, A.w, A.h); const px = small ? 13.5 : 18, T = [[`왼쪽 ${pa(k)}`, LC], [' × ', C.soft], [`오른쪽 ${pb(k)}`, RC], [' = ', C.soft], [`${v[k]}`, TOT]], wd = T.map(q => pen.wide(g, q[0], px, 700)); let u = A.x + (A.w - wd.reduce((a, b) => a + b, 0)) / 2; T.forEach((q, i) => { pen.text(g, q[0], u, A.y + (small ? 16 : 30), px, {al: 'left', halo: 0, c: q[1], w: 700}); u += wd[i]; });
    word(g, m, `알갱이 ${k}개와 ${6 - k}개`, A.x + A.w / 2, A.y + (small ? 34 : 58), EN);
    pen.box(g, x, y - (small ? 4 : 7), cw * s, small ? 3 : 5, 1, LC); pen.box(g, x - (small ? 4 : 7), y, small ? 3 : 5, ch * s, 1, RC); g.save(); g.beginPath(); g.rect(x, y, cw * s, ch * s); g.clip(); g.beginPath(); for (let i = 0; i < Math.ceil(cw); i++) for (let l = 0; l < Math.ceil(ch); l++) g.rect(x + i * s + s * .08, y + l * s + s * .08, s * .84, s * .84); g.fillStyle = hex(TOT, .78); g.fill(); g.restore();
    const h = v.map((q, i) => (i < k ? q : i === k ? q * z : 0)); bars(g, m, B, h, {title: small ? '곱한 수' : '곱한 방법의 수', hi: 100, slot: v, on: k, val: 2, txt: i => (i === k && z < .8 ? '' : v[i])});
  };
  /* 1-5. 462가지 지도: 칸 하나가 상태 하나 */
  const PL = Array.from({length: 7}, (_, a) => M.list(3, a)), SP = PL.map(l => new Map(l.map((s, i) => [String(s), i])));
  const cell = n => { const a = sum(n, 0, 3), b = 6 - a; return [a, SP[a].get(String(n.slice(0, 3))) * PL[b].length + SP[b].get(String(n.slice(3)))]; };
  const mapAll = (g, m) => {
    const {small, mem} = m, [A, B] = stack(m, small ? .35 : .4), v = M.all(3, 3, 6), G = bed({...A, y: A.y + 2, h: A.h - 2}, 6, 6, {cw: small ? 40 : 74}); pair(g, G, 3, mem.q, m.t);
    if (!small) { word(g, m, '왼쪽', G.x0 - 14, G.yb - 22, LC, {al: 'right', px: 16}); word(g, m, '오른쪽', G.x0 + G.W + 14, G.yb - 22, RC, {al: 'left', px: 16}); }
    card(g, B.x, B.y, B.w, B.h); const pb = small ? 34 : 54, s = min((B.h - pb - (small ? 8 : 16)) / 17, (B.w - 30) / 7 / 7), pw = (B.w - (small ? 12 : 30)) / 7, y0 = B.y + B.h - pb, X = a => B.x + (small ? 6 : 15) + pw * (a + .5) - 3 * s, now = cell(mem.q.n);
    g.beginPath(); v.forEach((n, a) => { const x = X(a); for (let i = 0; i < n; i++) g.rect(x + (i % 6) * s + s * .07, y0 - (floor(i / 6) + 1) * s + s * .07, s * .86, s * .86); }); g.fillStyle = hex(TOT, .3); g.fill();
    const at = (a, i) => [X(a) + (i % 6) * s, y0 - (floor(i / 6) + 1) * s]; for (const [a, i, t0] of mem.seen) { const [x, y] = at(a, i); pen.box(g, x + s * .07, y + s * .07, s * .86, s * .86, 1, hex(TOT, clamp(1 - (m.t - t0) / 14, .45, 1))); }
    const [x, y] = at(...now); pen.dot(g, x + s / 2, y + s / 2, s * 1.05, '#fff'); pen.dot(g, x + s / 2, y + s / 2, s * .82, HOT);
    v.forEach((n, a) => { pen.text(g, `${a}개`, X(a) + 3 * s, y0 + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: a === now[0] ? EN : C.soft, w: a === now[0] ? 700 : 500}); pen.text(g, `${n}가지`, X(a) + 3 * s, y0 + (small ? 25 : 37), small ? 13 : 15, {halo: 0, c: TOT, w: a === now[0] ? 700 : 500}); });
  };
  /* 1-6. 커지면 바늘 */
  const crowd = (g, x, y, W, N, c) => { const H = W * .62, cols = sqrt(3 * N), s = W / max(3.4, cols), rows = N / cols; pen.box(g, x, y, W, H, 8, hex(c, .13)); if (s < 2.6) faint(g, clamp((2.9 - s) / 1.4, 0, 1), () => pen.box(g, x + 3, y + 3, W - 6, H - 6, 6, hex(c, .5))); if (s > 1.4) { const a = round(cols), b = max(1, round(rows)), r = min(s * .36, 9); faint(g, clamp((s - 1.4) / .8, 0, 1), () => { g.beginPath(); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const X = x + W / 2 + (i - (a - 1) / 2) * min(s, (W - 8) / a), Y = y + H / 2 + (j - (b - 1) / 2) * min(s, (H - 8) / b); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); } g.fillStyle = c; g.fill(); }); } };
  const needle = (g, m, N, o = {}) => {
    const {small} = m, [A, B] = split(m, small ? .27 : .26), W = min(A.w, small ? 96 : 200), H = W * .62, x = A.x + (A.w - W) / 2, y1 = A.y + A.h / 2 - H - (small ? 4 : 10); crowd(g, x, y1, W, N, LC); crowd(g, x, y1 + H + (small ? 3 : 6), W, N, RC); word(g, m, '왼쪽', x + W / 2, y1 - (small ? 11 : 18), LC, {px: 16}); word(g, m, '오른쪽', x + W / 2, y1 + 2 * H + (small ? 15 : 25), RC, {px: 16});
    card(g, B.x, B.y, B.w, B.h); const pl = small ? 14 : 30, pt = small ? 44 : 84, pb = small ? 34 : 58, X = f => B.x + pl + (B.w - 2 * pl) * f, y0 = B.y + B.h - pb, Y = v => y0 - (B.h - pt - pb) * v, q = poly(u => { const f = .5 + .5 * Math.sign(u) * abs(u) ** 3; return [X(f), Y(M.shape(N, clamp(f, 1e-6, 1 - 1e-6)))]; }, -1, 1, 220);
    pen.area(g, [[X(0), y0], ...q, [X(1), y0]], hex(TOT, .22)); pen.line(g, [[X(0), y0], [X(1), y0]], GREY, 1.8); pen.line(g, q, TOT, small ? 2.4 : 3.6); for (const f of [0, .5, 1]) pen.text(g, `${f * 100}%`, X(f), y0 + (small ? 10 : 16), small ? 13 : 15, {halo: 0, c: C.soft, al: f ? (f === 1 ? 'right' : 'center') : 'left'}); word(g, m, '왼쪽이 가진 몫', X(.5), B.y + B.h - (small ? 9 : 18), EN);
    const w = M.width(N), yw = Y(.607); if (w * (B.w - 2 * pl) > 5) pen.span(g, X(.5 - w), yw, X(.5 + w), yw, HOT, small ? 1.8 : 3, small ? 3 : 6); faint(g, o.a ?? 1, () => { pill(g, m, `한쪽 원자 ${o.name}`, X(.5), B.y + (small ? 15 : 27), C.ink, {px: 17}); const tx = `흩어짐 ±${o.pct || trim(w * 100, w < .1 ? 1 : 0)}%`; if (w > .12) pill(g, m, tx, X(.5), yw + (small ? 17 : 30), HOT); else pill(g, m, tx, X(.5) + max(w * (B.w - 2 * pl), 4) + (small ? 10 : 20), yw - (small ? 0 : 2), HOT, {al: 'left'}); });
    if (o.dot != null) { const f = clamp(.5 + o.dot * w, .01, .99); pen.dot(g, X(f), Y(M.shape(N, f)), small ? 5.5 : 9, '#fff'); pen.dot(g, X(f), Y(M.shape(N, f)), small ? 4 : 7, EN); }
  };
  const growing = (g, m) => { const t = still ? 4.2 : m.t % 9, z = key(t, [[0, 0], [1.9, 0], [3.1, 2], [5, 2], [6.2, 4], [8.4, 4], [9, 0]]), i = round(z / 2), a = 1 - clamp((abs(z - i * 2) - .02) / .3, 0, 1); needle(g, m, 3 * 10 ** z, {name: ['3개', '300개', '3만 개'][i], a}); };
  const fluct = t => .62 * sin(t * 1.3) + .5 * sin(t * 2.17 + 1) + .36 * sin(t * 3.7 + 2);
  /* 문제 1: 원자 넷에 다섯 개 */
  const F4 = M.list(4, 5);
  const four = (g, m, done) => {
    const {small, mem} = m, [A, B] = done ? split(m, small ? .4 : .38) : [room(m)], G = bed(pairBox(m, A, .7), 4, 5, {cw: small ? (done ? 36 : 56) : 92}); tray(g, G, 0, 4, LC); row(g, G, mem.q, m.t); if (!done) return;
    card(g, B.x, B.y, B.w, B.h); const pt = small ? 26 : 46, gp = small ? 2 : 5, cw = (B.w - gp * 9 - 6) / 8, ch = (B.h - pt - gp * 8) / 7, k = still ? 56 : min(56, floor(m.t / .07)); word(g, m, '나누는 방법', B.x + (small ? 8 : 16), B.y + pt / 2, LC, {al: 'left'}); pen.text(g, `${k}가지`, B.x + B.w - (small ? 8 : 16), B.y + pt / 2, small ? 15 : 20, {al: 'right', halo: 0, c: k < 56 ? hex(LC, .55) : LC, w: 700}); F4.forEach((n, i) => { if (i < k) mini(g, B.x + 3 + gp + (cw + gp) * (i % 8), B.y + pt + (ch + gp) * floor(i / 8), cw, ch, n, LC, 0, 5); });
  };
  /* 문제 3: 상태 하나와 상태 하나 */
  const twoStates = (g, m, done) => { const {small} = m, D = split(m, .5); [[6, 0, 0, 0, 0, 0], [1, 1, 1, 1, 1, 1]].forEach((n, i) => { const G = bed(pairBox(m, D[i], .7), 6, 6, {cw: small ? 30 : 64}); pair(g, G, 3, {n}, m.t); pill(g, m, done ? '462번에 1번' : i ? '상태 ㄴ' : '상태 ㄱ', G.x0 + G.W / 2, G.B.y - (small ? 12 : 22), done ? HOT : C.ink, {px: 18}); }); };

  const WS = (L, a) => exp(M.S(L, a));
  const share = {
    k: '나누기', nick: '에너지 나누기', s: {a: 3, L: 3}, b: {a: 3, L: 3}, act: 'a', cols: '1fr 1.1fr 1.05fr 1fr',
    n: {
      L: {i: 1, at: [0, 0], n: '왼쪽 원자', u: '개', min: 1, max: 6, step: 1, c: ATOM},
      a: {i: 1, at: [0, 1], n: '왼쪽 알갱이', u: '개', min: 0, max: 6, step: 1, c: EN},
      WA: {at: [1, 0], n: '왼쪽 방법의 수', u: '가지', c: LC, f: s => WS(s.L, s.a), e: s => { const L = round(s.L), a = round(s.a); return `${tint(EN, a)}개를 원자 ${tint(ATOM, L)}개에`; }},
      WB: {at: [1, 1], n: '오른쪽 방법의 수', u: '가지', c: RC, f: s => WS(3, 6 - s.a), e: s => `${6 - round(s.a)}개를 원자 3개에`},
      W: {at: [2, .5], n: '전체 방법의 수', u: '가지', c: TOT, f: s => WS(s.L, s.a) * WS(3, 6 - s.a), e: s => `${tint(LC, num(M.ways(round(s.L), round(s.a))))} × ${tint(RC, num(M.ways(3, 6 - round(s.a))))}`},
      p: {at: [3, .5], n: '보게 될 비율', u: '%', d: 1, c: HOT, lo: () => 0, f: s => 100 * WS(s.L, s.a) * WS(3, 6 - s.a) / WS(s.L + 3, 6), e: s => `${tint(TOT, num(WAY(s)))} ÷ 모두 ${num(M.ways(round(s.L) + 3, 6))}`},
    },
    l: [['L', 'WA'], ['a', 'WA'], ['a', 'WB'], ['WA', 'W', '짝짓기'], ['WB', 'W'], ['W', 'p', '모두 똑같이 자주']],
    steps: [
      {
        k: '예상', h: '알갱이 6개를 나눠 가지면<br>어떤 모습이 가장 자주 보일까요?', p: '떨리는 원자 셋씩 두 덩어리가 붙어 있어요. 에너지 알갱이 6개가 아무 원자로나 건너뛰어요. 원자는 좌우로만 떤다고 볼게요.',
        s: {a: 3, L: 3}, show: [], lit: [], fix: 1, ui: {first: 1}, ask: ['한쪽에 모두 몰린 모습', '반반에 가까운 모습', '어느 모습이나 비슷하다'],
        a: {h: '반반에 가까운 모습이<br>가장 자주 보여요', show: [], ui: {first: 2}, p: ['몰리는 때도 있지만 드물어요. 골고루 나누라고 시킨 것도 아닌데 왜 그럴까요?', '맞아요. 골고루 나누라고 시킨 것도 아닌데 왜 그럴까요?', '아무 데로나 건너뛰니 비슷할 것 같지요. 그런데 세어 보면 가운데가 높아요.']}, go: '왜 그럴까요?',
      },
      {
        k: '세기', h: '알갱이 3개를 원자 셋에<br>나누는 방법은 10가지예요', p: '한 원자가 다 가질 수도 있고 하나씩 나눠 가질 수도 있어요. 알갱이는 서로 구별되지 않으니 원자마다 몇 개인지만 세요.',
        s: {a: 3, L: 3}, show: ['WA'], lit: ['L', 'a', 'WA'], fix: 1, ui: {list: 1},
      },
      {
        k: '칸막이', h: '칸막이를 꽂을 자리만<br>고르면 돼요', p: '알갱이 3개와 칸막이 2개를 한 줄로 세우면 원자마다의 몫이 정해져요. 다섯 자리에서 두 자리를 고르니 5 × 4 ÷ 2 = 10가지예요. <b>Ω = (q+N−1)! ÷ (q!(N−1)!)</b>',
        s: {a: 3, L: 3}, show: ['WA'], lit: ['L', 'a', 'WA'], fix: 1, ui: {cut: 1},
      },
      {
        k: '짝짓기', h: '양쪽의 방법은<br>서로 곱해져요', p: '왼쪽 방법 하나마다 오른쪽 방법을 모두 짝지을 수 있어요. 그래서 전체는 네모의 넓이예요. 한쪽으로 몰리면 길쭉해지고, 3개씩이면 10 × 10으로 가장 넓어요.',
        s: {a: 3, L: 3}, show: ['WA', 'WB', 'W'], lit: ['a', 'WA', 'WB', 'W'], fix: 1, ui: {area: 1},
      },
      {
        k: '똑같이', h: '462가지는 하나하나<br>똑같이 자주 나와요', p: '작은 칸 하나가 나누는 방법 하나예요. 빨간 점은 어느 칸이나 똑같이 자주 들러요. 3개씩인 칸이 100개로 가장 많으니 약 22%나 보이는 거예요.',
        s: {a: 3, L: 3}, fix: 1, ui: {map: 1},
      },
      {
        k: '크게', h: '원자가 많아지면<br>봉우리가 바늘처럼 좁아져요', p: '원자가 100배가 되면 흩어지는 정도는 10분의 1이 돼요. 진짜 물체에는 원자가 10²²개쯤 있어서 1000억분의 1보다도 좁아요. 그래서 늘 가장 많은 자리만 보여요.',
        s: {a: 3, L: 3}, show: [], lit: [], fix: 1, ui: {big: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const a = round(s.a), v = ALL(s), t = max(...v); return v[a] === t ? `왼쪽이 ${a}개를 가질 때<br>${num(t)}가지로 가장 많아요` : `왼쪽이 ${a}개를 가지면<br>${num(v[a])}가지예요`; }, p: '막대를 좌우로 끌어 에너지를 나눠 보세요. 왼쪽 원자가 많아지면 봉우리도 왼쪽이 많이 갖는 쪽으로 옮겨 가요. 오른쪽 원자는 늘 3개예요. <b>Ω = Ω₁ × Ω₂</b>',
        s: {a: 2, L: 3}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '원자 4개가 알갱이 5개를<br>나누는 방법은 몇 가지일까요?', p: '알갱이 5개와 칸막이 3개를 한 줄로 세운다고 생각해 보세요.',
            s: {a: 5, L: 4}, b: {a: 5, L: 4}, show: [], lit: [], keep: 1, fix: 1, ui: {four: 1}, after: {four: 2}, then: m => { m.t = 0; }, ask: ['20가지', '56가지', '1024가지'], ok: 1,
            yes: '맞았어요. 56가지예요', yp: '여덟 자리에서 칸막이 세 자리를 골라요. 8 × 7 × 6 ÷ (3 × 2 × 1) = 56가지예요.',
            why: ['원자 수와 알갱이 수를 곱했어요. 한 원자가 여러 개를 가질 수도 있어요.', '', '알갱이마다 이름표가 있다고 센 4⁵이에요. 에너지 알갱이는 서로 바꿔도 같은 모습이에요.'],
          },
          {
            h: '왼쪽 원자가 5개면<br>몇 개를 가질 때가 가장 많을까요?', p: '오른쪽 원자는 3개, 알갱이는 모두 6개예요. 양쪽 방법의 수를 곱해 견주고 확인을 눌러 보세요.',
            s: {a: 2, L: 5}, b: {a: 2, L: 5}, show: ['WA', 'WB'], lit: ['a', 'WA', 'WB'], fix: ['L'], ui: {free: 1, hide: 1}, after: {hide: 0}, btn: '확인하기', ok: m => round(m.s.a) === 4, no: m => (round(m.s.a) < 4 ? '왼쪽에 하나 더 주면 곱한 수가 더 커져요.' : '왼쪽이 너무 많이 가졌어요. 하나 돌려주면 곱한 수가 더 커져요.'),
            yes: '맞았어요. 4개일 때예요', yp: '70 × 6 = 420가지예요. 3개일 때는 35 × 10 = 350, 5개일 때는 126 × 3 = 378이에요. 원자가 많은 쪽이 에너지도 많이 가져요.',
          },
          {
            h: '상태 ㄱ은 상태 ㄴ보다<br>드물게 나올까요?', p: 'ㄱ은 맨 왼쪽 원자가 여섯 개를 다 가진 상태, ㄴ은 모두 하나씩 가진 상태예요. 상태 하나와 상태 하나를 견줘요.',
            s: {a: 3, L: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, ask: ['ㄱ이 훨씬 드물다', '둘이 똑같이 나온다', 'ㄱ이 더 자주 나온다'], ok: 1,
            yes: '맞았어요. 둘 다 462번에 1번이에요', yp: '상태 하나하나는 언제나 똑같이 나와요. 몰린 모습이 드문 까닭은 그렇게 생긴 상태가 몇 가지뿐이기 때문이에요.',
            why: ['모습과 상태를 섞었어요. 3개씩인 모습은 100가지를 합친 것이고, ㄴ은 그 가운데 하나일 뿐이에요.', '', '몰린 상태를 더 좋아하지도 않아요. 알갱이는 아무 데로나 건너뛰어요.'],
          },
          {
            h: '원자가 1만 배 많아지면<br>흩어지는 정도는 어떻게 될까요?', p: '한쪽에 원자가 300개일 때는 왼쪽의 몫이 50%에서 ±2.9%쯤 흩어져요.',
            s: {a: 3, L: 3}, show: [], lit: [], keep: 1, fix: 1, ui: {wide: 1}, after: {wide: 2}, then: m => { m.t = 0; }, ask: ['그대로', '100분의 1', '1만분의 1'], ok: 1,
            yes: '맞았어요. ±0.029%예요', yp: '흩어지는 정도는 원자 수의 제곱근에 반비례해요. √10000 = 100이니 100분의 1이에요.',
            why: ['크기가 커질수록 봉우리는 좁아졌어요.', '', '원자 수에 그대로 반비례하지는 않아요. 100배일 때 10분의 1이었어요.'],
          },
        ],
      },
    ],
    enter(m) {
      const {ui, mem} = m; m.mem = {c: 0, seen: []}; void mem; if (ui.first) this.seed(m); else if (ui.map) start(m, [1, 1, 1, 2, 0, 1]); else if (ui.four) start(m, [2, 1, 0, 2]); else if (ui.free) start(m, deal(round(m.s.L), 3, round(m.s.a)));
    },
    seed(m) { start(m, [1, 0, 1, 2, 1, 1]); m.mem.hist = Array(7).fill(0); m.mem.set = Array.from({length: 5000}, () => { const a = NINE[floor(Math.random() * NINE.length)]; return a.slice(); }); for (const n of m.mem.set) m.mem.hist[sum(n, 0, 3)]++; if (still) m.mem.hist = M.all(3, 3, 6); },
    tick(m, e) {
      const {ui, mem} = m; if (!mem.q || (still && !ui.free)) return;
      if (ui.first) jump(m, e, .42, [[0, 6]], ui.first === 2 && mem.hist ? () => { for (const n of mem.set) { for (let k = 0; k < 3; k++) pick(n, 0, 6); mem.hist[sum(n, 0, 3)]++; } } : null);
      else if (ui.map) jump(m, e, .36, [[0, 6]], q => { mem.seen.push([...cell(q.n), m.t]); if (mem.seen.length > 70) mem.seen.shift(); });
      else if (ui.four) jump(m, e, .5, [[0, 4]]);
      else if (ui.free) { const L = round(m.s.L), a = round(m.s.a); if (mem.q.n.length !== L + 3 || sum(mem.q.n, 0, L) !== a) start(m, deal(L, 3, a)); if (!still) jump(m, e, .45, [[0, L], [L, L + 3]]); }
    },
    view(m) { return split(m, m.small ? .5 : .52); },
    knobs(m) { if (!m.ui.free || m.ui.hide || !m.mem.at) return []; const k = m.mem.at; return [{id: 'a', x: k.x, y: k.y, w: k.w, h: k.h}]; },
    pull(m, id, x) { const k = m.mem.at; m.set({a: clamp(round((x - k.x0) / k.bw), 0, 6)}, 'a'); },
    draw(g, w, h, m) {
      const {ui, mem, small, s} = m; back(g, w, h); if (!mem.q || (!ui.first && !ui.map && !ui.four && mem.q.n.length !== round(s.L) + 3)) start(m, deal(round(s.L), 3, round(s.a))); if (ui.first) first(g, m, ui.first === 2); else if (ui.list) listing(g, m); else if (ui.cut) cutting(g, m); else if (ui.area) area(g, m); else if (ui.map) mapAll(g, m); else if (ui.big) growing(g, m); else if (ui.four) four(g, m, ui.four === 2); else if (ui.two) twoStates(g, m, ui.two === 2);
      else if (ui.wide) { const z = ui.wide === 1 ? 0 : still ? 1 : ease((m.t - .4) / 1.6), t = still ? 0 : m.t; needle(g, m, 300 * 10 ** (4 * z), {name: z < .5 ? '300개' : '300만 개', a: ui.wide === 2 ? abs(2 * z - 1) ** 2 : 1, pct: z < .5 ? '2.9' : '0.029', dot: fluct(t)}); }
      else { const [A, B] = this.view(m), L = round(s.L), a = round(s.a), v = ALL(s), G = bed(pairBox(m, A), L + 3, 6, {cw: small ? 30 : 66}); pair(g, G, L, mem.q, m.t); names(g, m, G, L);
        if (ui.hide) { bars(g, m, B, v.map(() => 0), {title: '전체 방법의 수', hi: 1, on: a}); pen.text(g, '?', B.x + B.w / 2, B.y + B.h * .46, small ? 40 : 80, {halo: 0, c: TOT, w: 700}); }
        else { const K = bars(g, m, B, v, {title: '전체 방법의 수', hi: max(...v) * 1.02, on: a, val: 1, few: small || L > 3}); mem.at = {x: K.X(a), y: (K.Y(v[a]) + K.y0) / 2, w: K.bw / 2, h: max(26, (K.y0 - K.Y(v[a])) / 2 + 8), x0: K.X(0), bw: K.bw}; if (ui.free && !m.done && (!m.used || m.hot || m.hold)) { const y = K.y0 + (small ? 9 : 15), d = small ? 6 : 10; for (const q of [-1, 1]) if (a + q >= 0 && a + q <= 6) pen.area(g, [[K.X(a) + q * (d + (small ? 5 : 9)), y], [K.X(a) + q * d, y - (small ? 4 : 6)], [K.X(a) + q * d, y + (small ? 4 : 6)]], EN); } } }
    },
  };

  /* ══ 2. 온도 ══ 왼쪽 덩어리(원자 L 개)와 오른쪽 덩어리(원자 300개)가 알갱이 400개를 나눈다. 색은 온도(푸름 → 붉음) */
  const QQ = 400, NB = 300, TA = s => M.T(s.L, s.a), TB = s => M.T(NB, QQ - s.a), SS = s => M.S(s.L, s.a) + M.S(NB, QQ - s.a);
  const heatCol = T => { const u = clamp(log(T / 150) / log(723 / 150), -.25, 1.25), P = [[60, 120, 200], [150, 168, 205], [226, 150, 130], [214, 66, 40]], k = clamp((u + .1) / 1.2, 0, 1) * 3, i = min(2, floor(k)), f = k - i; return P[i].map((v, j) => round(mix(v, P[i + 1][j], f))); };
  const css = (c, a = 1) => `rgba(${c.join()},${a})`;
  const kel = (T, d = 0) => `${num(d ? T : round(T), d)} K`;
  /* 원자 격자 덩어리. amp 는 원자마다의 에너지의 제곱근에 비례 */
  const lump = (g, x, y, cols, rows, p, T, e, t, o = {}) => {
    const c = o.c || heatCol(T), W = cols * p, H = rows * p, A = still ? 0 : p * .3 * sqrt(min(e, 3.4) / 3.4); card(g, x - p * .5, y - p * .5, W + p, H + p, p, css(c, .22)); pen.box(g, x - p * .5, y - p * .5, W + p, H + p, p, '#fff'); pen.box(g, x - p * .5, y - p * .5, W + p, H + p, p, css(c, .3)); g.beginPath(); const r = p * .3;
    for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { if (o.N && i * rows + j >= o.N) break; const X = x + p * (i + .5) + A * sin(7.5 * t + i * 1.9 + j * 2.7 + i * j * .7), Y = y + p * (j + .5); g.moveTo(X + r, Y); g.arc(X, Y, r, 0, 7); } g.fillStyle = css(c.map(v => round(v * .82))); g.fill();
  };
  /* 온도계 */
  const thermo = (g, m, x, y, h, T, o = {}) => { const {small} = m, r = small ? 5 : 9, k = clamp(T / 800, 0, 1), c = css(heatCol(T)); pen.box(g, x - r * .62 - 1.5, y - 1.5, r * 1.24 + 3, h + 3, r, '#aeb8c0'); pen.box(g, x - r * .62, y, r * 1.24, h, r * .6, '#fff'); pen.dot(g, x, y + h + r * .5, r + 1.5, '#aeb8c0'); pen.dot(g, x, y + h + r * .5, r, o.hide ? '#cfd8df' : c); if (!o.hide) pen.box(g, x - r * .36, y + h - h * k, r * .72, h * k + r * .5, 2, c); };
  /* 두 덩어리를 나란히. gap 은 사이 틈(px) */
  const twoLumps = (g, m, B, L, a, t, o = {}) => {
    const {small} = m, rows = o.rows || 10, ca = Math.ceil(L / rows), cb = Math.ceil(NB / rows), p = min((B.w - (o.pad || 0)) / (ca + cb + 2), (B.h - (o.top ?? (small ? 20 : 34)) - (o.bot ?? 0)) / (rows + 1)), gap = o.gap || 0, W = (ca + cb + 2) * p + gap, x = B.x + (B.w - W) / 2 + p * .5, y = B.y + (o.top ?? (small ? 20 : 34)) + p * .5, xb = x + ca * p + p + gap, Ta = M.T(L, a), Tb = M.T(NB, QQ - a), gr = [176, 166, 160];
    lump(g, x, y, ca, rows, p, Ta, a / L, t, {c: o.hide && gr, N: L}); lump(g, xb, y, cb, rows, p, Tb, (QQ - a) / NB, t, {c: o.hide && gr});
    const r = {p, xa: x + ca * p / 2, xb: xb + cb * p / 2, wall: xb - p * .5 - gap / 2, top: y - p * .5, bot: y + rows * p + p * .5, y: y + rows * p / 2, x0: x - p * .5, x1: xb + cb * p + p * .5};
    if (o.lab !== 0) { const Y = r.top - (small ? 11 : 20); pen.text(g, o.hide ? '? K' : kel(Ta), r.xa, Y, small ? 14 : 20, {c: o.hide ? C.soft : css(heatCol(Ta).map(v => round(v * .8))), w: 700}); pen.text(g, o.hide ? '? K' : kel(Tb), r.xb, Y, small ? 14 : 20, {c: o.hide ? C.soft : css(heatCol(Tb).map(v => round(v * .8))), w: 700}); } return r;
  };
  /* 맞닿은 벽을 건너는 알갱이들. v 는 오른쪽으로 가는 빠르기(1초에 몇 개) */
  const stream = (g, m, D, ph, v) => { const r = m.small ? 3.6 : 7, n = 4, sgn = v > 0 ? 1 : -1, L = D.p * 7; if (abs(v) < .03) return; for (let i = 0; i < n; i++) { const u = (((ph * sgn + i / n) % 1) + 1) % 1, k = sgn > 0 ? u : 1 - u; faint(g, min(1, abs(v) * 2) * sin(PI * u), () => coin(g, D.wall + (k - .5) * L, D.y + (i % 2 ? -1 : 1) * D.p * (1 + i) * .8, r)); } };
  const ledger = (g, m, D, y, a, k) => { const {small} = m, h = small ? 9 : 16, u = (D.x1 - D.x0) / QQ * .96; void k; [[D.x0, a, 1], [D.x1 - (QQ - a) * u, QQ - a, 0]].forEach(([x, n, l]) => { pen.box(g, x, y, max(1, n * u), h, h * .3, '#f5b23c'); pen.text(g, `${round(n)}개`, l ? x + 2 : D.x1 - 2, y + h + (small ? 10 : 15), small ? 13 : 16, {al: l ? 'left' : 'right', c: EN, w: 700, halo: 3}); }); };

  /* 2-1. 뜨거운 작은 것과 찬 큰 것 */
  const PATH = M.relax(100, NB, QQ, 300, .55, .05, 200), along = t => { const k = clamp(t / .05, 0, 199.99), i = floor(k); return mix(PATH[i], PATH[i + 1], k - i); };
  const SMAX = M.S(100, 100) + M.S(NB, 300), S0 = M.S(100, 300) + M.S(NB, 100);
  const meeting = (g, m, done) => {
    const {small} = m, R = room(m), t = still ? (done ? 99 : 1) : m.t, [A, B] = stack(m, small ? .62 : .6); if (!done) { const u = key(t, [[0, 1], [.5, 1], [2.3, 0], [5.4, 0], [6.4, 1], [6.8, 1]]), D = twoLumps(g, m, {...A, y: R.y + R.h * .12, h: R.h * .62}, 100, 300, t, {gap: u * R.w * .09, pad: R.w * .1}); ledger(g, m, D, D.bot + (small ? 9 : 18), 300); if (u < .02) { pen.text(g, '?', D.wall, D.top - (small ? 11 : 20), small ? 20 : 34, {c: EN, w: 700}); } return; }
    const a = along(max(0, t - .5) * .5), D = twoLumps(g, m, A, 100, a, t, {bot: small ? 30 : 60}), v = clamp((a - 100) / 90, 0, 1); ledger(g, m, D, D.bot + (small ? 6 : 12), a); stream(g, m, D, t * 1.4, v);
    const S = M.S(100, a) + M.S(NB, QQ - a), pl = small ? 10 : 24, x = B.x + pl, w = B.w - pl * 2, k = (S - S0) / (SMAX - S0), y = B.y + B.h * (small ? .62 : .6), h = small ? 13 : 24; card(g, B.x, B.y, B.w, B.h); word(g, m, small ? '전체 방법의 수 (로그)' : '전체 방법의 수 (로그로 그린 막대)', x, B.y + B.h * .27, TOT, {al: 'left', px: 17}); pen.box(g, x, y - h / 2, w, h, h / 2, '#e8edf5'); pen.box(g, x, y - h / 2, w * mix(.12, .97, k), h, h / 2, TOT); pen.line(g, [[x + w * .97, y - h * .8], [x + w * .97, y + h * .8]], HOT, 2.4); word(g, m, '가장 많다', x + w, B.y + B.h * .27, HOT, {al: 'right', px: 17});
  };
  /* 2-2. 숫자 띠 잇기 */
  const DA = String(M.digits(10, 10)), DB = String(M.digits(30, 30)), DC = String(M.digits(10, 10) * M.digits(30, 30));
  const tapes = (g, m) => {
    const {small} = m, R = room(m), t = still ? 6 : m.t % 9, s = min((R.w - (small ? 10 : 40)) / 24.6, 34), k = key(t, [[0, 0], [1.4, 0], [2.9, 1], [8.3, 1], [9, 0]]), q = key(t, [[0, 0], [3, 0], [4.1, 1], [8.2, 1], [8.7, 0], [9, 0]]), x0 = R.x + (R.w - s * 24.6) / 2, hs = s * 1.5;
    const ya = R.y + R.h * (small ? .36 : .34), yb = R.y + R.h * (small ? .74 : .72), xa = mix(x0, x0 + s * 1.3, k), xb = mix(x0 + s * 7.6, x0 + s * 6.3, k), px = s * .86, tape = (D, x, y, c, a, bg) => faint(g, a, () => { [...D].forEach((d, i) => { pen.box(g, x + i * s + .6, y - hs / 2, s - 1.2, hs, s * .12, bg || hex(c, .13)); pen.text(g, d, x + (i + .5) * s, y + 1, px, {halo: 0, c, w: 600}); }); });
    const p = s * .62, hA = 10; void hA; lump(g, xa + 2.5 * s - 2.5 * p, ya - hs / 2 - p * 3.4 - (small ? 20 : 32), 5, 2, p, 300, 1, m.t, {c: [160, 120, 155]}); lump(g, xb + 8.5 * s - 7.5 * p, ya - hs / 2 - p * 3.4 - (small ? 20 : 32), 15, 2, p, 300, 1, m.t, {c: [90, 150, 115]});
    tape(DA, xa, ya, LC, 1); tape(DB, xb, ya, RC, 1); word(g, m, small ? '5자리' : '원자 10개, 5자리', xa + 2.5 * s, ya - hs / 2 - (small ? 9 : 15), LC, {px: 16}); word(g, m, small ? '17자리' : '원자 30개, 17자리', xb + 8.5 * s, ya - hs / 2 - (small ? 9 : 15), RC, {px: 16}); if (k < .5) faint(g, 1 - 2 * k, () => pen.text(g, '×', x0 + s * 6.3, ya, s, {c: C.soft, w: 700, halo: 0}));
    faint(g, q, () => { const x = x0 + s * 1.3, y = mix(ya + hs * 1.75, yb, ease(q)); tape(DC, x, y, TOT, 1); word(g, m, '곱한 수는 22자리', x + 11 * s, y - hs / 2 - (small ? 10 : 18), TOT, {px: 17}); const r = y + hs / 2 + (small ? 8 : 15); pen.span(g, x, r, x + 5 * s, r, LC, small ? 2 : 3, 4); pen.span(g, x + 5 * s, r, x + 22 * s, r, RC, small ? 2 : 3, 4); });
  };
  /* ln Ω 곡선 카드 */
  const plane = (g, m, Q, o) => {
    const {small} = m, px = small ? 13 : 15, pl = small ? 14 : 30, pt = small ? 28 : 52, pb = small ? 34 : 58, X = a => Q.x + pl + (Q.w - pl - (small ? 12 : 26)) * a / (o.xm || 400), y0 = Q.y + Q.h - pb, Y = v => y0 - (Q.h - pt - pb) * (v - (o.lo || 0)) / (o.hi - (o.lo || 0)); card(g, Q.x, Q.y, Q.w, Q.h); word(g, m, o.title, Q.x + (small ? 8 : 18), Q.y + (small ? 14 : 26), o.tc || C.ink, {al: 'left'});
    pen.line(g, [[X(0), Q.y + pt - 8], [X(0), y0], [X(o.xm || 400) + 6, y0]], GREY, 1.7); for (const v of o.xs || [0, 100, 200, 300, 400]) pen.text(g, `${v}`, X(v), y0 + (small ? 10 : 16), px, {halo: 0, c: C.soft}); word(g, m, o.xt, Q.x + Q.w / 2, Q.y + Q.h - (small ? 10 : 18), EN); return {X, Y, y0};
  };
  const tangent = (g, m, K, x, y, sl, d, c, w) => pen.line(g, [[K.X(x - d), K.Y(y - sl * d)], [K.X(x + d), K.Y(y + sl * d)]], c, w || (m.small ? 2.4 : 4));
  /* 2-3. 알갱이를 받으며 곡선을 오른다 */
  const climb = (g, m) => {
    const {small} = m, [A, B] = split(m, small ? .36 : .34), t = still ? 5.4 : m.t, a = key(t, [[0, 20], [1.1, 20], [4, 100], [5.2, 100], [7.6, 300], [8.8, 300], [9.6, 20]]), T = M.T(100, a), sl = log(M.gain(100, a)), p = min((A.w - (small ? 20 : 50)) / 12, (A.h * .62) / 11), x = A.x + (small ? 0 : 6), y = A.y + (A.h - p * 11) / 2 + p * .5; lump(g, x + p * .5, y, 10, 10, p, T, a / 100, m.t); thermo(g, m, x + p * 11 + (small ? 10 : 24), y - p * .3, p * 9.4, T); pen.text(g, kel(T), x + p * 5.5, y - p * .5 - (small ? 13 : 24), small ? 15 : 22, {c: css(heatCol(T).map(v => round(v * .8))), w: 700}); word(g, m, `${num(a)}개`, x + p * 5.5, y + p * 10.5 + (small ? 13 : 24), EN, {px: 19, ps: 14});
    const K = plane(g, m, B, {title: small ? '엔트로피 ln Ω' : '원자 100개의 엔트로피 (ln Ω)', hi: 270, xt: small ? '가진 알갱이' : '가진 알갱이 (개)', tc: LC}), F = v => (v < .5 ? 0 : M.S(100, v)); pen.line(g, poly(v => [K.X(v), K.Y(F(v))], 0, 400, 100), hex(LC, .3), small ? 2.4 : 3.6); pen.line(g, poly(v => [K.X(v), K.Y(F(v))], 0, a, 80), LC, small ? 2.8 : 4.4);
    const d = min(62, a * .9); tangent(g, m, K, a, F(a), sl, d, HOT); pen.dot(g, K.X(a), K.Y(F(a)), small ? 5.5 : 9, '#fff'); pen.dot(g, K.X(a), K.Y(F(a)), small ? 4 : 7, LC); pill(g, m, `한 알에 ${trim(M.gain(100, a), M.gain(100, a) < 2.5 ? 2 : 1)}배`, K.X(max(a, small ? 130 : 90) + (a > 200 ? 20 : 60)), min(K.y0 - (small ? 16 : 28), K.Y(F(a)) + (small ? 30 : 56)), HOT, {px: 18});
  };
  /* 2-4. 한 알이 건너간다 */
  const oneCoin = (g, m) => {
    const {small} = m, R = room(m), [A, B] = stack(m, small ? .5 : .5), t = still ? 5 : m.t % 7.5, D = twoLumps(g, m, A, 100, 300, m.t), u = key(t, [[0, 0], [1, 0], [2.7, 1], [7.5, 1]]), q = key(t, [[0, 0], [2.3, 0], [3.1, 1], [7, 1], [7.5, 0]]), x0 = D.xa, x1 = D.wall + D.p * 8; void R; faint(g, t < 7 ? 1 : (7.5 - t) * 2, () => coin(g, mix(x0, x1, u), D.y - sin(PI * u) * D.p * 2.2, small ? 7 : 14));
    card(g, B.x, B.y, B.w, B.h); const cw = B.w / 3, top = B.y + (small ? 40 : 66), y0 = B.y + B.h - (small ? 8 : 18), H = y0 - top; [['왼쪽 방법', .75, LC], ['오른쪽 방법', 3.96, RC], ['전체 방법', 2.98, TOT]].forEach(([nm, v, c], i) => { const X = B.x + cw * (i + .5), bw = min(cw * .24, 52), h = z => H * z / 4.1; word(g, m, nm, X, B.y + (small ? 12 : 22), c, {px: 16}); pen.text(g, `${v}배`, X, B.y + (small ? 29 : 48), small ? 14 : 21, {halo: 0, c: q > .6 ? c : hex(c, .25), w: 700}); pen.box(g, X - bw * 1.15, y0 - h(1), bw, h(1), 2, '#d5dbe2'); const z = mix(1, v, q); pen.box(g, X + bw * .15, y0 - h(z), bw, h(z), 2, c); if (i < 2) pen.text(g, i ? '=' : '×', B.x + cw * (i + 1), (top + y0) / 2, small ? 18 : 30, {halo: 0, c: C.soft, w: 700}); }); pen.line(g, [[B.x + 10, y0], [B.x + B.w - 10, y0]], GREY, 1.6);
  };
  /* 2-5 · 2-7. 마주 보게 그린 두 곡선과 합 */
  const facing = (g, m, Q, s, o = {}) => {
    const {small} = m, L = s.L, a = s.a, fa = v => (v < .5 ? 0 : M.S(L, v)), fb = v => (QQ - v < .5 ? 0 : M.S(NB, QQ - v)), hi = o.hi || 620, K = plane(g, m, Q, {title: '엔트로피 ln Ω', hi, xt: small ? '왼쪽의 알갱이' : '왼쪽이 가진 알갱이 (개)'}), P = f => poly(v => [K.X(v), K.Y(f(v))], 0, QQ, 100), lw = small ? 2.4 : 4;
    const mt = M.meet(L, NB, QQ), dot = (v, c) => { pen.dot(g, K.X(a), K.Y(v), small ? 5.4 : 9, '#fff'); pen.dot(g, K.X(a), K.Y(v), small ? 4 : 6.8, c); }; pen.line(g, P(fa), hex(LC, .55), lw); pen.line(g, P(fb), hex(RC, .55), lw); pen.line(g, P(v => fa(v) + fb(v)), hex(TOT, .55), lw); if (o.peak !== 0) pen.line(g, [[K.X(mt), K.Y(fa(mt) + fb(mt))], [K.X(mt), K.y0]], hex(HOT, .6), 1.6, [5, 5]);
    const d = min(76, a * .9, (QQ - a) * .9); tangent(g, m, K, a, fa(a), TH / TA(s), d, LC); tangent(g, m, K, a, fb(a), -TH / TB(s), d, RC); pen.line(g, [[K.X(a), K.y0], [K.X(a), K.Y(fa(a) + fb(a))]], 'rgba(90,105,118,.45)', 1.4); dot(fa(a), LC); dot(fb(a), RC); dot(fa(a) + fb(a), TOT);
    const e = a < 200 ? 1 : 0, lx = small ? 372 : 384; void e; word(g, m, '합', K.X(lx), K.Y(fa(lx) + fb(lx)) - (small ? 10 : 18), TOT, {px: 17, halo: 4}); word(g, m, '왼쪽', K.X(lx), K.Y(fa(lx)) + (small ? 12 : 20), LC, {px: 16, halo: 4}); word(g, m, '오른쪽', K.X(small ? 42 : 24), K.Y(fb(small ? 42 : 24)) + (small ? 14 : 24), RC, {px: 16, halo: 4}); return K;
  };
  const TH = M.TH;
  const mirror = (g, m) => {
    const {small} = m, [A, B] = split(m, small ? .36 : .4), c = 9.4, t = still ? 7 : m.t % c, back2 = ease((t - 8.7) / .7), a = mix(along(max(0, t - .9) * .62), 300, still ? 0 : back2), D = twoLumps(g, m, {...A, y: A.y + A.h * .1, h: A.h * .8}, 100, a, m.t, {rows: 20, bot: small ? 26 : 50}); stream(g, m, D, m.t * 1.4, t > 8.6 ? 0 : clamp((a - 100) / 90, 0, 1)); ledger(g, m, D, D.bot + (small ? 7 : 14), a); facing(g, m, B, {L: 100, a});
  };
  /* 2-6. 밀리는 벽 */
  const WALL = M.wall(20, 10, .25, .05, 2.2, .05, 260), xw = t => { const k = clamp(t / .05, 0, 259.99), i = floor(k); return mix(WALL[i], WALL[i + 1], k - i); };
  const GAS = Array.from({length: 30}, (_, i) => { const th = rnd(i, 3) * TAU, v = (.55 + .6 * rnd(i, 4)); return {x: rnd(i, 1), y: rnd(i, 2), vx: cos(th) * v, vy: sin(th) * v}; }), fold = u => { const q = ((u % 2) + 2) % 2; return q < 1 ? q : 2 - q; };
  const pushing = (g, m) => {
    const {small} = m, [A, B] = stack(m, small ? .58 : .56), c = 8.6, t = still ? 7 : m.t % c, x = mix(xw(max(0, t - 1)), .25, still ? 0 : ease((t - 7.9) / .7)), bx = {x: A.x + (small ? 4 : 20), y: A.y + (small ? 18 : 34), w: A.w - (small ? 8 : 40), h: A.h - (small ? 20 : 40)}, r = small ? 4 : 7, X = bx.x + bx.w * x, hot = [226, 150, 130];
    pen.box(g, bx.x - 5, bx.y - 5, bx.w + 10, bx.h + 10, 8, '#8d98a4'); pen.box(g, bx.x, bx.y, bx.w, bx.h, 4, '#fff'); pen.box(g, bx.x, bx.y, X - bx.x, bx.h, 3, hex(LC, .1)); pen.box(g, X, bx.y, bx.x + bx.w - X, bx.h, 3, hex(RC, .1)); void hot;
    const ww = small ? 8 : 14; GAS.forEach((p, i) => { const l = i < 20, a = l ? bx.x + r : X + ww / 2 + r, b = l ? X - ww / 2 - r : bx.x + bx.w - r, tt = still ? .7 : m.t, k = .62 * (l ? 1 : 1); pen.dot(g, a + (b - a) * fold(p.x + p.vx * tt * k * bx.w * .22 / max(20, b - a)), bx.y + r + (bx.h - 2 * r) * fold(p.y + p.vy * tt * .5), r, l ? LC : RC); });
    pen.box(g, X - ww / 2, bx.y - 3, ww, bx.h + 6, 3, '#4f5c69'); pen.box(g, X - ww / 2 + 2, bx.y + 4, ww * .26, bx.h - 8, 2, '#8796a4'); const pa = 20 / x, pb = 10 / (1 - x), y = bx.y - (small ? 12 : 21); word(g, m, '20개', clamp((bx.x + X) / 2, bx.x + 20, 9e9), y, LC, {px: 17}); word(g, m, '10개', (X + bx.x + bx.w) / 2, y, RC, {px: 17});
    card(g, B.x, B.y, B.w, B.h); const l = small ? 62 : 120, W = B.w - l - (small ? 14 : 30), hh = small ? 15 : 28; word(g, m, small ? '부피를 조금 받을 때 S가 느는 정도' : '부피를 조금 받을 때 엔트로피가 느는 정도 (압력 ÷ 온도)', B.x + (small ? 8 : 18), B.y + (small ? 13 : 24), C.ink, {al: 'left', px: 16}); [[pa, LC, '왼쪽'], [pb, RC, '오른쪽']].forEach(([v, cc, nm], i) => { const Y = B.y + B.h * (i ? .78 : .48); word(g, m, nm, B.x + l - (small ? 8 : 18), Y, cc, {al: 'right', px: 17}); pen.box(g, B.x + l, Y - hh / 2, W * v / 82, hh, 3, cc); });
    const dx = X + (pa > pb ? 1 : -1) * ww; if (abs(pa - pb) > 4) pen.arrow(g, dx, bx.y + bx.h / 2, dx + Math.sign(pa - pb) * clamp(abs(pa - pb) * (small ? .7 : 1.5), 14, small ? 44 : 90), bx.y + bx.h / 2, '#4f5c69', small ? 4 : 7);
  };
  /* 문제 2: 기체의 상태 수. ln Ω = (3N/2) ln U */
  const gasLaw = (g, m, done) => {
    const {small} = m, [A, B] = split(m, small ? .36 : .36), U = still ? 1.5 : key(m.t, [[0, .6], [.8, .6], [3.4, 2.6], [4.6, 2.6], [7.2, .6]]), b = {x: A.x + (small ? 2 : 10), y: A.y + A.h * .2, w: A.w - (small ? 4 : 20), h: A.h * .6}, r = small ? 3.6 : 6.4; pen.box(g, b.x - 4, b.y - 4, b.w + 8, b.h + 8, 8, '#8d98a4'); pen.box(g, b.x, b.y, b.w, b.h, 4, '#fff'); const T = 150 * U / .6, c = heatCol(T); pen.box(g, b.x, b.y, b.w, b.h, 4, css(c, .25)); m.mem.ph = (m.mem.ph || 0) + (still ? 0 : .016 * sqrt(U) * 1.5); GAS.slice(0, 22).forEach(p => pen.dot(g, b.x + r + (b.w - 2 * r) * fold(p.x + p.vx * m.mem.ph * .5), b.y + r + (b.h - 2 * r) * fold(p.y + p.vy * m.mem.ph * .5), r, css(c.map(v => round(v * .8))))); word(g, m, '부피는 그대로', b.x + b.w / 2, b.y - (small ? 15 : 24), C.soft, {px: 16}); word(g, m, '원자 N개', b.x + b.w / 2, b.y + b.h + (small ? 16 : 26), C.soft, {px: 16});
    const K = plane(g, m, B, {title: 'ln Ω', hi: 1.25, lo: -1.6, xm: 3, xs: [], xt: '내부 에너지 U', tc: TOT}); pen.line(g, poly(u => [K.X(u), K.Y(log(u))], .22, 3, 60), TOT, small ? 2.8 : 4.4); tangent(g, m, K, U, log(U), 1 / U, min(.5, U * .6), HOT); pen.dot(g, K.X(U), K.Y(log(U)), small ? 5.5 : 9, '#fff'); pen.dot(g, K.X(U), K.Y(log(U)), small ? 4 : 7, TOT); pill(g, m, done ? '기울기 3N/2U = 1/kT' : '기울기 = ?', K.X(1.9), K.Y(small ? -1.0 : -.9), HOT, {px: 19});
  };
  /* 문제 3: S 의 크기와 기울기 */
  const slopeWar = (g, m, done) => {
    const {small} = m, [A, B] = stack(m, .5), W = A.w, D = [{x: A.x + W * .25, S: 400, k: 4, c: [84, 136, 204]}, {x: A.x + W * .75, S: 100, k: 1.3, c: [214, 86, 58]}], p = min(W * .36 / 15, A.h * .8 / 9), yy = A.y + A.h * .55, t = m.t; const gp = p * .6, xs = [A.x + W / 2 - gp / 2 - 14 * p - p * .5, A.x + W / 2 + gp / 2 + p * .5]; D.forEach((d, i) => lump(g, xs[i], yy - 4 * p, 14, 8, p, 300, done ? (i ? 2.4 : .7) : 1.2, t, {c: done ? d.c : [176, 166, 160]})); const E = {p, wall: A.x + W / 2, y: yy}; if (done) stream(g, m, E, still ? .35 : t * 1.3, -1); else if (!still) { const u = fold(t * .35), r = small ? 5 : 10; coin(g, mix(E.wall - p * 1.2, E.wall + p * 1.2, ease(u)), yy, r); } else coin(g, E.wall, yy, small ? 5 : 10);
    card(g, B.x, B.y, B.w, B.h); D.forEach((d, i) => { const x = B.x + B.w * (i * .5) + (small ? 10 : 26), w = B.w * .5 - (small ? 20 : 52), hh = small ? 13 : 24, y = B.y + B.h * .36; word(g, m, `S = ${d.S} k`, x, y - hh / 2 - (small ? 11 : 20), C.ink, {al: 'left', px: 17}); pen.box(g, x, y - hh / 2, w, hh, 4, '#e8edf5'); pen.box(g, x, y - hh / 2, w * d.S / 440, hh, 4, TOT); pen.text(g, `한 알 받으면 ${d.k}배`, x, B.y + B.h * (small ? .76 : .74), small ? 14 : 20, {al: 'left', halo: 0, c: HOT, w: 700}); });
  };
  /* 문제 4: 아주 뜨거우면. 진동자 하나의 평균 에너지(알갱이 수)와 kT */
  const classical = (g, m, done) => {
    const {small} = m, [A, B] = split(m, small ? .36 : .36), t = still ? 2 : m.t, x0 = A.x + A.w / 2, y = A.y + A.h * (small ? .84 : .82), e = A.w * .42, N = 13, amp = A.w * .2, x = x0 + amp * sin(5 * t), rb = small ? 9 : 18; for (const d of [-1, 1]) { const u = x0 + d * e, v = x + d * rb * .8; pen.line(g, Array.from({length: N + 1}, (_, k) => [mix(u, v, k / N), y + (k === 0 || k === N ? 0 : k % 2 ? rb * .45 : -rb * .45)]), '#93a0ab', small ? 1.5 : 2.6); pen.box(g, u - (small ? 2 : 4), y - rb * 1.5, small ? 4 : 8, rb * 3, 2, LC); } pen.dot(g, x, y, rb, ATOM); pen.dot(g, x - rb * .3, y - rb * .32, rb * .34, 'rgba(255,255,255,.6)');
    const rc = min(A.w / 26, (A.h * .5) / 21), gx = x0 - rc * 2.06 * 4.5; for (let i = 0; i < 100; i++) coin(g, gx + (i % 10) * rc * 2.06, y - rb - (small ? 10 : 20) - rc - floor(i / 10) * rc * 2.06, rc); word(g, m, '알갱이 100개', x0, y - rb - (small ? 22 : 42) - rc * 20.6, EN, {px: 17});
    const K = plane(g, m, B, {title: small ? '평균 에너지 (알갱이)' : '진동자 하나의 평균 에너지 (알갱이)', hi: 130, xm: 130, xs: [0, 50, 100], xt: 'kT (알갱이)', tc: LC}), T = still ? 100 : key(t, [[0, 12], [.8, 12], [3.6, 100.5], [6.6, 100.5], [7.6, 12]]), k = done ? T : 30 * (T - 12) / 88.5; pen.text(g, '100', K.X(0) + (small ? 5 : 9), K.Y(100), small ? 13 : 15, {al: 'left', halo: 3, c: C.soft}); pen.line(g, [[K.X(0) + (small ? 32 : 46), K.Y(100)], [K.X(130), K.Y(100)]], '#e3e8ed', 1.4); if (done) { pen.line(g, [[K.X(0), K.Y(0)], [K.X(130), K.Y(130)]], hex(HOT, .55), small ? 1.8 : 2.6, [7, 6]); word(g, m, 'E = kT', K.X(74), K.Y(74) - (small ? 18 : 32), HOT, {al: 'right', px: 18}); }
    pen.line(g, poly(v => [K.X(v), K.Y(v < .05 ? 0 : M.mean(v))], 0, max(.1, k), 90), LC, small ? 2.8 : 4.4); pen.dot(g, K.X(k), K.Y(M.mean(max(.1, k))), small ? 5 : 8, LC); if (!done) pen.text(g, '?', K.X(78), K.Y(66), small ? 34 : 64, {halo: 0, c: LC, w: 700});
  };

  const warm = {
    k: '온도', nick: '온도가 같아지는 까닭', s: {L: 100, a: 300}, b: {L: 100, a: 300}, act: 'a', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      L: {i: 1, at: [0, 0], n: '왼쪽 원자', u: '개', min: 50, max: 300, step: 50, x0: 0, c: ATOM},
      a: {i: 1, at: [0, 1], n: '왼쪽 알갱이', u: '개', min: 20, max: 380, step: 10, x0: 0, c: EN},
      TA: {at: [1, 0], n: '왼쪽 온도', u: 'K', c: LC, f: TA, e: s => `208 K ÷ ln(1 + ${tint(ATOM, num(s.L))}/${tint(EN, num(s.a))})`},
      TB: {at: [1, 1], n: '오른쪽 온도', u: 'K', c: RC, f: TB, e: s => `208 K ÷ ln(1 + 300/${num(QQ - s.a)})`},
      S: {at: [2, .5], n: '전체 엔트로피', u: 'k', c: TOT, lo: s => .6 * SS({...s, a: M.meet(s.L, NB, QQ)}), hi: s => 1.04 * SS({...s, a: M.meet(s.L, NB, QQ)}), f: SS, e: s => `ln Ω: 왼쪽 ${tint(LC, num(M.S(s.L, s.a)))} + 오른쪽 ${tint(RC, num(M.S(NB, QQ - s.a)))}`},
    },
    l: [['L', 'TA'], ['a', 'TA'], ['a', 'TB'], ['TA', 'S', '두 온도가 같을 때'], ['TB', 'S', '가장 커요']],
    steps: [
      {
        k: '예상', h: '뜨거운 덩어리와 찬 덩어리를<br>붙이면 어디서 멈출까요?', p: '왼쪽은 원자 100개가 알갱이 300개를, 오른쪽은 원자 300개가 100개를 가졌어요. 주황 막대가 가진 에너지예요. 원자는 좌우로만 떤다고 볼게요.',
        s: {L: 100, a: 300}, show: [], lit: [], fix: 1, ui: {meet: 1}, ask: ['에너지가 200개씩 될 때', '방법의 수가 가장 많을 때', '오른쪽이 다 가졌을 때'],
        a: {h: '방법이 가장 많은<br>100개와 300개에서 멈춰요', show: [], ui: {meet: 2}, p: ['200개씩이면 원자가 적은 왼쪽이 아직 더 뜨거워요. 300 K으로 같아질 때까지 더 흘러요.', '맞아요. 멈춘 자리에서 두 온도가 같아요. 방법의 수와 온도는 무슨 사이일까요?', '다 주면 왼쪽의 방법이 하나로 줄어요. 전체가 가장 많아지는 자리는 그 전에 있어요.']}, go: '왜 같아질까요?',
      },
      {
        k: '로그', h: '방법은 곱해지고<br>자릿수는 더해져요', p: '원자 10개와 30개만 해도 방법이 5자리, 17자리 수예요. 곱하면 띠를 이어 붙인 길이가 돼요. 이렇게 더해지도록 로그로 잰 것이 <b>엔트로피 S = k ln Ω</b>예요.',
        s: {L: 100, a: 300}, show: [], lit: [], fix: 1, ui: {tape: 1},
      },
      {
        k: '기울기', h: '적게 가졌을 때 받은 한 알이<br>방법을 훨씬 많이 늘려요', p: '20개일 때는 한 알에 약 5.7배, 300개일 때는 약 1.3배로 늘어요. 곡선이 가파르면 차갑고 완만하면 뜨거운 거예요. 이 기울기가 온도의 뜻이에요. <b>1/T = ΔS ÷ ΔU</b>',
        s: {L: 100, a: 300}, show: ['TA'], lit: ['L', 'a', 'TA'], fix: 1, ui: {climb: 1},
      },
      {
        k: '한 알', h: '뜨거운 쪽은 조금 잃고<br>찬 쪽은 많이 얻어요', p: '한 알이 건너가면 왼쪽 방법은 0.75배로 줄고 오른쪽은 3.96배로 늘어요. 곱하면 약 3배예요. 그래서 되돌아오는 것보다 3배 자주 건너가요.',
        s: {L: 100, a: 300}, show: ['TA', 'TB'], lit: ['a', 'TA', 'TB'], fix: 1, ui: {one: 1},
      },
      {
        k: '마주 보기', h: '두 기울기가 같아지면<br>합이 꼭대기에 닿아요', p: '오른쪽 곡선은 거꾸로 그려 마주 보게 했어요. 왼쪽이 잃는 만큼 오른쪽이 얻는 자리에서 더는 늘 수 없어요. 기울기가 같다는 것은 온도가 같다는 뜻이에요.',
        s: {L: 100, a: 100}, show: ['TA', 'TB', 'S'], fix: 1, ui: {mirror: 1},
      },
      {
        k: '부피', h: '벽이 움직일 수 있으면<br>압력이 같아질 때 멈춰요', p: '온도가 같은 두 기체가 이번에는 부피를 나눠요. 부피를 조금 받을 때 S가 느는 정도가 <b>P/T = ΔS ÷ ΔV</b>예요. 더 많이 느는 쪽으로 벽이 밀려 20 : 10으로 나눠요.',
        s: {L: 100, a: 100}, show: [], lit: [], fix: 1, ui: {wall: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const d = TA(s) - TB(s); return abs(d) < 6 ? `둘 다 약 ${num(TA(s))} K이라<br>더는 흐르지 않아요` : d > 0 ? '왼쪽이 더 뜨거워서<br>오른쪽으로 흘러요' : '오른쪽이 더 뜨거워서<br>왼쪽으로 흘러요'; }, p: '그래프의 점을 좌우로 끌어 보세요. 빨간 점선이 합이 가장 큰 자리예요. 알갱이 하나의 크기는 k × 208 K로 정했어요. <b>1/T = (k/ε) ln(1 + N/q)</b>',
        s: {L: 100, a: 220}, ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '두 온도가 같아지도록<br>에너지를 나눠 보세요', p: '왼쪽은 원자 200개, 오른쪽은 300개예요. 알갱이는 모두 400개예요. 왼쪽이 가질 수를 정하고 확인을 눌러 보세요.',
            s: {L: 200, a: 200}, b: {L: 200, a: 200}, show: [], fix: ['L'], ui: {free: 1, hide: 1}, after: {hide: 0}, btn: '확인하기', ok: m => abs(m.s.a - 160) < 5, no: m => (m.s.a > 160 ? '왼쪽 원자 하나의 몫이 더 커요. 아직 왼쪽이 뜨거워요.' : '오른쪽 원자 하나의 몫이 더 커요. 아직 오른쪽이 뜨거워요.'),
            yes: '맞았어요. 160개예요', yp: '원자 하나의 몫이 같으면 온도도 같아요. 400 × 200 ÷ 500 = 160개이고 둘 다 약 256 K예요. 에너지가 같은 것이 아니에요.',
          },
          {
            h: '상태 수가 U<sup>3N/2</sup>에 비례하는<br>기체의 내부 에너지는?', p: '원자 N개인 기체예요. 부피를 그대로 두고 ln Ω를 U로 미분한 것이 1/kT예요.',
            s: {L: 100, a: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {gas: 1}, after: {gas: 2}, ask: ['½NkT', '3/2 NkT', '3NkT'], ok: 1,
            yes: '맞았어요. 3/2 NkT예요', yp: 'ln Ω = (3N/2) ln U + (나머지)라서 기울기는 3N ÷ 2U예요. 이것이 1/kT과 같으니 <b>U = 3/2 NkT</b>, 단원자 이상 기체예요.',
            why: ['원자 하나가 한 방향으로만 움직일 때의 값이에요. 지수 3N/2을 그대로 앞으로 내려 보세요.', '', '지수의 절반을 빠뜨렸어요. 3N이 아니라 3N/2이에요.'],
          },
          {
            h: '엔트로피가 큰 왼쪽과 작은<br>오른쪽을 붙이면 열은 어디로?', p: '한 알을 더 받을 때 방법의 수가 왼쪽은 4배, 오른쪽은 1.3배로 늘어요.',
            s: {L: 100, a: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {war: 1}, after: {war: 2}, ask: ['왼쪽으로 흘러간다', '오른쪽으로 흘러간다', '흐르지 않는다'], ok: 0,
            yes: '맞았어요. 왼쪽으로 흘러요', yp: '열의 방향은 S의 크기가 아니라 S의 기울기가 정해요. 한 알로 4배가 되는 왼쪽이 더 차가워서, S가 이미 커도 더 받아요.',
            why: ['', 'S가 큰 쪽에서 작은 쪽으로 흐른다고 본 거예요. 한 알이 옮겨 갈 때 얼마나 늘고 주는지 견줘 보세요.', '한 알이 왼쪽으로 가면 4배로 늘고 1.3분의 1로 줄어요. 전체가 늘어나는 쪽이 있어요.'],
          },
          {
            h: '아주 뜨거우면 진동자 하나의<br>평균 에너지는 얼마에 가까울까요?', p: '진동자마다 알갱이가 평균 100개쯤 쌓인 덩어리예요. 이때 ln(1 + N/q)는 거의 N/q예요.',
            s: {L: 100, a: 300}, show: [], lit: [], keep: 1, fix: 1, ui: {hot: 1}, after: {hot: 2}, then: m => { m.t = 0; }, ask: ['½kT', 'kT', '3/2 kT'], ok: 1,
            yes: '맞았어요. kT에 가까워져요', yp: '1/T = (k/ε) × N/q에서 qε = NkT예요. 운동 에너지와 위치 에너지에 ½kT씩 갖는 고전 물리의 값으로 돌아가요. 100개일 때 차이는 0.5%예요.',
            why: ['운동 에너지만 센 값이에요. 진동자는 위치 에너지도 가져요.', '', '세 방향으로 날아다니는 기체 원자의 값이에요. 이 진동자는 한 방향으로만 떨어요.'],
          },
        ],
      },
    ],
    enter(m) { m.mem = {ph: 0}; }, tick(m, e) { const d = TA(m.s) - TB(m.s); m.mem.fl = (m.mem.fl || 0) + (still ? 0 : e) * clamp(.3 + abs(d) / 260, .3, 2); },
    pane(m) { const R = room(m); return m.small ? stack(m, .3, R) : split(m, .42, R); },
    knobs(m) { const k = m.mem.at; return m.ui.free && k ? [{id: 'a', x: k.x, y: k.y, r: 44}] : []; },
    pull(m, id, x) { const k = m.mem.at; m.set({a: clamp(round((x - k.x0) / k.u / 10) * 10, 20, 380)}, 'a'); },
    draw(g, w, h, m) {
      const {ui, s, small, mem} = m; back(g, w, h); if (ui.meet) meeting(g, m, ui.meet === 2); else if (ui.tape) tapes(g, m); else if (ui.climb) climb(g, m); else if (ui.one) oneCoin(g, m); else if (ui.mirror) mirror(g, m); else if (ui.wall) pushing(g, m); else if (ui.gas) gasLaw(g, m, ui.gas === 2); else if (ui.war) slopeWar(g, m, ui.war === 2); else if (ui.hot) classical(g, m, ui.hot === 2);
      else {
        const [A, B] = split(m, small ? .36 : .4), D = twoLumps(g, m, {...A, y: A.y + A.h * .1, h: A.h * .8}, round(s.L / 50) * 50, s.a, still ? 0 : m.t, {hide: ui.hide, rows: 20, bot: small ? 26 : 50}), d = TA(s) - TB(s); ledger(g, m, D, D.bot + (small ? 7 : 14), s.a); if (!ui.hide && abs(d) >= 6) stream(g, m, D, mem.fl || 0, clamp(d / 120, -1, 1));
        if (ui.hide) { const K = plane(g, m, B, {title: '엔트로피 ln Ω', hi: 620, xt: small ? '왼쪽의 알갱이' : '왼쪽이 가진 알갱이 (개)'}); pen.line(g, [[K.X(s.a), K.y0], [K.X(s.a), K.Y(560)]], hex(EN, .6), small ? 1.6 : 2.4, [6, 5]); pen.text(g, '?', K.X(s.a > 200 ? 100 : 300), K.Y(330), small ? 40 : 80, {halo: 0, c: TOT, w: 700}); mem.at = {x: K.X(s.a), y: K.y0 - (small ? 20 : 40), x0: K.X(0), u: K.X(1) - K.X(0)}; pen.knob(g, mem.at.x, mem.at.y, EN, 'x', m.hot || m.hold, small ? 11 : 14); }
        else { const top = max(620, 1.1 * SS({...s, a: M.meet(s.L, NB, QQ)})), K = facing(g, m, B, s, {hi: top}), y = K.Y(SS(s)); mem.at = {x: K.X(s.a), y, x0: K.X(0), u: K.X(1) - K.X(0)}; if (!m.used || m.hot || m.hold) { const r = small ? 9 : 15; g.beginPath(); g.arc(mem.at.x, y, r, 0, 7); g.strokeStyle = TOT; g.lineWidth = small ? 1.8 : 2.6; g.stroke(); for (const q of [-1, 1]) pen.area(g, [[mem.at.x + q * (r + (small ? 8 : 13)), y], [mem.at.x + q * (r + 3), y - (small ? 4 : 7)], [mem.at.x + q * (r + 3), y + (small ? 4 : 7)]], TOT); } }
      }
    },
  };
  Flow.add('X32-01', {parts: [share, warm]});
})();
