/* X14-04 연성 진동의 계산 모형. 브라우저(window.X14_04)와 Node 테스트(tests/X14-04-model.test.cjs)에서 같이 쓴다.
   두 진자: m ẍ₁ = −k x₁ − k′(x₁ − x₂), m ẍ₂ = −k x₂ − k′(x₂ − x₁). k = mg/L 이고 작게 흔들린다고 본다.
   세 원자: 양쪽 m, 가운데 M 이 용수철 k 두 개로 한 줄에 이어져 있다(두 결합이 서로 간섭하지 않는다고 본다) */
(function (root) {
  'use strict';
  const {sqrt, exp, cos, sin, hypot, abs, PI} = Math, U = 1.66053907e-27, CM = .0299792458;   // 원자 질량 단위, 1 cm⁻¹ = 0.02998 THz
  /* ── 두 진자 ── */
  const w1 = (k, m) => sqrt(k / m);                              // 함께
  const w2 = (k, c, m) => sqrt((k + 2 * c) / m);                 // 반대로
  const split = (p, q) => ({a: (p + q) / 2, b: (p - q) / 2});    // 함께 a, 반대로 b
  const swap = (u, v) => PI / (v - u);                           // 두 모드가 반 바퀴 벌어지는 시간
  /* 두 추를 p, q 에서 가만히 놓은 뒤 */
  function pair(t, p, q, u, v) {
    const {a, b} = split(p, q), A = a * cos(u * t), B = b * cos(v * t), C = -a * u * sin(u * t), D = -b * v * sin(v * t);
    return {x: [A + B, A - B], v: [C + D, C - D], A, B};
  }
  /* 두 추의 폭: 두 모드의 바늘을 더한 길이 */
  function width(t, p, q, u, v) {
    const {a, b} = split(p, q), d = (v - u) * t;
    return [hypot(a + b * cos(d), b * sin(d)), hypot(a - b * cos(d), b * sin(d))];
  }
  const least = (p, q) => { const {a, b} = split(p, q); return abs(abs(a) - abs(b)); };   // 폭이 가장 작아질 때
  /* 에너지: 왼쪽 추, 오른쪽 추, 잇는 용수철 */
  const energy = (s, k, c, m) => [m * s.v[0] ** 2 / 2 + k * s.x[0] ** 2 / 2, m * s.v[1] ** 2 / 2 + k * s.x[1] ** 2 / 2, c * (s.x[0] - s.x[1]) ** 2 / 2];
  /* ── 세 원자 ── */
  const ratio = (m, M) => sqrt(1 + 2 * m / M);                   // ω₃/ω₂
  const sym = (k, m) => sqrt(k / (m * U)) / (2 * PI) / 1e12;     // 양쪽만 (THz, k 는 N/m, m 은 u)
  const anti = (k, m, M) => sym(k, m) * ratio(m, M);             // 거꾸로 (THz)
  /* c 통째로, s 양쪽만, a 거꾸로 → 세 원자가 밀린 거리 */
  const mixed = (c, s, a, m, M) => [c - s + a, c - 2 * m / M * a, c + s + a];
  function modes([x, y, z], m, M) {
    const h = (x + z) / 2, a = (h - y) / (1 + 2 * m / M);
    return {c: h - a, s: (z - x) / 2, a};
  }
  const dipole = ([x, y, z]) => 2 * y - x - z;                   // 양쪽 −1, 가운데 +2 인 전하가 쏠린 정도
  /* 가만히 있던 떨림(고유 w0, 저항 g)에 힘 f cos ωt 를 줄 때 */
  function light(t, w, w0, g, f) {
    const o = w0 * w0 - w * w, r = 2 * g * w, D = o * o + r * r, A = f * o / D, B = f * r / D, W = sqrt(w0 * w0 - g * g);
    return A * cos(w * t) + B * sin(w * t) - exp(-g * t) * (A * cos(W * t) + (B * w + g * A) / W * sin(W * t));
  }
  const thz = cm => cm * CM;
  /* 검산용: 물체들을 용수철로 이은 식을 룽게–쿠타로 한 걸음. acc(x) 는 가속도들 */
  function step(q, acc, dt) {
    const n = q.x.length, add = (p, r, h) => p.map((e, i) => e + r[i] * h), a = acc(q.x), x2 = add(q.x, q.v, dt / 2), v2 = add(q.v, a, dt / 2), b = acc(x2), x3 = add(q.x, v2, dt / 2), v3 = add(q.v, b, dt / 2), c = acc(x3), x4 = add(q.x, v3, dt), v4 = add(q.v, c, dt), d = acc(x4);
    for (let i = 0; i < n; i++) { q.x[i] += dt * (q.v[i] + 2 * v2[i] + 2 * v3[i] + v4[i]) / 6; q.v[i] += dt * (a[i] + 2 * b[i] + 2 * c[i] + d[i]) / 6; }
    return q;
  }
  const api = {w1, w2, split, swap, pair, width, least, energy, ratio, sym, anti, mixed, modes, dipole, light, thz, step};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X14_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
