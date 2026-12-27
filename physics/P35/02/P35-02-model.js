/* P35-02 p-n 접합 다이오드의 계산 모형. 브라우저(window.P35_02)와 Node 테스트(tests/P35-02-model.test.cjs)에서 같이 쓴다. 단위 eV·V·mA·nm.
   1. 불순물 원자 하나가 전자나 양공 하나를 내놓는다. 순수한 규소의 전자와 양공은 1 cm³ 에 10¹⁰개씩, 원자는 5×10²²개.
   2. 규소 다이오드: 접합면의 턱은 약 0.7 eV(대략값). 전류는 I = I₀(e^(V/0.05) − 1) 이고 다이오드 속 저항 때문에 1 V 에서 약 20 mA 로 완만해진다.
   3. LED: 전자와 양공이 만나면 띠 간격만큼의 에너지를 가진 광자가 나온다. E × λ = 1240 eV·nm */
(function (root) {
  'use strict';
  const {exp, log, max, sqrt} = Math;
  /* ── 1. 불순물 ── */
  const ATOMS = 5e22, PURE = 1e10;
  const doped = q => ATOMS / 1e8 * q;                                  // 규소 원자 1억 개마다 q 개
  const carriers = q => (q > 0 ? doped(q) : 2 * PURE);                 // 전류를 나르는 것의 수(1 cm³)
  const more = q => carriers(q) / (2 * PURE);                          // 순수한 규소의 몇 배
  /* 바깥 전자가 v 개인 원자를 규소(넷)에 넣으면 남는 전자(+) 또는 빈자리(−) */
  const spare = v => v - 4;
  /* ── 2. 다이오드 ── */
  const WALL = .7, VT = .05, I0 = 3e-6, R = 10e-3;                     // I0 mA, R 은 V/mA
  const wall = V => max(0, WALL - V);                                  // V > 0 순방향, V < 0 역방향
  const empty = V => sqrt(wall(V) / WALL);                             // 빈 층의 두께: 전지를 잇지 않았을 때의 몇 배
  function current(V) {
    if (V <= 0) return V < 0 ? -I0 * (1 - exp(V / VT)) : 0;
    let a = 0, b = V / R;                                              // V = VT·ln(I/I0 + 1) + I·R 를 푼다
    for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (VT * log(c / I0 + 1) + c * R > V) b = c; else a = c; }
    return (a + b) / 2;
  }
  /* 교류를 다이오드에 지나게 하면 한쪽만 남는다 */
  const half = v => max(0, v - WALL), full = v => max(0, Math.abs(v) - 2 * WALL);
  /* ── 3. LED ── */
  const wave = E => 1240 / E, photon = L => 1240 / L;
  const NAME = [[1.65, '적외선'], [1.98, '빨간빛'], [2.1, '주황빛'], [2.2, '노란빛'], [2.5, '초록빛'], [2.61, '청록빛'], [2.92, '파란빛'], [3.27, '보랏빛']];
  const name = E => (NAME.find(k => E < k[0]) || [0, '자외선'])[1];
  const glows = (g, V) => V >= g - 1e-9;                               // 대략 띠 간격만큼의 전압에서 켜진다
  const api = {ATOMS, PURE, doped, carriers, more, spare, WALL, VT, wall, empty, current, half, full, wave, photon, name, glows};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P35_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
