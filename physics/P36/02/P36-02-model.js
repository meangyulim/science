/* P36-02 길이 수축: 별 여행과 지나가는 우주선의 계산 모형. 브라우저(window.P36_02)와 Node 테스트(tests/P36-02-model.test.cjs)에서 같이 쓴다.
   속력 b 는 빛의 속력을 1 로 잰 값, 거리는 광년, 시간은 년 */
(function (root) {
  'use strict';
  const gamma = b => 1 / Math.sqrt(1 - b * b);
  const earth = (D, b) => D / b;                      // 땅의 시계로 걸린 시간
  const ship = (D, b) => earth(D, b) / gamma(b);      // 우주선의 시계로 걸린 시간
  const seen = (D, b) => b * ship(D, b);              // 우주선에서 잰 거리 = 다가오는 속력 × 우주선의 시간
  const length = (L0, b) => L0 / gamma(b);            // 지나가는 물체의 진행 방향 길이
  const pass = (L0, b) => length(L0, b) / (b * 299.792458);   // 땅의 기둥 하나를 지나는 시간(μs). 길이는 m
  const api = {gamma, earth, ship, seen, length, pass};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P36_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
