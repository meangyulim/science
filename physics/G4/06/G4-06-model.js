/* G4-06 콤프턴 효과: 광자와 멈춘 전자의 부딪힘. 브라우저(window.G4_06)와 Node 테스트(tests/G4-06-model.test.cjs)에서 같이 쓴다.
   파장은 pm, 에너지는 keV, 운동량은 keV/c, 각은 도. 전자는 처음에 멈춰 있고 묶여 있지 않다고 본다.
   측정 그래프: 원자 전체에 맞은 몫(파장 그대로)과 전자 하나에 맞은 몫(옮겨 간 것)을 같은 폭의 봉우리 둘로 그린 모형 */
(function (root) {
  'use strict';
  const {cos, sin, sqrt, PI, atan2, hypot, exp, asin} = Math, RAD = PI / 180;
  const HC = 1239.841984, MC2 = 510.99895, LC = HC / MC2;                  // hc (keV·pm), 전자의 mc² (keV), h/mc = 2.4263 pm
  const MO = 70.8;                                                         // 콤프턴이 1923년 논문에 적은 몰리브데넘 X선의 파장 (pm)
  const PROTON = 1836.15267, CARBON = 21874.7;                             // 전자 질량의 몇 배인지
  const CALCITE = 303.6;                                                   // 방해석 결정 면 사이의 거리 (pm)
  const less = a => 1 - cos(a * RAD);
  const shift = (a, mass = 1) => LC / mass * less(a);
  const after = (L, a) => L + shift(a);
  const energy = L => HC / L;                                              // 운동량(keV/c)과 숫자가 같다
  /* 튕긴 파장을 W 라고 할 때, 운동량이 맞으려면 전자가 가져야 할 운동량과 에너지 */
  const need = (L, a, W) => { const p = energy(L), q = energy(W), pe = sqrt(Math.max(0, p * p + q * q - 2 * p * q * cos(a * RAD))); return {pe, K: sqrt(pe * pe + MC2 * MC2) - MC2}; };
  /* 부딪힌 뒤: p 처음, q 튕긴 광자, e 전자. x 는 처음 광자의 방향, y 는 광자가 튕긴 쪽 */
  function hit(L, a) {
    const W = after(L, a), p = energy(L), q = energy(W), K = p - q;
    const Q = {x: q * cos(a * RAD), y: q * sin(a * RAD)}, e = {x: p - Q.x, y: -Q.y};
    return {W, p, q, K, Q, e, pe: hypot(e.x, e.y), phi: atan2(-e.y, e.x) / RAD};
  }
  const WID = .27;
  const bump = (x, c, w = WID) => exp(-.5 * ((x - c) / w) ** 2);
  /* 측정 그래프의 높이. free 는 옮겨 간 봉우리의 몫 */
  const FREE = a => .62 - .12 * cos(a * RAD);
  const scan = (x, L, a) => (a < .5 ? bump(x, L) : (1 - FREE(a)) * bump(x, L) + FREE(a) * bump(x, after(L, a)));
  const bragg = L => asin(L / (2 * CALCITE)) / RAD;
  const api = {LC, HC, MC2, MO, PROTON, CARBON, CALCITE, less, shift, after, energy, need, hit, scan, bragg, FREE, WID};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_06 = api;
})(typeof window !== 'undefined' ? window : globalThis);
