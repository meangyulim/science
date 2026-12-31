/* X15-03 순환 좌표와 보존량: ① 매끄러운 원뿔 안쪽의 구슬(룽게-쿠타) ② 모양이 다른 바닥 위의 공. m·kg·s·J, g = 10 m/s². 마찰은 없고 공은 구르지 않고 미끄러진다 */
(root => {
  'use strict';
  const {PI, sin, cos, tan, sqrt, hypot, abs, min, max, floor, round} = Math, G = 10, RAD = PI / 180;
  const store = n => { let K = new Map(); return (id, make) => { if (K.has(id)) return K.get(id); if (K.size > n) K = new Map(); const v = make(); K.set(id, v); return v; }; };
  const rk4 = (f, y, h) => {
    const a = f(y), b = f(y.map((v, i) => v + a[i] * h / 2)), c = f(y.map((v, i) => v + b[i] * h / 2)), d = f(y.map((v, i) => v + c[i] * h));
    return y.map((v, i) => v + h * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6);
  };

  /* ── ① 원뿔: 꼭짓점에서 잰 높이 h, 축 둘레의 각 φ, a 는 축과 벽 사이의 각(°). 높이 H0 에서 옆으로 v 로 보낸다 ── */
  const H0 = .3, MB = .1;
  const angmom = (v, a) => MB * H0 * tan(a * RAD) * v;                                          // p_φ = mρ²φ̇ = mρv
  const turn = (v, h0 = H0) => { const k = v * v / 2 / G; return (k + sqrt(k * k + 4 * k * h0)) / 2; };  // 다시 옆으로만 가는 높이. 각 a 가 들어가지 않는다
  const spin = (v, a, h) => H0 * v / (h * h * tan(a * RAD));                                     // φ̇ = p_φ/(mρ²)
  const level = h => sqrt(G * h);                                                                // 높이가 변하지 않는 속력
  const swirl = (v, a, h) => angmom(v, a) ** 2 / (2 * MB * (h * tan(a * RAD)) ** 2);             // 도는 데 쓰는 에너지 p²/2mρ²
  const total = v => MB * v * v / 2 + MB * G * H0;
  const lag = (a, h, hd, w) => MB * ((hd / cos(a * RAD)) ** 2 + (h * tan(a * RAD) * w) ** 2) / 2 - MB * G * h;
  /* 처음 높이에서 되돌아오는 높이까지 반 바퀴를 풀어 두고 뒤집어 잇는다 */
  const keepC = store(120);
  const cone = (v, a) => keepC(round(v * 1e3) + '|' + round(a * 100), () => {
    const c2 = cos(a * RAD) ** 2, j = H0 * v, t2 = tan(a * RAD) ** 2, f = ([h, u]) => [u, c2 * (j * j / h ** 3 - G)], w = h => j / (h * h * sqrt(t2)), h1 = turn(v), T0 = 2 * PI / (sqrt(3) * sin(a * RAD) * w(H0)), dt = .0005, X = [[H0, 0, 0]];
    let y = [H0, 0], q = 0, t = 0;
    if (abs(h1 - H0) < 1e-4) { const n = 200, d = T0 / 2 / n; for (let i = 1; i <= n; i++) X.push([H0, 0, w(H0) * d * i]); return wrap(X, d, T0 / 2); }
    const s = h1 < H0 ? -1 : 1;
    for (let i = 0; i < 8000; i++) { const z = rk4(f, y, dt), m = (y[0] + z[0]) / 2; q += dt * (w(y[0]) + 4 * w(m) + w(z[0])) / 6; t += dt; X.push([z[0], z[1], q]); if (i > 4 && z[1] * s <= 0) { const k = z[1] / (z[1] - y[1]); t -= dt * k; break; } y = z; }
    return wrap(X, dt, t);
  });
  const wrap = (X, dt, half) => {
    const pick = t => { const i = min(X.length - 2, max(0, floor(t / dt))), k = t / dt - i; return X[i].map((v, j) => v + (X[i + 1][j] - v) * k); }, turnA = pick(half)[2], T = 2 * half;
    return {T, turn: 2 * turnA, at(t) { const n = floor(t / T), u = t - n * T, b = u > half, [h, hd, q] = pick(b ? T - u : u); return {h, hd: b ? -hd : hd, phi: 2 * turnA * n + (b ? 2 * turnA - q : q)}; }};
  };
  /* 축을 +x 쪽으로 b(°) 기울인 원뿔. s 는 벽을 따라 잰 거리. 돌려주는 것은 [h, ḣ, φ, 축 둘레의 각운동량, 에너지] 를 dt 마다 */
  const keepT = store(12);
  const tilted = (v, a, b, W = 3, dt = .001) => keepT([v, a, b, W].join(), () => {
    const sa = sin(a * RAD), ca = cos(a * RAD), gx = G * sin(b * RAD), gz = -G * cos(b * RAD);
    const f = ([s, u, q, j]) => { const w = j / (s * sa) ** 2; return [u, s * (sa * w) ** 2 + gx * sa * cos(q) + gz * ca, w, -s * sa * gx * sin(q)]; };
    const out = [], row = ([s, u, q, j]) => [s * ca, u * ca, q, MB * j, MB * (u * u + (j / (s * sa)) ** 2) / 2 - MB * (gx * s * sa * cos(q) + gz * s * ca)];
    let y = [H0 / ca, 0, 0, H0 * tan(a * RAD) * v]; const n = round(W / dt);
    for (let i = 0; i <= n; i++) { if (i % 5 === 0) out.push(row(y)); y = rk4(f, y, dt); }
    return {W, dt: dt * 5, X: out, at(t) { const i = min(out.length - 2, max(0, floor(t / this.dt))), k = min(1, t / this.dt - i); return out[i].map((v, j) => v + (out[i + 1][j] - v) * k); }};
  });

  /* ── ② 바닥: 높이 f(x, y), 기울기 g, 굽은 정도 h = [xx, xy, yy]. 공 1 kg 을 2 m/s 로 x 축에서 d(°) 쪽으로 보낸다 ── */
  const SPEED = 2, TILT = .3, QUAD = .9;
  const FLOOR = [
    {n: '평판', f: () => 0, g: () => [0, 0], h: () => [0, 0, 0], from: [-1.5, -.9], in: (x, y) => abs(x) <= 1.52 && abs(y) <= 1.02, W: 3},
    {n: '홈통', f: (x, y) => y * y / 2, g: (x, y) => [0, y], h: () => [0, 0, 1], from: [-1.5, 0], in: x => x <= 1.5 + 1e-6, W: 4},
    {n: '그릇', f: (x, y) => (x * x + y * y) / 2, g: (x, y) => [x, y], h: () => [1, 0, 1], from: [0, -.4], in: () => true, W: 4},
    {n: '비탈', f: (x, y) => TILT * (y + 1.1), g: () => [0, TILT], h: () => [0, 0, 0], from: [-1.3, -.7], in: (x, y) => x <= 1.5 && y >= -1.02, W: 3},
    {n: '네모 그릇', f: (x, y) => QUAD * (x ** 4 + y ** 4), g: (x, y) => [4 * QUAD * x ** 3, 4 * QUAD * y ** 3], h: (x, y) => [12 * QUAD * x * x, 0, 12 * QUAD * y * y], from: [0, -.4], in: () => true, W: 4},
  ];
  /* 흔드는 바닥은 A(1 − cos Ωt) 만큼 오르내린다. 바닥이 미는 힘 λ 를 매 순간 셈해 바닥 위에 머물게 한다 */
  const SHAKE = .04, OM = 2 * sqrt(G), bob = (q, t) => (q ? SHAKE * (1 - cos(OM * t)) : 0), bobV = (q, t) => (q ? SHAKE * OM * sin(OM * t) : 0), bobA = (q, t) => (q ? SHAKE * OM * OM * cos(OM * t) : 0);
  const push = (F, q, x, y, u, v, t) => { const [a, b] = F.g(x, y), [xx, xy, yy] = F.h(x, y), l = (G + bobA(q, t) + xx * u * u + 2 * xy * u * v + yy * v * v) / (1 + a * a + b * b); return [-l * a, -l * b]; };
  const keepR = store(700);
  const run = (n, d, q = 0) => keepR([n, round(d * 100), q].join(), () => {
    const F = FLOOR[n], dt = .01, X = [], deriv = ([x, y, u, v, t]) => { const [a, b] = push(F, q, x, y, u, v, t); return [u, v, a, b, 1]; };
    let y = [...F.from, SPEED * cos(d * RAD), SPEED * sin(d * RAD), 0];
    const row = ([x, y, u, v, t]) => { const [a, b] = F.g(x, y), z = F.f(x, y) + bob(q, t), w = a * u + b * v + bobV(q, t); return {x, y, z, px: u, py: v, L: x * v - y * u, E: (u * u + v * v + w * w) / 2 + G * z}; };
    for (let i = 0; i <= F.W / dt + .5; i++) { if (i && !F.in(y[0], y[1])) break; X.push(row(y)); y = rk4(deriv, y, dt); }
    const span = {}; for (const k of ['px', 'py', 'L', 'E']) { const V = X.map(r => r[k]); span[k] = [min(...V), max(...V)]; }
    const W = (X.length - 1) * dt;
    return {W, dt, X, span, at(t) { const i = min(X.length - 2, max(0, floor(t / dt))), k = min(1, max(0, t / dt - i)), o = {}; for (const j in X[i]) o[j] = X[i][j] + (X[i + 1][j] - X[i][j]) * k; return o; }};
  });
  const wobble = (n, d, q, k) => { const [a, b] = run(n, d, q).span[k]; return b - a < 1e-3 ? 0 : b - a; };

  /* 용수철로 이은 두 수레(1 kg 씩): 왼쪽만 v 로 떠난다. L 은 x₂ − x₁ 에만 달려 있다 */
  const pair = (v, w, t) => ({x1: v * t / 2 + v / 2 * sin(w * t) / w, x2: v * t / 2 - v / 2 * sin(w * t) / w, v1: v / 2 * (1 + cos(w * t)), v2: v / 2 * (1 - cos(w * t))});

  const api = {G, H0, MB, SPEED, TILT, FLOOR, angmom, turn, spin, level, swirl, total, lag, cone, tilted, run, wobble, bob, pair};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X15_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
