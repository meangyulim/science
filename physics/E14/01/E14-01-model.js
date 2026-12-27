/* E14-01 로런츠 힘: 자기장 속 전자의 원운동과 나선 운동. 브라우저(window.E14_01)와 Node 테스트(tests/E14-01-model.test.cjs)에서 같이 쓴다.
   속력 v 는 만 km/s(10⁷ m/s), 자기장 B 는 mT(10⁻³ T), 길이는 cm, 시간은 ns(10⁻⁹ 초), 힘은 10⁻¹⁵ N.
   전자의 질량 9.1×10⁻³¹ kg, 전하 1.6×10⁻¹⁹ C. 가장 빨라도 빛의 7% 라 상대성 효과는 넣지 않는다 */
(function (root) {
  'use strict';
  const ME = 9.1e-31, Q = 1.6e-19, rad = d => d * Math.PI / 180;
  const force = (v, B, deg = 90) => Q * v * 1e7 * B * 1e-3 * Math.sin(rad(deg)) * 1e15;      // F = qvB sinθ
  const radius = (v, B) => ME * v * 1e7 / (Q * B * 1e-3) * 100;                              // r = mv/qB
  const period = B => 2 * Math.PI * ME / (Q * B * 1e-3) * 1e9;                               // T = 2πm/qB: 속력이 들어 있지 않다
  /* 자기장과 deg 도를 이루고 들어온 전자. vs 가로지르는 속력, vp 나란한 속력, r 원의 반지름, p 한 바퀴에 나아간 거리 */
  function helix(v, B, deg) {
    const vs = v * Math.sin(rad(deg)), vp = v * Math.cos(rad(deg));
    return {vs, vp, r: radius(vs, B), p: vp * 1e7 * period(B) * 1e-9 * 100};
  }
  /* 화면 속으로 들어가는 자기장(⊗)에 오른쪽으로 들어온 전하의 자리. sign 은 전하의 부호, a 는 돈 각.
     x 오른쪽, y 위. −전하는 아래로 휘어 시계 방향, +전하는 위로 휘어 시계 반대 방향으로 돈다 */
  const turn = (r, a, sign) => ({x: r * Math.sin(a), y: sign * r * (1 - Math.cos(a))});
  /* 사이클로트론에서 반 바퀴를 n 번 돈 뒤의 반지름: 건널 때마다 같은 에너지를 받으니 √n 에 비례 */
  const gap = (n, r1) => r1 * Math.sqrt(n);
  const api = {ME, Q, force, radius, period, helix, turn, gap};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E14_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
