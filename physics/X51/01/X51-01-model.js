/* X51-01 상대론적 도플러 효과: 계산 모형. 브라우저(window.X51_01)와 Node 테스트(tests/X51-01-model.test.cjs)에서 같이 쓴다.
   속력 b 는 빛의 속력을 1 로 잰 값(다가오면 +, 멀어지면 −). 각 th 는 땅에서 본, 우주선이 가는 쪽과 내 쪽 사이의 각(라디안) */
(function (root) {
  'use strict';
  const {sqrt, cos, abs, acos} = Math;
  const C = 299792458;                                        // 빛의 속력 m/s
  const gamma = b => 1 / sqrt(1 - b * b);
  const squeeze = (b, th = 0) => 1 - b * cos(th);             // 다음 깜박임까지 다가온 만큼 줄고 남는 비율
  const ratio = (b, th = 0) => 1 / (gamma(b) * squeeze(b, th)); // f / f₀
  const gap = (b, T0 = 1, th = 0) => T0 / ratio(b, th);       // 받는 간격
  const z = (b, th = 0) => 1 / ratio(b, th) - 1;              // 파장이 늘어난 비율(붉은 이동). b 는 가는 쪽으로 +
  const speedOf = q => ((1 + q) ** 2 - 1) / ((1 + q) ** 2 + 1); // 붉은 이동 q 로 멀어지는 속력
  const same = b => acos((1 - 1 / gamma(b)) / b);             // 원래 색 그대로 보이는 각
  /* 깜박임 n 번째: 땅에서 잰 낸 때 · 낸 자리 · 내 눈(x = 0)에 닿는 때. t = 0 에 내 앞을 지난다 */
  function blink(n, b, T0 = 1) {
    const t = n * T0 * gamma(b), x = b * t;
    return {t, x, at: t + abs(x)};
  }
  /* 소리처럼 매질이 있을 때: 내는 쪽이 달릴 때와 듣는 쪽이 달릴 때가 다르다 */
  const sound = {source: b => 1 / (1 - b), ear: b => 1 + b};
  const radar = (v, f) => f * ((1 + v / C) / (1 - v / C) - 1); // 되돌아온 전파가 늘어난 진동수(정확한 값)
  const eV = nm => 1239.84 / nm;                              // 파장 → 광자의 에너지(색을 고를 때)
  const LINES = {a: 656.3, b: 486.1, g: 434.0}, Q = .158;     // 수소의 선(nm)과 3C 273 의 붉은 이동
  const api = {C, gamma, squeeze, ratio, gap, z, speedOf, same, blink, sound, radar, eV, LINES, Q};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X51_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
