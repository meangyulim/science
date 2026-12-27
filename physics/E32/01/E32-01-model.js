/* E32-01 중첩과 측정: 광자의 편광을 재는 모형과 양자 암호. 브라우저(window.E32_01)와 Node 테스트(tests/E32-01-model.test.cjs)에서 같이 쓴다.
   방향은 도(°). 재는 방향과 나란하면 0, 수직이면 1 이 나온다. 0 이 나올 확률은 cos²(사이의 각) */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180, {cos, abs, floor} = Math;
  const between = (a, b) => { const d = abs(a - b) % 180; return d > 90 ? 180 - d : d; };   // 두 방향 사이의 각 0~90
  const zero = (a, b) => cos(between(a, b) * RAD) ** 2;                                     // 0 이 나올 확률
  /* 잰다: r 은 0~1 의 난수. 나온 결과와 재고 난 뒤의 방향 */
  const measure = (a, b, r) => (r < zero(a, b) ? {bit: 0, to: b} : {bit: 1, to: (b + 90) % 180});
  const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  /* 양자 암호(BB84). 방향 두 벌: 0 은 세로·가로(0°, 90°), 1 은 비스듬(45°, 135°) */
  const BASE = [0, 45];
  /* 광자 하나를 보낸다. spy 는 엿듣는지 */
  function send(rnd, spy) {
    const bit = floor(rnd() * 2), a = floor(rnd() * 2), b = floor(rnd() * 2), e = floor(rnd() * 2);
    let dir = BASE[a] + bit * 90, peek = null;
    if (spy) { const q = measure(dir, BASE[e], rnd()); peek = q.bit; dir = q.to; }
    const got = measure(dir, BASE[b], rnd()).bit;
    return {bit, a, b, e, spy: !!spy, peek, got, keep: a === b, wrong: a === b && got !== bit};
  }
  const wrong = x => x / 4;                                 // 엿듣는 비율(0~1) → 남긴 열쇠가 어긋나는 비율. 방향을 틀릴 확률 ½ × 그때 어긋날 확률 ½
  const caught = (x, n) => 1 - (1 - wrong(x)) ** n;         // n 개를 견주어 하나라도 어긋날 확률
  const states = n => 2 ** n;                               // 큐비트 n 개로 겹쳐 놓을 수 있는 상태의 수
  const api = {between, zero, measure, dice, BASE, send, wrong, caught, states};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E32_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
