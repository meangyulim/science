/* G4-02 로런츠 변환과 시공간 도표의 계산 모형. 브라우저(window.G4_02)와 Node 테스트(tests/G4-02-model.test.cjs)에서 같이 쓴다.
   거리는 광초, 시간은 초, 속력은 빛의 속력에 대한 비 b (c = 1). 우주선은 오른쪽(+)으로 날고, 둘이 스쳐 지나는 순간이 두 눈금의 0 이다.
   간격은 시간² − 거리² 으로 정한다(부호 약속: 시간 쪽이 +) */
(function (root) {
  'use strict';
  const {sqrt, abs} = Math;
  const gamma = b => 1 / sqrt(1 - b * b);
  const ship = (x, t, b) => ({x: gamma(b) * (x - b * t), t: gamma(b) * (t - b * x)});     // 땅 → 우주선
  const earth = (x, t, b) => ship(x, t, -b);                                              // 우주선 → 땅
  const galilei = (x, t, b) => ({x: x - b * t, t});
  const interval = (x, t) => t * t - x * x;
  /* 1e-9 까지는 빛의 선 위로 본다. 1 시간이 이김(빛이 닿는다), 0 빛의 선, −1 거리가 이김(빛도 못 닿는다) */
  const kind = (x, t) => { const s = interval(x, t); return abs(s) < 1e-9 ? 0 : s > 0 ? 1 : -1; };
  const own = (x, t) => sqrt(Math.max(0, interval(x, t)));                                // 두 사건을 모두 지나는 시계가 잰 시간
  const tick = (T, b) => earth(0, T, b);                                                  // 우주선의 시계가 T 초를 가리키는 자리
  const flip = (x, t) => t / x;                                                           // 이보다 빠르면 두 사건의 순서가 바뀐다(거리가 이길 때)
  /* 빛을 보냈다가 되돌려 받기: 우주선 시계로 보낸 때 a, 받은 때 z 의 한가운데가 그 사건의 시각이다 */
  const radar = (x, t, b) => { const p = ship(x, t, b); return {a: p.t - abs(p.x), z: p.t + abs(p.x)}; };
  const twin = (T, b) => 2 * own(b * T / 2, T / 2);                                       // 지구에서 T 년 뒤에 돌아온 여행자의 나이
  const api = {gamma, ship, earth, galilei, interval, kind, own, tick, flip, radar, twin};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
