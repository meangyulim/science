/* P35-01 에너지띠와 전기 전도: 원자가 모이면 계단이 띠가 되는 모형과, 띠 간격 · 온도에 따라 전류가 달라지는 모형.
   브라우저(window.P35_01)와 Node 테스트(tests/P35-01-model.test.cjs)에서 같이 쓴다. 에너지 eV, 온도 °C, 전자의 수는 1 cm³ 속의 개수.
   1. 한 줄로 늘어선 원자 N개(가상의 원자). 이웃한 원자끼리만 영향을 주고받으면 계단 하나가 E + 2t·cos(iπ/(N+1)) 로 갈라진다.
   2. 순수한 반도체의 전도띠 전자 n = 10¹⁰·(T/298)^1.5·exp(−Eg/2kT) 꼴(규소 25 °C 에서 약 10¹⁰개). 원자의 떨림이 전자를 가로막는 정도는 절대 온도에 비례한다고 본다. */
(function (root) {
  'use strict';
  const {PI, cos, exp} = Math, K = 8.617e-5;
  /* ── 1. 계단에서 띠로 ── */
  const LOW = -7, HIGH = -2, T0 = .7;                     // 원자 하나일 때의 두 계단, 가장 가까울 때 이웃 원자가 미치는 영향
  const couple = d => T0 * exp(-(d - 1) * 2.6);            // d: 고체 속 원자 간격의 몇 배만큼 떨어져 있는가
  const split = (N, d, E = 0) => Array.from({length: N}, (_, i) => E + 2 * couple(d) * cos((N - i) * PI / (N + 1)));   // 아래에서 위로
  const width = (N, d) => (N > 1 ? 4 * couple(d) * cos(PI / (N + 1)) : 0);
  const gap = (N, d) => HIGH - LOW - width(N, d);
  const step = (N, d) => (N > 1 ? width(N, d) / (N - 1) : 0);  // 갈라진 계단 사이의 평균 간격
  /* ── 2. 도체와 부도체 ── */
  const MATS = [
    {name: '구리', g: 0, n: 8.5e22, mu: 43},               // 자유 전자 1 cm³ 에 8.5×10²²개. mu 는 전자가 끌려가기 쉬운 정도(cm²/V·s)
    {name: '규소', g: 1.1, n: 0, mu: 1900},                // 전자와 양공을 더한 값
    {name: '다이아몬드', g: 5.5, n: 0, mu: 1900},
  ];
  const A = 1e10 / exp(-1.1 / (2 * K * 298.15));
  const abs0 = C => C + 273.15;
  const free = (g, C) => A * (abs0(C) / 298.15) ** 1.5 * exp(-g / (2 * K * abs0(C)));   // 띠 간격 g 를 뛰어넘은 전자의 수
  const count = (i, C) => (MATS[i].g ? free(MATS[i].g, C) : MATS[i].n);
  const shake = C => abs0(C) / abs0(25);                   // 25 °C 의 몇 배로 가로막는가
  const flow = (i, C) => count(i, C) * MATS[i].mu / shake(C) / (MATS[0].n * MATS[0].mu);   // 25 °C 구리를 1 이라고 할 때의 전류
  const ATOMS = 5e22;                                      // 규소 1 cm³ 속의 원자 수
  /* 아주 큰 수와 작은 수를 a×10ⁿ 으로 적는다. 1 cm³ 에 하나도 안 되면 0 */
  const up = n => String(n).replace(/./g, c => '⁰¹²³⁴⁵⁶⁷⁸⁹⁻'['0123456789-'.indexOf(c)]);
  function sci(v, lo = 0) {
    if (!(v > lo)) return '0';
    let e = Math.floor(Math.log10(v)), a = Math.round(v / 10 ** e);
    if (a === 10) { a = 1; e++; }
    return e >= -2 && e < 4 ? String(+v.toPrecision(2)) : (a === 1 ? '' : a + '×') + '10' + up(e);
  }
  const api = {K, LOW, HIGH, couple, split, width, gap, step, MATS, free, count, shake, flow, ATOMS, sci};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P35_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
