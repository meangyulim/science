/* X52-02 교환 관계와 불확정성: 「x 곱하기」와 「기울기 재기」는 차례를 바꾸면 달라지고, 그 차이가 두 퍼짐의 곱에 바닥을 만든다.
   계산은 X52-02-model.js. 1부의 곡선은 높이 1 로 맞춘 파동 함수, 2부의 채운 넓이는 확률(합이 1)이다 */
(() => {
  'use strict';
  const {C, pen, num, tint, clamp, mix, still} = Flow, M = window.X52_02;
  const {min, max, abs, round, floor, PI, sin, cos, exp, sqrt} = Math;
  const PSI = C.plum, AB = C.blue, BA = C.orange, BAT = C.orangeT, POS = C.plum, MOM = C.blue, LIM = C.green, GREY = '#aeb9c4';
  /* 시간표를 따라 값을 부드럽게 바꾼다 */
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
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(50,40,90,.15)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.97)'); g.restore(); };
  const area = m => { const {w, h, A, small} = m, x0 = A.x0 + (small ? 8 : 14), x1 = w - (small ? 8 : 26), y0 = A.y0 + (small ? 4 : 16), y1 = h - (small ? 8 : 18); return {x0, x1, y0, y1, W: x1 - x0, H: y1 - y0}; };
  /* 그래프 자리: 가로 lo~hi, 세로 a~b */
  const plane = (x, y, w, h, lo, hi, a, b) => ({x, y, w, h, lo, hi, a, b, X: v => x + (v - lo) / (hi - lo) * w, Y: v => y + h - (v - a) / (b - a) * h});
  const pts = (P, f, a = P.lo, b = P.hi) => { const n = max(2, round((b - a) / (P.hi - P.lo) * 240)), q = []; for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n; q.push([P.X(x), P.Y(f(x))]); } return q; };
  const curve = (g, P, f, c, w, o = {}) => { const b = o.to == null ? P.hi : o.to; if (b > P.lo + .02) pen.line(g, pts(P, f, P.lo, b), c, w, o.dash); };
  const fill = (g, P, f, c, a = P.lo, b = P.hi) => { if (b > a) pen.area(g, [[P.X(a), P.Y(0)], ...pts(P, f, a, b), [P.X(b), P.Y(0)]], c); };
  const axis = (g, P, m, o = {}) => {
    pen.line(g, [[P.x, P.Y(0)], [P.x + P.w, P.Y(0)]], '#9aa6b3', m.small ? 1.2 : 1.8);
    if (o.v !== 0 && P.lo < 0) pen.line(g, [[P.X(0), P.y + (o.top || 0)], [P.X(0), P.y + P.h]], '#d9deea', 1.2);
    for (const t of o.tick || []) { pen.line(g, [[P.X(t), P.Y(0) - 3], [P.X(t), P.Y(0) + 3]], '#9aa6b3', 1.5); }
  };
  const electron = (g, x, y, r) => { pen.ball(g, x, y, r, C.blue); if (r > 8) pen.text(g, '−', x, y, r * 1.5, {halo: 0, w: 700, c: '#fff'}); };

  /* ── 1. 재는 차례 ── */
  const SEEN = [.62, -1.9, 2.3, -.7, 1.55, -2.6, .1, 2.0];   // 운동량을 잰 뒤 다시 찾은 자리(미리 뽑아 둔 값)
  /* 재고 나면 파동이 바뀐다: 뾰족한 봉우리 ↔ 긴 물결 */
  const measure = (g, w, h, m, open) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, rows = open ? 2 : 1, rh = small ? 30 : 50, P = plane(B.x0 + 6, B.y0 + (small ? 30 : 52), B.W - 12, B.H - rows * rh - (small ? 42 : 76), -3.3, 3.3, -.36, 1.05);
    const T = open ? 3 : 5.4, N = 5, L = open ? T * N + 2.5 : T, t = clock(m, L, open ? T * N + 1 : 3.2), n = open ? min(N - 1, floor(t / T)) : 0, u = open ? (t >= T * N ? T - .01 : t - n * T) : t, X0 = -.9;
    /* k: 0 긴 물결, 1 뾰족한 봉우리 */
    const from = n ? SEEN[n - 1] : X0, k = open ? (u < .7 ? 1 : u < 1.9 ? key(u, [[.7, 1], [1.1, 0]]) : key(u, [[1.9, 0], [2.2, 1]])) : key(u, [[.9, 0], [1.3, 1], [4.8, 1], [5.4, 0]]), at = open ? (u < 1.5 ? from : SEEN[n]) : X0;
    const sg = exp(mix(Math.log(1.25), Math.log(.1), k)), c = at * k, hgt = mix(.55, 1, k), ph = m.t * 3 * (still ? 0 : 1), env = x => hgt * exp(-((x - c) ** 2) / (2 * sg * sg)), wv = x => env(x) * cos(7 * (x - c) - ph * (1 - k));
    axis(g, P, m, {v: 0}); fill(g, P, x => env(x), 'rgba(160,58,148,.16)'); curve(g, P, x => mix(wv(x), env(x), k), PSI, small ? 2.2 : 3.4);
    const say = open ? (u < .7 ? '자리를 쟀어요' : u < 1.9 ? '운동량을 재요' : '자리를 다시 재요') : u < 1.1 ? '자리를 재기 전' : u < 2.9 ? '자리를 재요' : '바로 또 자리를 재요';
    pen.chip(g, say, B.x0 + B.W / 2, B.y0 + (small ? 11 : 20), small ? 14 : 18, {c: open && u >= .7 && u < 1.9 ? MOM : PSI, W: w});
    if (k > .9) electron(g, P.X(c), P.Y(0), small ? 7 : 12);
    const ry = B.y1 - rows * rh, row = (i, name, dots, col) => {
      const y = ry + rh * (i + .5); pen.line(g, [[P.x, y], [P.x + P.w, y]], '#cfd6e2', small ? 1.2 : 2); pen.text(g, name, P.x, y - (small ? 10 : 16), small ? 13 : 15, {al: 'left', c: C.soft});
      dots.forEach((x, j) => { pen.dot(g, P.X(x), y, small ? 4.5 : 8, col); if (j) pen.dot(g, P.X(x), y, small ? 2 : 3.5, '#fff'); });
    };
    if (open) { row(0, '처음 잰 자리', [X0], PSI); row(1, '운동량을 잰 뒤 다시 잰 자리', SEEN.slice(0, n + (u > 2.2 ? 1 : 0)).filter((_, i) => i < N), AB); }
    else row(0, small ? '잰 자리' : '잰 자리 (이어서 두 번)', u > 1.2 ? [X0] : [], PSI);
    if (!open && u > 3.1) { const y = ry + rh * .5; g.beginPath(); g.arc(P.X(X0), y, small ? 8 : 14, 0, 7); g.strokeStyle = PSI; g.lineWidth = small ? 1.6 : 2.5; g.stroke(); pen.text(g, '또 같은 자리', P.X(X0) + (small ? 14 : 24), y, px, {al: 'left', w: 600, c: PSI}); }
  };
  /* 모양에 x 를 곱한다: 막대마다 자리의 숫자만큼 늘이고, 왼쪽은 뒤집는다 */
  const times = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, P = plane(B.x0 + 4, B.y0 + 4, B.W - 8, B.H - 8, -3.5, 3.5, -.85, 1.1), t = clock(m, 8, 5), n = small ? 29 : 43;
    axis(g, P, m, {v: 1, top: small ? 24 : 34}); curve(g, P, x => M.psi(0, x), GREY, small ? 1.8 : 2.6, {dash: [6, 5]});
    for (let i = 0; i < n; i++) { const x = -3.15 + 6.3 * i / (n - 1), u = key(t, [[.8 + i / n * 2, 0], [1.5 + i / n * 2, 1], [7.3, 1], [8, 0]]), v = M.psi(0, x) * mix(1, x, u), W = P.w / n * .42; pen.box(g, P.X(x) - W / 2, min(P.Y(0), P.Y(v)), W, max(1, abs(P.Y(v) - P.Y(0))), 2, u < .5 ? 'rgba(160,58,148,.55)' : 'rgba(35,96,196,.7)'); }
    const k = key(t, [[3.4, 0], [3.9, 1], [7.1, 1], [7.5, 0]]); if (k > 0) { g.save(); g.globalAlpha = k; curve(g, P, x => M.mul(0, x), AB, small ? 2.4 : 3.6); g.restore(); }
    for (const x of [-3, -2, -1, 0, 1, 2, 3]) pen.text(g, `×${x < 0 ? '−' : ''}${abs(x)}`, P.X(x), P.Y(x < 0 ? 0 : 0) + (x < 0 ? -1 : 1) * (small ? 12 : 18), small ? 13 : 16, {w: 600, c: x < 0 ? C.red : x ? C.ink : C.soft});
    pen.text(g, '원래 모양', P.X(small ? -1.05 : -.95), P.Y(.84), px, {al: 'right', c: C.soft}); if (k > .5) pen.chip(g, 'x를 곱한 모양', P.X(1.9), P.Y(.72), px, {c: AB, W: w});
  };
  /* 접선을 밀고 가며 기울기를 옮겨 적는다 */
  const tangent = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, gp = small ? 8 : 16, H = (B.H - gp) / 2;
    card(g, B.x0, B.y0, B.W, H); card(g, B.x0, B.y0 + H + gp, B.W, H);
    const P = plane(B.x0 + 8, B.y0 + (small ? 8 : 14), B.W - 16, H - (small ? 16 : 28), -3.3, 3.3, -.06, 1.05), Q = plane(B.x0 + 8, B.y0 + H + gp + (small ? 8 : 14), B.W - 16, H - (small ? 16 : 28), -3.3, 3.3, -.72, .72);
    const t = clock(m, 8.5, 3.7), x = key(t, [[.3, -3.1], [6.2, 3.1]]), a = t > 8 ? 1 - (t - 8) / .5 : 1;
    axis(g, P, m); axis(g, Q, m); curve(g, P, v => M.psi(0, v), PSI, small ? 2.4 : 3.6);
    const d = M.slope(0, x), y = M.psi(0, x), e = .62; g.save(); g.globalAlpha = a;
    fill(g, Q, v => M.slope(0, v), 'rgba(217,100,12,.14)', Q.lo, x); curve(g, Q, v => M.slope(0, v), BA, small ? 2.4 : 3.6, {to: x});
    pen.line(g, [[P.X(x), P.Y(y)], [Q.X(x), Q.Y(d)]], '#b9c2cf', 1.4, [4, 5]);
    pen.line(g, [[P.X(x - e), P.Y(y - e * d)], [P.X(x + e), P.Y(y + e * d)]], BA, small ? 3 : 5); pen.dot(g, P.X(x), P.Y(y), small ? 4 : 7, BA); pen.dot(g, Q.X(x), Q.Y(d), small ? 4 : 7, BA); g.restore();
    pen.text(g, '원래 모양', B.x0 + 12, B.y0 + (small ? 14 : 22), px, {al: 'left', w: 600, c: PSI}); pen.text(g, '기울기', B.x0 + B.W - 12, B.y0 + H + gp + (small ? 14 : 22), px, {al: 'right', w: 600, c: BAT});
  };
  /* 두 길: 곱한 뒤 기울기, 기울기 뒤 곱하기 */
  const lanes = (g, w, h, m) => {
    const {small} = m, B = area(m), ar = small ? 16 : 34, gp = small ? 10 : 18, cw = (B.W - ar * 2) / 3, H = (B.H - gp) / 2, px = small ? 13 : 15, t = clock(m, 9, 7);
    const show = [99, key(t, [[.6, -3.4], [2, 3.4], [8.4, 3.4], [9, -3.4]]), key(t, [[2.7, -3.4], [4.1, 3.4], [8.2, 3.4], [8.8, -3.4]])];
    [[['원래 모양', x => M.psi(0, x), PSI], ['x 곱하기', x => M.mul(0, x), '#6b88c9'], ['기울기 재기', x => M.ab(0, x), AB]], [['원래 모양', x => M.psi(0, x), PSI], ['기울기 재기', x => M.slope(0, x), '#e09a62'], ['x 곱하기', x => M.ba(0, x), BA]]].forEach((R, j) => R.forEach(([name, f, c], i) => {
      const x = B.x0 + i * (cw + ar), y = B.y0 + j * (H + gp), P = plane(x + 5, y + (small ? 24 : 36), cw - 10, H - (small ? 30 : 46), -3.4, 3.4, -.8, 1.05), to = min(3.4, show[i]);
      card(g, x, y, cw, H, small ? 7 : 12); axis(g, P, m); if (to > -3.3) { if (i === 2 || !i) fill(g, P, f, c === AB ? 'rgba(35,96,196,.13)' : c === BA ? 'rgba(217,100,12,.14)' : 'rgba(160,58,148,.13)', P.lo, to); curve(g, P, f, c, small ? 2.2 : 3.4, {to}); }
      pen.text(g, name, x + cw / 2, y + (small ? 13 : 20), px, {halo: 0, w: 600, c: i ? (j ? BAT : AB) : PSI});
      if (i) pen.arrow(g, x - ar + 3, y + H / 2, x - 3, y + H / 2, i === 1 || to > -3.3 ? '#77849a' : '#c9d0dc', small ? 2.4 : 4);
    }));
  };
  const YS = [[-.85, 1.1], [-2.1, 2.4], [-3.3, 3.2]];
  /* 두 결과를 겹치고, 사이의 틈을 바닥으로 내려 세운다 */
  const drop = (g, w, h, m, o) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, P = plane(B.x0 + 4, B.y0 + 4, B.W - 8, B.H - 8, -3.5, 3.5, o.a, o.b), n = small ? 36 : 60, u = o.u;
    axis(g, P, m, {top: small ? 4 : 10}); g.save(); g.globalAlpha = 1 - u * .65; curve(g, P, o.A, AB, small ? 2.4 : 3.6, {to: o.to}); curve(g, P, o.Bf, BA, small ? 2.4 : 3.6, {to: o.to}); g.restore();
    if (o.bars) for (let i = 0; i < n; i++) { const x = -3.3 + 6.6 * i / (n - 1), lo = o.Bf(x) * (1 - u), hi = lo + o.A(x) - o.Bf(x), k = clamp((o.bars * 1.3 - i / n) / .3, 0, 1); pen.box(g, P.X(x) - P.w / n * .3, min(P.Y(lo), P.Y(mix(lo, hi, k))), P.w / n * .6, max(1, abs(P.Y(hi) - P.Y(lo)) * k), 2, 'rgba(160,58,148,.55)'); }
    return {P, B, px};
  };
  const subtract = (g, w, h, m) => {
    const t = clock(m, 8, 5.5), u = key(t, [[2.6, 0], [3.8, 1], [7.1, 1], [7.9, 0]]), bars = key(t, [[.6, 0], [2, 1], [7.9, 1], [8, .99]]), {P, px} = drop(g, w, h, m, {a: -.85, b: 1.12, A: x => M.ab(0, x), Bf: x => M.ba(0, x), u, bars});
    if (u > .96) curve(g, P, x => M.psi(0, x), PSI, m.small ? 2.4 : 3.8);
    const S = m.small; if (u < .4) { pen.chip(g, '곱한 뒤 기울기', P.X(S ? -1.15 : -.95), P.Y(.85), px, {al: 'right', c: AB, W: w}); pen.chip(g, '기울기 뒤 곱하기', P.X(0), P.Y(-.62), px, {c: BAT, W: w}); } if (u > .9) pen.chip(g, '틈을 바닥에 세운 모양', P.X(S ? 1.0 : .95), P.Y(.85), px, {al: 'left', c: PSI, W: w});
  };
  /* 까닭: 가로 x, 세로 ψ 인 네모의 넓이가 xψ. x 가 늘면 넓이는 두 가지로 바뀐다 */
  const rect = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, P = plane(B.x0 + (small ? 4 : 20), B.y0 + 4, B.W - (small ? 8 : 40), B.H - (small ? 30 : 48), -.35, 3.1, 0, 1.12), t = clock(m, 7.5, 4.5), x = .8, d = key(t, [[1, 0], [2.8, .5], [6.6, .5], [7.4, 0]]), a = M.psi(0, x), b = M.psi(0, x + d);
    axis(g, P, m); pen.box(g, P.X(0), P.Y(b), P.X(x) - P.X(0), P.Y(0) - P.Y(b), 0, '#e6e2f2');
    if (d > .01) { pen.box(g, P.X(0), P.Y(a), P.X(x) - P.X(0), P.Y(b) - P.Y(a), 0, 'rgba(217,100,12,.55)'); pen.box(g, P.X(x), P.Y(b), P.X(x + d) - P.X(x), P.Y(0) - P.Y(b), 0, 'rgba(160,58,148,.6)'); }
    curve(g, P, v => M.psi(0, v), PSI, small ? 2.4 : 3.8); pen.line(g, [[P.X(x + d), P.Y(0)], [P.X(x + d), P.Y(b)], [P.X(0), P.Y(b)]], '#55627a', small ? 1.6 : 2.4); pen.dot(g, P.X(x + d), P.Y(b), small ? 5 : 8, PSI);
    pen.text(g, '넓이 = x × 높이', P.X(x / 2), P.Y(b / 2), px, {halo: 0, w: 600, c: '#4c4470'});
    pen.text(g, 'x', P.X(x), P.Y(0) + (small ? 12 : 19), px + 2, {w: 600}); if (d > .25) pen.text(g, '조금 더', P.X(x + d / 2) + (small ? 16 : 10), P.Y(0) + (small ? 12 : 19), px, {c: PSI, w: 600});
    if (d > .4) { pen.chip(g, '옆으로 늘어난 몫', P.X(x + d) + (small ? 10 : 20), P.Y(small ? .2 : .16), px, {al: 'left', c: PSI, W: w}); pen.chip(g, small ? '낮아져 잃은 몫' : '기울기 때문에 낮아져 잃은 몫', P.X(x + d) + (small ? 10 : 20), P.Y(small ? .72 : .6), px, {al: 'left', c: BAT, W: w}); pen.line(g, [[P.X(x + d) + (small ? 8 : 18), P.Y(small ? .72 : .6)], [P.X(x) - 6, P.Y(.6)]], BA, 1.6, [4, 4]); }
  };
  /* 함께 잴 수 있는 짝: 운동량과 (자유로운) 에너지. 재도 물결이 그대로다 */
  const friends = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, rh = small ? 34 : 56, P = plane(B.x0 + 6, B.y0 + (small ? 30 : 52), B.W - 12, B.H - rh * 2 - (small ? 34 : 64), -3.3, 3.3, -.62, .62), T = 1.5, N = 6, t = clock(m, T * N + 2, T * N), n = min(N, floor(t / T)), ph = still ? 0 : m.t * 2.6, e = x => .55 * exp(-x * x / 3.6), last = min(N - 1, n), isE = last % 2 === 1;
    axis(g, P, m, {v: 0}); pen.area(g, [...pts(P, e), ...pts(P, x => -e(x)).reverse()], 'rgba(160,58,148,.12)'); curve(g, P, x => e(x) * cos(7 * x - ph), PSI, small ? 2.2 : 3.4);
    pen.chip(g, isE ? '에너지를 재요' : '운동량을 재요', B.x0 + B.W / 2, B.y0 + (small ? 11 : 20), small ? 14 : 18, {c: isE ? BAT : MOM, W: w});
    [['잰 운동량', MOM, 0], ['잰 에너지', BA, 1]].forEach(([name, c, i]) => {
      const y = B.y1 - rh * (1.5 - i), x0 = P.x + (small ? 70 : 110), x1 = P.x + P.w, X = mix(x0, x1, i ? .49 : .7), q = Array.from({length: N}, (_, j) => j).filter(j => j % 2 === i && t > j * T + .5).length; pen.line(g, [[x0, y], [x1, y]], '#cfd6e2', small ? 1.2 : 2); pen.dot(g, x0, y, small ? 2.5 : 4, '#9aa6b3'); pen.text(g, name, P.x, y, px, {al: 'left', w: 600, c: i ? BAT : c});
      for (let j = 0; j < q; j++) { g.beginPath(); g.arc(X, y, (small ? 4 : 7) + j * (small ? 4 : 6), 0, 7); g.strokeStyle = c; g.lineWidth = small ? 2 : 3; g.stroke(); } if (q) pen.dot(g, X, y, small ? 3 : 5, c); if (q > 1) pen.text(g, `${q}번 모두 같은 값`, X + (small ? 20 : 34), y - (small ? 11 : 0), px, {al: 'left', w: 600, c: i ? BAT : c});
    });
  };
  /* x 는 좁히고 y 방향 운동량은 또렷하게 */
  const cloud = (g, w, h, m, open) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, s = min(B.W * .8, B.H - (small ? 20 : 34)), H = s, W = min(B.W * .7, s * 1.5), x0 = B.x0 + (B.W - W) / 2, y0 = B.y0, cx = x0 + W / 2, k = open ? (still ? 1 : key(m.t, [[.4, 0], [2.2, 1]])) : 0, ph = still ? 0 : m.t * 2.4, sg = mix(W * .17, W * .035, k), sy = mix(H * .17, H * .6, k), n = small ? 50 : 90;
    card(g, x0, y0, W, H); g.save(); g.beginPath(); g.rect(x0 + 3, y0 + 3, W - 6, H - 6); g.clip();
    const gr = g.createLinearGradient(cx - sg * 3, 0, cx + sg * 3, 0); for (let i = 0; i <= 12; i++) { const z = -3 + i / 2; gr.addColorStop(i / 12, `rgba(160,58,148,${(exp(-z * z / 2)).toFixed(3)})`); } g.fillStyle = gr;
    for (let i = 0; i < n; i++) { const y = (i + .5) / n * H - H / 2, v = mix(1, .5 + .5 * cos(y / H * 34 + ph), mix(.55, 1, k)); g.globalAlpha = exp(-y * y / (2 * sy * sy)) * v * .9; g.fillRect(cx - sg * 3, y0 + H / 2 + y - H / n / 2, sg * 6, H / n + .5); } g.restore();
    pen.arrow(g, x0 + 12, y0 + H - 12, x0 + (small ? 50 : 90), y0 + H - 12, '#77849a', small ? 2 : 3); pen.arrow(g, x0 + 12, y0 + H - 12, x0 + 12, y0 + H - (small ? 50 : 90), '#77849a', small ? 2 : 3); pen.text(g, 'x', x0 + (small ? 60 : 104), y0 + H - 13, px, {w: 600}); pen.text(g, 'y', x0 + 13, y0 + H - (small ? 60 : 104), px, {w: 600});
    if (open && k > .9) { const y = y0 + H * .3; pen.chip(g, small ? 'x 자리 또렷' : 'x 자리가 또렷해요', cx + sg * 3 + (small ? 4 : 16), y, px, {al: 'left', c: PSI, W: w}); pen.chip(g, small ? 'y 파장 또렷' : 'y 방향 파장도 또렷해요', cx + sg * 3 + (small ? 4 : 16), y + (small ? 30 : 46), px, {al: 'left', c: MOM, W: w}); }
  };
  const live = m => round(m.s.f);
  const part1 = {
    k: '차례', nick: '재는 차례', s: {x: 1.5, f: 0}, b: {x: 1.5, f: 0}, act: 'x', cols: '1fr 1.2fr 1.1fr',
    n: {
      x: {i: 1, at: [0, 0], n: '보는 자리 x', d: 2, min: -3, max: 3, step: .05, x0: -3, c: '#55627a', tag: () => ''},
      f: {i: 1, at: [0, 1], n: '처음 모양', opts: ['종 모양', '두 봉우리', '물결'], short: ['종', '둘', '물결'], c: PSI, tag: () => ''},
      A: {at: [1, 0], n: '곱한 뒤 기울기', d: 2, c: AB, f: s => M.ab(round(s.f), s.x), tag: () => '', e: () => 'x를 곱하고 나서 기울기를 재요'},
      B: {at: [1, 1], n: '기울기 뒤 곱하기', d: 2, c: BA, t: BAT, f: s => M.ba(round(s.f), s.x), tag: () => '', e: s => `${num(s.x, 2)} × 기울기 ${num(M.slope(round(s.f), s.x), 2)}`},
      D: {at: [2, .5], n: '둘의 차이', d: 2, c: PSI, f: s => M.gap(round(s.f), s.x), tag: () => '', e: s => `${tint(AB, num(M.ab(round(s.f), s.x), 2))} − (${tint(BAT, num(M.ba(round(s.f), s.x), 2))})`},
    },
    l: [['x', 'A'], ['f', 'B'], ['A', 'D', '위에서'], ['B', 'D', '아래를 빼요']],
    steps: [
      {
        k: '예상', h: '자리를 재고 운동량을 재면,<br>자리는 처음 그대로일까요?', p: '전자의 자리를 재고 바로 또 재면 같은 자리가 나와요. 이번에는 두 번 사이에 운동량을 한 번 재려고 해요. 파동의 높이는 보기 좋게 맞춰 그렸어요.',
        s: {x: 1.5, f: 0}, b: {x: 1.5, f: 0}, show: [], lit: [], fix: 1, ui: {see: 1}, ask: ['처음 자리 그대로다', '다른 자리가 나온다', '전자가 사라진다'],
        a: {h: '운동량을 재는 동안<br>자리가 지워져요', show: [], ui: {see: 2}, p: ['자리만 이어서 재면 그래요. 그런데 운동량을 재고 나면 파동이 파장이 뚜렷한 긴 물결로 바뀌어, 자리는 다시 정해지지 않은 채가 돼요.', '맞아요. 운동량을 재고 나면 파동이 파장이 뚜렷한 긴 물결로 바뀌어요. 그래서 자리를 다시 재면 번번이 다른 곳이 나와요.', '전자는 늘 어딘가에서 하나로 발견돼요. 다만 운동량을 재는 동안 파동이 긴 물결로 바뀌어 자리가 달라져요.']},
        go: '왜 차례가 중요할까요?',
      },
      {
        k: 'x 곱하기', h: '위치의 연산자는<br>모양에 x를 곱해요', p: '위치를 다루는 셈은 파동 함수의 높이마다 그 자리의 숫자 x를 곱하는 일이에요. 가운데는 0이 되고, 왼쪽은 음수를 곱해 뒤집혀요. 곱하는 일이 곧 재는 일은 아니지만, 재는 차례의 비밀이 여기에 있어요.',
        s: {x: 1.5, f: 0}, b: {x: 1.5, f: 0}, show: [], lit: [], fix: 1, ui: {mul: 1},
      },
      {
        k: '기울기', h: '운동량의 연산자는<br>모양의 기울기를 재요', p: '물결이 촘촘할수록 가파르고 운동량도 커요. 그래서 운동량을 다루는 셈은 기울기를 재는 일이에요. 거기에 늘 −iħ를 곱하지만, 그림에서는 기울기만 그려요.',
        s: {x: 1.5, f: 0}, b: {x: 1.5, f: 0}, show: [], lit: [], fix: 1, ui: {tan: 1},
      },
      {
        k: '두 길', h: '차례를 바꾸면<br>다른 모양이 나와요', p: '윗줄은 x를 곱한 뒤 기울기를 쟀고, 아랫줄은 기울기를 잰 뒤 x를 곱했어요. 똑같은 두 가지 일인데 끝에 나온 모양이 달라요.',
        s: {x: 0, f: 0}, b: {x: 0, f: 0}, show: ['A', 'B'], lit: ['A', 'B'], fix: 1, ui: {lane: 1},
      },
      {
        k: '빼기', h: '두 결과의 차이는<br>원래 모양 그대로예요', p: '두 곡선 사이의 틈을 바닥에 내려 세우면 처음의 종 모양이 다시 나와요. 운동량에는 −iħ가 붙으니, 차이는 원래 모양의 iħ배예요.',
        s: {x: 1, f: 0}, b: {x: 1, f: 0}, show: ['A', 'B', 'D'], lit: ['A', 'B', 'D'], fix: 1, ui: {sub: 1},
      },
      {
        k: '까닭', h: 'x도 함께 늘어서<br>한 몫이 더 생겨요', p: '곱한 모양의 높이는 가로 x, 세로 ψ인 네모의 넓이예요. 옆으로 가면 세로가 기울기만큼 바뀌고, 가로도 늘어요. 먼저 곱하면 늘어난 가로의 몫이 더 들어가고, 그 몫이 바로 ψ예요.',
        s: {x: .8, f: 0}, b: {x: .8, f: 0}, show: ['A', 'B', 'D'], lit: ['D'], fix: 1, ui: {rect: 1},
      },
      {
        k: '짝', h: '차례를 바꿔도 같은 짝은<br>함께 잴 수 있어요', p: '아무 힘도 받지 않는 전자의 에너지는 운동량만으로 정해져요. 기울기를 재는 일만 되풀이하니 차례를 바꿔도 차이가 0이에요. 하나를 재도 다른 하나가 지워지지 않아요.',
        s: {x: .8, f: 0}, b: {x: .8, f: 0}, show: [], lit: [], fix: 1, ui: {pair: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `차이 ${num(M.gap(round(s.f), s.x), 2)}은<br>그 자리의 ψ와 같아요`, p: '모양을 바꾸고 점을 끌어 보세요. 어떤 모양, 어떤 자리에서도 차이는 원래 모양이에요. 그래서 모양을 떼고 이렇게 적어요. <b>[x̂, p̂] = x̂p̂ − p̂x̂ = iħ</b>',
        s: {x: 1.5, f: 1}, b: {x: 1.5, f: 0}, act: 'x', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: 'x를 곱한 뒤 잰 기울기가<br>0이 되는 자리는 어디일까요?', p: '처음 모양은 ψ = e^(−x²/2)이에요. 점을 옮겨 x를 곱한 모양의 기울기가 0인 자리에 놓으세요.',
            s: {x: 2.2, f: 0}, b: {x: 2.2, f: 0}, act: 'x', show: [], fix: ['f'], keep: 1, ui: {find: 1}, after: {find: 2}, btn: '확인', ok: ({s}) => abs(abs(s.x) - 1) < .03,
            yes: '맞았어요.<br>x = 1과 −1이에요', yp: '(xψ)′ = ψ + xψ′ = (1 − x²)ψ이니 x = ±1에서 0이에요. x를 곱한 모양의 꼭대기와 바닥이지요.',
            no: ({s}) => (abs(s.x) < 1 ? '여기서는 x를 곱한 모양이 아직 올라가고 있어요. 평평한 꼭대기나 바닥을 찾으세요.' : '여기서는 꼭대기나 바닥을 이미 지났어요. 가운데 쪽으로 옮겨 보세요.'),
          },
          {
            h: 'x̂p̂² − p̂²x̂ 는<br>무엇과 같을까요?', p: '이번에는 기울기를 두 번 이어서 재요. 파란 선은 x를 곱한 뒤 두 번, 주황 선은 두 번 잰 뒤 x를 곱한 모양이에요. p̂ 하나마다 −iħ가 붙어요.',
            s: {x: 1, f: 0}, b: {x: 1, f: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {twice: 1}, after: {twice: 2}, ask: ['iħp̂', '2iħp̂', '0이 된다'], ok: 1,
            yes: '맞았어요.<br>2iħp̂예요', yp: '틈을 바닥에 세우면 기울기 ψ′의 꼭 2배예요. 셈으로는 [x̂, p̂²] = [x̂, p̂]p̂ + p̂[x̂, p̂] = 2iħp̂이에요.',
            why: ['x̂를 p̂ 하나만 건너뛰게 했어요. p̂가 두 개이니 몇 번 건너야 하나요?', '', '두 곡선이 겹치지 않았어요. 차이가 0이면 완전히 겹쳐야 해요.'],
          },
          {
            h: 'x 자리와 y 방향 운동량은<br>함께 정확히 정해질 수 있을까요?', p: '평면 위의 전자예요. 위치와 운동량이지만 방향이 서로 달라요.',
            s: {x: 1, f: 0}, b: {x: 1, f: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {xy: 1}, after: {xy: 2}, ask: ['위치와 운동량이라 안 된다', '함께 정해질 수 있다'], ok: 1,
            yes: '맞았어요.<br>방향이 다르면 괜찮아요', yp: 'x를 곱하는 일과 y 방향 기울기를 재는 일은 서로 건드리지 않아 차례를 바꿔도 같아요. [x̂, p̂ᵧ] = 0이에요.',
            why: ['x를 곱한 뒤 y 방향으로 움직이며 기울기를 재 보세요. 그동안 x가 늘어나나요?', ''],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    knobs(m) { if (!(m.ui.free || m.ui.find === 1)) return []; const P = probe(m), f = live(m); return [{id: 'x', x: P.X(m.s.x), y: P.Y(m.ui.find ? M.mul(f, m.s.x) : 0), r: 40}]; },
    pull(m, id, x) { const P = probe(m); m.mem.own = 1; m.set({x: clamp(round((P.lo + (x - P.x) / P.w * (P.hi - P.lo)) / .05) * .05, -3, 3)}, 'x'); },
    draw(g, w, h, m) {
      const {ui, s, small} = m, px = small ? 13 : 16; room(g, w, h, m);
      if (ui.see) return measure(g, w, h, m, ui.see > 1);
      if (ui.mul) return times(g, w, h, m);
      if (ui.tan) return tangent(g, w, h, m);
      if (ui.lane) return lanes(g, w, h, m);
      if (ui.sub) return subtract(g, w, h, m);
      if (ui.rect) return rect(g, w, h, m);
      if (ui.pair) return friends(g, w, h, m);
      if (ui.xy) return cloud(g, w, h, m, ui.xy > 1);
      const hot = m.hot === 'x' || m.hold === 'x';
      if (ui.twice) {
        const t = clock(m, 8, 5), open = ui.twice > 1, u = open ? key(t, [[1.6, 0], [3, 1], [7, 1], [7.9, 0]]) : 0, {P} = drop(g, w, h, m, {a: -1.75, b: 1.75, A: x => M.ab2(0, x), Bf: x => M.ba2(0, x), u, bars: open ? key(t, [[.3, 0], [1.4, 1], [7.9, 1], [8, .99]]) : 0, to: open || still ? null : key(t, [[.2, -3.2], [3, 3.5], [7.4, 3.5], [8, -3.2]])});
        if (open && u > .96) curve(g, P, x => 2 * M.slope(0, x), PSI, small ? 2.4 : 3.8); if (open && u > .9) pen.chip(g, '기울기 ψ′의 2배', P.X(1.25), P.Y(1.1), px, {al: 'left', c: PSI, W: w});
        if (!open) { pen.text(g, '곱한 뒤 기울기 두 번', P.x + 4, P.y + (small ? 12 : 16), px, {al: 'left', w: 600, c: AB}); pen.text(g, '기울기 두 번 뒤 곱하기', P.x + P.w - 4, P.y + P.h - (small ? 10 : 16), px, {al: 'right', w: 600, c: BAT}); } return;
      }
      const P = probe(m), f = live(m), x = s.x;
      if (ui.find) {
        axis(g, P, m); curve(g, P, v => M.psi(0, v), GREY, small ? 1.8 : 2.6, {dash: [6, 5]}); curve(g, P, v => M.mul(0, v), AB, small ? 2.6 : 4);
        const X = ui.find > 1 && !still ? [1, -1][floor(m.t / 2.4) % 2] : x, d = M.ab(0, X), e = .6; pen.line(g, [[P.X(X - e), P.Y(M.mul(0, X) - e * d)], [P.X(X + e), P.Y(M.mul(0, X) + e * d)]], BA, small ? 3 : 5);
        pen.text(g, '원래 모양', P.X(-.95), P.Y(.86), px, {al: 'right', c: C.soft}); pen.chip(g, 'x를 곱한 모양', P.X(small ? 2.2 : 2.1), P.Y(.82), px, {c: AB, W: w}); if (ui.find > 1) { pen.dot(g, P.X(X), P.Y(M.mul(0, X)), small ? 6 : 10, BA); pen.chip(g, '기울기 0', P.X(X), P.Y(M.mul(0, X)) + (X > 0 ? 1 : -1) * (small ? 24 : 36), px, {c: BAT, W: w}); } else pen.knob(g, P.X(x), P.Y(M.mul(0, x)), BA, 'x', hot, small ? 11 : 15);
        return;
      }
      /* 바꿔 보기: 위는 두 결과와 틈, 점선은 원래 모양 */
      const A = M.ab(f, x), b = M.ba(f, x), y = M.psi(f, x); axis(g, P, m); fill(g, P, v => M.psi(f, v), 'rgba(160,58,148,.13)'); curve(g, P, v => M.psi(f, v), PSI, small ? 1.8 : 2.8, {dash: [7, 5]}); curve(g, P, v => M.ab(f, v), AB, small ? 2.4 : 3.6); curve(g, P, v => M.ba(f, v), BA, small ? 2.4 : 3.6);
      const o = small ? 9 : 16; pen.line(g, [[P.X(x), P.Y(A)], [P.X(x), P.Y(b)]], PSI, small ? 4 : 7); pen.dot(g, P.X(x), P.Y(A), small ? 5 : 8, AB); pen.dot(g, P.X(x), P.Y(b), small ? 5 : 8, BA);
      if (!still) { const u = m.t % 4, k = key(u, [[.5, 0], [1.6, 1], [3, 1], [3.9, 0]]), lo = mix(b, 0, k); g.save(); g.globalAlpha = .55; pen.line(g, [[P.X(x) + o * k, P.Y(lo)], [P.X(x) + o * k, P.Y(lo + y)]], PSI, small ? 4 : 7); g.restore(); }
      pen.chip(g, '곱한 뒤 기울기', P.x + 2, P.y + (small ? 10 : 14), px, {al: 'left', c: AB, W: w}); pen.chip(g, '기울기 뒤 곱하기', P.x + P.w - 2, P.y + P.h - (small ? 10 : 14), px, {al: 'right', c: BAT, W: w}); pen.chip(g, '원래 모양 ψ', P.x + 2, P.y + P.h - (small ? 10 : 14), px, {al: 'left', c: PSI, W: w});
      pen.knob(g, P.X(x), P.Y(0), '#55627a', 'x', hot, small ? 11 : 15);
    },
  };
  const probe = m => { const B = area(m), [a, b] = m.ui.find ? [-.85, 1.1] : YS[live(m)]; return plane(B.x0 + 4, B.y0 + 4, B.W - 8, B.H - 8, -3.5, 3.5, a, b); };
  Flow.add('X52-02', {parts: [part1]});
})();
