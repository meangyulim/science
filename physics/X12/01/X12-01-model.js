/* X12-01 물리 진자: 못에 건 막대의 주기와, 매단 방망이의 타격 중심. 브라우저(window.X12_01)와 Node 테스트(tests/X12-01-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s, g = 9.8 m/s². 못과 구멍 사이의 마찰, 공기 저항은 없다고 본다.
   d 는 매단 자리에서 질량중심까지, k² = I₀/M 은 질량중심 둘레의 회전 관성을 질량으로 나눈 값 */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, PI, max, min, floor, abs} = Math, G = 9.8, TAU = 2 * PI;
  const L = 1, K2 = L * L / 12;                                // 1 m 고른 막대
  const inertia = (M, d, k2 = K2) => M * (k2 + d * d);         // 평행축 정리
  const turnBack = (M, d) => M * G * d;                        // 되돌리는 돌림힘 Mgd sinθ 에서 sinθ 앞의 값
  const equal = (d, k2 = K2) => d + k2 / d;                    // 박자가 같은 단진자의 길이 I/(Md)
  const period = (d, k2 = K2) => TAU * sqrt(equal(d, k2) / G); // 작은 각의 주기
  const twin = (d, k2 = K2) => k2 / d;                         // 주기가 같은 짝 자리
  const thread = l => TAU * sqrt(l / G);                       // 단진자
  /* 큰 각까지 정확한 주기: T = T₀ / agm(1, cos(A/2)) */
  const stretch = A => { let a = 1, b = cos(A / 2); for (let i = 0; i < 30 && abs(a - b) > 1e-15; i++) [a, b] = [(a + b) / 2, sqrt(a * b)]; return 1 / a; };
  /* θ″ = −ω₀² sinθ 를 4분의 1 주기만큼 풀어 둔 모양. u = 지난 바퀴 수(0 에서 진폭 A) → θ */
  const kept = {};
  function shape(A, n = 200) {
    const key = A.toFixed(5);
    if (kept[key]) return kept[key];
    const q = TAU * stretch(A) / 4, h = q / n, f = y => [y[1], -sin(y[0])], P = [A];
    let y = [A, 0];
    for (let i = 0; i < n; i++) {
      const a = f(y), b = f([y[0] + a[0] * h / 2, y[1] + a[1] * h / 2]), c = f([y[0] + b[0] * h / 2, y[1] + b[1] * h / 2]), d = f([y[0] + c[0] * h, y[1] + c[1] * h]);
      y = [y[0] + h / 6 * (a[0] + 2 * b[0] + 2 * c[0] + d[0]), y[1] + h / 6 * (a[1] + 2 * b[1] + 2 * c[1] + d[1])];
      P.push(y[0]);
    }
    const quarter = k => { const x = min(n, max(0, k * n)), i = min(n - 1, floor(x)); return P[i] + (P[i + 1] - P[i]) * (x - i); };
    return (kept[key] = u => { const v = ((u % 1) + 1) % 1; return v < .25 ? quarter(v * 4) : v < .5 ? -quarter((.5 - v) * 4) : v < .75 ? -quarter((v - .5) * 4) : quarter((1 - v) * 4); });
  }
  /* 놓은 뒤 t 초의 각. T 는 작은 각의 주기 */
  const swing = (T, A, t) => shape(A)(max(0, t) / (T * stretch(A)));

  /* ② 매달린 방망이를 옆에서 J 로 친다. x 는 손에서 맞은 자리까지, d 는 손에서 질량중심까지. 속도는 공이 미는 쪽이 + */
  const BAT = {M: .9, I0: .0497, J: 1.8, L: .84, grip: .1}, KB = BAT.I0 / BAT.M;
  const slide = BAT.J / BAT.M;                                 // 질량중심의 속도: 맞은 자리와 상관없다
  const omega = (x, d) => BAT.J * (x - d) / BAT.I0;            // 질량중심 둘레로 도는 빠르기
  const pointV = (s, x, d) => slide + omega(x, d) * (s - d);   // 손에서 s 인 자리의 속도
  const hand = (x, d) => pointV(0, x, d);
  const sweet = d => equal(d, KB);                             // 손이 가만히 있는 자리
  const api = {G, L, K2, inertia, turnBack, equal, period, twin, thread, stretch, shape, swing, BAT, KB, slide, omega, pointV, hand, sweet};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X12_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
