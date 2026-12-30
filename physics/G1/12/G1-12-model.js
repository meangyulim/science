/* G1-12 기체 분자 운동론: 브라우저(window.G1_12)와 Node 테스트(tests/G1-12-model.test.cjs)에서 같이 쓴다. 단위 m · kg · s · K · J.
   ① 한 변이 10 cm 인 정육면체 상자(1 L). 모든 분자의 속력을 같은 값으로 놓고, 벽에는 같은 빠르기로 튕긴다고 본다. 기체는 질소.
   ② k = 1.380649 × 10⁻²³ J/K, 원자 질량 단위 1.66054 × 10⁻²⁷ kg. 속력은 제곱평균제곱근 속력. */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, PI, floor, hypot, max, min, log, round} = Math, K = 1.380649e-23, AMU = 1.66054e-27, L = .1;
  const GAS = [{n: '헬륨', M: 4.0026}, {n: '질소', M: 28.0134}, {n: '제논', M: 131.293}], mass = g => GAS[g].M * AMU, M0 = mass(1);
  /* ① 한 번 부딪쳐 벽에 주는 운동량, 1초에 같은 벽에 부딪치는 횟수, 분자 하나가 미는 힘(벽으로 곧장 오갈 때), 압력 */
  const kick = (v, m = M0) => 2 * m * v, times = v => v / (2 * L), force = (v, m = M0) => m * v * v / L, wall = (N, v, m = M0) => N * force(v, m) / 3, pressure = (N, v, m = M0) => wall(N, v, m) / (L * L);
  /* 1초에 n 개의 구슬(질량 m)이 속력 v 로 와서 e 배의 빠르기로 튕긴다: 저울이 받는 힘 */
  const shower = (n, m, v, e = 1) => n * m * v * (1 + e);
  const rnd = (i, k = 0) => { const v = sin(i * 12.9898 + k * 78.233 + 1.7) * 43758.5453; return v - floor(v); };
  /* 분자 n 개가 벽을 미는 힘의 기록: 짧은 시간마다 부딪친 횟수를 평균으로 나눈 값. 한 칸의 평균 횟수는 분자 수의 0.2배 */
  function record(n, cells = 90, seed = 0) {
    const a = n * .2, out = [];
    for (let i = 0; i < cells; i++) {
      if (a < 40) { let k = 0, p = Math.exp(-a), s = p, u = rnd(i + 1, seed + n); while (u > s && k < 400) { k++; p *= a / k; s += p; } out.push(k / a); }
      else { const z = sqrt(-2 * log(max(1e-9, rnd(i + 1, seed + 3)))) * cos(2 * PI * rnd(i + 1, seed + 9)); out.push(max(0, 1 + z / sqrt(a))); }
    }
    return out;
  }
  /* 모든 방향으로 고르게 나는 분자 n 개: vx², vy², vz² 의 평균이 v² 에서 차지하는 몫 */
  const dir = i => { const z = 2 * rnd(i, 21) - 1, a = 2 * PI * rnd(i, 47), q = sqrt(1 - z * z); return [q * cos(a), q * sin(a), z]; };
  function split(n) { const s = [0, 0, 0]; for (let i = 1; i <= n; i++) dir(i).forEach((c, j) => { s[j] += c * c / n; }); return s; }
  /* ② 평균 운동 에너지, 제곱평균제곱근 속력, 상태 방정식 */
  const energy = T => 1.5 * K * T, rms = (T, g) => sqrt(3 * K * T / mass(g)), rmsM = (T, M) => sqrt(3 * K * T / (M * AMU)), ideal = (N, T, V = L * L * L) => N * K * T / V;
  /* 헬륨과 제논이 든 납작한 상자(가로 1.7, 세로 1). 처음에는 헬륨만 빠르고 제논은 거의 서 있다. 완전 탄성 충돌 */
  const W = 1.7, H = 1;
  function gas(nh = 26, nx = 12, seed = 0) {
    const P = [];
    for (let i = 0; i < nh + nx; i++) {
      const x = i >= nh, r = x ? .066 : .028; let q, t = 0;
      do { t++; q = {x: r + rnd(i + 1, 5 + t + seed) * (W - 2 * r), y: r + rnd(i + 1, 105 + t + seed) * (H - 2 * r)}; } while (t < 400 && P.some(p => hypot(p.x - q.x, p.y - q.y) < p.r + r + .005));
      const a = 2 * PI * rnd(i + 1, 77 + seed), v = x ? 0 : 1; P.push({...q, r, m: x ? GAS[2].M : GAS[0].M, g: x ? 2 : 0, u: v * cos(a), w: v * sin(a), f: 0});
    }
    return P;
  }
  function run(P, dt) {
    const n = max(1, Math.ceil(dt / .006)), h = dt / n;
    for (let s = 0; s < n; s++) {
      for (const p of P) { p.x += p.u * h; p.y += p.w * h; p.f = max(0, p.f - h * 2); if (p.x < p.r) { p.x = p.r; p.u = Math.abs(p.u); } if (p.x > W - p.r) { p.x = W - p.r; p.u = -Math.abs(p.u); } if (p.y < p.r) { p.y = p.r; p.w = Math.abs(p.w); } if (p.y > H - p.r) { p.y = H - p.r; p.w = -Math.abs(p.w); } }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const a = P[i], b = P[j], X = b.x - a.x, Y = b.y - a.y, d = hypot(X, Y); if (d >= a.r + b.r || !d) continue;
        const nx = X / d, ny = Y / d, c = (a.u - b.u) * nx + (a.w - b.w) * ny, o = a.r + b.r - d, t = a.m + b.m; a.x -= nx * o * b.m / t; a.y -= ny * o * b.m / t; b.x += nx * o * a.m / t; b.y += ny * o * a.m / t;
        if (c > 0) { const J = 2 * a.m * b.m / t * c; a.u -= J / a.m * nx; a.w -= J / a.m * ny; b.u += J / b.m * nx; b.w += J / b.m * ny; a.f = b.f = 1; }
      }
    }
    return P;
  }
  /* 기체마다 분자 하나의 평균 운동 에너지. 처음 헬륨의 값을 1 로 */
  const share = P => { const s = [0, 0, 0], c = [0, 0, 0]; for (const p of P) { s[p.g] += p.m * (p.u * p.u + p.w * p.w) / GAS[0].M; c[p.g]++; } return {he: s[0] / c[0], xe: s[2] / c[2]}; };
  const api = {K, AMU, L, GAS, M0, mass, kick, times, force, wall, pressure, shower, rnd, record, dir, split, energy, rms, rmsM, ideal, W, H, gas, run, share};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_12 = api;
})(typeof window !== 'undefined' ? window : globalThis);
