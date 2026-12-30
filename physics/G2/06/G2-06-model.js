/* G2-06 유전체와 전기 용량: 넓이가 같은 두 판(틈 1 mm, 비었을 때 100 pF)을 120 V 로 충전하고 사이에 유전체를 끼운다.
   브라우저(window.G2_06)와 Node 테스트(tests/G2-06-model.test.cjs)에서 같이 쓴다. 단위: pF, V, nC, kV/m(= V/mm), nJ
   유전 상수는 반올림한 값: 공기 1.00, 종이 3.7 → 4, 파이렉스 유리 5.6 → 6 */
(function (root) {
  'use strict';
  const NAME = ['공기', '종이', '유리'], KAP = [1, 4, 6], C0 = 100, V0 = 120, GAP = 1, Q0 = C0 * V0 / 1000;
  /* ── ① 분극. m 물질, src: 0 전원을 떼어 냄, 1 이어 둠 ── */
  const cap = m => KAP[m] * C0;
  const volt = (m, src) => (src ? V0 : V0 / KAP[m]);
  const charge = (m, src) => (src ? Q0 * KAP[m] : Q0);
  const bound = (m, src) => charge(m, src) * (1 - 1 / KAP[m]);         // 유전체 겉에 드러난 전하
  const inside = (m, src) => volt(m, src) / GAP;                       // 속의 전기장 (kV/m)
  const energy = (m, src) => charge(m, src) * volt(m, src) / 2;        // nJ
  /* ── ② 반만 끼우기. w: 0 옆으로(넓이의 x %), 1 겹쳐서(틈의 x %) ── */
  const K = 4;
  const parts = (w, x) => { const f = x / 100; return w ? [C0 * K / f, C0 / (1 - f)] : [C0 * K * f, C0 * (1 - f)]; };   // [종이 쪽, 빈 쪽]
  const half = (w, x) => { const [a, b] = parts(w, x); return w ? a * b / (a + b) : a + b; };
  const split = x => { const [a, b] = parts(1, x), q = half(1, x) * V0 / 1000; return [q / a * 1000, q / b * 1000]; };   // 겹쳤을 때 저마다 걸린 전압
  /* 전원을 뗀 채 옆으로 x % 끼웠을 때 저장된 에너지 (nJ) */
  const pull = x => Q0 * Q0 / (2 * C0 * (1 + (K - 1) * x / 100)) * 1000;
  /* 연료 재기: 연료의 유전 상수 2, 잠긴 비율 x % */
  const fuel = x => C0 * (1 + x / 100);
  /* 종이가 견디는 가장 큰 전압: 16 kV/mm */
  const STAND = 16, limit = mm => STAND * mm * 1000;
  const api = {NAME, KAP, C0, V0, GAP, Q0, cap, volt, charge, bound, inside, energy, K, parts, half, split, pull, fuel, STAND, limit};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_06 = api;
})(typeof window !== 'undefined' ? window : globalThis);
