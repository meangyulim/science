/* X23-02 자기 모멘트: ① 자기장 속의 네모 고리(돌림힘, 에너지, 흔들림, 고르지 않은 자기장) ② 도는 전하(고리 · 원판 · 공의 모멘트와 각운동량)의 계산 모형.
   브라우저(window.X23_02)와 Node 테스트(tests/X23-02-model.test.cjs)에서 같이 쓴다.
   ① 50번 감은 고리, B = 10 mT. 전류 A, 넓이 cm², 모멘트 A·m², 돌림힘 mN·m, 에너지 mJ, 각은 모멘트와 자기장 사이(°)
   ② 전하 1 μC, 질량 10 g, 반지름 10 cm. 모멘트 μA·m², 각운동량 g·m²/s, 비율 μC/kg */
(function (root) {
  'use strict';
  const {PI, sin, cos, sqrt, abs, hypot} = Math, RAD = PI / 180;
  const N = 50, B0 = .01, SA = .05, SB = .04, J = 1e-5;             // 세로 변 5 cm, 가로 변 4 cm, 회전 관성 kg·m²
  const moment = (I, A) => N * I * A * 1e-4;
  const torque = (I, A, th) => moment(I, A) * B0 * sin(th * RAD) * 1e3;
  const energy = (I, A, th) => -moment(I, A) * B0 * cos(th * RAD) * 1e3;
  /* 네 변이 받는 힘(mN). 모멘트의 방향 n = (cos θ, 0, sin θ), 자기장은 +x. 변의 자리는 가운데에서 잰 m */
  function sides(I, th, a = SA, b = SB) {
    const t = [-sin(th * RAD), 0, cos(th * RAD)], F = (l, d) => { const u = [0, d[2] * B0, -d[1] * B0]; return u.map(v => v * N * I * l * 1e3); };   // I l × B, B = (B₀, 0, 0)
    const at = (k, y) => [t[0] * k, y, t[2] * k];
    return [
      {at: at(b / 2, 0), dir: [0, -1, 0], l: a}, {at: at(0, -a / 2), dir: [-t[0], 0, -t[2]], l: b}, {at: at(-b / 2, 0), dir: [0, 1, 0], l: a}, {at: at(0, a / 2), dir: t, l: b},
    ].map(s => ({...s, F: F(s.l, s.dir)}));
  }
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /* 작은 흔들림 한 번의 시간, 그리고 a° 에서 놓았을 때의 진짜 시간(산술 기하 평균) */
  const period0 = (I, A) => 2 * PI * sqrt(J / (moment(I, A) * B0));
  const period = (I, A, a) => { let x = 1, y = cos(a * RAD / 2); for (let i = 0; i < 12; i++) [x, y] = [(x + y) / 2, sqrt(x * y)]; return period0(I, A) / x; };
  /* a° 에서 가만히 놓은 고리의 각(°). w2 = μB/J, c 는 잦아드는 정도(1/s) */
  function swing(a, w2, c = 0, dt = .001, T = 4) {
    const P = [a], V = [0]; let q = a * RAD, v = 0; const f = (q, v) => -w2 * sin(q) - c * v;
    for (let i = 0; i < T / dt; i++) {
      const k1 = v, l1 = f(q, v), k2 = v + l1 * dt / 2, l2 = f(q + k1 * dt / 2, k2), k3 = v + l2 * dt / 2, l3 = f(q + k2 * dt / 2, k3), k4 = v + l3 * dt, l4 = f(q + k3 * dt, k4);
      q += (k1 + 2 * k2 + 2 * k3 + k4) * dt / 6; v += (l1 + 2 * l2 + 2 * l3 + l4) * dt / 6; P.push(q / RAD); V.push(v);
    }
    return {P, V, dt, T};
  }
  /* 같은 길이 L 의 도선을 n 번 감은 원: 모멘트 ÷ I = n π (L/2πn)² */
  const wound = (L, n) => n * PI * (L / (2 * PI * n)) ** 2;
  /* 고르지 않은 자기장: 큰 고리(반지름 1)의 축 위. 센 정도는 가운데가 1. 작은 고리가 받는 힘은 기울기 × 모멘트 */
  const axis = x => (1 + x * x) ** -1.5, slope = x => -3 * x * (1 + x * x) ** -2.5;

  /* ── 도는 전하 ── */
  const Q = 1, MASS = 10, R = .1;
  const KMU = [1 / 2, 1 / 4, 1 / 5], KL = [1, 1 / 2, 2 / 5];        // 고리, 원판, 꽉 찬 공
  const mu = (k, w) => KMU[k] * Q * w * R * R, ang = (k, w) => KL[k] * MASS * R * R * w, ratio = (k, w) => mu(k, w) / ang(k, w) * 1e3;
  const current = w => Q * w / (2 * PI);                            // μA: 1초에 지나는 전하
  /* 원판을 n 개의 고리로 나눈다: 저마다의 반지름 가운데와 모멘트, 각운동량 */
  const rings = (n, w) => Array.from({length: n}, (_, i) => { const a = i / n, b = (i + 1) / n, d4 = b ** 4 - a ** 4; return {a, b, q: b * b - a * a, mu: Q * w * R * R * d4 / 4, L: MASS * R * R * w * d4 / 2}; });
  const mixed = (kq, km) => (KMU[kq] / KMU[0] * .5) / KL[km] * 2;   // 전하는 kq, 질량은 km 모양일 때 비율이 q/2m 의 몇 배인가
  const E = 1.602e-19, ME = 9.109e-31, HB = 1.0546e-34, CC = 2.998e8, KE = 8.988e9;
  const orbit = (v, r) => E * v * r / 2;                            // 도는 전자 하나의 모멘트
  const bohr = E * HB / (2 * ME);
  const surface = () => { const r = KE * E * E / (ME * CC * CC); return 5 * (HB / 2) / (2 * ME * r) / CC; };   // 고전 전자 반지름의 꽉 찬 공이 ħ/2 를 가지려면 겉면의 속력은 빛의 몇 배
  /* 자기장(위쪽) 속의 세차: dL/dt = g·(q/2m) L × B. 단위 벡터를 한 걸음씩 */
  function precess(v, w, dt) { const s = v, f = u => cross(u, [0, w, 0]), k1 = f(s), k2 = f(s.map((x, i) => x + k1[i] * dt / 2)), k3 = f(s.map((x, i) => x + k2[i] * dt / 2)), k4 = f(s.map((x, i) => x + k3[i] * dt)); return s.map((x, i) => x + (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]) * dt / 6); }
  const api = {N, B0, SA, SB, J, moment, torque, energy, sides, cross, period0, period, swing, wound, axis, slope, Q, MASS, R, KMU, KL, mu, ang, ratio, current, rings, mixed, orbit, bohr, surface, precess};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X23_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
