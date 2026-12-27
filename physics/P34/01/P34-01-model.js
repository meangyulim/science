/* P34-01 에너지 준위와 선 스펙트럼: 수소 원자의 계단(준위)과 전자가 떨어질 때 나오는 빛의 계산 모형. 브라우저(window.P34_01)와 Node 테스트(tests/P34-01-model.test.cjs)에서 같이 쓴다.
   에너지는 eV, 파장은 nm. 준위 E = −13.6/n² (보어의 수소 원자), 광자 하나의 에너지와 파장은 E × λ = 1240 eV·nm */
(function (root) {
  'use strict';
  const RY = 13.6, HC = 1240;
  const level = (n, Z = 1) => -RY * Z * Z / (n * n);
  const drop = (n, k, Z = 1) => (n > k ? level(n, Z) - level(k, Z) : 0);      // n 번째 계단에서 k 번째 계단으로 떨어질 때 잃는 에너지
  const wave = E => (E > 0 ? HC / E : 0);                                      // 광자의 에너지 → 파장
  const photon = L => HC / L;                                                  // 파장 → 광자의 에너지
  const line = (n, k, Z) => wave(drop(n, k, Z));
  const seen = L => L >= 380 && L <= 750;
  /* 빛의 이름 */
  const NAME = [[380, '자외선'], [425, '보랏빛'], [475, '파란빛'], [495, '청록빛'], [565, '초록빛'], [592, '노란빛'], [625, '주황빛'], [750, '빨간빛']];
  const name = L => (L > 0 ? (NAME.find(k => L < k[0]) || [0, '적외선'])[1] : '빛 없음');
  /* n 번째 계단에 있던 전자가 바닥까지 내려오는 동안 나올 수 있는 빛의 가짓수 */
  const kinds = n => n * (n - 1) / 2;
  /* 광자를 받아 올라갈 수 있는가: 두 계단의 높이 차와 꼭 맞아야 한다. 맞으면 올라간 계단, 아니면 0 */
  const lift = (k, E) => { for (let n = k + 1; n < 30; n++) if (Math.abs(drop(n, k) - E) < .005) return n; return 0; };
  /* 원소마다 눈에 잘 띄는 선(nm, 공기 중의 파장, NIST). [파장, 그림에서의 밝기 0~1], 첫 번째가 가장 눈에 띄는 선 */
  const LINES = {
    H: [[656.3, 1], [486.1, .8], [434, .55], [410.2, .4]],
    He: [[587.6, 1], [667.8, .7], [501.6, .7], [447.1, .6], [492.2, .4], [471.3, .3], [706.5, .45]],
    Na: [[589.3, 1]],
    Ne: [[640.2, 1], [585.2, 1], [614.3, .8], [633.4, .8], [650.7, .85], [603, .7], [607.4, .7], [621.7, .75], [626.6, .7], [638.3, .75], [659.9, .7], [703.2, .75], [540.1, .5], [693, .55]],
  };
  /* 햇빛 스펙트럼의 짙은 검은 선(프라운호퍼선) */
  const SUN = [[656.3, 'H'], [589.3, 'Na'], [527, 'Fe'], [517.5, 'Mg'], [486.1, 'H'], [434, 'H'], [430.8, 'Fe'], [396.8, 'Ca'], [393.4, 'Ca']];
  /* 헬륨을 「핵의 전하가 2배이고 전자가 하나뿐」이라고 보고 보어 식으로 셈한 자리. 실제 헬륨(전자 둘)의 선과 맞지 않는다 */
  const bohrHe = () => { const L = []; for (let k = 3; k <= 4; k++) for (let n = k + 1; n <= 10; n++) { const v = line(n, k, 2); if (seen(v) && v > 400) L.push(v); } return L; };
  const api = {RY, HC, level, drop, wave, photon, line, seen, name, kinds, lift, LINES, SUN, bohrHe};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P34_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
