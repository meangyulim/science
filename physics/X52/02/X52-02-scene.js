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
    const {small} = m, B = area(m), px = small ? 13 : 16, rows = open ? 2 : 1, rh = small ? 32 : 52, P = plane(B.x0 + 6, B.y0 + (small ? 30 : 52), B.W - 12, B.H - rows * rh - (small ? 40 : 72), -3.3, 3.3, -.36, 1.05);
    const T = open ? 3 : 5.4, N = 5, L = open ? T * N + 2.5 : T, t = clock(m, L, open ? T * N + 1 : 3.2), n = open ? min(N - 1, floor(t / T)) : 0, u = open ? (t >= T * N ? T - .01 : t - n * T) : t, X0 = -.9;
    /* k: 0 긴 물결, 1 뾰족한 봉우리 */
    const from = n ? SEEN[n - 1] : X0, k = open ? (u < .7 ? 1 : u < 1.9 ? key(u, [[.7, 1], [1.1, 0]]) : key(u, [[1.9, 0], [2.2, 1]])) : key(u, [[.9, 0], [1.3, 1], [4.8, 1], [5.4, 0]]), at = open ? (u < 1.5 ? from : SEEN[n]) : X0;
    const sg = exp(mix(Math.log(1.25), Math.log(.1), k)), c = at * k, hgt = mix(.55, 1, k), ph = m.t * 3 * (still ? 0 : 1), env = x => hgt * exp(-((x - c) ** 2) / (2 * sg * sg)), wv = x => env(x) * cos(7 * (x - c) - ph * (1 - k));
    axis(g, P, m, {v: 0}); fill(g, P, x => env(x), 'rgba(160,58,148,.16)'); curve(g, P, x => mix(wv(x), env(x), k), PSI, small ? 2.2 : 3.4);
    const say = open ? (u < .7 ? '자리를 쟀어요' : u < 1.9 ? '운동량을 재요' : '자리를 다시 재요') : u < 1.1 ? '자리를 재기 전' : u > 4.8 ? '처음부터 다시 볼게요' : u < 2.9 ? '자리를 재요' : '바로 또 자리를 재요';
    pen.chip(g, say, B.x0 + B.W / 2, B.y0 + (small ? 11 : 20), small ? 14 : 18, {c: open && u >= .7 && u < 1.9 ? MOM : PSI, W: w});
    if (k > .9) electron(g, P.X(c), P.Y(0), small ? 7 : 12);
    const ry = B.y1 - rows * rh, row = (i, name, dots, col) => {
      const y = ry + rh * (i + .72); pen.line(g, [[P.x, y], [P.x + P.w, y]], '#cfd6e2', small ? 1.2 : 2); pen.text(g, name, P.x, y - (small ? 13 : 22), small ? 13 : 15, {al: 'left', c: C.soft});
      dots.forEach((x, j) => { pen.dot(g, P.X(x), y, small ? 4.5 : 8, col); if (j) pen.dot(g, P.X(x), y, small ? 2 : 3.5, '#fff'); });
    };
    if (open) { row(0, '처음 잰 자리', [X0], PSI); row(1, '운동량을 잰 뒤 다시 잰 자리', SEEN.slice(0, n + (u > 2.2 ? 1 : 0)).filter((_, i) => i < N), AB); }
    else row(0, small ? '잰 자리' : '잰 자리 (이어서 두 번)', u > 1.2 && u < 4.8 ? [X0] : [], PSI);
    if (!open && u > 3.1 && u < 4.8) { const y = ry + rh * .72; g.beginPath(); g.arc(P.X(X0), y, small ? 8 : 14, 0, 7); g.strokeStyle = PSI; g.lineWidth = small ? 1.6 : 2.5; g.stroke(); pen.text(g, '또 같은 자리', P.X(X0) + (small ? 14 : 24), y, px, {al: 'left', w: 600, c: PSI}); }
  };
  /* 모양에 x 를 곱한다: 막대마다 자리의 숫자만큼 늘이고, 왼쪽은 뒤집는다 */
  const times = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, P = plane(B.x0 + 4, B.y0 + 4, B.W - 8, B.H - 8, -3.5, 3.5, -.95, 1.1), t = clock(m, 8, 5), n = small ? 29 : 43;
    axis(g, P, m, {v: 1, top: small ? 24 : 34}); curve(g, P, x => M.psi(0, x), GREY, small ? 1.8 : 2.6, {dash: [6, 5]});
    for (let i = 0; i < n; i++) { const x = -3.15 + 6.3 * i / (n - 1), u = key(t, [[.8 + i / n * 2, 0], [1.5 + i / n * 2, 1], [7.3, 1], [8, 0]]), v = M.psi(0, x) * mix(1, x, u), W = P.w / n * .42; pen.box(g, P.X(x) - W / 2, min(P.Y(0), P.Y(v)), W, max(1, abs(P.Y(v) - P.Y(0))), 2, u < .5 ? 'rgba(160,58,148,.55)' : 'rgba(35,96,196,.7)'); }
    const k = key(t, [[3.4, 0], [3.9, 1], [7.1, 1], [7.5, 0]]); if (k > 0) { g.save(); g.globalAlpha = k; curve(g, P, x => M.mul(0, x), AB, small ? 2.4 : 3.6); g.restore(); }
    for (const x of [-3, -2, -1, 0, 1, 2, 3]) pen.text(g, `×${x < 0 ? '−' : ''}${abs(x)}`, P.X(x), P.y + P.h - (small ? 8 : 12), small ? 13 : 16, {w: 600, c: x < 0 ? C.red : x ? C.ink : C.soft});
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
    const ea = min(e, x - P.lo), eb = min(e, P.hi - x); pen.line(g, [[P.X(x - ea), P.Y(y - ea * d)], [P.X(x + eb), P.Y(y + eb * d)]], BA, small ? 3 : 5); pen.dot(g, P.X(x), P.Y(y), small ? 4 : 7, BA); pen.dot(g, Q.X(x), Q.Y(d), small ? 4 : 7, BA); g.restore();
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
  const YS = [[-1.1, 1.25], [-2.8, 2.5], [-3.6, 3.4]];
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
    pen.text(g, small ? '넓이 xψ' : '넓이 = x × ψ', P.X(x / 2), P.Y(b / 2), px, {halo: 0, w: 600, c: '#4c4470'});
    pen.text(g, 'x', P.X(x), P.Y(0) + (small ? 12 : 19), px + 2, {w: 600}); if (d > .25) pen.text(g, '조금 더', P.X(x + d / 2) + (small ? 16 : 10), P.Y(0) + (small ? 12 : 19), px, {c: PSI, w: 600});
    if (d > .4) { pen.chip(g, '옆으로 늘어난 몫', P.X(x + d) + (small ? 16 : 30), P.Y(.53), px, {al: 'left', c: PSI, W: w}); pen.chip(g, small ? '낮아져 잃은 몫' : '기울기 때문에 낮아져 잃은 몫', P.X(x + d) + (small ? 10 : 20), P.Y(.78), px, {al: 'left', c: BAT, W: w}); pen.line(g, [[P.X(x + d) + (small ? 8 : 18), P.Y(.78)], [P.X(x) - 6, P.Y(.62)]], BA, 1.6, [4, 4]); }
  };
  /* 함께 잴 수 있는 짝: 운동량과 (자유로운) 에너지. 재도 물결이 그대로다 */
  const friends = (g, w, h, m) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, rh = small ? 34 : 56, P = plane(B.x0 + 6, B.y0 + (small ? 30 : 52), B.W - 12, B.H - rh * 2 - (small ? 34 : 64), -3.3, 3.3, -.62, .62), T = 1.5, N = 6, t = clock(m, T * N + 2, T * N), n = min(N, floor(t / T)), ph = still ? 0 : m.t * 2.6, e = x => .55 * exp(-x * x / 3.6), last = min(N - 1, n), isE = last % 2 === 1;
    axis(g, P, m, {v: 0}); pen.area(g, [...pts(P, e), ...pts(P, x => -e(x)).reverse()], 'rgba(160,58,148,.12)'); curve(g, P, x => e(x) * cos(7 * x - ph), PSI, small ? 2.2 : 3.4);
    pen.chip(g, isE ? '에너지를 재요' : '운동량을 재요', B.x0 + B.W / 2, B.y0 + (small ? 11 : 20), small ? 14 : 18, {c: isE ? BAT : MOM, W: w});
    [['잰 운동량', MOM, 0], ['잰 에너지', BA, 1]].forEach(([name, c, i]) => {
      const y = B.y1 - rh * (1.5 - i), x0 = P.x + (small ? 70 : 110), x1 = P.x + P.w, X = mix(x0, x1, i ? .49 : .7), q = Array.from({length: N}, (_, j) => j).filter(j => j % 2 === i && t > j * T + .5).length; pen.line(g, [[x0, y], [x1, y]], '#cfd6e2', small ? 1.2 : 2); pen.dot(g, x0, y, small ? 2.5 : 4, '#9aa6b3'); pen.text(g, name, P.x, y, px, {al: 'left', w: 600, c: i ? BAT : c});
      for (let j = 0; j < q; j++) { g.beginPath(); g.arc(X, y, (small ? 4 : 7) + j * (small ? 4 : 6), 0, 7); g.strokeStyle = c; g.lineWidth = small ? 2 : 3; g.stroke(); } if (q) pen.dot(g, X, y, small ? 3 : 5, c); if (q > 1) pen.text(g, `${q}번 모두 같은 값`, X - (small ? 20 : 34), y - (small ? 0 : 0), px, {al: 'right', w: 600, c: i ? BAT : c});
    });
  };
  /* x 는 좁히고 y 방향 운동량은 또렷하게 */
  const cloud = (g, w, h, m, open) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, s = min(B.W * .8, B.H - (small ? 20 : 34)), H = s, W = min(B.W * .7, s * 1.5), x0 = B.x0 + (B.W - W) / 2, y0 = B.y0, cx = x0 + W / 2, k = open ? (still ? 1 : key(m.t, [[.4, 0], [2.2, 1]])) : 0, ph = still ? 0 : m.t * 2.4, sg = mix(W * .17, W * .035, k), sy = mix(H * .17, H * .6, k), n = small ? 50 : 90;
    card(g, x0, y0, W, H); g.save(); g.beginPath(); g.rect(x0 + 3, y0 + 3, W - 6, H - 6); g.clip();
    const gr = g.createLinearGradient(cx - sg * 3, 0, cx + sg * 3, 0); for (let i = 0; i <= 12; i++) { const z = -3 + i / 2; gr.addColorStop(i / 12, `rgba(160,58,148,${(exp(-z * z / 2)).toFixed(3)})`); } g.fillStyle = gr;
    for (let i = 0; i < n; i++) { const y = (i + .5) / n * H - H / 2, v = mix(1, .5 + .5 * cos(y / H * 34 + ph), mix(.55, 1, k)); g.globalAlpha = exp(-y * y / (2 * sy * sy)) * v * .9; const a = Math.round(y0 + i / n * H), b = Math.round(y0 + (i + 1) / n * H); g.fillRect(cx - sg * 3, a, sg * 6, b - a); } g.restore();
    pen.arrow(g, x0 + 12, y0 + H - 12, x0 + (small ? 50 : 90), y0 + H - 12, '#77849a', small ? 2 : 3); pen.arrow(g, x0 + 12, y0 + H - 12, x0 + 12, y0 + H - (small ? 50 : 90), '#77849a', small ? 2 : 3); pen.text(g, 'x', x0 + (small ? 60 : 104), y0 + H - 13, px, {w: 600}); pen.text(g, 'y', x0 + 13, y0 + H - (small ? 60 : 104), px, {w: 600});
    pen.text(g, '진한 곳이 물결의 마루예요', x0 + W / 2, y0 + H + (small ? 12 : 20), px, {halo: 0, c: C.soft});
    if (open && k > .9) { const y = y0 + H * .3; pen.chip(g, small ? 'x 자리 또렷' : 'x 자리가 또렷해요', cx + sg * 3 + (small ? 4 : 16), y, px, {al: 'left', c: PSI, W: w}); pen.chip(g, small ? 'y 파장 또렷' : 'y 방향 파장도 또렷해요', cx + sg * 3 + (small ? 4 : 16), y + (small ? 30 : 46), px, {al: 'left', c: MOM, W: w}); }
  };
  const live = m => round(m.s.f);
  const part1 = {
    k: '차례', nick: '재는 차례', s: {x: 1.5, f: 0}, b: {x: 1.5, f: 0}, act: 'x', cols: '1fr 1.2fr 1.1fr',
    n: {
      x: {i: 1, at: [0, 0], n: '보는 자리 x', d: 2, min: -3, max: 3, step: .05, x0: -3, c: '#55627a', tag: () => ''},
      f: {i: 1, at: [0, 1], n: '처음 모양', opts: ['종', '두 봉우리', '물결'], short: ['종', '둘', '물결'], c: PSI, tag: () => ''},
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
            yes: '맞았어요.<br>방향이 다르면 괜찮아요', yp: 'x를 곱하는 일과 y 방향 기울기를 재는 일은 서로 건드리지 않아 차례를 바꿔도 같아요. 둘의 차이는 0이에요.',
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
        const t = clock(m, 8, 5), open = ui.twice > 1, u = open ? key(t, [[1.6, 0], [3, 1], [7, 1], [7.9, 0]]) : 0, {P} = drop(g, w, h, m, {a: -1.75, b: 1.75, A: x => M.ab2(0, x), Bf: x => M.ba2(0, x), u, bars: open ? key(t, [[.3, 0], [1.4, 1], [7.9, 1], [8, .99]]) : 0, to: open || still ? null : key(t, [[0, -1.6], [2.4, 3.5], [7.4, 3.5], [8, -1.6]])});
        if (open && u > .96) curve(g, P, x => 2 * M.slope(0, x), PSI, small ? 2.4 : 3.8); if (open && u > .9) pen.chip(g, '기울기 ψ′의 2배', P.X(1.25), P.Y(1.1), px, {al: 'left', c: PSI, W: w});
        if (!open) { pen.text(g, '곱한 뒤 기울기 두 번', P.x + 4, P.y + (small ? 12 : 16), px, {al: 'left', w: 600, c: AB}); pen.text(g, '기울기 두 번 뒤 곱하기', P.x + P.w - 4, P.y + P.h - (small ? 10 : 16), px, {al: 'right', w: 600, c: BAT}); } return;
      }
      const P = probe(m), f = live(m), x = s.x;
      if (ui.find) {
        axis(g, P, m); curve(g, P, v => M.psi(0, v), GREY, small ? 1.8 : 2.6, {dash: [6, 5]}); curve(g, P, v => M.mul(0, v), AB, small ? 2.6 : 4);
        const X = ui.find > 1 && !still ? [1, -1][floor(m.t / 2.4) % 2] : x, d = M.ab(0, X), e = .6; pen.line(g, [[P.X(X - e), P.Y(M.mul(0, X) - e * d)], [P.X(X + e), P.Y(M.mul(0, X) + e * d)]], BA, small ? 3 : 5);
        pen.text(g, '원래 모양', P.X(-.95), P.Y(.86), px, {al: 'right', c: C.soft}); pen.chip(g, 'x를 곱한 모양', P.X(small ? 2.2 : 2.1), P.Y(.82), px, {c: AB, W: w}); if (ui.find > 1) { pen.dot(g, P.X(X), P.Y(M.mul(0, X)), small ? 6 : 10, BA); pen.chip(g, '기울기 0', P.X(X), P.Y(M.mul(0, X)) + (X > 0 ? 1 : -1) * (small ? 34 : 52), px, {c: BAT, W: w}); } else pen.knob(g, P.X(x), P.Y(M.mul(0, x)), BA, 'x', hot, small ? 11 : 15);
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

  /* ── 2. 가장 작은 퍼짐 ── 위치와 운동량의 확률을 나란히. 채운 넓이는 둘 다 1 */
  const XT = 4.3, KT = .3, XR = 1, KR = 13;
  const two = (m, foot, kr = KR) => {
    const B = area(m), {small} = m, gp = small ? 8 : 20, cw = (B.W - gp) / 2, H = B.H - foot, top = small ? 24 : 40, bot = small ? 30 : 50, pl = (x, lo, hi, b) => plane(x + (small ? 6 : 14), B.y0 + top, cw - (small ? 12 : 28), H - top - bot, lo, hi, 0, b);
    return {B, cw, H, gp, xb: B.x0 + cw + gp, P: pl(B.x0, -XR, XR, XT), Q: pl(B.x0 + cw + gp, -kr, kr, KT)};
  };
  const pair = (g, m, G, fx, fk, sx, sk, o = {}) => {
    const {small} = m, {B, cw, H, P, Q, xb} = G, px = small ? 13 : 16, sy = P.y + P.h + (small ? 9 : 15);
    card(g, B.x0, B.y0, cw, H, small ? 8 : 12); card(g, xb, B.y0, cw, H, small ? 8 : 12);
    pen.text(g, '위치', B.x0 + (small ? 10 : 16), B.y0 + (small ? 14 : 22), px, {al: 'left', w: 600, c: POS}); pen.text(g, '운동량', xb + (small ? 10 : 16), B.y0 + (small ? 14 : 22), px, {al: 'left', w: 600, c: MOM});
    if (o.range !== 0) { pen.text(g, `가로 ±${XR} nm`, B.x0 + cw - (small ? 8 : 16), B.y0 + (small ? 14 : 22), 13, {al: 'right', halo: 0, c: C.soft}); pen.text(g, `가로 ±${Q.hi}${small ? '' : ' ħ/nm'}`, xb + cw - (small ? 8 : 16), B.y0 + (small ? 14 : 22), 13, {al: 'right', halo: 0, c: C.soft}); }
    axis(g, P, m); axis(g, Q, m);
    if (o.gx) { curve(g, P, o.gx, GREY, small ? 1.6 : 2.4, {dash: [5, 4]}); curve(g, Q, o.gk, GREY, small ? 1.6 : 2.4, {dash: [5, 4]}); }
    if (o.bars) o.bars(P, Q);
    else { fill(g, P, fx, 'rgba(160,58,148,.24)'); fill(g, Q, fk, 'rgba(35,96,196,.2)'); }
    if (fx) { curve(g, P, fx, POS, small ? 2.2 : 3.4); curve(g, Q, fk, MOM, small ? 2.2 : 3.4); }
    for (const [R, s, c, t] of [[P, sx, POS, `${num(sx, 2)} nm`], [Q, sk, MOM, `${num(sk, 1)} ħ/nm`]]) if (s) { const q = min(s, R.hi); pen.span(g, R.X(-q), sy, R.X(q), sy, c, small ? 2 : 3, small ? 4 : 6); if (o.knob && R === P) pen.text(g, `±${t}`, R.X(q) - (small ? 15 : 19), sy + (small ? 12 : 19), px, {al: 'right', halo: 0, w: 600, c}); else pen.text(g, `±${t}`, R.X(0), sy + (small ? 12 : 19), px, {halo: 0, w: 600, c}); }
  };
  /* 곱의 눈금: 세로 금이 ħ/2 */
  const meter = (g, m, v, o = {}) => {
    const {small} = m, B = area(m), px = small ? 13 : 16, y = B.y1 - (small ? 14 : 24), x0 = B.x0 + (small ? 62 : 110), x1 = B.x1 - (small ? 52 : 90), top = o.top || 1.7, X = q => x0 + (x1 - x0) * min(q, top) / top, hh = small ? 10 : 16;
    pen.text(g, '둘의 곱', B.x0 + 2, y, px, {al: 'left', halo: 0, w: 600}); pen.box(g, x0, y - hh / 2, x1 - x0, hh, hh / 2, '#e4e7f1'); pen.box(g, x0, y - hh / 2, max(hh, X(v) - x0), hh, hh / 2, o.c || C.orange);
    pen.line(g, [[X(.5), y - hh], [X(.5), y + hh]], LIM, small ? 2.5 : 4); pen.text(g, 'ħ/2', X(.5), y - hh - (small ? 7 : 12), px, {w: 600, c: LIM}); pen.text(g, `${num(v, 2)}ħ`, x1 + (small ? 6 : 12), y, px, {al: 'left', halo: 0, w: 600, c: C.orangeT});
  };
  const foot = m => (m.small ? 42 : 70), wideK = f => (f === 3 ? 24 : KR);
  /* 예상: 네 모양의 위치 확률, 답에서는 곱을 세운다 */
  const four = (g, w, h, m, open) => {
    const {small} = m, B = area(m), gp = small ? 6 : 16, cw = (B.W - gp * 3) / 4, H = B.H, t = open ? clock(m, 99, 99) : m.t, px = small ? 13 : 16;
    M.NAMES.forEach((name, f) => {
      const x = B.x0 + f * (cw + gp); card(g, x, B.y0, cw, H, small ? 7 : 12);
      const ph = open ? H * .42 : H * .62, P = plane(x + 5, B.y0 + (small ? 26 : 44), cw - 10, ph - (small ? 26 : 44), -2.7, 2.7, 0, .68); axis(g, P, m, {v: 0}); fill(g, P, v => M.px(f, v, 1), 'rgba(160,58,148,.24)'); curve(g, P, v => M.px(f, v, 1), POS, small ? 2 : 3.2);
      pen.text(g, name, x + cw / 2, B.y0 + (small ? 14 : 23), px, {halo: 0, w: 600, c: POS});
      if (open) {
        const k = still ? 1 : key(t, [[.3 + f * .5, 0], [1.3 + f * .5, 1]]), y1 = B.y1 - (small ? 24 : 38), y0 = B.y0 + ph + (small ? 24 : 40), Y = v => y1 - (y1 - y0) * v / 1.6, v = M.prod(f), bw = cw * .42; pen.box(g, x + cw / 2 - bw / 2, Y(v * k), bw, y1 - Y(v * k), 4, f ? C.orange : LIM); pen.line(g, [[x + 4, Y(.5)], [x + cw - 4, Y(.5)]], LIM, small ? 1.6 : 2.4, [5, 4]); if (!f) pen.text(g, 'ħ/2', x + 6, Y(.5) - (small ? 10 : 14), px, {al: 'left', w: 600, c: LIM}); if (k > .95) pen.text(g, `${num(v, 2)}ħ`, x + cw / 2, y1 + (small ? 12 : 19), px, {halo: 0, w: 600, c: f ? C.orangeT : LIM});
      } else {
        /* 같은 모양으로 준비한 전자를 하나씩 재어 쌓인 자리 */
        const a = B.y0 + ph + 8, b = B.y1 - (small ? 8 : 14), n = still ? 60 : min(60, 8 + floor((m.t % 9) * 9)); for (let i = 0; i < n; i++) pen.dot(g, P.X(spots(f)[i]), mix(a, b, spots(4)[i]), small ? 1.8 : 3.2, C.blue);
      }
    });
    if (!open) return;
  };
  const SP = []; const spots = f => SP[f] || (SP[f] = f === 4 ? (() => { const d = M.dice(44); return Array.from({length: 80}, d); })() : (() => { const d = M.dice(900 + f), q = []; while (q.length < 80) { const x = -2.7 + 5.4 * d(); if (d() * .7 < M.px(f, x, 1)) q.push(x); } return q; })());
  const SK = []; const spotK = f => SK[f] || (SK[f] = (() => { const d = M.dice(70 + f), q = [], top = M.uk(f, 0) ** 2 * 1.01; while (q.length < 80) { const k = -6 + 12 * d(); if (d() * top < M.uk(f, k) ** 2) q.push(k); } return q; })());
  /* 재어서 쌓기: 절반은 자리만, 절반은 운동량만 */
  let bag = null; const sack = () => bag || (bag = [M.bells(900, 11), M.bells(900, 29)]);
  const hist = (g, P, data, n, s, bins, c) => { const wd = (P.hi - P.lo) / bins, k = Array(bins).fill(0); for (let i = 0; i < n; i++) { const j = floor((data[i] * s - P.lo) / wd); if (j >= 0 && j < bins) k[j]++; } k.forEach((v, j) => { const y = v / n / wd; if (v) pen.box(g, P.X(P.lo + j * wd) + .5, P.Y(y), P.w / bins - 1, P.Y(0) - P.Y(y), 1, c); }); };
  const piles = (g, m, G, w0, n, bins, line) => pair(g, m, G, line ? x => M.px(0, x, w0) : null, line ? k => M.pk(0, k, w0) : null, n > 300 || line ? w0 : 0, n > 300 || line ? .5 / w0 : 0, {bars: (P, Q) => { hist(g, P, sack()[0], n, w0, bins, 'rgba(160,58,148,.5)'); hist(g, Q, sack()[1], n, .5 / w0, bins, 'rgba(35,96,196,.45)'); }, range: bins === 30 && !line ? 1 : 0});
  /* x 를 곱한 모양과 기울기를 뒤집은 모양 겹치기 */
  const match = (g, w, h, m) => {
    const {small} = m, B = area(m), gp = small ? 8 : 20, cw = (B.W - gp) / 2, t = clock(m, 7.5, 5), k = key(t, [[.8, .25], [2.8, 1], [6.8, 1], [7.5, .25]]), px = small ? 13 : 16;
    [2, 0].forEach((f, i) => {
      const x = B.x0 + i * (cw + gp), P = plane(x + 6, B.y0 + (small ? 26 : 46), cw - 12, B.H - (small ? 62 : 104), -3.4, 3.4, -.62, .62), c = .5 / M.prod(f) ** 2 * k, A = v => v * M.ux(f, v), D = v => -c * M.ud(f, v); card(g, x, B.y0, cw, B.H, small ? 8 : 12); axis(g, P, m);
      if (k > .9) pen.area(g, [...pts(P, A), ...pts(P, D).reverse()], `rgba(194,58,43,${((k - .9) * 2.8).toFixed(3)})`);
      curve(g, P, A, POS, small ? 5 : 9); curve(g, P, D, i ? '#ffd9b5' : BA, small ? 2.2 : 3.6); if (i) curve(g, P, D, BA, small ? 2.2 : 3.6);
      pen.text(g, M.NAMES[f], x + cw / 2, B.y0 + (small ? 14 : 23), px, {halo: 0, w: 600}); const ok = k > .98; pen.text(g, ok ? (i ? '꼭 겹쳐요' : '틈이 남아요') : '크기를 맞추는 중', x + cw / 2, B.y1 - (small ? 13 : 22), px, {halo: 0, w: 600, c: ok ? (i ? LIM : C.red) : C.mute});
      if (i) { } else { pen.text(g, small ? 'x 곱하기' : 'x를 곱한 모양', P.X(-3.3), P.Y(.5), px, {al: 'left', w: 600, c: POS}); pen.text(g, small ? '뒤집은 기울기' : '뒤집은 기울기의 모양', P.X(-3.3), P.Y(.5) + (small ? 18 : 28), px, {al: 'left', w: 600, c: BAT}); }
    });
  };
  /* 상자 속 바닥 상태: 물결이 벽 사이에서 떨린다 */
  const boxed = (g, w, h, m, open) => {
    const {small} = m, px = small ? 13 : 16, G = two(m, 0), {B, cw, H, xb, P, Q} = G, L = 1.2, sx = L / M.LBOX, sk = PI / L; card(g, B.x0, B.y0, cw, H, small ? 8 : 12); card(g, xb, B.y0, cw, H, small ? 8 : 12);
    const R = plane(P.x, P.y, P.w, P.h, -1, 1, -1.15, 1.15), wl = small ? 7 : 13, v = still ? 1 : cos(m.t * 2.2), f = x => (abs(x) < L / 2 ? cos(PI * x / L) : 0); pen.box(g, R.X(-L / 2) - wl, R.y, wl, R.h, 2, '#8d97a8'); pen.box(g, R.X(L / 2), R.y, wl, R.h, 2, '#8d97a8'); axis(g, R, m, {v: 0});
    pen.area(g, [...pts(R, f, -L / 2, L / 2), ...pts(R, x => -f(x), -L / 2, L / 2).reverse()], 'rgba(160,58,148,.13)'); pen.line(g, pts(R, x => v * f(x), -L / 2, L / 2), POS, small ? 2.4 : 3.8);
    pen.text(g, '상자 속 물결', B.x0 + (small ? 10 : 16), B.y0 + (small ? 14 : 22), px, {al: 'left', w: 600, c: POS}); pen.text(g, '운동량', xb + (small ? 10 : 16), B.y0 + (small ? 14 : 22), px, {al: 'left', w: 600, c: MOM}); const sy = P.y + P.h + (small ? 9 : 15); pen.span(g, R.X(-L / 2), sy, R.X(L / 2), sy, '#55627a', small ? 2 : 3, small ? 4 : 6); pen.text(g, 'L', R.X(0), sy + (small ? 12 : 19), px + 1, {halo: 0, w: 600});
    const K = plane(Q.x, Q.y, Q.w, Q.h, -9, 9, 0, .3);
    axis(g, K, m); if (!open) { const u = still ? .5 : (sin(m.t * 1.6) + 1) / 2, y = K.y + K.h * .5; pen.text(g, '?', K.X(0), y, small ? 34 : 64, {halo: 0, w: 600, c: `rgba(35,96,196,${(.35 + .4 * u).toFixed(2)})`}); return; }
    const k = still ? 1 : key(m.t, [[.3, 0], [1.6, 1]]); fill(g, K, q => M.pk(2, q, sx) * k, 'rgba(35,96,196,.2)'); curve(g, K, q => M.pk(2, q, sx) * k, MOM, small ? 2.2 : 3.4);
    if (k > .9) { const s = still ? 1 : clamp((m.t - 1.5) / .8, 0, 1); pen.span(g, K.X(-sk * s), sy, K.X(sk * s), sy, MOM, small ? 2 : 3, small ? 4 : 6); pen.text(g, '±πħ/L', K.X(0), sy + (small ? 12 : 19), px, {halo: 0, w: 600, c: MOM}); }
  };
  const mixed = (() => { let O = null; return (f, u) => { if (O == null) { O = 0; for (let i = 0; i < 2400; i++) { const x = -6 + (i + .5) / 200; O += M.ux(0, x) * M.ux(f, x) / 200; } } const n = 1 / sqrt((1 - u) ** 2 + u * u + 2 * u * (1 - u) * O); return {x: (x, w) => (n * ((1 - u) * M.ux(0, x / w) + u * M.ux(f, x / w))) ** 2 / w, k: (k, w) => (n * ((1 - u) * M.uk(0, k * w) + u * M.uk(f, k * w))) ** 2 * w}; }; })();
  const hw = {c: '#55627a'};
  const shp = s => [0, 2, 3][round(s.f)];   // 막대의 번호 → 모형의 모양 번호(세모는 예상에서만 본다)
  const part2 = {
    k: '퍼짐', nick: '가장 작은 퍼짐', s: {w: .2, f: 0}, b: {w: .2, f: 0}, act: 'w', cols: '1.1fr 1.1fr 1.1fr',
    n: {
      w: {i: 1, at: [0, 0], n: '위치의 퍼짐 σx', u: 'nm', d: 2, min: .15, max: .3, step: .01, x0: .15, c: POS},
      f: {i: 1, at: [0, 1], n: '파동의 모양', opts: ['종', '상자', '두 봉우리'], short: ['종', '상자', '둘'], ...hw, tag: () => ''},
      p: {at: [1, .5], n: '운동량의 퍼짐 σp', u: 'ħ/nm', d: 2, c: MOM, f: s => M.sp(shp(s), s.w), lo: () => 0, hi: () => 10, e: s => `${tint('#55627a', num(M.prod(shp(s)), 2))} ÷ ${tint(POS, num(s.w, 2))}`},
      q: {at: [2, .5], n: '두 퍼짐의 곱', u: 'ħ', d: 2, c: C.orange, t: C.orangeT, f: s => s.w * M.sp(shp(s), s.w), lo: () => 0, hi: () => 1.7, e: s => `${tint(POS, num(s.w, 2))} × ${tint(MOM, num(M.sp(shp(s), s.w), 2))}`},
    },
    l: [['w', 'p', '좁힐수록 커져요'], ['f', 'p'], ['p', 'q', '위치의 퍼짐을 곱해요']],
    steps: [
      {
        k: '예상', h: '위치와 운동량의 퍼짐을 곱하면<br>어느 모양이 가장 작을까요?', p: '위치의 퍼짐을 똑같이 맞춘 네 가지 파동이에요. 채운 넓이는 그 자리에서 발견될 확률이고, 점은 전자를 하나씩 재어 나온 자리예요.',
        s: {w: .2, f: 0}, b: {w: .2, f: 0}, show: [], lit: [], fix: 1, ui: {four: 1}, ask: ['종 모양', '세모', '상자 바닥'],
        a: {h: '종 모양만<br>딱 ħ의 절반이에요', show: [], ui: {four: 2}, p: ['맞아요. 다른 모양은 모두 그보다 크고, 더 작은 모양은 없어요. 이 바닥이 불확정성 원리예요.', '세모는 0.55ħ로 아깝게 2등이에요. 꼭대기와 발치가 꺾인 탓에 운동량이 더 퍼져요. 넷 가운데 더 작은 것은 종 모양뿐이에요.', '상자 바닥은 0.57ħ예요. 벽에서 뚝 끊긴 탓에 운동량이 더 퍼져요. 가장 작은 것은 종 모양이에요.']},
        go: '퍼짐은 어떻게 잴까요?',
      },
      {
        k: '재기', h: '퍼짐은 여러 전자를 재어<br>흩어진 정도예요', p: '똑같이 준비한 전자들의 절반은 자리만, 절반은 운동량만 재요. 퍼짐 σ는 평균에서 벗어난 거리를 제곱해 평균 내고 제곱근을 한 값이에요.',
        s: {w: .2, f: 0}, b: {w: .2, f: 0}, show: ['p'], lit: ['w', 'p'], fix: 1, ui: {pile: 1},
      },
      {
        k: '좁히기', h: '위치를 절반으로 좁히면<br>운동량은 2배로 퍼져요', p: '넓이는 늘 1이라 좁아지면 높아지고, 퍼지면 낮아져요. 하나를 줄인 만큼 다른 하나가 늘어 곱은 그대로예요.',
        s: {w: .15, f: 0}, b: {w: .3, f: 0}, show: ['p', 'q'], lit: ['w', 'p', 'q'], fix: 1, ui: {thin: 1},
      },
      {
        k: '꺾이면', h: '벽에서 꺾인 물결은<br>운동량의 꼬리가 길어요', p: '위치의 퍼짐은 그대로 두고 종 모양을 상자 속 바닥 상태로 바꿔요. 벽에서 뚝 끊겨 꺾인 곳을 만들려면 촘촘한 물결도 섞여야 해요. 그 꼬리만 200배로 키워 겹쳤어요. 곱은 0.57ħ로 커져요.',
        s: {w: .2, f: 1}, b: {w: .2, f: 0}, act: 'f', show: ['p', 'q'], lit: ['f', 'p', 'q'], fix: 1, ui: {morph: 1},
      },
      {
        k: '갈라지면', h: '봉우리를 둘로 가르면<br>곱이 훨씬 커져요', p: '위치의 퍼짐이 같아도 봉우리 하나하나는 좁아요. 그래서 운동량은 넓게 퍼지고, 두 봉우리의 물결이 겹쳐 줄무늬까지 생겨요. 운동량의 가로 눈금은 앞보다 넓혔어요.',
        s: {w: .2, f: 2}, b: {w: .2, f: 0}, act: 'f', show: ['p', 'q'], lit: ['f', 'p', 'q'], fix: 1, ui: {split: 1},
      },
      {
        k: '까닭', h: '곱이 가장 작으려면<br>두 모양이 겹쳐야 해요', p: '앞에서 본 「x 곱하기」와 「기울기」예요. 둘이 크기만 다르고 꼭 겹칠 때 곱이 ħ/2까지 내려가요. 차례를 바꾼 차이 iħ의 크기를 반으로 나눈 값이지요. 그렇게 겹치는 모양은 종뿐이에요.',
        s: {w: .2, f: 0}, b: {w: .2, f: 0}, show: ['p', 'q'], lit: ['q'], fix: 1, ui: {match: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `${M.NAMES[shp(s)]}의 곱은<br>언제나 ${num(M.prod(shp(s)), 2)}ħ예요`, p: '폭을 바꾸면 두 퍼짐이 서로 반대로 움직이고, 곱은 모양이 정해요. 점선은 퍼짐이 같은 종 모양이에요. <b>σx σp ≥ ħ/2</b>',
        s: {w: .2, f: 1}, b: {w: .2, f: 0}, act: 'w', ui: {free: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '운동량의 퍼짐이 2.5 ħ/nm가<br>되게 종 모양의 폭을 맞추세요', p: '종 모양은 두 퍼짐의 곱이 딱 ħ/2예요.',
            s: {w: .28, f: 0}, b: {w: .28, f: 0}, act: 'w', show: [], fix: ['f'], keep: 1, ui: {aim: 1}, after: {aim: 2}, btn: '확인', ok: ({s}) => abs(s.w - .2) < .004,
            yes: '맞았어요.<br>0.20 nm예요', yp: '0.5 ħ ÷ 2.5 ħ/nm = 0.20 nm예요. 전자라면 속도의 퍼짐은 약 290 km/s예요.',
            no: ({s}) => (s.w > .2 ? '아직 넓어요. 운동량의 퍼짐이 2.5보다 작아요.' : '너무 좁혔어요. 운동량의 퍼짐이 2.5보다 커요.'),
          },
          {
            h: '길이 L인 상자의 바닥 상태에서<br>운동량의 퍼짐은 얼마일까요?', p: '에너지는 E = π²ħ²/2mL²이고 상자 안에서는 모두 운동 에너지예요. 왼쪽과 오른쪽이 똑같아 평균 운동량은 0이에요.',
            s: {w: .2, f: 1}, b: {w: .2, f: 1}, show: [], lit: [], fix: 1, keep: 1, ui: {well: 1}, after: {well: 2}, ask: ['ħ/2L', 'πħ/L', '퍼짐이 0'], ok: 1,
            yes: '맞았어요.<br>πħ/L이에요', yp: '평균이 0이니 σp² = ⟨p²⟩ = 2mE = π²ħ²/L²이에요. 여기에 σx = 0.181L을 곱하면 0.57ħ예요.',
            why: ['ħ/2는 가장 작은 곱이에요. 상자의 길이 L은 위치의 퍼짐 σx와 같지 않아요. 에너지에서 ⟨p²⟩을 구해 보세요.', '', '평균이 0이라고 퍼짐도 0일까요? 운동 에너지가 0이 아니에요.'],
          },
          {
            h: '비탈을 세워 딱 잘린 네모에<br>가까워지면 곱은 어떻게 될까요?', p: '확률 파동의 양 끝을 점점 가파르게 만들어요.',
            s: {w: .2, f: 0}, b: {w: .2, f: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {slab: 1}, after: {slab: 2}, ask: ['ħ/2로 줄어든다', '0.57ħ에서 멈춘다', '끝없이 커진다'], ok: 2,
            yes: '맞았어요.<br>끝없이 커져요', yp: '운동량의 퍼짐은 기울기를 제곱해 더한 값으로 정해져요. 비탈의 폭이 4분의 1이 되면 σp는 약 2배가 돼요.',
            why: ['ħ/2는 매끈한 종 모양에서만 나와요. 끝이 가파를수록 기울기는 어떻게 되나요?', '상자 바닥은 벽에서 높이가 0까지 이어졌어요. 여기서는 높이가 뚝 떨어져요.', ''],
          },
          {
            h: '더 정밀한 장치로 재면<br>곱이 ħ/2보다 작아질까요?', p: '종 모양으로 준비한 전자들을 재어 쌓았어요. 지금은 눈금이 굵은 장치예요.',
            s: {w: .2, f: 0}, b: {w: .2, f: 0}, show: [], lit: [], fix: 1, keep: 1, ui: {fine: 1}, after: {fine: 2}, ask: ['작아질 수 없다', '장치에 따라 작아진다'], ok: 0,
            yes: '맞았어요.<br>퍼짐은 그대로예요', yp: '눈금을 잘게 나눠도 막대가 이루는 폭은 그대로예요. ħ/2는 장치의 오차가 아니라 파동 자체가 가진 퍼짐의 바닥이에요.',
            why: ['', '장치가 좋아지면 막대의 눈금이 잘아져요. 전자들이 흩어진 폭도 줄어들까요?'],
          },
        ],
      },
    ],
    enter(m) { m.mem.own = 0; }, touch(m) { m.mem.own = 1; },
    knobs(m) { if (!(m.ui.free || m.ui.aim === 1)) return []; const G = two(m, foot(m)); return [{id: 'w', x: G.P.X(m.s.w), y: G.P.y + G.P.h + (m.small ? 9 : 15), r: 40}]; },
    pull(m, id, x) { const G = two(m, foot(m)); m.mem.own = 1; m.set({w: clamp(round((x - G.P.X(0)) / (G.P.w / 2) * XR / .01) * .01, .15, .3)}, 'w'); },
    draw(g, w, h, m) {
      const {ui, s, small} = m, px = small ? 13 : 16; room(g, w, h, m);
      if (ui.four) return four(g, w, h, m, ui.four > 1);
      if (ui.match) return match(g, w, h, m);
      if (ui.well) return boxed(g, w, h, m, ui.well > 1);
      if (ui.pile) { const G = two(m, 0), t = clock(m, 9, 7), n = round(key(t, [[0, 24], [5, 900], [9, 900]])); return piles(g, m, G, .2, n, 30, 0); }
      if (ui.fine) { const open = ui.fine > 1, t = open ? clock(m, 9, 7) : 0, bins = open ? [12, 20, 30, 48, 72][min(4, floor(t / 1.1))] : 12, n = open || still ? 900 : round(key(m.t % 8, [[0, 200], [4, 900], [8, 900]])), G = two(m, 0); piles(g, m, G, .2, n, bins, open && t > 5); if (1) pen.chip(g, `눈금 ${bins}칸`, G.B.x0 + G.cw - (small ? 4 : 10), G.B.y0 + (small ? 14 : 22), 13, {al: 'right', c: C.soft, W: w}); return; }
      const G = two(m, foot(m), ui.slab || ui.split ? 24 : ui.morph ? 18 : ui.free ? wideK(shp(s)) : KR);
      if (ui.slab) {
        const t = clock(m, 8, 5.5), q = ui.slab > 1 ? key(t, [[.6, 0], [4.6, 1], [7.2, 1], [8, 0]]) : key(still ? 0 : m.t % 5, [[0, 0], [2.5, .18], [5, 0]]), e = .3 * .03 ** q, u = M.slab(.33, e), b = .33 * .2 / u.sx, v = M.slab(b, e * .2 / u.sx);
        const wide = ui.slab > 1; if (!wide) { const {P, B, cw, H, xb, Q} = G; card(g, B.x0, B.y0, cw, H, small ? 8 : 12); card(g, xb, B.y0, cw, H, small ? 8 : 12); axis(g, P, m); axis(g, Q, m); fill(g, P, x => v.x(x) ** 2, 'rgba(160,58,148,.24)'); curve(g, P, x => v.x(x) ** 2, POS, small ? 2.2 : 3.4); pen.text(g, '위치', B.x0 + (small ? 10 : 16), B.y0 + (small ? 14 : 22), px, {al: 'left', w: 600, c: POS}); pen.text(g, '운동량', xb + (small ? 10 : 16), B.y0 + (small ? 14 : 22), px, {al: 'left', w: 600, c: MOM}); pen.text(g, '?', Q.X(0), Q.y + Q.h / 2, small ? 34 : 64, {halo: 0, w: 600, c: 'rgba(35,96,196,.6)'}); return; }
        pair(g, m, G, x => v.x(x) ** 2, k => v.k(k) ** 2, v.sx, v.sp); return meter(g, m, v.prod, {top: 3.8});
      }
      if (ui.thin) { const t = clock(m, 7, 4.5), W = m.mem.own ? s.w : key(t, [[.8, .3], [3, .15], [6, .15], [7, .3]]); pair(g, m, G, x => M.px(0, x, W), k => M.pk(0, k, W), W, .5 / W); return meter(g, m, .5); }
      if (ui.morph) { const t = clock(m, 7, 4.5), u = key(t, [[.8, 0], [2.8, 1], [6.2, 1], [7, 0]]), q = mixed(2, u), done = u > .985 ? 1 : u < .015 ? 0 : 2; pair(g, m, G, x => q.x(x, .2), k => q.k(k, .2), done === 2 ? 0 : .2, done === 2 ? 0 : M.sp(done ? 2 : 0, .2), {gx: x => M.px(0, x, .2), gk: k => M.pk(0, k, .2)});
        /* 바깥쪽 꼬리만 200배로 키워 겹친다 */
        const {Q} = G, big = (f, lo, hi) => pts(Q, k => f(k) * 200, lo, hi), sh = k => q.k(k, .2), bl = k => M.pk(0, k, .2);
        for (const [a, b] of [[-18, -9], [9, 18]]) { pen.area(g, [[Q.X(a), Q.Y(0)], ...big(sh, a, b), [Q.X(b), Q.Y(0)]], 'rgba(217,100,12,.28)'); pen.line(g, big(sh, a, b), BA, small ? 1.8 : 2.8); pen.line(g, [[Q.X(a < 0 ? b : a), Q.Y(0)], [Q.X(a < 0 ? b : a), Q.Y(.14)]], '#c3cad6', 1.4, [3, 4]); pen.line(g, big(bl, a, b), GREY, 1.6, [4, 4]); }
        pen.text(g, small ? '꼬리 200배' : '꼬리는 200배로', Q.x + Q.w, Q.Y(.17), small ? 13 : 15, {al: 'right', w: 600, c: BAT}); return meter(g, m, mix(.5, M.prod(2), u)); }
      if (ui.split) { const t = clock(m, 8, 5.5), r = key(t, [[.8, 0], [3.6, M.R], [7.2, M.R], [8, 0]]), W = .2; pair(g, m, G, x => M.twoX(x / W, r) ** 2 / W, k => M.twoK(k * W, r) ** 2 * W, W, M.twoP(r) / W, {gx: x => M.px(0, x, W), gk: k => M.pk(0, k, W)}); return meter(g, m, M.twoP(r)); }
      /* 바꿔 보기와 맞추기 */
      const f = shp(s), W = s.w, sk = M.sp(f, W); pair(g, m, G, x => M.px(f, x, W), k => M.pk(f, k, W), W, ui.aim === 1 ? 0 : sk, {...(f ? {gx: x => M.px(0, x, W), gk: k => M.pk(0, k, W)} : {}), knob: ui.aim !== 2});
      if (ui.aim) { const {Q} = G, sy = Q.y + Q.h + (small ? 9 : 15); if (ui.aim < 2) { pen.span(g, Q.X(-2.5), sy, Q.X(2.5), sy, LIM, small ? 2 : 3, small ? 4 : 6); pen.text(g, '목표 ±2.5 ħ/nm', Q.X(0), sy + (small ? 12 : 19), px, {halo: 0, w: 600, c: LIM}); } for (const z of [-2.5, 2.5]) pen.line(g, [[Q.X(z), Q.y + 6], [Q.X(z), sy]], LIM, small ? 1.4 : 2, [4, 4]); }
      else meter(g, m, W * sk, {c: f ? C.orange : LIM});
      if (!still && !(ui.aim === 1)) { /* 하나씩 잰 값. 위치를 잰 전자와 운동량을 잰 전자는 서로 다른 전자다 */ const {P, Q} = G, i = floor(m.t * 3); for (let j = 0; j < 8; j++) { const a = (m.t * 3 % 1 + j) / 8, z = spots(f)[(i - j + 800) % 80]; g.save(); g.globalAlpha = 1 - a; pen.dot(g, P.X(clamp(z * W, -XR, XR)), P.Y(0) - (small ? 5 : 8), small ? 3 : 5, POS); const y = spotK(f)[(i - j + 800) % 80] / W; if (abs(y) < Q.hi) pen.dot(g, Q.X(y), Q.Y(0) - (small ? 5 : 8), small ? 3 : 5, MOM); g.restore(); } }
      for (const k of part2.knobs(m)) { pen.knob(g, k.x, k.y, POS, 'x', m.hot === 'w' || m.hold === 'w', small ? 10 : 14); }
    },
  };
  Flow.add('X52-02', {parts: [part1, part2]});
})();
