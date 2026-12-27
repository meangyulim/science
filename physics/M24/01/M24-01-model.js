/* M24-01 열기관의 순환 과정: 4행정 엔진과 기관의 역사의 계산 모형. 브라우저(window.M24_01)와 Node 테스트(tests/M24-01-model.test.cjs)에서 같이 쓴다.
   엔진: 배기량 0.5 L 인 실린더 하나. 누르고 늘어날 때 P·V^1.2 = 일정(열이 벽으로 새는 것까지 어림한 값), 태울 때와 식힐 때는 부피가 그대로라고 본다.
   압력은 기압(10⁵ Pa), 부피는 L, 열과 일은 J. 고시에서 열기관의 정량 계산은 지양하므로 화면에서는 모형으로 셈한 값이라고 밝힌다 */
(function (root) {
  'use strict';
  const G = 1.2, D = 0.5, BAR = 1e5;
  const small = r => D / (r - 1);                               // 가장 많이 눌렸을 때의 부피 L (압축비 r = 가장 큰 부피 ÷ 가장 작은 부피)
  const squeezed = r => r ** G;                                 // 다 누른 뒤의 압력
  const jump = (Q, r) => (G - 1) * Q / (small(r) * 1e-3) / BAR; // 태워서 뛰어오르는 압력
  const eff = r => 1 - r ** (1 - G);
  const work = (Q, r) => Q * eff(r);
  const waste = (Q, r) => Q - work(Q, r);
  /* 한 바퀴를 0 ~ 4.8 로 나눈다: 흡입 1, 압축 1, 불꽃 .4, 밀기 1, 배기 밸브 열림 .4, 배기 1. k 는 행정 번호 0 ~ 3, a 는 크랭크의 각 */
  const TURN = 4.8;
  function at(Q, r, q) {
    const Vs = small(r), Vb = Vs + D, vol = a => Vs + D * (1 - Math.cos(a)) / 2, top = squeezed(r) + jump(Q, r), end = 1 + jump(Q, r) / r ** G;
    q = ((q % TURN) + TURN) % TURN;
    if (q < 1) { const a = Math.PI * q; return {k: 0, a, V: vol(a), P: 1, seg: 'in'}; }
    if (q < 2) { const a = Math.PI * q, V = vol(a); return {k: 1, a, V, P: (Vb / V) ** G, seg: 'press'}; }
    if (q < 2.4) return {k: 2, a: Math.PI * 2, V: Vs, P: squeezed(r) + jump(Q, r) * (q - 2) / .4, seg: 'burn'};
    if (q < 3.4) { const a = Math.PI * (2 + q - 2.4), V = vol(a); return {k: 2, a, V, P: top * (Vs / V) ** G, seg: 'push'}; }
    if (q < 3.8) return {k: 3, a: Math.PI * 3, V: Vb, P: end + (1 - end) * (q - 3.4) / .4, seg: 'open'};
    const a = Math.PI * (3 + q - 3.8); return {k: 3, a, V: vol(a), P: 1, seg: 'out'};
  }
  /* 곡선 아래의 넓이: 눌러 준 일과 밀어 준 일 */
  const pressing = r => (squeezed(r) * small(r) - (small(r) + D)) * BAR * 1e-3 / (G - 1);
  const pushing = (Q, r) => pressing(r) + work(Q, r);
  /* 닫힌 고리의 점들 [부피, 압력] */
  function loop(Q, r, n = 40) { const L = []; for (let i = 0; i <= n; i++) L.push(at(Q, r, 1 + i / n * .999999)); for (let i = 0; i <= n; i++) L.push(at(Q, r, 2.4 + i / n * .999999)); return L.map(p => [p.V, p.P]); }
  function area(L) { let s = 0; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; s += (a[1] + b[1]) / 2 * (b[0] - a[0]); } return Math.abs(s) * BAR * 1e-3; }

  /* 기관의 역사. e 는 대표적인 열효율(약), ncv 는 연료 1 kg 의 열(MJ), co2 는 열 1 MJ 마다 나오는 이산화탄소(kg) */
  const FUEL = {coal: {n: '석탄', ncv: 25.8, co2: .0946}, oil: {n: '경유', ncv: 43, co2: .0741}, gas: {n: '천연가스', ncv: 48, co2: .0561}};
  const ENG = [
    {n: '뉴커먼', y: 1712, e: .005, f: 'coal'},
    {n: '와트', y: 1776, e: .025, f: 'coal'},
    {n: '디젤', y: 1897, e: .26, f: 'oil'},
    {n: '석탄 화력', y: 2000, e: .4, f: 'coal'},
    {n: '가스 복합', y: 2020, e: .6, f: 'gas'},
  ];
  const heat = (i, E) => E / ENG[i].e;                          // 일 E kWh 를 하려고 넣어야 할 열 kWh
  const fuel = (i, E) => heat(i, E) * 3.6 / FUEL[ENG[i].f].ncv; // 연료 kg
  const co2 = (i, E) => heat(i, E) * 3.6 * FUEL[ENG[i].f].co2;  // 이산화탄소 kg
  /* 세계가 화석 연료와 산업에서 한 해에 내보낸 이산화탄소(억 t). Global Carbon Project 자료, Our World in Data */
  const WORLD = [[1750, .09], [1800, .33], [1850, 1.97], [1875, 6.8], [1900, 19.7], [1913, 35.3], [1925, 37.6], [1950, 59.2], [1960, 93.8], [1970, 147], [1980, 192], [1990, 228], [2000, 255], [2010, 333], [2019, 371], [2020, 351], [2024, 386]];
  const api = {G, D, TURN, small, squeezed, jump, eff, work, waste, pressing, pushing, at, loop, area, FUEL, ENG, heat, fuel, co2, WORLD};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M24_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
