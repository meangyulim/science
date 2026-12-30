/* G1-15 카르노 기관: 계산 모형. 브라우저(window.G1_15)와 Node 테스트(tests/G1-15-model.test.cjs)에서 같이 쓴다.
   뜨거운 통에서 한 바퀴에 받는 열은 언제나 1200 J, 기체는 단원자 이상 기체 0.25몰(R = 8.31), 가장 작을 때의 부피는 1 L.
   등온 팽창 → 단열 팽창 → 등온 압축 → 단열 압축. T·V^(2/3) 이 그대로인 단열 과정 둘이 같은 온도 사이를 오가므로 등온 과정 둘의 부피 비가 같고 Q높/T높 = Q낮/T낮 이다. */
(function (root) {
  'use strict';
  const R = 8.31, Q = 1200, N = .25, V1 = 1, {exp, log, pow, max, min} = Math;
  const eff = (H, L) => 1 - L / H, dump = (H, L) => Q * L / H, work = (H, L) => Q - dump(H, L);
  /* 네 모서리의 부피(L). a→b 등온 팽창, b→c 단열 팽창, c→d 등온 압축, d→a 단열 압축 */
  function corner(H, L) { const x = exp(Q / (N * R * H)), y = pow(H / L, 1.5); return {x, y, a: V1, b: V1 * x, c: V1 * x * y, d: V1 * y}; }
  const press = (V, T) => N * R * T / V / 100;   // 부피 L, 압력은 10⁵ Pa
  /* 과정 k(0~3)의 u(0~1)인 때: 등온은 부피의 로그가, 단열은 온도가 고르게 바뀐다. got 은 그때까지 받은 열(버리면 −), W 는 기체가 한 일 */
  function at(H, L, k, u) {
    const C = corner(H, L), U = 1.5 * N * R * (H - L), nR = N * R; let V, T, got, W;
    if (k === 0) { V = C.a * pow(C.x, u); T = H; got = Q * u; W = Q * u; }
    else if (k === 1) { T = H + (L - H) * u; V = C.b * pow(H / T, 1.5); got = Q; W = Q + U * u; }
    else if (k === 2) { V = C.c * pow(C.x, -u); T = L; got = Q - nR * L * log(C.x) * u; W = Q + U - nR * L * log(C.x) * u; }
    else { T = L + (H - L) * u; V = C.d * pow(L / T, 1.5); got = work(H, L); W = work(H, L) + U * (1 - u); }
    return {V, T, P: press(V, T), got, W};
  }
  const lost = H => Q / H, gain = (q, L) => q / L, total = (H, L, q) => q / L - Q / H;   // 엔트로피(J/K)
  const api = {R, Q, N, V1, eff, dump, work, corner, press, at, lost, gain, total};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_15 = api;
})(typeof window !== 'undefined' ? window : globalThis);
