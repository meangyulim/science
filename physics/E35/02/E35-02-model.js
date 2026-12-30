/* E35-02 별빛의 스펙트럼: 원소의 선, 기체 층을 지나며 남는 빛, 별의 온도에 따른 선의 진하기. 브라우저(window.E35_02)와 Node 테스트(tests/E35-02-model.test.cjs)에서 같이 쓴다.
   파장은 nm(공기 중), 에너지는 eV, 온도는 K. 삼킬 준비가 된 원자의 비율은 볼츠만 식과 사하 식(전자 압력 20 N/m²)으로 셈한다.
   선의 진하기(0~1)는 준비된 원자의 수로 정한 그림용 모형 값이다 */
(function (root) {
  'use strict';
  const HC = 1240, K = 8.617e-5, KJ = 1.381e-23, PE = 20;
  const photon = L => HC / L;
  const NAME = [[380, '자외선'], [425, '보랏빛'], [475, '파란빛'], [495, '청록빛'], [565, '초록빛'], [592, '노란빛'], [625, '주황빛'], [750, '빨간빛']];
  const name = L => (NAME.find(k => L < k[0]) || [0, '적외선'])[1];
  /* 별빛에서 눈에 띄는 선 */
  const EL = [
    {id: 'H', n: '수소', L: [656.3, 486.1, 434, 410.2], many: 1e6},
    {id: 'He', n: '헬륨', L: [587.6, 667.8, 501.6, 447.1], many: 85000},
    {id: 'Na', n: '나트륨', L: [589.3], many: 1.7},
    {id: 'Mg', n: '마그네슘', L: [516.7, 517.3, 518.4], many: 40},
    {id: 'Ca', n: '칼슘', L: [393.4, 396.8], many: 2.2},
    {id: 'Fe', n: '철', L: [430.8, 438.4, 466.8, 495.8, 527], many: 32},
  ];                                                                          // many: 태양에서 수소 원자 100만 개마다 있는 수
  /* 기체 한 층을 지날 때마다 그 색의 빛이 절반이 된다 */
  const left = n => .5 ** n;
  /* 이온이 된 원자와 안 된 원자의 비 */
  const saha = (T, chi, z0, z1) => 2 * KJ * T / PE * z1 / z0 * (2 * Math.PI * 9.109e-31 * KJ * T / 6.626e-34 ** 2) ** 1.5 * Math.exp(-chi / (K * T));
  /* [이온화 에너지들, 분배 함수들, 삼키는 상태: 몇 번 이온이 된 것인지 · 그 계단의 높이 · 자리의 수] */
  const DATA = [
    {chi: [13.6], z: [2, 1], at: 0, E: 10.2, g: 8}, {chi: [24.59, 54.4], z: [1, 2, 1], at: 0, E: 20.96, g: 9}, {chi: [5.14, 47.3], z: [2, 1, 6], at: 0, E: 0, g: 2},
    {chi: [7.65, 15.04], z: [1, 2, 1], at: 0, E: 2.71, g: 9}, {chi: [6.11, 11.87], z: [1.32, 2.3, 1], at: 1, E: 0, g: 2}, {chi: [7.9, 16.19], z: [27, 43, 25], at: 0, E: 1.5, g: 11},
  ];
  /* 원자 가운데 그 색을 삼킬 수 있는 상태로 있는 것의 비율 */
  const ready = (e, T) => {
    const d = DATA[e], N = [1];
    d.chi.forEach((c, i) => N.push(N[i] * saha(T, c, d.z[i], d.z[i + 1])));
    return N[d.at] / N.reduce((a, b) => a + b, 0) * Math.min(1, d.g / d.z[d.at] * Math.exp(-d.E / (K * T)));
  };
  const count = (e, T) => EL[e].many * ready(e, T);                           // 수소 원자 100만 개가 있는 곳에서 준비된 원자의 수
  const deep = (e, T) => Math.max(0, Math.min(1, (Math.log10(count(e, T) + 1e-30) + 4.5) / 5.5));
  const seen = (e, T) => deep(e, T) > .1;
  const api = {HC, photon, name, EL, left, ready, count, deep, seen};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E35_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
