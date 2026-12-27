/* P25-01 스피커: 코일이 받는 힘에서 소리의 크기까지의 계산 모형. 브라우저(window.P25_01)와 Node 테스트(tests/P25-01-model.test.cjs)에서 같이 쓴다.
   단위 T·m·A·N·kg·Pa. 소리의 크기는 1 m 앞에서 공기 압력이 오르내리는 폭이다.
   진동판이 재빨리 떨 때는 용수철보다 관성이 크게 작용하므로 가속도 = 힘 ÷ 떨리는 질량 으로 본다 */
(function (root) {
  'use strict';
  const RHO = 1.2;
  const force = (B, L, I) => B * I * L;                                      // F = BIL
  const sound = (area, acc) => RHO * area * acc / (2 * Math.PI);             // 1 m 앞, 진동판이 공기를 밀어낼 때
  /* ① 책상 위 스피커: 자기장 1 T, 코일의 전선 5 m, 떨리는 질량 10 g, 진동판 넓이 0.021 m² */
  const DESK = {B: 1, L: 5, m: .010, area: .021};
  const push = I => force(DESK.B, DESK.L, I);
  const loud = I => sound(DESK.area, push(I) / DESK.m);
  const swing = (I, f) => push(I) / DESK.m / (2 * Math.PI * f) ** 2;         // 떨리는 폭(m)
  /* ② 직접 만드는 스피커: 2 V 신호, 지름 3 cm 코일(0.25 mm 구리선), 다른 저항 4 Ω, 진동판 지름 7 cm */
  const KIT = {V: 2, R0: 4, turn: Math.PI * .03, ohm: .032, gram: .041, area: .00385};
  const FILM = [{name: '비닐 랩', g: 1, stiff: .3}, {name: '종이컵', g: 3, stiff: .9}, {name: '플라스틱 통', g: 12, stiff: 1}];   // stiff: 휘지 않고 공기를 미는 몫
  const amp = N => KIT.V / (KIT.R0 + KIT.ohm * N);
  const pull = (B, N) => force(B, KIT.turn * N, amp(N));
  const mass = (N, film) => FILM[film].g + KIT.gram * N;                     // g
  const kit = (B, N, film) => sound(KIT.area, pull(B, N) / (mass(N, film) / 1000)) * FILM[film].stiff * 1000;   // mPa
  const api = {DESK, KIT, FILM, force, push, loud, swing, amp, pull, mass, kit};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P25_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
