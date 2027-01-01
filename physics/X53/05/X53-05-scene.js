/* X53-05 사다리 연산자: 「x 를 곱한 것」과 「기울기」를 빼면 다음 칸, 더하면 아래 칸의 모양이 된다.
   계산은 X53-05-model.js. 길이는 x₀ = √(ħ/mω) 로 잰다. 채운 넓이가 |ψ|² 인 그림은 합이 1 이다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X53_05;
  const {min, max, abs, round, floor, PI, sin, cos, exp, sqrt} = Math;
  const PSI = C.plum, MUL = C.blue, SLP = C.orange, SLPT = C.orangeT, UP = C.green, DN = C.red, GREY = '#aeb9c4', INK = '#55627a', R2 = Math.SQRT2;
  const key = (t, K) => {
    if (t <= K[0][0]) return K[0][1];
    for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const u = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]), e = u * u * (3 - 2 * u); return mix(K[i - 1][1], K[i][1], e); }
    return K[K.length - 1][1];
  };
  const clock = (m, L, st) => (still ? st : m.t % L);
  const room = (g, w, h, m) => {
    const {A} = m; pen.fade(g, 0, 0, w, h, '#f3f1fa', '#fdfcff');
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,252,255,1)'); s.addColorStop(1, 'rgba(253,252,255,0)'); g.fillStyle = '#fdfcff'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const card = (g, b, small) => { g.save(); g.shadowColor = 'rgba(50,40,90,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, b.x, b.y, b.w, b.h, small ? 8 : 12, 'rgba(255,255,255,.97)'); g.restore(); };
  const area = m => { const {w, h, A, small} = m, x = A.x0 + (small ? 8 : 14), y = A.y0 + (small ? 4 : 16); return {x, y, w: w - (small ? 8 : 26) - x, h: h - (small ? 8 : 18) - y}; };
  /* 왼쪽은 사다리, 오른쪽은 그래프 */
  const split = (m, lw) => { const B = area(m), gp = m.small ? 7 : 14, L = lw || (m.small ? 76 : clamp(B.w * .22, 110, 170)); return {L: {x: B.x, y: B.y, w: L, h: B.h}, G: {x: B.x + L + gp, y: B.y, w: B.w - L - gp, h: B.h}, B}; };
  const plane = (b, lo, hi, a, c, top, bot) => { const x = b.x + 8, y = b.y + top, w = b.w - 16, h = b.h - top - bot; return {x, y, w, h, lo, hi, a, b: c, X: v => x + (v - lo) / (hi - lo) * w, Y: v => y + h - (v - a) / (c - a) * h}; };
  const pts = (P, f, a = P.lo, b = P.hi, n = 150) => { const q = []; for (let i = 0; i <= n; i++) { const v = a + (b - a) * i / n; q.push([P.X(v), P.Y(f(v))]); } return q; };
  const curve = (g, P, f, c, w, o = {}) => { const a = o.from ?? P.lo, b = o.to ?? P.hi; if (b > a + .01) pen.line(g, pts(P, f, a, b), c, w, o.dash); };
  const fill = (g, P, f, c, a = P.lo, b = P.hi) => { if (b > a + .01) pen.area(g, [[P.X(a), P.Y(0)], ...pts(P, f, a, b), [P.X(b), P.Y(0)]], c); };
  const axis = (g, P, m, v = 1) => { if (v) pen.line(g, [[P.X(0), P.y], [P.X(0), P.y + P.h]], '#e1e5ee', 1.2); pen.line(g, [[P.x, P.Y(0)], [P.x + P.w, P.Y(0)]], '#9aa6b3', m.small ? 1.2 : 1.8); };
  /* 그래프 맨 위 줄의 이름표: 곡선과 겹치지 않게 늘 이 줄에만 적는다 */
  const wide = (t, px) => { let n = 0; for (const c of t) n += /[가-힣]/.test(c) ? .92 : c === ' ' ? .28 : .58; return n * px; };
  const legend = (g, b, m, items) => { const px = m.small ? 13 : 16; let x = b.x + (m.small ? 8 : 14); const y = b.y + (m.small ? 14 : 24); for (const [t, c, k = 1] of items) { g.save(); g.globalAlpha = k; pen.dot(g, x + 4, y, m.small ? 4 : 5, c); pen.text(g, t, x + (m.small ? 11 : 15), y, px, {al: 'left', w: 600, halo: 0, c: c === SLP ? SLPT : c}); g.restore(); x += wide(t, px) + (m.small ? 20 : 34); } };
  const foot = (g, b, m, t, c = C.soft) => pen.text(g, t, b.x + b.w / 2, b.y + b.h - (m.small ? 11 : 20), m.small ? 13 : 16, {halo: 0, w: 600, c});
  const TOP = m => (m.small ? 28 : 46), BOT = m => (m.small ? 24 : 42);
  /* 사다리. at 은 지금 칸(소수도 됨) */
  const rungY = (b, m, i, N) => b.y + b.h - (m.small ? 20 : 34) - i * (b.h - (m.small ? 42 : 74)) / (N - 1);
  const ladder = (g, b, m, N, o = {}) => {
    const {small} = m, px = small ? 13 : 16, x0 = b.x + (small ? 22 : 36), x1 = b.x + b.w - (small ? 10 : 18); card(g, b, small);
    for (const x of [x0, x1]) pen.line(g, [[x, b.y + (small ? 9 : 16)], [x, b.y + b.h - (small ? 9 : 16)]], '#cdd4e2', small ? 2.5 : 4);
    for (let i = 0; i < N; i++) { const y = rungY(b, m, i, N), on = o.lit && o.lit[i]; pen.line(g, [[x0, y], [x1, y]], on || '#b4bdcf', small ? (on ? 4 : 2.5) : on ? 6 : 4); pen.text(g, `${i}`, b.x + (small ? 11 : 18), y, px, {halo: 0, w: 600, c: on || C.soft}); }
    return {cx: (x0 + x1) / 2, x0, x1, Y: i => rungY(b, m, i, N), r: small ? 7 : 11};
  };
  const hop = (g, L, i, j, u, c = PSI, o = {}) => { const s = o.side ?? 0, x = L.cx + s * sin(PI * u) * (L.x1 - L.x0) * .3, y = mix(L.Y(i), L.Y(j), u) - L.r - sin(PI * u) * 6; pen.ball(g, x, y, L.r, c); return {x, y}; };
  const stepArrow = (g, L, i, j, c, x, small) => { const a = L.Y(i), b = L.Y(j), d = a > b ? -1 : 1; pen.arrow(g, x, a + d * (small ? 4 : 7), x, b - d * (small ? 4 : 7), c, small ? 2.4 : 4); };

  /* 막대 쌓기: 파란 막대(첫 몫) 위에 주황 막대(둘째 몫)를 얹고, 끝을 이으면 결과 모양 */
  const LIM = {}; const span = (k, A, B) => LIM[k] || (LIM[k] = (() => { let r = .8; for (let q = -5; q <= 5; q += .05) r = max(r, abs(A(q)), abs(A(q) + B(q)), abs(B(q))); return r * 1.06; })());
  const pile = (g, b, m, o) => {
    const {small} = m, t = o.t, R = span(o.id, o.A, o.B), P = plane(b, -5, 5, -R, R, TOP(m), BOT(m)), n = small ? 41 : 61, W = P.w / n;
    const k1 = key(t, [[.5, 0], [2, 1]]), k2 = key(t, [[2.3, 0], [4, 1]]), kc = key(t, [[4, 0], [4.6, 1]]), off = o.L ? key(t, [[o.L - .7, 1], [o.L, 0]]) : 1, dim = mix(1, .3, kc);
    axis(g, P, m);
    for (let i = 0; i < n; i++) {
      const q = -4.8 + 9.6 * i / (n - 1), v1 = o.A(q) * k1 * off, v2 = o.B(q) * clamp(k2 * 1.6 - i / n * .6, 0, 1) * off, x = P.X(q), y = P.Y(v1); g.globalAlpha = dim;
      if (abs(v1) > .004) pen.box(g, x - W * .38, min(P.Y(0), y), W * .76, abs(y - P.Y(0)), 0, o.ca);
      if (abs(v2) > .004) { const z = P.Y(v1 + v2); pen.box(g, x - W * .19, min(y, z), W * .38, abs(y - z), 0, o.cb); }
    }
    g.globalAlpha = 1;
    if (o.ghost) { g.globalAlpha = 1 - kc * .9 * off; curve(g, P, o.ghost, PSI, small ? 2 : 3, {dash: [6, 5]}); g.globalAlpha = 1; }
    if (kc * off > .02) { g.globalAlpha = kc * off; if (o.c !== GREY) fill(g, P, q => o.A(q) + o.B(q), o.soft); curve(g, P, q => o.A(q) + o.B(q), o.c === GREY ? INK : o.c, small ? 2.8 : 4.4); g.globalAlpha = 1; }
    return {P, kc: kc * off};
  };
  const act = (n, op) => ({id: `${n}${op}`, A: q => M.mul(n, q) / R2, B: q => (op ? 1 : -1) * M.slope(n, q) / R2, ca: '#7c9fdd', cb: '#ef9a55', c: n === 0 && op ? GREY : op ? DN : UP, soft: op ? 'rgba(194,58,43,.14)' : 'rgba(40,140,80,.15)', ghost: q => M.psi(n, q)});
  /* 사다리와 막대 쌓기를 나란히: 1부의 기본 그림 */
  const work = (g, m, n, op, t, L, N = 7) => {
    const S = split(m), {small} = m, to = M.next(n, op), nil = to < 0, u = key(t, [[4.1, 0], [4.9, 1]]) * (L ? key(t, [[L - .7, 1], [L, 0]]) : 1);
    const lit = {[n]: PSI}; if (!nil && u > .9) lit[to] = op ? DN : UP; const D = ladder(g, S.L, m, N, {lit}); if (small) D.cx -= 6;
    if (!nil) { stepArrow(g, D, n, to, op ? DN : UP, D.x1 - (small ? 9 : 16), small); hop(g, D, n, to, u); } else { g.globalAlpha = 1 - u; hop(g, D, n, n, 0); g.globalAlpha = 1; }
    card(g, S.G, small); const r = pile(g, S.G, m, {...act(n, op), t, L});
    legend(g, S.G, m, [['x를 곱한 것', MUL], [op ? '기울기를 더해요' : '기울기를 빼요', SLP, .35 + .65 * key(t, [[2, 0], [2.5, 1]])]]);
    foot(g, S.G, m, r.kc > .6 ? (nil ? '모두 지워져 0이에요' : M.size(n, op) === 1 ? `${to}번 칸의 모양 그대로` : `${to}번 칸의 모양 × ${Number.isInteger(M.size(n, op)) ? M.size(n, op) : `√${round(M.size(n, op) ** 2)}`}`) : `점선은 ${n}번 칸의 모양`, r.kc > .6 ? (nil ? INK : op ? DN : UP) : C.soft);
    return {S, D, P: r.P};
  };
  const slide = (g, P, f, d, q, c, small) => { const ea = min(.7, q - P.lo), eb = min(.7, P.hi - q), y = f(q), a = d(q); pen.line(g, [[P.X(q - ea), P.Y(y - ea * a)], [P.X(q + eb), P.Y(y + eb * a)]], c, small ? 3 : 5); pen.dot(g, P.X(q), P.Y(y), small ? 4.5 : 7, c); };
  /* 예상: 바닥 모양 위를 접선이 미끄러진다 */
  const ask0 = (g, m) => { const S = split(m), {small} = m, D = ladder(g, S.L, m, 7, {lit: {0: PSI}}), q = still ? 1 : 3 * sin(m.t * .9); hop(g, D, 0, 0, 0); card(g, S.G, small); const P = plane(S.G, -5, 5, -.35, .95, TOP(m), BOT(m)); axis(g, P, m); fill(g, P, x => M.psi(0, x), 'rgba(160,58,148,.12)'); curve(g, P, x => M.psi(0, x), PSI, small ? 2.6 : 4); slide(g, P, x => M.psi(0, x), x => M.slope(0, x), q, SLP, small); legend(g, S.G, m, [['바닥 상태의 모양', PSI], ['기울기', SLP]]); foot(g, S.G, m, '점마다 자리 x도, 기울기도 달라요'); };
  /* 재료 두 가지를 함께 그려 간다 */
  const parts = (g, m) => {
    const B = area(m), {small} = m, gp = small ? 7 : 14, H = (B.h - gp) / 2, a = {...B, h: H}, b = {...B, y: B.y + H + gp, h: H}, t = clock(m, 8.5, 6), q = key(t, [[.3, -4.6], [5.6, 4.6]]), k = key(t, [[7.9, 1], [8.5, 0]]);
    card(g, a, small); card(g, b, small); const P = plane(a, -5, 5, -.75, .75, small ? 24 : 38, small ? 5 : 10), Q = plane(b, -5, 5, -1.1, 1.1, small ? 24 : 38, small ? 5 : 10); axis(g, P, m); axis(g, Q, m);
    curve(g, P, x => M.psi(1, x), PSI, small ? 2.6 : 4); g.globalAlpha = k; curve(g, Q, x => M.mul(1, x), MUL, small ? 2.6 : 4, {to: q}); curve(g, Q, x => M.slope(1, x), SLP, small ? 2.6 : 4, {to: q});
    pen.line(g, [[P.X(q), P.Y(M.psi(1, q))], [P.X(q), P.Y(0)]], MUL, small ? 2 : 3); slide(g, P, x => M.psi(1, x), x => M.slope(1, x), q, SLP, small); pen.dot(g, Q.X(q), Q.Y(M.mul(1, q)), small ? 4 : 6, MUL); pen.dot(g, Q.X(q), Q.Y(M.slope(1, q)), small ? 4 : 6, SLP); g.globalAlpha = 1;
    legend(g, a, m, [['1번 칸의 모양', PSI]]); legend(g, b, m, [['x를 곱한 것', MUL], ['기울기', SLP]]);
  };
  /* 결과의 제곱 넓이가 n+1 배. √ 로 나누면 다시 1 */
  const sizes = (g, m) => {
    const S = split(m), {small} = m, T = 2.8, t = clock(m, T * 3, T + 1.2), n = min(2, floor(t / T)), u = t - n * T, k = key(u, [[.3, 0], [1, 1]]), z = key(u, [[1.7, 1], [2.4, 0]]), big = n + 1, A = k < 1 ? mix(1, big, k) : mix(1, big, z);
    const D = ladder(g, S.L, m, 7, {lit: {[k > .5 ? n + 1 : n]: k > .5 ? UP : PSI}}); hop(g, D, n, n + 1, k); card(g, S.G, small);
    const mh = small ? 30 : 52, P = plane(S.G, -5, 5, 0, 1.06, TOP(m), BOT(m) + mh), f = q => mix(M.psi(n, q) ** 2, M.psi(n + 1, q) ** 2, k) * A; axis(g, P, m, 0); fill(g, P, f, 'rgba(40,140,80,.22)'); curve(g, P, f, UP, small ? 2.4 : 3.8);
    legend(g, S.G, m, [['모양을 제곱한 넓이', UP]]); const x0 = P.x + 4, W = (P.w - 8) / 3.4, y = S.G.y + S.G.h - BOT(m) - mh * .42, hh = small ? 9 : 16; for (let i = 0; i < 3; i++) pen.box(g, x0 + i * W + 1, y - hh / 2, W - 2, hh, 2, '#e8ebf2'); pen.box(g, x0, y - hh / 2, A * W, hh, 2, UP);
    foot(g, S.G, m, u < 1 ? `${n}번 칸에서 올리는 중` : z > .5 ? `넓이 ${big}배` : n ? `√${big}로 나눠 다시 1` : '처음부터 넓이 1', UP);
  };
  /* ψ′ = −xψ 를 따라 가운데에서 바깥으로 그려 간다 */
  const bell = (g, m) => {
    const B = area(m), {small} = m, t = clock(m, 8, 6), q = key(t, [[.6, .02], [5, 4.2], [7.4, 4.2], [8, .02]]), P = plane(B, -4.6, 4.6, -.06, .84, TOP(m), BOT(m)); card(g, B, small); axis(g, P, m); const f = x => M.psi(0, x);
    for (let i = -8; i <= 8; i++) { const x = i * .5; if (abs(x) > q + .01) continue; const d = M.slope(0, x), e = .2; pen.line(g, [[P.X(x - e), P.Y(f(x) - e * d)], [P.X(x + e), P.Y(f(x) + e * d)]], 'rgba(217,100,12,.45)', small ? 5 : 9); }
    fill(g, P, f, 'rgba(160,58,148,.13)', -q, q); curve(g, P, f, PSI, small ? 2.6 : 4, {from: -q, to: q}); for (const s of [-1, 1]) { if (q < 4.1) { const d = M.slope(0, s * q), e = .55; pen.line(g, [[P.X(s * q - e), P.Y(f(q) - e * d)], [P.X(s * q + e), P.Y(f(q) + e * d)]], SLP, small ? 3 : 5); } pen.dot(g, P.X(s * q), P.Y(f(q)), small ? 4.5 : 7, PSI); }
    legend(g, B, m, [['이어 그린 모양', PSI], ['기울기 = −x × 높이', SLP]]); foot(g, B, m, q > 4 ? '종 모양 하나만 나와요' : '멀어질수록 가팔라지다 바닥에 눕는 중', q > 4 ? PSI : C.soft);
  };
  /* 차례 바꾸기: 두 사다리 */
  const order = (g, m, open) => {
    const B = area(m), {small} = m, gp = small ? 8 : 16, W = (B.w - gp) / 2, px = small ? 13 : 16, t = open ? clock(m, 7, 5) : clock(m, 4.4, 0), e = open ? 1 : .8, u1 = key(t, [[.5 * e, 0], [1.5 * e, 1]]), u2 = key(t, [[2.1 * e, 0], [3.1 * e, 1]]);
    [[3, '올린 뒤 내리기', 3], [1, '내린 뒤 올리기', 2]].forEach(([j, name, v], i) => {
      const x = B.x + i * (W + gp), b = {x, y: B.y, w: W, h: B.h}, lw = small ? 70 : 130, L = {x: x + (W - lw) / 2 - (open ? (W - lw) * .3 : 0), y: B.y + (small ? 26 : 44), w: lw, h: B.h - (small ? 32 : 58)}; card(g, b, small); pen.text(g, name, x + W / 2, B.y + (small ? 14 : 24), px, {halo: 0, w: 600, c: i ? DN : UP});
      const D = ladder(g, L, m, 5, {lit: {2: PSI}}); hop(g, D, u2 > 0 ? j : 2, u2 > 0 ? 2 : j, u2 > 0 ? u2 : u1, PSI, {side: i ? -1 : 1});
      if (open) { const X = L.x + lw + (x + W - L.x - lw) / 2, y = B.y + B.h * .42, d = small ? 24 : 40; if (u1 > .9) pen.text(g, `× √${v}`, X, y - d, px + 2, {halo: 0, w: 600, c: i ? DN : UP}); if (u2 > .9) { pen.text(g, `× √${v}`, X, y, px + 2, {halo: 0, w: 600, c: i ? UP : DN}); pen.text(g, `= ${v}배`, X, y + d * 1.2, px + 5, {halo: 0, w: 700, c: PSI}); } }
    });
  };
  const fmtCell = x => (x < 0 ? '없음' : `${round(x)}번`);
  const nn = m => clamp(round(m.s.n), 0, 5), oo = m => round(m.s.op);
  const none = {show: [], lit: [], fix: 1};
  const part1 = {
    k: '올리고 내리기', nick: '한 칸씩', s: {n: 1, op: 0}, b: {n: 1, op: 0}, act: 'n', cols: '1fr 1.2fr 1fr',
    n: {
      n: {i: 1, at: [0, 0], n: '처음 칸 n', d: 0, min: 0, max: 5, step: 1, x0: 0, c: PSI, tag: () => ''},
      op: {i: 1, at: [0, 1], n: '연산', opts: ['올리기', '내리기'], c: INK, tag: () => ''},
      c: {at: [1, 0], n: '크기', u: '배', d: 2, c: C.orange, t: SLPT, f: s => M.size(round(s.n), round(s.op)), lo: () => 0, hi: () => 2.6, tag: () => '', e: s => (round(s.op) ? `√(n) = √${round(s.n)}` : `√(n + 1) = √${round(s.n) + 1}`)},
      m: {at: [1, 1], n: '다음 칸', d: 0, c: UP, f: s => M.next(round(s.n), round(s.op)), fmt: fmtCell, lo: () => -1, hi: () => 6, tag: () => '', e: s => `${tint(PSI, round(s.n))} ${round(s.op) ? '− 1' : '+ 1'}`},
      E: {at: [2, 1], n: '다음 칸의 에너지', u: 'ħω', d: 1, c: MUL, f: s => M.energy(M.next(round(s.n), round(s.op))), fmt: (x, s) => (M.next(round(s.n), round(s.op)) < 0 ? '없음' : num(x, 1)), lo: () => 0, hi: () => 7, tag: () => '', e: s => (M.next(round(s.n), round(s.op)) < 0 ? '아래 칸이 없어요' : `${tint(UP, M.next(round(s.n), round(s.op)))} + ½`)},
    },
    l: [['n', 'c'], ['op', 'm'], ['n', 'm'], ['m', 'E']],
    steps: [
      {
        k: '예상', h: '종 모양에 x를 곱하고<br>기울기를 빼면 무엇이 될까요?', p: '용수철에 매인 입자의 바닥 상태예요. 자리마다 높이에 x를 곱한 값에서, 그 자리의 기울기를 빼요. 길이는 x₀ = √(ħ/mω)를 1로 재요.',
        s: {n: 0, op: 0}, b: {n: 0, op: 0}, ...none, ui: {see: 1}, ask: ['더 높은 종 모양', '다음 칸의 모양', '아무것도 남지 않는다'],
        a: {h: '다음 칸의 모양이<br>그대로 나와요', show: [], ui: {see: 2}, p: ['왼쪽은 아래로, 오른쪽은 위로 자라 종이 아니에요. 가운데에서 0이 되는 1번 칸의 모양이에요.', '맞아요. 가운데에서 0이 되고 양쪽이 반대로 솟은 1번 칸의 모양이에요. 방정식을 새로 풀지 않았어요.', '더하면 지워지지만 빼면 두 몫이 같은 쪽으로 쌓여요. 그래서 1번 칸의 모양이 나와요.']},
        go: '다른 칸에서도 될까요?',
      },
      {k: '재료', h: '재료는 두 가지,<br>x를 곱한 것과 기울기예요', p: '위쪽 점이 1번 칸의 모양을 따라가요. 높이에 자리 x를 곱하면 파란 선, 그 자리의 기울기를 적으면 주황 선이에요. x는 위치를, 기울기는 운동량을 맡아요.', s: {n: 1, op: 0}, b: {n: 1, op: 0}, ...none, ui: {parts: 1}},
      {k: '올리기', h: '기울기를 빼면<br>한 칸 위의 모양이에요', p: '파란 막대 끝에서 기울기만큼 빼고 √2로 나눴어요. 끝을 이으면 마디가 하나 더 많은 2번 칸의 모양이에요.', s: {n: 1, op: 0}, b: {n: 1, op: 0}, show: ['m'], lit: ['n', 'm'], fix: 1, ui: {op: 1}},
      {k: '내리기', h: '같은 재료를 더하면<br>한 칸 아래의 모양이에요', p: '이번에는 기울기를 더했어요. 1번 칸에서 마디가 하나 사라져 바닥의 종 모양이 돼요. 더하고 빼는 부호 하나가 방향을 정해요.', s: {n: 1, op: 1}, b: {n: 1, op: 0}, act: 'op', show: ['m'], lit: ['op', 'm'], fix: 1, ui: {op: 1}},
      {k: '크기', h: '올린 모양은 √(n+1)배,<br>내린 모양은 √(n)배예요', p: '올린 모양을 제곱한 넓이는 1배, 2배, 3배로 커져요. 확률의 합은 1이어야 하니 그 제곱근으로 나눠야 진짜 다음 칸이 돼요.', s: {n: 1, op: 0}, b: {n: 1, op: 0}, show: ['c', 'm'], lit: ['n', 'c'], fix: 1, ui: {size: 1}},
      {k: '바닥', h: '바닥에서 내리면<br>아무것도 남지 않아요', p: '종 모양에서는 x를 곱한 것과 기울기가 크기가 같고 부호가 반대예요. 더하면 모든 자리에서 0이라, 사다리는 여기서 끝나요.', s: {n: 0, op: 1}, b: {n: 0, op: 1}, show: ['c', 'm'], lit: ['c', 'm'], fix: 1, ui: {op: 1}},
      {k: '종 모양', h: '그 조건만으로<br>바닥의 모양이 정해져요', p: '더해서 0이라면 기울기가 −x × 높이라는 뜻이에요. 가운데에서 이 기울기를 따라 이어 그리면 종 모양 하나만 나와요. 여기서부터 올리면 모든 칸을 만들 수 있어요.', s: {n: 0, op: 1}, b: {n: 0, op: 1}, ...none, ui: {bell: 1}},
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const n = round(s.n), o = round(s.op), j = M.next(n, o); return j < 0 ? '0번 칸에서 내리면<br>아무것도 없어요' : `${n}번 칸에서 ${o ? '내리면' : '올리면'}<br>${j}번 칸의 √${o ? n : n + 1}배예요`; }, p: '공을 끌어 처음 칸을 고르고, 연산을 바꿔 보세요. <b>a†ψₙ = √(n+1) ψₙ₊₁, aψₙ = √(n) ψₙ₋₁</b>',
        s: {n: 2, op: 0}, b: {n: 1, op: 0}, act: 'n', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '올린 모양의 크기가 2배가 되는<br>처음 칸을 찾으세요', p: '공이나 막대로 칸을 골라요. 크기의 2배는 제곱한 넓이로는 4배예요.', s: {n: 1, op: 0}, b: {n: 1, op: 0}, act: 'n', show: [], fix: ['op'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => round(s.n) === 3,
            yes: '맞았어요.<br>3번 칸이에요', yp: '√(n + 1) = 2이니 n + 1 = 4, n = 3이에요. 결과는 4번 칸 모양의 2배예요.', no: ({s}) => (s.n > 3 ? '크기가 2배보다 커요. 아래 칸을 골라 보세요.' : '크기가 2배보다 작아요. 위 칸을 골라 보세요.'),
          },
          {
            h: '2번 칸에서 두 차례로 오가면<br>크기는 어떻게 될까요?', p: '하나는 올린 뒤 내리고, 다른 하나는 내린 뒤 올려요. 둘 다 2번 칸으로 돌아와요.', s: {n: 2, op: 0}, b: {n: 2, op: 0}, ...none, keep: 1, ui: {order: 1}, after: {order: 2}, ask: ['둘 다 처음 크기 그대로다', '올린 뒤 내린 쪽이 더 크다', '내린 뒤 올린 쪽이 더 크다'], ok: 1,
            yes: '맞았어요.<br>3배와 2배예요', yp: 'aa†ψ₂ = √3·√3 ψ₂ = 3ψ₂, a†aψ₂ = √2·√2 ψ₂ = 2ψ₂예요. 어느 칸에서나 차이는 1이라 [a, a†] = 1이에요.',
            why: ['옮길 때마다 크기가 √(n+1)배나 √(n)배로 바뀌어요. 두 번 곱해 보세요.', '', '올릴 때는 √(n+1), 내릴 때는 √(n)이에요. 2번에서 올리면 √몇일까요?'],
          },
          {
            h: '바닥 상태를 내렸다가<br>다시 올리면 무엇이 될까요?', p: '내리기를 먼저 하고, 그 결과에 올리기를 해요.', s: {n: 0, op: 1}, b: {n: 0, op: 1}, ...none, keep: 1, ui: {nil: 1}, after: {nil: 2}, ask: ['바닥 상태로 돌아온다', '아무것도 남지 않는다', '1번 칸이 된다'], ok: 1,
            yes: '맞았어요.<br>0은 올려도 0이에요', yp: 'aψ₀ = 0은 바닥 상태가 아니라 모든 자리에서 높이가 0이라는 뜻이에요. 그래서 a†aψ₀ = 0이에요.',
            why: ['내린 순간 모양이 지워졌어요. 남은 것에 x를 곱하고 기울기를 재 보세요.', '', '먼저 내렸어요. 올리기를 할 때 모양이 남아 있나요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem.t0 = 0; m.mem.id = null; m.mem.own = 0; }, touch(m) { m.mem.t0 = m.t; m.mem.own = 1; },
    knobs(m) { if (!(m.ui.free || m.ui.aim === 1)) return []; const S = split(m), n = nn(m), sm = m.small; return [{id: 'n', x: S.L.x + S.L.w / 2 + (sm ? 6 : 9), y: rungY(S.L, m, n, 7) - (sm ? 7 : 11), r: 36}]; },
    pull(m, id, x, y) { const S = split(m), a = rungY(S.L, m, 0, 7), b = rungY(S.L, m, 1, 7); m.mem.own = 1; m.set({n: clamp(round((a - y) / (a - b)), 0, 5)}, 'n'); },
    draw(g, w, h, m) {
      const {ui, small} = m; room(g, w, h, m);
      if (ui.see === 1) return ask0(g, m);
      if (ui.see) return work(g, m, 0, 0, still ? 6 : m.t);
      if (ui.parts) return parts(g, m);
      if (ui.size) return sizes(g, m);
      if (ui.bell) return bell(g, m);
      if (ui.order) return order(g, m, ui.order > 1);
      if (ui.op) return work(g, m, nn(m), oo(m), clock(m, 9, 6), 9);
      if (ui.nil === 1) { const S = split(m), D = ladder(g, S.L, m, 7, {lit: {0: PSI}}); hop(g, D, 0, 0, 0); card(g, S.G, small); const P = plane(S.G, -5, 5, -.5, .95, TOP(m), BOT(m)), q = still ? 1 : 3 * sin(m.t * .9); axis(g, P, m); fill(g, P, x => M.psi(0, x), 'rgba(160,58,148,.12)'); curve(g, P, x => M.psi(0, x), PSI, small ? 2.6 : 4); slide(g, P, x => M.psi(0, x), x => M.slope(0, x), q, SLP, small); legend(g, S.G, m, [['바닥 상태의 모양', PSI]]); foot(g, S.G, m, '먼저 내리기, 다음에 올리기'); return; }
      if (ui.nil) return work(g, m, 0, 1, still ? 6 : m.t);
      const n = nn(m), op = ui.aim ? 0 : oo(m), id = `${n}${op}`; if (m.mem.id !== id) { m.mem.id = id; m.mem.t0 = m.t; }
      if (ui.aim === 1) { const S = split(m), D = ladder(g, S.L, m, 7, {lit: {[n]: PSI}}), u = still ? 0 : key((m.t - m.mem.t0) % 3, [[.8, 0], [1.6, 1], [2.3, 1], [2.9, 0]]); stepArrow(g, D, n, n + 1, UP, D.x1 - (small ? 9 : 16), small); if (u > .01) { g.globalAlpha = .45; hop(g, D, n, n + 1, u, UP); g.globalAlpha = 1; } hop(g, D, n, n, 0, PSI); card(g, S.G, small); const P = plane(S.G, -5, 5, -.85, .85, TOP(m), BOT(m)); axis(g, P, m); fill(g, P, x => M.psi(n, x), 'rgba(160,58,148,.12)'); curve(g, P, x => M.psi(n, x), PSI, small ? 2.6 : 4); legend(g, S.G, m, [[`${n}번 칸의 모양`, PSI]]); foot(g, S.G, m, '올린 뒤의 크기가 2배인 칸은?'); return; }
      if (ui.free && !m.mem.own) return work(g, m, n, op, clock(m, 9, 6), 9);
      work(g, m, n, op, still ? 6 : min(6, (m.t - m.mem.t0) * 1.5));
    },
  };
  /* ════ 2부. 기댓값을 쉽게 ════ */
  /* 파동을 저마다의 칸 위에 얹어 그리는 자리 */
  const rack = (g, b, m, N, o = {}) => {
    const {small} = m, px = small ? 13 : 16, x = b.x + (small ? 24 : 42), w = b.w - (small ? 34 : 62), top = o.top ?? (small ? 42 : 72), bot = o.bot ?? (small ? 20 : 36), gap = (b.h - top - bot) / (N - 1), Y = i => b.y + b.h - bot - i * gap, X = q => x + (q + 5) / 10 * w;
    for (let i = 0; i < N; i++) { const on = o.lit && o.lit[i]; pen.line(g, [[x, Y(i)], [x + w, Y(i)]], on || '#cbd2e0', small ? (on ? 2.4 : 1.6) : on ? 3.4 : 2.4); pen.text(g, `${i}`, b.x + (small ? 12 : 22), Y(i), px, {halo: 0, w: 600, c: on || C.soft}); }
    const wave = (f, at, c, W = 1) => { const q = [], y = Y(at), A = gap * .8; for (let i = 0; i <= 130; i++) { const v = -5 + i / 13; q.push([X(v), y - f(v) * A]); } pen.area(g, [[X(-5), y], ...q, [X(5), y]], c.soft); pen.line(g, q, c.c, (small ? 2.2 : 3.6) * W); };
    return {X, Y, wave, gap};
  };
  const cP = {c: PSI, soft: 'rgba(160,58,148,.14)'}, cM = {c: MUL, soft: 'rgba(35,96,196,.14)'}, cU = {c: UP, soft: 'rgba(40,140,80,.15)'}, cD = {c: DN, soft: 'rgba(194,58,43,.13)'};
  /* x 를 곱한 모양이 이웃 두 칸으로 갈라진다 */
  const fork = (g, m, open) => {
    const B = area(m), {small} = m, t = open ? clock(m, 8, 5.5) : clock(m, 6, 4), k = open ? 1 : key(t, [[.8, 0], [2, 1], [5, 1], [5.8, 0]]), z = open ? key(t, [[.8, 0], [2.6, 1], [7.2, 1], [7.9, 0]]) : 0; card(g, B, small);
    const R = rack(g, B, m, 5, {lit: {2: PSI, ...(z > .9 ? {1: DN, 3: UP} : {})}});
    if (z < .02) R.wave(q => mix(1, q, k) * M.psi(2, q), 2, k > .5 ? cM : cP); else { R.wave(q => M.down(2, q) / R2, 2 - z, cD); R.wave(q => M.up(2, q) / R2, 2 + z, cU); }
    legend(g, B, m, z > .9 ? [['3번 칸의 몫', UP], ['1번 칸의 몫', DN]] : z > .02 ? [['두 몫으로 갈라지는 중', MUL]] : [k > .5 ? ['x를 곱한 모양', MUL] : ['2번 칸의 모양', PSI]]);
  };
  /* 올린 것과 내린 것을 더하면 기울기가 지워진다 */
  const both = (g, m) => {
    const B = area(m), {small} = m, t = clock(m, 9, 6), R = {...B}; card(g, B, small);
    const r = pile(g, R, m, {id: 'both', A: q => M.up(2, q), B: q => M.down(2, q), ca: '#74b98f', cb: '#e08376', c: MUL, soft: 'rgba(35,96,196,.13)', t, L: 9});
    legend(g, B, m, [['올린 모양', UP], ['내린 모양', DN, .35 + .65 * key(t, [[2, 0], [2.5, 1]])], [small ? 'x의 √2배' : 'x를 곱한 것의 √2배', MUL, r.kc]]); foot(g, B, m, r.kc > .6 ? '기울기는 지워지고 x만 남아요' : '2번 칸에서 올린 것과 내린 것', r.kc > .6 ? MUL : C.soft);
  };
  /* 이웃한 두 모양을 곱한 넓이를 왼쪽부터 더해 간다 */
  const overlap = (g, m) => {
    const B = area(m), {small} = m, t = clock(m, 8, 6), q = key(t, [[.5, -4.6], [5, 4.6], [7.4, 4.6], [8, -4.6]]), mh = small ? 30 : 54, P = plane(B, -5, 5, -.36, .36, TOP(m), BOT(m) + mh), f = x => M.psi(2, x) * M.psi(3, x), n = 60; card(g, B, small); axis(g, P, m);
    curve(g, P, x => M.psi(2, x) * .5, '#d6a5d1', small ? 1.8 : 2.6, {dash: [6, 5]}); curve(g, P, x => M.psi(3, x) * .5, '#9ccbb0', small ? 1.8 : 2.6, {dash: [6, 5]});
    fill(g, P, x => max(0, f(x)), 'rgba(35,96,196,.35)', P.lo, q); fill(g, P, x => min(0, f(x)), 'rgba(217,100,12,.38)', P.lo, q); curve(g, P, f, INK, small ? 2.2 : 3.4, {to: q}); pen.line(g, [[P.X(q), P.y], [P.X(q), P.y + P.h]], '#9aa6b3', 1.4, [4, 4]);
    let a = 0, hi = .01; for (let i = 0; i < 400; i++) { const x = -5 + (i + .5) / 40; if (x < q) a += f(x) / 40; } for (let i = 0, c = 0; i < 400; i++) { c += f(-5 + (i + .5) / 40) / 40; hi = max(hi, abs(c)); }
    const y = B.y + B.h - BOT(m) - mh * .45, cx = P.X(0), W = P.w * .4, end = q > 4.5; pen.line(g, [[cx - W, y], [cx + W, y]], '#dfe4ed', small ? 8 : 14); pen.line(g, [[cx, y], [cx + a / hi * W, y]], a > 0 ? '#8fb0e6' : '#f0b07c', small ? 8 : 14); pen.line(g, [[cx, y - (small ? 8 : 13)], [cx, y + (small ? 8 : 13)]], INK, 2); if (end) pen.dot(g, cx, y, small ? 5 : 8, PSI);
    legend(g, B, m, [['2번', PSI], ['3번', UP], [small ? '곱' : '둘을 곱한 것', INK]]); foot(g, B, m, end ? '모두 더하면 0이에요' : '지금까지 더한 넓이', end ? PSI : C.soft);
  };
  /* 두 번 옮겨 제자리로 오는 길 */
  const WAYS = [[2, 3, 2, '위, 아래', '√3 × √3 = 3'], [2, 1, 2, '아래, 위', '√2 × √2 = 2'], [2, 3, 4, '위, 위', '4번 칸'], [2, 1, 0, '아래, 아래', '0번 칸']];
  const paths = (g, m) => {
    const S = split(m, m.small ? 96 : undefined), {small, B = S.G} = m, T = 1.5, t = clock(m, T * 4 + 2.5, T * 4 + 1), i = min(3, floor(t / T)), u = t - i * T, w = WAYS[i], a = key(u, [[.1, 0], [.6, 1]]), c = key(u, [[.75, 0], [1.25, 1]]), px = small ? 13 : 17, done = t > T * 4;
    const D = ladder(g, S.L, m, 5, {lit: {2: PSI}}); hop(g, D, done ? 2 : c > 0 ? w[1] : 2, done ? 2 : c > 0 ? w[2] : w[1], done ? 0 : c > 0 ? c : a, PSI, {side: (w[1] > 2 ? 1 : -1)}); card(g, S.G, small);
    legend(g, S.G, m, [['2번 칸에서 두 번 옮기기', PSI]]); const y0 = B.y + (small ? 44 : 84), dy = (B.h - (small ? 78 : 150)) / 3.6;
    WAYS.forEach((v, j) => { if (t < j * T) return; const y = y0 + j * dy, on = j < 2, fin = t > j * T + 1.3; if (fin) pen.box(g, B.x + 8, y - dy * .42, B.w - 16, dy * .84, 6, on ? 'rgba(160,58,148,.11)' : '#f1f3f7'); pen.text(g, v[3], B.x + (small ? 16 : 30), y, px, {al: 'left', halo: 0, w: 600, c: on ? C.ink : C.soft}); if (fin) pen.text(g, on ? v[4] : `${v[4]}이라 빠져요`, B.x + B.w - (small ? 16 : 30), y, px, {al: 'right', halo: 0, w: 600, c: on ? PSI : C.soft}); });
    if (done) foot(g, S.G, m, small ? '3 + 2 = 5, 그 절반이 2.5' : '돌아온 몫만 더해 3 + 2 = 5, 그 절반이 2.5예요', PSI);
  };
  /* 확률과 퍼짐 */
  const PM = 34, dens = (g, b, m, L, f, sd, o = {}) => {
    const {small} = m, pm = o.pm ?? PM, P = plane(b, -pm, pm, 0, o.top ?? .15, TOP(m), BOT(m) + (small ? 18 : 30)); axis(g, P, m, 0); fill(g, P, f, 'rgba(160,58,148,.2)'); curve(g, P, f, PSI, small ? 2.4 : 3.8); const y = P.Y(0) + (small ? 9 : 15);
    if (sd) { pen.span(g, P.X(-sd), y, P.X(sd), y, o.c || C.orange, small ? 2.4 : 3.6, small ? 4 : 6); for (const s of [-sd, sd]) pen.line(g, [[P.X(s), P.Y(0)], [P.X(s), P.Y(f(s))]], o.c || C.orange, small ? 1.6 : 2.4, [4, 4]); } return P;
  };
  const spread = (g, m) => {
    const S = split(m), T = 1.7, t = clock(m, T * 5, T * 2), n = min(4, floor(t / T)), u = n < 4 ? key(t - n * T, [[1.1, 0], [1.7, 1]]) : key(t - n * T, [[1.1, 0], [1.7, 1]]), to = n < 4 ? n + 1 : 0, L = 4.8, D = ladder(g, S.L, m, 6, {lit: {[u > .5 ? to : n]: PSI}}); hop(g, D, n, to, u); card(g, S.G, m.small);
    const v = mix(M.x2(n, L), M.x2(to, L), u); dens(g, S.G, m, L, x => mix(M.psi(n, x / L) ** 2, M.psi(to, x / L) ** 2, u) / L, sqrt(v), {pm: 24}); legend(g, S.G, m, [['확률', PSI], ['퍼짐', SLP]]); foot(g, S.G, m, u < .05 ? `${n}번 칸: ⟨x²⟩ = ${num(n + .5, 1)} x₀²` : '칸을 옮기는 중');
  };
  /* 고르기 규칙: x 를 사이에 둔 겹침의 표 */
  const rule = (g, m) => {
    const B = area(m), {small} = m, N = 5, t = clock(m, 9, 7), cnt = key(t, [[.3, 0], [.31, .01]]) ? clamp((t - .3) / 4.2, 0, 1) * N * N : 0, px = small ? 13 : 16, gp = small ? 7 : 14, gw = min(B.w * .62, B.h * 1.25), G = {x: B.x, y: B.y, w: gw, h: B.h}, L = {x: B.x + gw + gp, y: B.y, w: B.w - gw - gp, h: B.h}; card(g, G, small);
    const x0 = G.x + (small ? 24 : 42), y0 = G.y + (small ? 42 : 72), cw = (G.w - (small ? 32 : 58)) / N, ch = (G.h - (small ? 50 : 88)) / N; pen.text(g, small ? 'x로 이어지는 크기' : 'x를 사이에 두고 이어지는 크기 (x₀)', G.x + G.w / 2, G.y + (small ? 13 : 22), px, {halo: 0, w: 600, c: MUL});
    for (let i = 0; i < N; i++) { pen.text(g, `${i}`, x0 + cw * (i + .5), y0 - (small ? 11 : 17), px, {halo: 0, w: 600, c: C.soft}); pen.text(g, `${i}`, x0 - (small ? 12 : 20), y0 + ch * (i + .5), px, {halo: 0, w: 600, c: C.soft}); }
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const k = clamp(cnt - (i * N + j), 0, 1), v = M.link(i, j); pen.box(g, x0 + j * cw + 1.5, y0 + i * ch + 1.5, cw - 3, ch - 3, 3, '#eef1f6'); if (k > 0) { g.globalAlpha = k; if (v) pen.box(g, x0 + j * cw + 1.5, y0 + i * ch + 1.5, cw - 3, ch - 3, 3, `rgba(35,96,196,${(.25 + .4 * v).toFixed(2)})`); pen.text(g, v ? num(v, small ? 1 : 2) : '0', x0 + (j + .5) * cw, y0 + (i + .5) * ch, px, {halo: 0, w: v ? 700 : 400, c: v ? '#fff' : C.mute}); g.globalAlpha = 1; } }
    const D = ladder(g, L, m, N, {}), T = 8, s = still ? 0 : m.t % T, i = min(7, floor(s)), seq = [0, 1, 2, 3, 4, 3, 2, 1, 0]; hop(g, D, seq[i], seq[i + 1], key(s - i, [[.25, 0], [.75, 1]]));
  };
  /* 결맞은 상태: 모양을 지키며 오가는 꾸러미 */
  const AL = 1.5, swing = (g, m) => {
    const S = split(m), {small} = m, t = still ? .6 : m.t * 1.5, N = 6, D = ladder(g, S.L, m, N, {}); for (let i = 0; i < N; i++) { const W = (D.x1 - D.x0) * M.share(i, AL) * 2.6; pen.box(g, D.cx - W / 2, D.Y(i) - (small ? 5 : 8), W, small ? 10 : 16, 3, PSI); }
    card(g, S.G, small); const P = plane(S.G, -5, 5, -.02, .95, TOP(m), BOT(m)), U = x => x * x * .055, c = R2 * AL * cos(t); curve(g, P, U, '#9aa6b3', small ? 2.4 : 4, {from: -4, to: 4}); const f = x => M.coh(x, AL, t); pen.area(g, [...pts(P, x => f(x) + .25, c - 2.6, c + 2.6), [P.X(c + 2.6), P.Y(.25)], [P.X(c - 2.6), P.Y(.25)]], 'rgba(160,58,148,.2)'); pen.line(g, pts(P, x => f(x) + .25, c - 2.6, c + 2.6), PSI, small ? 2.6 : 4);
    pen.ball(g, P.X(c), P.Y(U(c)) - (small ? 7 : 11), small ? 7 : 11, MUL); legend(g, S.G, m, [['확률', PSI], [small ? '고전 입자' : '고전 물리의 입자', MUL]]); foot(g, S.G, m, small ? '왼쪽은 섞인 칸의 몫' : '왼쪽 막대는 섞인 칸의 몫이에요');
  };
  /* 두 칸을 반씩 섞은 상태 */
  const blend = (g, m, open) => {
    const B = area(m), {small} = m, t = still ? 0 : m.t * 1.4; card(g, B, small);
    if (!open) { const R = rack(g, B, m, 2, {lit: {0: PSI, 1: UP}, bot: B.h * .27, top: B.h * .39}); for (const k of [1, -1]) { R.wave(q => k * M.psi(0, q), 0, {c: 'rgba(160,58,148,.22)', soft: 'rgba(160,58,148,.03)'}, .5); R.wave(q => k * M.psi(1, q), 1, {c: 'rgba(40,140,80,.25)', soft: 'rgba(40,140,80,.03)'}, .5); } R.wave(q => M.psi(0, q) * cos(t * .5), 0, cP); R.wave(q => M.psi(1, q) * cos(t * 1.5), 1, cU); return legend(g, B, m, [['0번 칸의 물결', PSI], ['1번 칸의 물결', UP]]); }
    const P = plane(B, -4, 4, 0, .9, TOP(m), BOT(m) + (small ? 16 : 26)), c = cos(t) / R2, y = P.Y(0) + (small ? 9 : 15); axis(g, P, m, 1); fill(g, P, q => M.beat(q, t), 'rgba(160,58,148,.2)'); curve(g, P, q => M.beat(q, t), PSI, small ? 2.6 : 4); pen.line(g, [[P.X(-1 / R2), y], [P.X(1 / R2), y]], '#f3c9a0', small ? 7 : 12); pen.dot(g, P.X(c), y, small ? 6 : 10, SLP); legend(g, B, m, [['확률', PSI], ['평균 위치', SLP]]); foot(g, B, m, '평균은 −0.71x₀와 0.71x₀ 사이를 오가요', SLPT);
  };
  /* x 를 세 번 */
  const TRI = [[0, 1, 2, 3], [0, 1, 2, 1], [0, 1, 0, 1]], thrice = (g, m, open) => {
    const B = area(m), {small} = m, n = open ? 3 : 1, gp = small ? 6 : 14, W = (B.w - gp * (n - 1)) / n, px = small ? 13 : 16, T = 5.4, t = open ? clock(m, T, 4) : still ? 0 : m.t % 2.4;
    for (let j = 0; j < n; j++) { const b = {x: B.x + j * (W + gp), y: B.y, w: W, h: B.h}, w = TRI[j], i = open ? min(2, floor(t / 1.1)) : 0, u = open ? (t > 3.3 ? 1 : key(t - i * 1.1, [[.15, 0], [.9, 1]])) : key(t, [[.4, 0], [1, .22], [1.6, 0]]), D = ladder(g, open ? {...b, h: b.h - (small ? 26 : 44)} : {...b, x: B.x + B.w * .2, w: B.w * .6}, m, 5, {lit: {0: PSI, ...(open && t > 3.3 ? {[w[3]]: UP} : {})}}); hop(g, D, w[i], w[i + 1], u); if (open) pen.text(g, t > 3.3 ? `${w[3]}번 칸` : `${i + 1}번째`, b.x + W / 2, b.y + b.h - (small ? 11 : 18), px, {halo: 0, w: 600, c: t > 3.3 ? UP : C.soft}); }
  };
  const part2 = {
    k: '기댓값', nick: '덧셈만으로', s: {n: 2, L: 4.8}, b: {n: 2, L: 4.8}, act: 'n', cols: '1fr 1.1fr 1.2fr',
    n: {
      n: {i: 1, at: [0, 0], n: '칸 n', d: 0, min: 0, max: 5, step: 1, x0: 0, c: PSI, tag: () => ''},
      L: {i: 1, at: [0, 1], n: '길이 눈금 x₀', u: 'pm', d: 1, min: 3, max: 8, step: .1, x0: 3, c: INK},
      b: {at: [1, 0], n: '돌아오는 몫의 합', d: 0, c: MUL, f: s => M.back(round(s.n)), lo: () => 0, hi: () => 12, tag: () => '', e: s => `(${round(s.n)} + 1) + ${round(s.n)}`},
      q: {at: [2, .5], n: '제곱의 평균 ⟨x²⟩', u: 'pm²', d: 1, c: C.orange, t: SLPT, f: s => M.x2(round(s.n), s.L), lo: () => 0, hi: s => max(140, 6 * s.L * s.L), e: s => `½ × ${tint(MUL, M.back(round(s.n)))} × ${tint(INK, `${num(s.L, 1)}²`)}`},
    },
    l: [['n', 'b'], ['b', 'q', '절반으로'], ['L', 'q', '제곱해 곱해요']],
    steps: [
      {
        k: '예상', h: '2번 칸의 모양에 x를 곱하면<br>어느 칸들이 섞여 나올까요?', p: '이번에는 기울기 없이 x만 곱해요. 나온 모양은 2번 칸도, 다른 한 칸의 모양도 아니에요. 여러 칸의 모양을 섞어야 해요.', s: {n: 2, L: 4.8}, b: {n: 2, L: 4.8}, ...none, ui: {fork: 1}, ask: ['1번과 3번만', '0번부터 모든 칸', '0번과 4번만'],
        a: {h: '이웃한 두 칸만<br>섞여 나와요', show: [], ui: {fork: 2}, p: ['맞아요. 1번과 3번 칸의 몫으로 꼭 갈라져요. x는 한 칸 올린 것과 한 칸 내린 것의 합이기 때문이에요.', '복잡해 보여도 1번과 3번 두 칸이면 충분해요. x는 한 칸 올린 것과 한 칸 내린 것의 합이에요.', '두 칸씩은 건너뛰지 못해요. x는 한 칸 올린 것과 한 칸 내린 것의 합이라 1번과 3번만 나와요.']}, go: '왜 이웃만 나올까요?',
      },
      {k: '더하기', h: '올린 것과 내린 것을 더하면<br>x만 남아요', p: '올릴 때는 기울기를 빼고 내릴 때는 더했어요. 둘을 합치면 기울기가 지워져요. 그래서 x = x₀(a + a†)/√2로 바꿔 쓸 수 있어요.', s: {n: 2, L: 4.8}, b: {n: 2, L: 4.8}, ...none, ui: {both: 1}},
      {k: '평균 x', h: '제자리로 못 오니<br>위치의 평균은 0이에요', p: '평균을 구하려면 x를 곱한 모양을 처음 모양과 다시 곱해 더해요. 그런데 x는 이웃 칸만 남기고, 이웃한 두 모양을 곱해 더하면 늘 0이에요.', s: {n: 2, L: 4.8}, b: {n: 2, L: 4.8}, ...none, ui: {over: 1}},
      {k: '두 번', h: 'x를 두 번 곱하면<br>돌아오는 길이 둘 있어요', p: '위로 갔다 오면 n + 1, 아래로 갔다 오면 n이 곱해져요. 2번 칸이면 3 + 2 = 5예요. x마다 1/√2이 붙으니 그 절반이 ⟨x²⟩이에요.', s: {n: 2, L: 4.8}, b: {n: 2, L: 4.8}, show: ['b', 'q'], lit: ['n', 'b'], fix: 1, ui: {paths: 1}},
      {k: '퍼짐', h: '칸이 오를수록<br>넓게 퍼져요', p: '⟨x²⟩은 0.5, 1.5, 2.5로 고르게 커져요. 주황 눈금은 그 제곱근인 퍼짐이에요. 길이 눈금 x₀는 4.8 pm로 두었어요.', s: {n: 4, L: 4.8}, b: {n: 0, L: 4.8}, show: ['b', 'q'], lit: ['n', 'q'], fix: 1, ui: {spread: 1}},
      {k: '고르기 규칙', h: '그래서 분자의 진동은<br>한 칸씩만 오르내려요', p: '두 원자의 전하가 다른 분자를 빛의 전기장이 흔들면, 그 에너지는 x에 비례해요. x는 이웃 칸만 이으니 한 칸씩만 옮겨요. 용수철이 완전하고 빛이 약할 때예요.', s: {n: 2, L: 4.8}, b: {n: 2, L: 4.8}, ...none, ui: {rule: 1}},
      {k: '결맞은 상태', h: '여러 칸을 알맞게 섞으면<br>진자처럼 오가요', p: '내리는 연산을 해도 모양이 그대로인 상태예요. 종 모양을 지키며 고전 입자와 나란히 오가요. 움직임은 아주 느리게 그렸어요.', s: {n: 2, L: 4.8}, b: {n: 2, L: 4.8}, ...none, ui: {swing: 1}},
      {k: '바꿔 보기', free: 1, h: ({s}) => `${round(s.n)}번 칸의 ⟨x²⟩은<br>${num(round(s.n) + .5, 1)} x₀²이에요`, p: '공을 끌어 칸을 바꾸고, 길이 눈금도 바꿔 보세요. 무겁거나 용수철이 셀수록 x₀가 짧아요. <b>⟨x²⟩ = (n + ½)ħ/mω, x₀² = ħ/mω</b>', s: {n: 3, L: 4.8}, b: {n: 0, L: 4.8}, act: 'n', ui: {free: 1}},
      {
        k: '문제', tasks: [
          {h: '⟨x²⟩이 56 pm²인<br>칸을 찾으세요', p: '길이 눈금 x₀는 4.0 pm예요. 초록 눈금이 그 퍼짐 √56 ≒ 7.5 pm예요.', s: {n: 0, L: 4}, b: {n: 0, L: 4}, act: 'n', show: [], fix: ['L'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => round(s.n) === 3, yes: '맞았어요.<br>3번 칸이에요', yp: '(n + ½) × 4.0² = 56이니 n + ½ = 3.5, n = 3이에요.', no: ({s}) => (s.n > 3 ? '너무 넓게 퍼져요. 56을 x₀²으로 나누면 n + ½이에요.' : '아직 덜 퍼져요. 56을 x₀²으로 나누면 n + ½이에요.')},
          {h: '0번과 1번 칸을 반씩 섞으면<br>처음 순간의 ⟨x⟩는 얼마일까요?', p: '처음 순간의 상태는 (ψ₀ + ψ₁)/√2이에요. 두 물결은 저마다의 빠르기로 떨려요.', s: {n: 0, L: 4.8}, b: {n: 0, L: 4.8}, ...none, keep: 1, ui: {mix: 1}, after: {mix: 2}, ask: ['0이다', 'x₀/2', 'x₀/√2'], ok: 2, yes: '맞았어요.<br>x₀/√2이에요', yp: 'x는 0번과 1번을 서로 이어요. 2 × ½ × x₀/√2 = x₀/√2이고, 그 뒤로는 cos ωt로 오가요.', why: ['한 칸에만 있을 때 0이에요. 섞으면 x가 0번을 1번에 이어 줄 수 있어요.', '절반씩인 몫이 두 번 나와요. 0에서 1로, 1에서 0으로 이어요.', '']},
          {h: '바닥 상태에 x를 세 번 곱하면<br>어느 칸들이 나올까요?', p: 'x를 한 번 곱할 때마다 한 칸 오르거나 한 칸 내려요. 바닥 아래로는 갈 수 없어요.', s: {n: 0, L: 4.8}, b: {n: 0, L: 4.8}, ...none, keep: 1, ui: {tri: 1}, after: {tri: 2}, ask: ['3번만', '1번과 3번', '0번부터 3번까지 모두'], ok: 1, yes: '맞았어요.<br>1번과 3번이에요', yp: '세 번 모두 오르면 3번, 한 번 내리면 1번이에요. 홀수 번 옮기면 홀수 칸에만 닿아요.', why: ['도중에 한 번 내려올 수도 있어요. 그러면 어느 칸에 닿나요?', '', '세 번 옮겨 0번이나 2번에 닿을 수 있는지 하나씩 세어 보세요.']},
        ],
      },
    ],
    enter() {}, touch() {},
    knobs(m) { if (!(m.ui.free || m.ui.aim === 1)) return []; const S = split(m), sm = m.small; return [{id: 'n', x: S.L.x + S.L.w / 2 + (sm ? 6 : 9), y: rungY(S.L, m, nn(m), 6) - (sm ? 7 : 11), r: 36}]; },
    pull(m, id, x, y) { const S = split(m), a = rungY(S.L, m, 0, 6), b = rungY(S.L, m, 1, 6); m.set({n: clamp(round((a - y) / (a - b)), 0, 5)}, 'n'); },
    draw(g, w, h, m) {
      const {ui, s, small} = m; room(g, w, h, m);
      if (ui.fork) return fork(g, m, ui.fork > 1);
      if (ui.both) return both(g, m);
      if (ui.over) return overlap(g, m);
      if (ui.paths) return paths(g, m);
      if (ui.spread) return spread(g, m);
      if (ui.rule) return rule(g, m);
      if (ui.swing) return swing(g, m);
      if (ui.mix) return blend(g, m, ui.mix > 1);
      if (ui.tri) return thrice(g, m, ui.tri > 1);
      const S = split(m), n = nn(m), L = s.L, D = ladder(g, S.L, m, 6, {lit: {[n]: PSI}}); hop(g, D, n, n, 0); card(g, S.G, small);
      const sd = sqrt(M.x2(n, L)), P = dens(g, S.G, m, L, x => M.psi(n, x / L) ** 2 / L, ui.aim === 1 ? 0 : sd, ui.aim ? {top: .17, pm: 24} : {top: .2}); legend(g, S.G, m, [[`${n}번 칸의 확률`, PSI], ui.aim === 1 ? ['목표 퍼짐', UP] : ['퍼짐', SLP]]);
      if (ui.aim === 1) { const y = P.Y(0) + (small ? 9 : 15); pen.span(g, P.X(-sqrt(56)), y, P.X(sqrt(56)), y, UP, small ? 2.4 : 3.6, small ? 4 : 6); foot(g, S.G, m, '목표 ⟨x²⟩ = 56 pm²', UP); } else foot(g, S.G, m, `퍼짐 ${num(sd, 1)} pm`, SLPT);
      /* 하나씩 재어 나온 자리: 확률대로 미리 뽑아 둔 값 */
      if (!still) { const Z = spots(n), i = floor(m.t * 3); for (let j = 0; j < 9; j++) { const a = (m.t * 3 % 1 + j) / 9, z = Z[(i - j + 900) % 90] * L; if (abs(z) < P.hi) { g.globalAlpha = 1 - a; pen.dot(g, P.X(z), P.Y(0) - (small ? 5 : 8), small ? 3 : 5, PSI); } } g.globalAlpha = 1; }
    },
  };
  const SPOT = [], spots = n => SPOT[n] || (SPOT[n] = (() => { let d = 7 + n * 31; const r = () => (d = d * 16807 % 2147483647) / 2147483647, a = []; for (let i = 0; i < 20; i++) r(); while (a.length < 90) { const q = -6 + 12 * r(); if (r() * .6 < M.psi(n, q) ** 2) a.push(q); } return a; })());
  Flow.add('X53-05', {parts: [part1, part2]});
})();
