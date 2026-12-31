/* X12-02 팽이의 세차 운동: 축 한쪽 끝만 매단 자전거 바퀴와 책상 위의 팽이. 브라우저(window.X12_02)와 Node 테스트(tests/X12-02-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s, g = 9.8 m/s². θ 는 축과 연직선이 이루는 각, φ 는 위에서 보아 반시계로 돈 각, ω 는 축 둘레로 도는 빠르기.
   I 는 축 둘레의 회전 관성, J 는 받침점을 지나고 축에 수직인 둘레의 회전 관성 */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, PI, min, max, floor} = Math, G = 9.8, TAU = 2 * PI;
  /* 바퀴: 질량이 테두리에 몰린 2 kg, 반지름 0.3 m. 팽이: 0.15 kg, 반지름 4 cm 원판, 받침점에서 질량중심까지 3 cm */
  const wheel = d => ({M: 2, d, I: .18, J: .09 + 2 * d * d});
  const TOP = {M: .15, d: .03, I: 1.2e-4, J: 6e-5 + .15 * 9e-4};
  const push = b => b.M * G * b.d;                             // Mgd
  const torque = (b, th = PI / 2) => push(b) * sin(th);
  const spinL = (b, w) => b.I * w;
  const slow = (b, w) => push(b) / (b.I * w);                  // 빠른 팽이의 세차 Ω = Mgd/(Iω)
  /* 고르게 세차할 때의 정확한 값: JΩ²cosθ − IωΩ + Mgd = 0 의 작은 근. 너무 느리면 NaN */
  function exact(b, w, th) {
    const a = b.J * cos(th), l = b.I * w, q = l * l - 4 * a * push(b);
    return q < 0 ? NaN : Math.abs(a) < 1e-12 ? push(b) / l : 2 * push(b) / (l + sqrt(q));
  }
  const upright = b => 2 * sqrt(push(b) * b.J) / b.I;          // 곧게 선 채로 버티는 가장 느린 빠르기
  /* 놓은 뒤의 움직임을 그대로 푼다. 처음에 θ₀ 에서 가만히 놓는다. c 는 까딱임을 줄이는 마찰(1/s) */
  function release(b, w, th0, T, o = {}) {
    const n = o.n || 2400, h = T / n, l = b.I * w, p = l * cos(th0) + b.J * sin(th0) ** 2 * (o.f0 || 0), k = push(b), c = o.c || 0;
    const fd = th => (p - l * cos(th)) / (b.J * max(1e-9, sin(th) ** 2));
    const f = y => { const v = l ? fd(y[0]) : 0; return [y[1], v * v * sin(y[0]) * cos(y[0]) - l * v * sin(y[0]) / b.J + k * sin(y[0]) / b.J - c * y[1], v]; };
    const add = (y, d, q) => y.map((v, i) => v + d[i] * q), P = [[th0, 0, 0]];
    for (let i = 0; i < n; i++) { const y = P[i], a = f(y), d = f(add(y, a, h / 2)), e = f(add(y, d, h / 2)), g = f(add(y, e, h)); P.push(y.map((v, j) => v + h / 6 * (a[j] + 2 * d[j] + 2 * e[j] + g[j]))); }
    const energy = i => { const [t, v] = P[i], q = l ? fd(t) : 0; return b.J / 2 * (v * v + (q * sin(t)) ** 2) + k * cos(t); };
    const at = t => { const x = min(n, max(0, t / h)), i = min(n - 1, floor(x)), u = x - i, A = P[i], B = P[i + 1]; return {th: A[0] + (B[0] - A[0]) * u, ph: A[2] + (B[2] - A[2]) * u}; };
    return {P, h, at, energy};
  }
  const api = {G, TAU, wheel, TOP, push, torque, spinL, slow, exact, upright, release};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X12_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
