/* X55-01 섭동론: 상자 바닥에 턱을 놓으면 에너지는 (턱 위에 있을 확률) × (높이) 만큼 오른다(1차). 턱이 높아지면 다른 상태가 섞여 모양이 바뀌고 어림이 어긋난다(2차).
   바닥의 높이와 에너지 선은 같은 eV 눈금, 확률 구름은 저마다의 에너지 선 위에 얹어 그린다. 계산은 X55-01-model.js (정확한 값은 행렬 대각화) */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.X55_01;
  const {min, max, abs, round, floor, sqrt, PI, sin} = Math;
  const ONE = C.orange, ONET = C.orangeT, TWO = C.plum, EX = C.green, A1 = C.blue, A2 = C.red, BUMP = '#8a5a2b', GREY = '#77838f';
  const TINT = [null, 'rgba(217,100,12,', 'rgba(160,58,148,'], COL = [null, ONE, TWO], NAME = [null, '바닥 상태', '둘째 상태'], W = .2;

  /* 되풀이하는 움직임: [[초, 값], …] 사이를 부드럽게 지나고 처음으로 돌아간다 */
  const key = (t, K) => {
    const T = K[K.length - 1][0], u = ((t % T) + T) % T;
    let i = 0;
    while (i < K.length - 2 && u >= K[i + 1][0]) i++;
    const k = clamp((u - K[i][0]) / (K[i + 1][0] - K[i][0]), 0, 1);
    return mix(K[i][1], K[i + 1][1], k * k * (3 - 2 * k));
  };
  const clock = m => max(0, m.t - (m.mem.t0 || 0));
  const LOT = Array.from({length: 1000}, (_, i) => { const v = sin(i * 12.9898 + 4.1) * 43758.5453; return v - floor(v); });
  const F = [null, M.finds(1, 600), M.finds(2, 600)];
  const sg = (v, d = 3) => (abs(v) < .5 * 10 ** -d ? '' : v < 0 ? '−' : '+') + num(abs(v), d);
  const bank = new Map(), kept = (k, f) => { if (!bank.has(k)) { if (bank.size > 1500) bank.clear(); bank.set(k, f()); } return bank.get(k); };

  /* ── 바탕과 도구 ── */
  const room = (g, w, h, m, a = '#f3eff7', b = '#fdfcfd') => {
    const {A} = m;
    pen.fade(g, 0, 0, w, h, a, b);
    if (A.x0) { const s = g.createLinearGradient(A.x0 - 70, 0, A.x0 + 6, 0); s.addColorStop(0, 'rgba(253,253,254,1)'); s.addColorStop(1, 'rgba(253,253,254,0)'); g.fillStyle = '#fdfdfe'; g.fillRect(0, 0, A.x0 - 69, h); g.fillStyle = s; g.fillRect(A.x0 - 70, 0, 76, h); }
  };
  const area = m => { const {A, w, h, small} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 26), y0 = A.y0 + (small ? 0 : 8), y1 = h - (small ? 6 : 16); return {x: x0, y: y0, w: x1 - x0, h: y1 - y0}; };
  const cut = (R, k, m, down) => { const gap = m.small ? 6 : 14; if (down) { const a = (R.h - gap) * k; return [{...R, h: a}, {...R, y: R.y + a + gap, h: R.h - a - gap}]; } const a = (R.w - gap) * k; return [{...R, w: a}, {...R, x: R.x + a + gap, w: R.w - a - gap}]; };
  const card = (g, R, c = '#fff') => { g.save(); g.shadowColor = 'rgba(40,50,90,.15)'; g.shadowBlur = 11; g.shadowOffsetY = 2; pen.box(g, R.x, R.y, R.w, R.h, 12, c); g.restore(); };
  const inside = (g, R, f) => { g.save(); g.beginPath(); g.roundRect(R.x, R.y, R.w, R.h, 12); g.clip(); f(); g.restore(); };
  const say = (g, t, x, y, px, o = {}) => pen.text(g, t, x, y, px, {halo: 0, c: C.soft, ...o});
  const path = (f, a, b, n = 160) => Array.from({length: n + 1}, (_, i) => f(mix(a, b, i / n)));
  const head = (g, m, R, t, c = C.ink) => say(g, t, R.x + (m.small ? 8 : 16), R.y + (m.small ? 13 : 23), m.small ? 13 : 16, {al: 'left', c, w: 600});
  const right = (g, m, R, t, c = C.ink) => say(g, t, R.x + R.w - (m.small ? 8 : 16), R.y + (m.small ? 13 : 23), m.small ? 13 : 16, {al: 'right', c, w: 600});

  /* ── 상자: 두 벽과 두꺼운 바닥. 바닥의 높이와 에너지는 같은 eV 눈금 ── */
  const spot = (c, V, w = W) => { const [a, b] = M.ends(c, w); return {V: round(V * 200) / 200, a: round(a * 500) / 500, b: round(b * 500) / 500}; };
  const room2 = (m, R, o = {}) => {
    const {small} = m, hi = o.hi ?? 2.42, lo = o.lo ?? -.3, y1 = R.y + (small ? 24 : 42), y2 = R.y + R.h, wl = small ? 7 : 15, pad = small ? 5 : 14, x0 = R.x + pad + wl, x1 = R.x + R.w - pad - wl;
    return {R, x0, x1, y1, y2, wl, lo, hi, X: x => mix(x0, x1, x), Y: e => y2 - (y2 - y1) * (e - lo) / (hi - lo), u: (y2 - y1) / (hi - lo)};
  };
  const ground = q => (q.tilt ? [[0, -q.tilt / 2], [1, q.tilt / 2]] : [[0, q.a <= 0 ? q.V : 0], ...(q.a > 0 ? [[q.a, 0], [q.a, q.V]] : []), [q.b, q.V], ...(q.b < 1 ? [[q.b, 0], [1, 0]] : [])]);
  const well = (g, m, R, q, o = {}) => {
    const B = room2(m, R, o), {X, Y} = B, {small} = m, P = ground(q).map(([x, e]) => [X(x), Y(e)]);
    card(g, R);
    inside(g, R, () => {
      const s = g.createLinearGradient(0, Y(.4), 0, B.y2); s.addColorStop(0, '#dcb98a'); s.addColorStop(1, '#c79f6b');
      pen.area(g, [[B.x0, B.y2 + 2], ...P, [B.x1, B.y2 + 2]], s);
      if (!q.tilt && q.V > 0) pen.area(g, [[X(q.a), Y(0)], [X(q.a), Y(q.V)], [X(q.b), Y(q.V)], [X(q.b), Y(0)]], o.pale ? 'rgba(150,92,40,.14)' : 'rgba(150,92,40,.5)');
      if (o.ghost) { const G = o.ghost, x = X(G.a), W2 = max(2, X(G.b) - x); g.save(); g.setLineDash([5, 4]); g.strokeStyle = BUMP; g.lineWidth = small ? 1.6 : 2.4; if (G.V > .01) { g.fillStyle = 'rgba(150,92,40,.16)'; g.fillRect(x, Y(G.V), W2, Y(0) - Y(G.V)); g.strokeRect(x, Y(G.V), W2, Y(0) - Y(G.V)); } g.restore(); }
      pen.line(g, P, BUMP, small ? 2 : 3);
      for (const x of [B.x0 - B.wl, B.x1]) { const k = g.createLinearGradient(x, 0, x + B.wl, 0); k.addColorStop(0, '#9aa9ba'); k.addColorStop(.5, '#b9c5d2'); k.addColorStop(1, '#8a9aac'); pen.box(g, x, B.y1, B.wl, B.y2 - B.y1 + 6, 2, k); }
    });
    return B;
  };
  /* 정확한 상태 n 의 확률 밀도 (점들). n 이 20 보다 크면 상자의 사인 그대로 */
  const qk = q => (q.tilt ? 't' + q.tilt.toFixed(3) : q.V ? `${q.V},${q.a},${q.b}` : '0'), flat = {V: 0, a: 0, b: 1};
  /* 사인 표: 자리 151곳 × 상태 20개 */
  const SINE = Array.from({length: 151}, (_, i) => Float64Array.from({length: 20}, (_, j) => M.psi(j + 1, i / 150)));
  const rho = (q, n) => kept(`r${qk(q)}|${n}`, () => { if (n > 20) return path(x => [x, M.psi(n, x) ** 2], 0, 1, 700); const v = M.exact(q)[n - 1].v; return SINE.map((S, i) => { let y = 0; for (let j = 0; j < 20; j++) y += v[j] * S[j]; return [i / 150, y * y]; }); });
  const rise = (q, n) => (q.V || q.tilt ? M.rise(q, n) : 0);
  /* 에너지 선과 그 위의 확률 구름. 턱 위에 있는 부분을 진하게 */
  const cloud = (g, m, B, q, n, o = {}) => {
    const {small} = m, e = o.e ?? M.level(n) + rise(q, n), y = B.Y(e), k = (o.amp ?? .33) * B.u, D = o.D || rho(q, n), P = D.map(([x, r]) => [B.X(x), y - r * k]), c = o.c || COL[n], t = o.t || TINT[n], z = o.on || q;
    if (o.from) pen.line(g, [[B.x0, B.Y(M.level(n))], [B.x1, B.Y(M.level(n))]], '#9aa4ae', small ? 1.3 : 2, [5, 4]);
    pen.area(g, [[B.x0, y], ...P, [B.x1, y]], t + '.17)');
    if (!o.plain && z.b - z.a < 1) { const S = D.filter(p => p[0] >= z.a - 1e-9 && p[0] <= z.b + 1e-9).map(([x, r]) => [B.X(x), y - r * k]); if (S.length > 1) pen.area(g, [[S[0][0], y], ...S, [S[S.length - 1][0], y]], t + '.42)'); }
    pen.line(g, P, c, (small ? 1.9 : 3) * (o.wd || 1));
    pen.line(g, [[B.x0, y], [B.x1, y]], c, small ? 2 : 3.2);
    return {y, k};
  };
  /* 확률대로 나타났다 옅어지는 찾은 자리 */
  const draw1 = (q, n) => kept(`u${qk(q)}|${n}`, () => { const D = rho(q, n), A = [0]; for (let i = 1; i < D.length; i++) A.push(A[i - 1] + (D[i][1] + D[i - 1][1]) / 2); const T = A[A.length - 1]; return u => { let a = 0, b = A.length - 1; while (b - a > 1) { const c = (a + b) >> 1; if (A[c] <= u * T) a = c; else b = c; } return (a + (u * T - A[a]) / (A[b] - A[a] || 1)) / (D.length - 1); }; });
  const flick = (g, m, B, q, n, L) => {
    const f = draw1(q, n), D = rho(q, n), t = still ? 20 : m.t + 9, i1 = floor(t / .09), r = m.small ? 1.7 : 2.8;
    for (let i = i1 - 34; i <= i1; i++) { const x = f(LOT[((i * 7 + n * 311) % 1000 + 1000) % 1000]), a = clamp(1 - (t - i * .09) / 3.1, 0, 1) * clamp((t - i * .09) / .15, 0, 1), d = D[clamp(round(x * (D.length - 1)), 0, D.length - 1)][1]; g.save(); g.globalAlpha = still ? .8 : a; pen.dot(g, B.X(x), L.y - L.k * d * (.08 + .84 * LOT[((i * 13) % 1000 + 1000) % 1000]), r, x > q.a && x < q.b ? '#7a3c0c' : COL[n]); g.restore(); }
  };
  const V0 = .3, MID = (V, c = .5) => spot(c, V);

  /* ═════ 1. 바닥의 턱 ═════ */
  /* 1. 예상: 두 상자의 한가운데에 똑같은 턱 */
  const guess = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small} = m, Rs = cut(area(m), .5, m), v = still ? V0 : show ? key(clock(m), [[0, 0], [.8, 0], [2.6, V0], [6.4, V0], [7.4, 0]]) : key(m.t, [[0, 0], [.5, 0], [2, V0], [3.6, V0], [5, 0]]);
    [1, 2].forEach((n, i) => {
      const q = show ? MID(v) : flat, B = well(g, m, Rs[i], q, show ? {} : {ghost: MID(v)});
      cloud(g, m, B, q, n, {from: show, on: MID(v), plain: !show});
      head(g, m, Rs[i], NAME[n], n > 1 ? TWO : ONET);
      if (show) right(g, m, Rs[i], `${sg(rise(q, n), 2)} eV`, EX); else right(g, m, Rs[i], small ? '? eV' : '오르는 에너지 ?');
    });
  };
  /* 2. 찾기: 점이 쌓인다 */
  const find = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, Rs = cut(area(m), .5, m), q = MID(V0), T = 9, t = still ? 7 : m.t % T, N = clamp(round(600 * clamp(t / 5.6, 0, 1) ** 1.5), 1, 600), al = still ? 1 : clamp((T - t) / .5, 0, 1);
    [1, 2].forEach((n, i) => {
      const B = well(g, m, Rs[i], q), L = cloud(g, m, B, q, n, {D: rho(flat, n), e: M.level(n)}); let c = 0;
      for (const x of [q.a, q.b]) pen.line(g, [[B.X(x), B.Y(q.V) - 2], [B.X(x), L.y - 2.1 * L.k]], 'rgba(138,90,43,.55)', small ? 1.2 : 1.8, [4, 4]);
      g.save(); g.globalAlpha = al;
      for (let j = 0; j < N; j++) { const x = F[n][j], on = x > q.a && x < q.b; c += on; pen.dot(g, B.X(x), L.y - L.k * 2 * sin(n * PI * x) ** 2 * (.02 + .95 * LOT[j]), small ? 1.3 : 2.3, on ? '#7a3c0c' : TINT[n] + '.45)'); }
      g.restore();
      head(g, m, Rs[i], small ? NAME[n] : `${NAME[n]}를 ${N}번 찾으면`, n > 1 ? TWO : ONET); right(g, m, Rs[i], small ? `${c} / ${N}` : `턱 위 ${c}번`, BUMP);
    });
  };
  /* 3. 확률 × 높이: 같은 넓이로 펴기 */
  const level = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, [L, Q] = cut(area(m), small ? .44 : .46, m), q = MID(V0), B = well(g, m, L, q, {hi: 1.3}), P = M.prob(1, q.a, q.b), z = still ? 1 : key(m.t, [[0, 0], [1.8, 0], [4.2, 1], [7.8, 1], [8.8, 0]]);
    cloud(g, m, B, q, 1, {D: rho(flat, 1), e: M.level(1), amp: .36}); head(g, m, L, NAME[1], ONET); if (!small) right(g, m, L, '턱 위 38.7%', BUMP);
    card(g, Q); head(g, m, Q, small ? '100번의 에너지' : '100번 찾을 때 드는 에너지');
    const x0 = Q.x + (small ? 12 : 30), x1 = Q.x + Q.w - (small ? 12 : 30), b = Q.y + Q.h - (small ? 22 : 44), t = Q.y + (small ? 50 : 96), Y = e => b - (b - t) * e / V0, X = p => mix(x0, x1, p), wd = mix(P, 1, z), e = P * V0 / wd;
    pen.box(g, x0, t, x1 - x0, b - t, 3, 'rgba(138,90,43,.06)');
    g.save(); g.globalAlpha = .55; pen.line(g, [[X(0), b], [X(0), t], [X(P), t], [X(P), b]], BUMP, small ? 1.4 : 2, [5, 4]); g.restore();
    pen.area(g, [[X(0), b], [X(0), Y(e)], [X(wd), Y(e)], [X(wd), b]], z > .98 ? 'rgba(35,96,196,.4)' : 'rgba(150,92,40,.5)'); pen.line(g, [[X(0), Y(e)], [X(wd), Y(e)]], z > .98 ? A1 : BUMP, small ? 2.4 : 4);
    pen.line(g, [[x0, b], [x1, b]], '#8b97a2', 2);
    say(g, small ? '39번' : '턱 위 39번', (X(0) + X(P)) / 2, b + (small ? 11 : 20), small ? 13 : 15, {c: BUMP, w: 600}); say(g, small ? '61번' : '턱 밖 61번: 0 eV', (X(P) + X(1)) / 2, b + (small ? 11 : 20), small ? 13 : 15);
    say(g, '0.30 eV', X(P / 2), t - (small ? 9 : 16), small ? 13 : 16, {c: BUMP, w: 600});
    if (z > .9) pen.chip(g, small ? '0.116 eV' : '고르게 펴면 0.116 eV', X(.69), Y(.116) - (small ? 17 : 30), fs, {c: A1, W: w});
  };
  /* 4. 훑기: 턱을 옮기며 오른 만큼을 적는다 */
  const sweep = (g, w, h, m) => {
    room(g, w, h, m);
    const {small} = m, Rs = cut(area(m), .5, m), auto = !still && !m.mem.own && !m.hold, c = auto ? key(m.t, [[0, .1], [.6, .1], [5.6, .9], [8.2, .9], [9, .1]]) : m.s.c, to = auto ? (m.t % 9 > 5.6 ? .9 : c) : .9;
    [1, 2].forEach((n, i) => {
      const R = Rs[i], q = spot(c, .3), B = well(g, m, R, q, {lo: -.35, hi: 2.3}), b = B.Y(.62), k = .68 * B.u, f = x => M.prob(n, ...M.ends(x, W)) / W;
      const G = rho(flat, n).map(([x, r]) => [B.X(x), b - r * k]); pen.area(g, [[B.x0, b], ...G, [B.x1, b]], TINT[n] + '.13)');
      pen.line(g, [[B.x0, b], [B.x1, b]], '#8b97a2', small ? 1.3 : 2);
      const full = path(x => [B.X(x), b - f(x) * k], .1, .9, 120); if (auto) { g.save(); g.globalAlpha = .28; pen.line(g, full, COL[n], small ? 1.5 : 2.2, [5, 4]); g.restore(); }
      if (to > .102) pen.line(g, path(x => [B.X(x), b - f(x) * k], .1, to, 120), COL[n], small ? 2.6 : 4.4);
      pen.line(g, [[B.X(c), B.Y(.3)], [B.X(c), b - f(c) * k]], BUMP, small ? 1.3 : 2, [4, 4]); pen.dot(g, B.X(c), b - f(c) * k, small ? 4.5 : 8, '#fff'); pen.dot(g, B.X(c), b - f(c) * k, small ? 3.2 : 5.8, COL[n]);
      head(g, m, R, small ? NAME[n].slice(0, 2) : `${NAME[n]}가 오른 만큼`, n > 1 ? TWO : ONET); right(g, m, R, `+${num(m.s.V * f(c) * W, 3)} eV`, n > 1 ? TWO : ONET);
    });
  };
  /* 어림과 정확한 값을 견주는 그래프 */
  const axes = (g, m, R, o) => {
    const {small} = m, x0 = R.x + (small ? 34 : 62), x1 = R.x + R.w - (small ? 12 : 26), b = R.y + R.h - (small ? 22 : 46), t = R.y + (small ? 28 : 54), X = v => x0 + (x1 - x0) * (v - o.x0) / (o.x1 - o.x0), Y = v => b - (b - t) * (v - o.y0) / (o.y1 - o.y0);
    card(g, R);
    for (const v of o.ys) { pen.line(g, [[x0, Y(v)], [x1, Y(v)]], v ? '#e6eaee' : '#a9b3bd', v ? 1.2 : 1.8); say(g, trim(v, 2).replace('-', '−'), x0 - (small ? 5 : 9), Y(v), small ? 13 : 14, {al: 'right'}); }
    for (const v of o.xs) { pen.line(g, [[X(v), b], [X(v), b + (small ? 3 : 6)]], '#98a3af', 1.4); say(g, trim(v, 2).replace('-', '−') + (v === o.xs[o.xs.length - 1] ? ' eV' : ''), X(v) - (v === o.xs[o.xs.length - 1] ? (small ? 6 : 8) : 0), b + (small ? 12 : 20), small ? 13 : 14); }
    return {X, Y, x0, x1, b, t};
  };
  const match = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs, s} = m, [L, Q] = cut(area(m), small ? .4 : .42, m), auto = !still && !m.mem.own && !m.hold, v = auto ? key(m.t, [[0, 0], [.5, 0], [4.6, .6], [7.8, .6], [8.8, 0]]) : s.V, q = spot(s.c, v), B = well(g, m, L, q, {hi: 1.45});
    cloud(g, m, B, q, 1, {from: 1}); head(g, m, L, NAME[1], ONET);
    const G = axes(g, m, Q, {x0: 0, x1: .6, y0: 0, y1: .26, xs: [0, .2, .4, .6], ys: [0, .1, .2]}), Ec = kept('m' + s.c.toFixed(3), () => path(x => { const [a, b] = M.ends(s.c, W); return [x, x ? M.rise({V: x, a, b}, 1) : 0]; }, 0, .6, 48)), fv = M.first(q, 1), ev = rise(q, 1);
    head(g, m, Q, small ? '오른 에너지(eV)' : '턱의 높이에 따라 오른 에너지(eV)');
    pen.line(g, [[G.X(0), G.Y(0)], [G.X(.6), G.Y(.6 * M.prob(1, q.a, q.b))]], A1, small ? 1.8 : 3, [7, 5]);
    pen.line(g, [...Ec.filter(p => p[0] < v), [v, ev]].map(([x, y]) => [G.X(x), G.Y(y)]), EX, small ? 2.6 : 4.4);
    pen.dot(g, G.X(v), G.Y(fv), small ? 3.4 : 6, A1); pen.dot(g, G.X(v), G.Y(ev), small ? 4 : 7, EX);
    pen.chip(g, small ? '확률 × 높이' : `확률 × 높이 ${num(fv, 3)} eV`, mix(G.x0, G.x1, small ? .3 : .27), mix(G.b, G.t, .86), fs, {c: A1, W: w}); pen.chip(g, small ? '정확한 값' : `정확한 값 ${num(ev, 3)} eV`, mix(G.x0, G.x1, small ? .72 : .74), mix(G.b, G.t, .2), fs, {c: EX, W: w});
  };
  /* 6 · 문제 1. 바꿔 보기 */
  const play = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, s, ui} = m, Rs = ui.only ? [null, area(m)] : cut(area(m), .5, m), v = ui.up && !still ? key(clock(m), [[0, 0], [.6, 0], [2.4, s.V], [6, s.V], [7, 0]]) : s.V, q = spot(s.c, v);
    [1, 2].forEach((n, i) => {
      const R = Rs[i]; if (!R) return;
      const B = well(g, m, R, q), L = cloud(g, m, B, q, n, {from: 1}); flick(g, m, B, q, n, L);
      head(g, m, R, NAME[n], n > 1 ? TWO : ONET); right(g, m, R, small ? `${sg(rise(q, n))} eV` : `정확히 셈하면 ${sg(rise(q, n))} eV`, EX);
    });
    for (const k of play.knobs(m)) pen.knob(g, k.x, k.y, BUMP, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 14);
  };
  const frame = m => room2(m, m.ui.only ? area(m) : cut(area(m), .5, m)[0]);
  play.knobs = m => { if (!m.ui.grip) return []; const B = frame(m); return [{id: 'c', x: B.X(m.s.c), y: B.Y(m.s.V) - 2, r: 32}]; };
  /* 문제 2. 아주 좁은 턱 */
  const thin = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, T = {V: .5, a: .495, b: .505};
    if (!show) { const R = area(m), v = still ? .5 : key(m.t, [[0, 0], [.5, 0], [2, .5], [4.4, .5], [5.4, 0]]), B = well(g, m, R, flat, {hi: 1.5, ghost: {...T, V: v}}); cloud(g, m, B, flat, 1, {plain: 1}); head(g, m, R, small ? '폭 0.01 nm, 높이 0.5 eV' : '폭 0.01 nm, 높이 0.5 eV인 턱을 한가운데에'); return; }
    const [L, Q] = cut(area(m), .46, m), B = well(g, m, L, T, {hi: 1.5}), z = still ? 1 : key(clock(m), [[0, 0], [.8, 0], [3, 1], [6.8, 1], [7.8, 0]]);
    cloud(g, m, B, T, 1, {plain: 1, D: rho(flat, 1)}); head(g, m, L, NAME[1], ONET);
    card(g, Q); head(g, m, Q, small ? '한가운데를 크게' : '한가운데의 좁은 띠를 크게');
    const b = Q.y + Q.h - (small ? 14 : 26), t = Q.y + (small ? 46 : 84), Y = r => b - (b - t) * r / 2, cx = Q.x + Q.w * .5, hw = Q.w * (small ? .13 : .12), x0 = Q.x + (small ? 10 : 24), x1 = Q.x + Q.w - (small ? 10 : 24);
    pen.area(g, [[x0, b], [x0, Y(1.99)], [cx, Y(2)], [x1, Y(1.99)], [x1, b]], TINT[1] + '.13)'); pen.line(g, [[x0, Y(1.99)], [cx, Y(2)], [x1, Y(1.99)]], ONE, small ? 2 : 3.4);
    pen.box(g, cx - hw, Y(2 * z), 2 * hw, b - Y(2 * z), 2, TINT[1] + '.55)'); pen.line(g, [[x0, Y(1)], [x1, Y(1)]], GREY, small ? 1.4 : 2.2, [6, 5]); pen.line(g, [[x0, b], [x1, b]], '#8b97a2', 2);
    say(g, small ? '고르면 1' : '고르게 퍼졌다면 1', x0 + 2, Y(1) + (small ? 11 : 18), small ? 13 : 15, {al: 'left'}); if (z > .9) pen.chip(g, small ? '2 × 0.01' : '확률 2 × 0.01 = 0.02', cx, Y(1.5), fs, {c: ONET, W: w});
  };
  /* 문제 3. 아주 높은 칸 */
  const many = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), c = still ? .5 : key(show ? clock(m) : m.t, [[0, .2], [.8, .2], [2, .5], [3.6, .5], [4.8, .8], [6.6, .8], [8, .2]]), q = spot(c, V0), B = well(g, m, R, show ? q : flat, {hi: 1.5, ...(show ? {} : {ghost: q})});
    if (show) pen.line(g, [[B.x0, B.Y(.5)], [B.x1, B.Y(.5)]], '#9aa4ae', small ? 1.3 : 2, [5, 4]);
    cloud(g, m, B, q, 50, {e: show ? .56 : .5, plain: !show, c: '#5b6fb5', t: 'rgba(91,111,181,'}); head(g, m, R, small ? '50번째 상태' : '50번째 상태의 확률'); if (show) right(g, m, R, '+0.060 eV', EX); else right(g, m, R, small ? '? eV' : '오르는 에너지 ?');
  };

  const Pn = (s, n) => M.prob(n, ...M.ends(s.c, W)), d1 = (s, n) => Pn(s, n) * s.V, pc = v => num(v * 100, 1) + '%';
  const one = {
    k: '바닥의 턱', nick: '바닥에 놓은 턱', s: {c: .5, V: .3}, b: {c: .5, V: .3}, act: 'c', cols: '1fr 1.05fr 1.1fr',
    n: {
      c: {i: 1, at: [0, 0], n: '턱의 자리', u: 'nm', d: 2, min: .1, max: .9, step: .05, x0: .1, c: C.blue, tag: () => ''},
      V: {i: 1, at: [0, 1], n: '턱의 높이', u: 'eV', d: 2, min: 0, max: .6, step: .05, x0: 0, c: BUMP, tag: () => ''},
      P: {at: [1, 0], n: '바닥: 턱 위 확률', u: '%', d: 1, c: ONE, t: ONET, f: s => Pn(s, 1) * 100, tag: () => '', lo: () => 0, hi: () => 42, e: () => '턱 위의 확률 넓이'},
      Q: {at: [1, 1], n: '둘째: 턱 위 확률', u: '%', d: 1, c: TWO, f: s => Pn(s, 2) * 100, tag: () => '', lo: () => 0, hi: () => 42, e: () => '턱 위의 확률 넓이'},
      D: {at: [2, 0], n: '바닥 상태의 오름', u: 'eV', d: 3, c: ONE, t: ONET, f: s => d1(s, 1), tag: () => '', lo: () => 0, hi: () => .24, e: s => `${tint(ONET, pc(Pn(s, 1)))} × ${tint(BUMP, num(s.V, 2) + ' eV')}`},
      G: {at: [2, 1], n: '둘째 상태의 오름', u: 'eV', d: 3, c: TWO, f: s => d1(s, 2), tag: () => '', lo: () => 0, hi: () => .24, e: s => `${tint(TWO, pc(Pn(s, 2)))} × ${tint(BUMP, num(s.V, 2) + ' eV')}`},
    },
    l: [['c', 'P', '가운데일수록 커요'], ['c', 'Q'], ['P', 'D', '확률 × 높이'], ['Q', 'G'], ['V', 'D'], ['V', 'G']],
    steps: [
      {
        k: '예상', h: '가운데에 똑같은 턱을 놓으면<br>어느 쪽이 더 많이 오를까요?', p: '폭 1 nm 상자에 갇힌 전자예요. 선은 에너지, 그 위의 구름은 전자를 찾을 확률이에요. 바닥의 폭 0.2 nm를 0.3 eV만큼 높이려고 해요.',
        s: {c: .5, V: .3}, show: [], lit: [], fix: 1, ui: {guess: 1}, ask: ['바닥 상태', '둘째 상태', '똑같이 오른다'],
        a: {h: '바닥 상태가<br>훨씬 많이 올라요', show: [], ui: {guess: 2}, p: ['맞아요. 바닥 상태는 0.11 eV, 둘째 상태는 0.01 eV 올라요. 회색 점선이 턱을 놓기 전의 에너지예요.', '둘째 상태는 에너지가 높지만 겨우 0.01 eV 올라요. 구름이 한가운데를 비워 두고 있어요.', '턱은 똑같지만 구름이 놓인 자리가 달라요. 바닥 상태는 0.11 eV, 둘째 상태는 0.01 eV 올라요.']},
        then: m => { m.mem.t0 = m.t; }, go: '왜 그럴까요?',
      },
      {
        k: '찾기', h: '바닥 상태의 전자는<br>턱 위에서 자주 나와요', p: '같은 상태를 다시 준비해 찾을 때마다 점을 하나씩 찍었어요. 바닥 상태는 <b>38.7%</b>가 턱 위에서 나와요. 둘째 상태는 한가운데가 마디라서 4.9%뿐이에요.',
        s: {c: .5, V: .3}, show: ['c', 'P', 'Q'], lit: ['P', 'Q'], fix: 1, ui: {find: 1},
      },
      {
        k: '값 매기기', h: '턱 위에 있을 때만<br>0.3 eV가 들어요', p: '100번 가운데 39번쯤은 0.3 eV, 나머지는 0이에요. 네모를 같은 넓이로 고르게 펴면 한 번에 0.116 eV예요. 구름의 모양은 그대로라고 본 이 셈을 <b>1차 어림</b>이라고 해요.',
        s: {c: .5, V: .3}, show: ['c', 'P', 'V', 'D'], lit: ['P', 'V', 'D'], fix: 1, ui: {level: 1},
      },
      {
        k: '훑기', h: '턱을 옮기며 오른 만큼을 이으면<br>확률의 모양이 나와요', p: '둘째 상태는 마디에서 조금, 봉우리에서 많이 올라요. 옅은 구름이 원래의 확률이에요. 턱에 폭이 있어서 봉우리는 조금 깎여 나와요. 세로는 크게 늘여 그렸어요.',
        s: {c: .25, V: .3}, show: ['c', 'P', 'Q', 'V', 'D', 'G'], lit: ['c', 'D', 'G'], fix: ['V'], ui: {sweep: 1},
      },
      {
        k: '견주기', h: '낮은 턱이면 거의 맞고<br>높아질수록 조금씩 어긋나요', p: '초록은 슈뢰딩거 방정식을 컴퓨터로 정확히 푼 값이에요. 0.1 eV에서는 0.0005 eV만 다르지만 0.6 eV에서는 0.017 eV 낮아요. 그 까닭은 다음 내용에서 봐요.',
        s: {c: .5, V: .6}, act: 'V', show: ['c', 'P', 'V', 'D'], lit: ['V', 'D'], fix: ['c'], ui: {match: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.V < .01 ? '턱이 없으면<br>그대로예요' : abs(d1(s, 1) - d1(s, 2)) < .004 ? '여기서는 두 상태가<br>비슷하게 올라요' : `여기서는 ${d1(s, 1) > d1(s, 2) ? '바닥' : '둘째'} 상태가<br>더 많이 올라요`), p: '턱을 끌어 옮기거나 막대로 높이를 바꿔 보세요. 노선은 1차 어림, 그림 위의 초록 숫자는 정확한 값이에요. <b>E⁽¹⁾ = ⟨n|H′|n⟩</b>, 곧 원래 상태에서 잰 H′의 평균이에요.',
        s: {c: .3, V: .3}, b: {c: .5, V: .3}, ui: {play: 1, grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '둘째 상태가 가장 많이 오르는<br>자리에 턱을 놓아 보세요', p: '턱의 높이는 0.3 eV로 그대로예요. 턱을 옮기고 확인을 누르세요.',
            s: {c: .5, V: .3}, b: {c: .5, V: .3}, show: ['c'], lit: ['c'], fix: ['V'], ui: {play: 1, grip: 1, only: 1}, after: {up: 1, grip: 0}, then: m => { m.mem.t0 = m.t; }, btn: '확인',
            ok: ({s}) => abs(s.c - .25) < .01 || abs(s.c - .75) < .01, yes: '맞았어요.<br>벽에서 0.25 nm인 봉우리예요', yp: '둘째 상태의 확률은 0.25 nm와 0.75 nm에서 가장 커요. 턱 위의 확률이 35.1%이니 1차로 0.105 eV 올라요.',
            no: ({s}) => (abs(s.c - .5) < .06 ? '거기는 마디예요. 턱 위에 전자가 거의 없어요.' : '조금 더 오르는 자리가 있어요. 구름의 봉우리를 보세요.'),
          },
          {
            h: '폭이 0.01 nm뿐인 턱이면<br>바닥 상태는 얼마나 오를까요?', p: '높이 0.5 eV, 폭 0.01 nm인 아주 좁은 턱을 폭 1 nm 상자의 한가운데에 놓아요. 확률 밀도는 |ψ|² = 2 sin²(πx)이고 x의 단위는 nm예요.',
            s: {c: .5, V: .3}, b: {c: .5, V: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {thin: 1}, after: {thin: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['0.005 eV', '0.010 eV', '0.50 eV'], ok: 1,
            yes: '맞았어요.<br>0.010 eV예요', yp: '한가운데의 밀도는 고르게 퍼졌을 때의 2배예요. 확률은 2 × 0.01 = 0.02이니 0.02 × 0.5 eV = 0.010 eV예요.',
            why: ['전자가 상자에 고르게 퍼져 있다고 센 값이에요. 한가운데도 그럴까요?', '', '턱의 높이 그대로예요. 전자가 늘 턱 위에만 있을까요?'],
          },
          {
            h: '50번째 상태라면 폭 0.2 nm 턱은<br>에너지를 얼마나 올릴까요?', p: '높이는 0.3 eV예요. 확률이 아주 촘촘하게 출렁이는 상태예요. 이 그림에서 에너지 선의 높이는 눈금과 상관없이 그렸어요.',
            s: {c: .5, V: .3}, b: {c: .5, V: .3}, show: [], lit: [], keep: 1, fix: 1, ui: {many: 1}, after: {many: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['거의 0 eV', '약 0.06 eV', '자리마다 크게 다르다'], ok: 1,
            yes: '맞았어요.<br>약 0.06 eV예요', yp: '촘촘한 물결은 고르게 퍼진 것과 같아서 턱 위의 확률이 폭의 비 0.2예요. 0.2 × 0.3 eV = 0.06 eV이고, 빠르게 오가는 공을 평균한 값과 같아요.',
            why: ['한가운데가 마디여도 바로 옆에 봉우리들이 촘촘해요. 턱의 폭 안에 몇 개나 들어갈까요?', '', '물결 하나의 폭은 0.02 nm예요. 턱을 조금 옮기면 턱 위의 물결 수가 크게 달라질까요?'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0}); },
    touch(m) { m.mem.own = 1; },
    knobs(m) { return play.knobs(m); },
    pull(m, id, x) { const B = frame(m); m.mem.own = 1; m.set({c: clamp(round((x - B.x0) / (B.x1 - B.x0) * 20) / 20, .1, .9)}, 'c'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.guess) return guess(g, w, h, m, ui.guess > 1);
      if (ui.find) return find(g, w, h, m);
      if (ui.level) return level(g, w, h, m);
      if (ui.sweep) return sweep(g, w, h, m);
      if (ui.match) return match(g, w, h, m);
      if (ui.thin) return thin(g, w, h, m, ui.thin > 1);
      if (ui.many) return many(g, w, h, m, ui.many > 1);
      play(g, w, h, m);
    },
  };
  /* ═════ 2. 밀어내는 준위: 왼쪽 벽에 붙은 턱 ═════ */
  const LB = (V, w = .5) => spot(w / 2, V, w), dash = (g, B, e, c, wd, d = [7, 5]) => pen.line(g, [[B.x0, B.Y(e)], [B.x1, B.Y(e)]], c, wd, d);
  /* 1. 예상 */
  const half = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small} = m, R = area(m), v = still ? 1 : show ? key(clock(m), [[0, 0], [.6, 0], [3, 1], [7.4, 1], [8.6, 0]]) : key(m.t, [[0, 0], [.5, 0], [2.4, 1], [4.4, 1], [5.8, 0]]), q = show ? LB(v) : flat, B = well(g, m, R, q, {pale: 1, hi: 1.95, ...(show ? {} : {ghost: LB(v)})});
    cloud(g, m, B, q, 1, {from: show, plain: 1, amp: .4});
    if (show) { dash(g, B, M.level(1) + v / 2, A1, small ? 2 : 3.2); head(g, m, R, small ? `점선 ${sg(v / 2, 2)}` : `파란 점선은 확률로 셈한 값 ${sg(v / 2, 2)} eV`, A1); right(g, m, R, `실제로는 ${sg(rise(q, 1), 2)} eV`, EX); } else { head(g, m, R, small ? '왼쪽 절반만 1 eV' : '왼쪽 절반만 1 eV 높이기', BUMP); right(g, m, R, small ? '0.50 × 1 eV?' : '확률로 셈하면 0.50 × 1 eV, 실제로는 ?'); }
  };
  /* 2. 피하기: 점마다 차례를 지키며 옆으로 옮겨 간다 */
  const dodge = (g, w, h, m) => {
    room(g, w, h, m, '#faf3ec', '#fdfcfb');
    const {small} = m, R = area(m), auto = !still && !m.mem.own && !m.hold, v = still ? 1 : auto ? key(m.t, [[0, 0], [.7, 0], [3.4, 1], [7.4, 1], [8.8, 0]]) : m.s.V, q = LB(v), B = well(g, m, R, q, {pale: 1, hi: 1.95}), D = rho(q, 1), f = draw1(q, 1), L = cloud(g, m, B, q, 1, {plain: 1, amp: .42});
    const O = rho(flat, 1).map(([x, r]) => [B.X(x), L.y - r * L.k]); pen.line(g, O, GREY, small ? 1.5 : 2.4, [6, 5]);
    let c = 0; const N = small ? 260 : 420;
    for (let i = 0; i < N; i++) { const x = f((i + .5) / N), r = D[clamp(round(x * 150), 0, 150)][1], on = x < .5; c += on; pen.dot(g, B.X(x), L.y - L.k * r * (.03 + .92 * LOT[(i * 37) % 1000]), small ? 1.7 : 3, on ? '#7a3c0c' : 'rgba(217,100,12,.7)'); }
    const p = kept('in' + qk(q), () => M.inside(M.exact(q)[0].v, 0, .5) * 100);
    head(g, m, R, small ? `턱 위 ${num(p, 0)}%` : `턱 위에서 찾을 확률 ${num(p, 0)}%`, BUMP); right(g, m, R, small ? '점선: 원래 모양' : '회색 점선은 턱이 없을 때의 모양', GREY);
  };
  /* 3. 섞기: 바닥 상태에 둘째 상태를 조금 거꾸로 */
  const blend = (g, w, h, m) => {
    room(g, w, h, m, '#faf3ec', '#fdfcfb');
    const {small, fs} = m, [L, Q] = cut(area(m), small ? .42 : .38, m), [U, D] = cut(L, .5, m, 1), q = LB(.5), v = M.exact(q)[0].v, r = v[1] / v[0], z = still ? 1 : key(m.t, [[0, 0], [1, 0], [4, 1], [8, 1], [9, 0]]), a = r * z, nn = 1 / sqrt(1 + a * a);
    const plot = (S, f, c, fill, k, top) => { const b = S.y + S.h * top, X = x => mix(S.x + (small ? 10 : 22), S.x + S.w - (small ? 10 : 22), x), P = path(x => [X(x), b - k * f(x)], 0, 1, 120); if (fill) pen.area(g, [[X(0), b], ...P, [X(1), b]], fill); pen.line(g, [[X(0), b], [X(1), b]], '#8b97a2', 1.6); pen.line(g, P, c, small ? 2.4 : 4); return {X, b, P}; };
    card(g, U); card(g, D); card(g, Q);
    const k0 = (U.h - (small ? 34 : 62)) / 1.5;
    plot(U, x => M.psi(1, x), ONE, TINT[1] + '.13)', k0, small ? .9 : .86); head(g, m, U, NAME[1], ONET);
    plot(D, x => a * M.psi(2, x), TWO, TINT[2] + '.18)', k0, small ? .64 : .6); head(g, m, D, small ? `둘째 × ${sg(a, 2) || '0'}` : `둘째 상태 × (${sg(a, 2)})`, TWO);
    const b = Q.y + Q.h * (small ? .84 : .82), X0 = Q.x + (small ? 10 : 22), X5 = Q.x + Q.w / 2, k = (b - Q.y - (small ? 36 : 70)) / 1.75; pen.box(g, X0, b, X5 - X0, small ? 9 : 18, 2, 'rgba(150,92,40,.55)'); say(g, '턱', (X0 + X5) / 2, b + (small ? 20 : 34), small ? 13 : 15, {c: BUMP, w: 600});
    const S = plot(Q, x => nn * (M.psi(1, x) + a * M.psi(2, x)), ONE, TINT[1] + '.13)', k, small ? .84 : .82);
    pen.line(g, path(x => [S.X(x), b - k * M.psi(1, x)], 0, 1, 120), GREY, small ? 1.3 : 2, [3, 5]); pen.line(g, path(x => [S.X(x), b - k * M.wave(v, x)], 0, 1, 120), EX, small ? 2 : 3.2, [8, 6]);
    head(g, m, Q, small ? '둘을 더하면' : '둘을 더하면', ONET); right(g, m, Q, small ? '초록: 정확' : '초록 점선은 정확히 푼 모양', EX);
  };
  /* 4. 이어짐: 세기 ÷ 에너지 차 */
  const links = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, [L, Q] = cut(area(m), .42, m), q = LB(.5), B = room2(m, L, {lo: -.5, hi: 6.5}), T = 9, t = still ? 8 : m.t % T, now = t < 6.9 ? min(2, floor(t / 2.3)) : -1, nm = ['', '', '둘째', '셋째', '넷째'], px = small ? 13 : 16;
    card(g, L); head(g, m, L, small ? '에너지' : '상자의 에너지 칸');
    for (let n = 1; n <= 4; n++) { const y = B.Y(M.level(n)), on = n === 1 || now < 0 || n === now + 2, xa = L.x + L.w * (small ? .36 : .28); pen.line(g, [[xa, y], [L.x + L.w - (small ? 8 : 20), y]], n === 1 ? ONE : n === 2 ? TWO : '#5b6fb5', (on ? 1 : .55) * (small ? 2.6 : 4.6)); say(g, n > 1 ? nm[n] : '바닥', xa - (small ? 5 : 10), y, px, {al: 'right', c: on ? C.ink : C.mute, w: 600}); }
    [2, 3, 4].forEach((k, i) => {
      const el = abs(M.elem(q, k, 1)), de = M.level(k) - M.level(1), c = el / de, x = L.x + L.w * mix(small ? .48 : .42, .86, i / 2), y1 = B.Y(M.level(1)) - 3, y2 = B.Y(M.level(k)) + 3, up = clamp((t - i * 2.3) / 1, 0, 1), gr = clamp((t - i * 2.3 - .9) / .9, 0, 1), rh = (Q.h - (small ? 30 : 60)) / 3, y = Q.y + (small ? 26 : 52) + rh * i, x0 = Q.x + (small ? 9 : 22), full = Q.w - (small ? 18 : 44), cc = k === 2 ? TWO : '#5b6fb5';
      if (el > .001) { if (up > 0) pen.arrow(g, x, y1, x, mix(y1, y2, up), cc, max(1.6, el * (small ? 18 : 34))); } else if (up > 0) pen.line(g, [[x, y1], [x, mix(y1, y2, up)]], '#a9b3bd', small ? 1.4 : 2, [3, 6]);
      if (!i) { card(g, Q); head(g, m, Q, small ? '세기 ÷ 차' : '이어 주는 세기 ÷ 에너지 차 = 섞이는 정도'); }
      g.save(); g.globalAlpha = .35 + .65 * up;
      say(g, small ? `${nm[k]} ${el > .001 ? num(el, 2) : 0}÷${num(de, 2)}` : `${nm[k]}: ${el > .001 ? num(el, 3) : 0} ÷ ${num(de, 2)} eV`, x0, y + rh * .28, px, {al: 'left', c: cc, w: 600}); g.restore();
      pen.box(g, x0, y + rh * .5, full, rh * .26, 3, 'rgba(90,100,120,.08)'); if (gr > 0 && c > .001) pen.box(g, x0, y + rh * .5, full * c / .25 * gr, rh * .26, 3, cc); if (gr > .95) say(g, c > .001 ? num(c, 3) : '0', x0 + full, y + rh * .28, px, {al: 'right', c: cc, w: 700});
    });
  };
  /* 5. 밀어내기 */
  /* 왼쪽 절반을 V 만큼 높였을 때의 에너지: 0~2 eV 를 81칸으로 한 번만 풀어 담아 두고 사이는 곡선(2차식)으로 잇는다 */
  const TAB = n => kept('tab' + n, () => Array.from({length: 81}, (_, i) => M.level(n) + (i ? M.rise({V: i / 40, a: 0, b: .5}, n) : 0)));
  const E2 = (V, n) => { const T = TAB(n), i = clamp(round(V * 40), 1, 79), u = V * 40 - i; return T[i] + u * (T[i + 1] - T[i - 1]) / 2 + u * u * (T[i + 1] + T[i - 1] - 2 * T[i]) / 2; };
  const push = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, [L, Q] = cut(area(m), .36, m), auto = !still && !m.mem.own && !m.hold, v = auto ? key(m.t, [[0, 0], [.6, 0], [4.6, 2], [8, 2], [9, 0]]) : clamp(m.s.V, 0, 2), q = LB(v), B = well(g, m, L, q, {pale: 1, hi: 3.55, lo: -.35});
    for (const n of [1, 2]) { dash(g, B, M.level(n) + v / 2, A1, small ? 1.5 : 2.2, [5, 4]); cloud(g, m, B, q, n, {plain: 1, amp: .26}); } head(g, m, L, small ? '두 상태' : '바닥 상태와 둘째 상태');
    const G = axes(g, m, Q, {x0: 0, x1: 2, y0: 0, y1: 3.1, xs: [0, .5, 1, 1.5, 2], ys: [0, 1, 2, 3]}); head(g, m, Q, small ? '에너지(eV)' : '턱의 높이에 따른 에너지(eV)'); right(g, m, Q, small ? '점선: 1차' : '점선은 1차 어림', A1);
    for (const n of [1, 2]) {
      pen.line(g, [[G.X(0), G.Y(M.level(n))], [G.X(2), G.Y(M.level(n) + 1)]], A1, small ? 1.5 : 2.4, [7, 5]);
      const P = kept('push' + n, () => path(x => [x, E2(x, n)], 0, 2, 80)).filter(p => p[0] <= v + 1e-6).map(([x, e]) => [G.X(x), G.Y(e)]), y = G.Y(E2(v, n)), y1 = G.Y(M.level(n) + v / 2); P.push([G.X(v), y]); pen.line(g, P, COL[n], small ? 2.6 : 4.4);
      if (abs(y - y1) > (small ? 7 : 12)) pen.arrow(g, G.X(v), y1, G.X(v), y, COL[n], small ? 2 : 3.6); pen.dot(g, G.X(v), y, small ? 3.8 : 6.5, COL[n]);
    }
    const gap = E2(v, 2) - E2(v, 1); pen.chip(g, small ? `간격 ${num(gap, 2)}` : `두 선의 간격 ${num(gap, 2)} eV`, mix(G.x0, G.x1, .34), G.Y(1.24 + (small ? .02 : .06)), small ? 13 : fs, {W: w});
  };
  /* 6. 어긋남: 1차, 2차까지, 정확한 값 */
  const orders = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), auto = !still && !m.mem.own && !m.hold, v = auto ? key(m.t, [[0, 0], [.5, 0], [5, 2], [8.2, 2], [9.2, 0]]) : clamp(m.s.V, 0, 2), G = axes(g, m, R, {x0: 0, x1: 2, y0: 0, y1: 1.06, xs: [0, .5, 1, 1.5, 2], ys: [0, .25, .5, .75, 1]}), S2 = M.second({V: 1, a: 0, b: .5}, 1), f = x => x / 2 + S2 * x * x, e = E2(v, 1) - M.level(1);
    head(g, m, R, small ? '바닥 상태가 오른 에너지(eV)' : '왼쪽 절반을 높인 만큼에 따라 바닥 상태가 오른 에너지(eV)');
    g.save(); g.globalAlpha = .28; pen.line(g, [[G.X(0), G.Y(0)], [G.X(2), G.Y(1)]], A1, small ? 1.5 : 2.2, [8, 6]); g.restore();
    if (v > .02) { const Z = path(x => [G.X(x), G.Y(f(x))], 0, v, 60), K = kept('push1', () => path(x => [x, E2(x, 1)], 0, 2, 80)).filter(p => p[0] <= v).map(([x, y]) => [G.X(x), G.Y(y - M.level(1))]); K.push([G.X(v), G.Y(e)]); pen.area(g, [...K, ...Z.slice().reverse()], 'rgba(194,58,43,.12)'); pen.line(g, [[G.X(0), G.Y(0)], [G.X(v), G.Y(v / 2)]], A1, small ? 2 : 3.2, [8, 6]); pen.line(g, Z, A2, small ? 2 : 3.2, [3, 5]); pen.line(g, K, EX, small ? 2.8 : 4.8); }
    for (const [y, c] of [[v / 2, A1], [f(v), A2], [e, EX]]) pen.dot(g, G.X(v), G.Y(y), small ? 3.6 : 6.5, c);
    pen.chip(g, `1차 ${num(v / 2, 2)}`, G.X(.72), G.Y(.74), fs, {c: A1, W: w}); pen.chip(g, `정확한 값 ${num(e, 2)}`, G.X(small ? 1.66 : 1.72), G.Y(.63), fs, {c: EX, W: w}); pen.chip(g, `2차까지 ${num(f(v), 2)}`, G.X(1.5), G.Y(.17), fs, {c: A2, W: w});
  };
  /* 7 · 문제 1. 바꿔 보기 */
  const tune = (g, w, h, m) => {
    room(g, w, h, m);
    const {small, s, ui} = m, R = area(m), v = ui.up && !still ? key(clock(m), [[0, 0], [.6, 0], [2.6, s.V], [6.4, s.V], [7.4, 0]]) : s.V, q = LB(v, s.w), B = well(g, m, R, q, TB(s)), a = M.first(q, 1), b = a + M.second(q, 1), L = cloud(g, m, B, q, 1, {from: 1, plain: 1, amp: .39}); flick(g, m, B, q, 1, L);
    dash(g, B, M.level(1) + a, A1, small ? 1.8 : 3, [9, 6]); dash(g, B, M.level(1) + b, A2, small ? 1.8 : 3, [3, 5]);
    if (small) { head(g, m, R, '파랑 1차, 빨강 2차까지'); right(g, m, R, `실제 ${sg(rise(q, 1), 2)} eV`, EX); } else { head(g, m, R, `1차 ${sg(a, 2)} eV`, A1); say(g, `2차까지 ${sg(b, 2)} eV`, R.x + R.w / 2, R.y + 23, 16, {c: A2, w: 600}); right(g, m, R, `정확히 셈하면 ${sg(rise(q, 1), 2)} eV`, EX); }
    for (const k of tune.knobs(m)) pen.knob(g, k.x, k.y, BUMP, 'x', m.hot === k.id || m.hold === k.id, small ? 10 : 14);
  };
  const TB = s => ({pale: 1, lo: -.35 + min(0, s.V), hi: 2.2 + max(0, s.V - 1) * 1.05});
  tune.knobs = m => { if (!m.ui.grip) return []; const B = room2(m, area(m), TB(m.s)); return [{id: 'w', x: B.X(m.s.w), y: B.Y(m.s.V / 2), r: 32}]; };
  /* 문제 2. 기울인 바닥 */
  const slope = (g, w, h, m, show) => {
    room(g, w, h, m, '#edf2fa', '#fcfcfe');
    const {small} = m, R = area(m), t = still ? 2 : show ? key(clock(m), [[0, 0], [.6, 0], [3.2, 2], [7.4, 2], [8.6, 0]]) : key(m.t, [[0, 0], [.5, 0], [2.6, 2], [4.4, 2], [6, 0]]), T = -round(t * 100) / 100, q = show && T ? {tilt: T} : flat, B = well(g, m, R, q, {lo: -1.35, hi: 1.55}), L = cloud(g, m, B, q, 1, {from: show, plain: 1, amp: .5});
    if (show) { flick(g, m, B, q, 1, L); right(g, m, R, `실제로는 ${sg(rise(q, 1), 2)} eV`, EX); } else { pen.line(g, [[B.X(0), B.Y(t / 2)], [B.X(1), B.Y(-t / 2)]], BUMP, small ? 2 : 3.2, [7, 5]); right(g, m, R, small ? '? eV' : '바닥 상태의 에너지 ?'); }
    pen.dot(g, B.X(.5), B.Y(0), small ? 3.5 : 6, BUMP); head(g, m, R, small ? '가운데 높이는 그대로' : '가운데를 그대로 두고 바닥을 기울이기', BUMP);
  };
  /* 문제 3. 두 준위 */
  const two = (g, w, h, m, show) => {
    room(g, w, h, m);
    const {small, fs} = m, R = area(m), z = still ? 1 : show ? key(clock(m), [[0, 0], [.8, 0], [2.8, 1], [7, 1], [8, 0]]) : 0, d = .075 * z, b = R.y + R.h - (small ? 34 : 70), t = R.y + (small ? 52 : 104), Y = e => b - (b - t) * e / 1.2, x0 = R.x + R.w * .2, x1 = R.x + R.w * .8, cx = R.x + R.w * .5, ya = Y(-d), yb = Y(1.2 + d);
    card(g, R); head(g, m, R, small ? '두 상태만 있을 때' : '이어진 상태가 둘뿐일 때');
    for (const e of [0, 1.2]) pen.line(g, [[x0, Y(e)], [x1, Y(e)]], '#9aa4ae', small ? 1.4 : 2.2, [6, 5]);
    pen.line(g, [[cx, ya], [cx, yb]], '#b9a0c9', small ? 2 : 3.4); const u = still ? .5 : (1 - Math.cos(m.t * 2)) / 2; pen.dot(g, cx, mix(ya, yb, u), small ? 5 : 9, TWO);
    pen.line(g, [[x0, ya], [x1, ya]], ONE, small ? 3 : 5.4); pen.line(g, [[x0, yb], [x1, yb]], TWO, small ? 3 : 5.4);
    const xs = mix(x0, x1, .1); pen.span(g, xs, Y(0) - 4, xs, Y(1.2) + 4, C.ink, small ? 1.6 : 2.6, small ? 3 : 5); pen.chip(g, '차 1.20 eV', xs + (small ? 8 : 16), Y(.6), fs, {al: 'left', W: w}); pen.chip(g, small ? '세기 0.30 eV' : '이어 주는 세기 0.30 eV', cx + (small ? 10 : 20), Y(.6), fs, {al: 'left', c: TWO, W: w});
    if (show && z > .9) { pen.chip(g, '−0.075 eV', x1 - (small ? 30 : 70), ya + (small ? 17 : 34), fs, {c: ONET, W: w}); pen.chip(g, '+0.075 eV', x1 - (small ? 30 : 70), yb - (small ? 16 : 32), fs, {c: TWO, W: w}); } else if (!show) pen.chip(g, '?', x1 - (small ? 30 : 70), ya + (small ? 17 : 34), fs, {c: ONET, W: w});
  };

  const Q2 = s => ({V: s.V, a: 0, b: s.w}), f1 = s => M.first(Q2(s), 1), f2 = s => kept(`2|${s.V.toFixed(3)}|${s.w.toFixed(3)}`, () => M.second(Q2(s), 1)), ex = s => (abs(s.V) < 1e-6 ? 0 : M.rise(Q2(s), 1)), S3 = (v, d = 3) => sg(v, d);
  const both = {
    k: '밀어내기', nick: '밀어내는 준위', s: {V: 1, w: .5}, b: {V: 1, w: .5}, act: 'V', cols: '1fr 1.05fr 1.15fr',
    n: {
      V: {i: 1, at: [0, 0], n: '턱의 높이', u: 'eV', d: 1, fmt: v => S3(v, 1).replace('+', ''), min: -1, max: 2, step: .1, x0: -1, c: BUMP, tag: () => ''},
      w: {i: 1, at: [0, 1], n: '턱의 폭', u: 'nm', d: 2, min: .1, max: 1, step: .05, x0: .1, c: C.plum, tag: () => ''},
      F: {at: [1, 0], n: '1차: 확률 × 높이', u: 'eV', d: 3, fmt: v => S3(v), c: A1, f: f1, tag: () => '', lo: () => -1, hi: () => 2, e: s => `${tint(C.plum, num(M.prob(1, 0, s.w) * 100, 1) + '%')} × ${tint(BUMP, S3(s.V, 1).replace('+', '') + ' eV')}`},
      G: {at: [1, 1], n: '2차: 섞인 몫', u: 'eV', d: 3, fmt: v => S3(v), c: A2, f: f2, tag: () => '', lo: () => -.7, hi: () => .05, e: () => '높이의 제곱에 비례해요'},
      E: {at: [2, .5], n: '바닥 상태가 오른 에너지', u: 'eV', d: 3, fmt: v => S3(v), c: EX, f: ex, tag: () => '', lo: () => -1, hi: () => 2, e: s => `어림: ${tint(A1, S3(f1(s)))} ${tint(A2, S3(f2(s)))} = ${S3(f1(s) + f2(s))}`},
    },
    l: [['V', 'F', '높이에 비례해요'], ['w', 'F'], ['V', 'G'], ['w', 'G'], ['F', 'E'], ['G', 'E', '늘 끌어내려요']],
    steps: [
      {
        k: '예상', h: '절반을 1 eV 높이면<br>정말 0.50 eV만큼 오를까요?', p: '이번에는 왼쪽 벽에 붙은 높은 턱이에요. 바닥 상태가 왼쪽 절반에 있을 확률은 50%이니, 확률로 셈하면 0.50 eV가 올라요. 실제 값은 어떨까요?',
        s: {V: 1, w: .5}, show: [], lit: [], fix: 1, ui: {half: 1}, ask: ['0.50 eV보다 많이', '딱 0.50 eV', '0.50 eV보다 적게'],
        a: {h: '0.35 eV만 올라요.<br>어림보다 적어요', show: [], ui: {half: 2}, p: ['거꾸로예요. 정확히 풀면 0.35 eV예요. 구름이 턱이 없는 오른쪽으로 기울어져 있어요.', '턱이 낮을 때는 거의 그래요. 이렇게 높으면 0.35 eV만 올라요. 구름의 모양이 달라진 것을 보세요.', '맞아요. 정확히 풀면 0.35 eV예요. 구름이 턱이 없는 오른쪽으로 기울어져 있어요.']},
        then: m => { m.mem.t0 = m.t; }, go: '왜 그럴까요?',
      },
      {
        k: '피하기', h: '전자가 턱을 피해<br>옆으로 옮겨 가요', p: '턱 위에 있을 확률이 50%에서 23%로 줄어요. 1차 어림은 모양이 그대로라고 보고 값을 매겼으니, 바닥 상태의 실제 에너지는 언제나 그보다 낮거나 같아요.',
        s: {V: 1, w: .5}, show: ['V', 'F', 'E'], lit: ['F', 'E'], fix: 1, ui: {dodge: 1},
      },
      {
        k: '섞기', h: '둘째 상태를 조금 섞으면<br>기울어진 모양이 돼요', p: '턱이 0.5 eV일 때예요. 바닥 상태에 둘째 상태를 0.18배로 뒤집어 더하면 왼쪽은 깎이고 오른쪽은 커져요. 초록 점선은 정확히 푼 모양이에요. 셋째 이후는 아주 조금만 섞여요.',
        s: {V: .5, w: .5}, show: ['V', 'F', 'E'], lit: ['V'], fix: 1, ui: {blend: 1},
      },
      {
        k: '이어짐', h: '세게 이어지고 가까운 칸일수록<br>많이 섞여요', p: '<b>섞이는 정도 = (이어 주는 세기) ÷ (에너지 차)</b>예요. 세기는 H′을 두 상태 사이에 끼워 적분한 값이에요. 이 턱은 셋째 상태와는 이어지지 않아요. 둘째의 0.19는 어림이고 정확히는 0.18이에요.',
        s: {V: .5, w: .5}, show: ['V', 'w', 'F', 'G', 'E'], lit: ['G'], fix: 1, ui: {links: 1},
      },
      {
        k: '밀어내기', h: '이어진 두 준위는<br>서로를 밀어내요', p: '1차만 보면 둘 다 턱 높이의 절반씩 나란히 올라요. 실제로는 아래 준위는 더 아래로, 위 준위는 더 위로 밀려 간격이 벌어져요. 밀어내는 크기가 (세기)² ÷ (에너지 차), 곧 <b>2차 어림</b>이에요.',
        s: {V: 2, w: .5}, show: ['V', 'w', 'F', 'G', 'E'], lit: ['V', 'G'], fix: ['w'], ui: {push: 1},
      },
      {
        k: '어긋남', h: '높은 턱에서는<br>2차까지 더해도 빗나가요', p: '0.5 eV까지는 2차 어림이 초록 선과 겹쳐요. 2 eV에서는 0.18 eV나 어긋나요. 이어 주는 세기가 에너지 차에 견줄 만큼 커져서예요. 이때는 행렬을 통째로 풀어야 해요.',
        s: {V: 2, w: .5}, act: 'V', lit: ['F', 'G', 'E'], fix: ['w'], ui: {orders: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => { const d = abs(f1(s) + f2(s) - ex(s)); return d < .01 ? '2차까지 더하면<br>거의 맞아요' : `2차까지 더해도<br>${num(d, 2)} eV 어긋나요`; }, p: '턱의 폭과 높이를 바꿔 보세요. 음수면 파인 골이에요. 파랑은 1차, 빨강은 2차까지 더한 값이에요. <b>E⁽²⁾ = Σ |⟨k|H′|n⟩|² ÷ (Eₙ − Eₖ)</b>',
        s: {V: 1.5, w: .4}, b: {V: 1, w: .5}, ui: {tune: 1, grip: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '1차 어림이 정확히 맞는<br>턱의 폭을 찾아보세요', p: '높이는 1 eV로 그대로예요. 파란 점선이 주황 선과 딱 겹치게 폭을 바꾸고 확인을 누르세요.',
            s: {V: 1, w: .5}, b: {V: 1, w: .5}, show: ['w'], lit: ['w'], fix: ['V'], act: 'w', ui: {tune: 1, grip: 1}, after: {up: 1, grip: 0}, then: m => { m.mem.t0 = m.t; }, btn: '확인',
            ok: ({s}) => s.w > .99, yes: '맞았어요.<br>바닥 전체를 올릴 때예요', yp: '상자 바닥 전체가 똑같이 오르면 피할 곳이 없어 모양이 그대로예요. 다른 상태와 이어지지 않아 2차는 0이고, 모든 준위가 꼭 1 eV씩 올라요.',
            no: ({s}) => `아직 ${num(f1(s) - ex(s), 3)} eV 어긋나요. 전자가 피해 갈 곳이 남아 있나요?`,
          },
          {
            h: '전기장을 걸어 바닥을 기울이면<br>바닥 상태의 에너지는?', p: '한가운데의 높이는 그대로 두고 왼쪽 끝은 1 eV 높이고 오른쪽 끝은 1 eV 낮춰요. 원래의 바닥 상태는 좌우가 똑같아요.',
            s: {V: 1, w: .5}, b: {V: 1, w: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {slope: 1}, after: {slope: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['그대로다', '조금 내려간다', '조금 올라간다'], ok: 1,
            yes: '맞았어요.<br>조금 내려가요', yp: '높은 쪽과 낮은 쪽에 반씩 있어 1차는 0이에요. 낮은 쪽으로 옮겨 가는 2차 때문에 0.11 eV 내려가요. 2차는 기울기의 제곱에 비례해서, 전기장의 방향을 뒤집어도 똑같이 내려가요.',
            why: ['1차만 셈하면 0이 맞아요. 전자의 구름도 그대로 있을까요?', '', '바닥 상태가 다른 상태와 섞이면 2차의 부호는 어느 쪽일까요?'],
          },
          {
            h: '두 상태만 이어져 있을 때<br>바닥 상태의 2차 보정은?', p: '두 준위의 차는 1.20 eV, 둘을 이어 주는 세기는 0.30 eV예요. 1차 보정은 둘 다 0이에요.',
            s: {V: 1, w: .5}, b: {V: 1, w: .5}, show: [], lit: [], keep: 1, fix: 1, ui: {two: 1}, after: {two: 2}, then: m => { m.mem.t0 = m.t; }, ask: ['−0.25 eV', '−0.075 eV', '+0.075 eV'], ok: 1,
            yes: '맞았어요.<br>−0.075 eV예요', yp: '0.30² ÷ (0 − 1.20) = −0.075 eV예요. 위 준위는 같은 크기만큼 올라가요. 2 × 2 행렬을 정확히 풀면 −0.071 eV예요.',
            why: ['세기 ÷ 에너지 차로, 섞이는 정도를 셈한 값이에요. 에너지에는 세기가 몇 번 들어갈까요?', '', '위 준위가 밀려 올라가는 크기예요. 바닥 상태의 분모는 어떤 부호일까요?'],
          },
        ],
      },
    ],
    enter(m) { Object.assign(m.mem, {own: 0, t0: 0}); },
    touch(m) { m.mem.own = 1; },
    knobs(m) { return m.ui.tune ? tune.knobs(m) : []; },
    pull(m, id, x) { const B = room2(m, area(m), TB(m.s)); m.mem.own = 1; m.set({w: clamp(round((x - B.x0) / (B.x1 - B.x0) * 20) / 20, .1, 1)}, 'w'); },
    draw(g, w, h, m) {
      const {ui} = m;
      if (ui.half) return half(g, w, h, m, ui.half > 1);
      if (ui.dodge) return dodge(g, w, h, m);
      if (ui.blend) return blend(g, w, h, m);
      if (ui.links) return links(g, w, h, m);
      if (ui.push) return push(g, w, h, m);
      if (ui.orders) return orders(g, w, h, m);
      if (ui.slope) return slope(g, w, h, m, ui.slope > 1);
      if (ui.two) return two(g, w, h, m, ui.two > 1);
      tune(g, w, h, m);
    },
  };
  Flow.add('X55-01', {parts: [one, both]});
})();
