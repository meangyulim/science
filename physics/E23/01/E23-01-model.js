/* E23-01 편광: 편광판을 지나며 남는 흔들림과 밝기, 액정 화면의 화소를 셈하는 모형. 브라우저(window.E23_01)와 Node 테스트(tests/E23-01-model.test.cjs)에서 같이 쓴다.
   각은 첫 판의 방향(세로)에서 잰 각(°). 첫 판을 지난 빛의 흔들림과 밝기를 1 로 둔다. 편광판은 자기 방향의 빛을 모두 통과시킨다고 본다.
   투과량은 정성 개념이라 화면에는 「절반쯤」처럼 말로 적는다. 액정이 전압에 따라 덜 돌리는 정도는 모양만 맞춘 모형이다 */
(function (root) {
  'use strict';
  const RAD = Math.PI / 180, zero = v => (Math.abs(v) < 1e-9 ? 0 : v), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  /* 판을 차례로 지난 뒤에 남는 흔들림(0~1). dirs 는 둘째 판부터의 방향 */
  const pass = dirs => { let from = 0, A = 1; for (const d of dirs) { A *= Math.abs(Math.cos((d - from) * RAD)); from = d; } return zero(A); };
  const swing = (a, mid) => pass(mid ? [45, a] : [a]);                      // mid 가 1 이면 사이에 45° 판을 끼운다
  const light = (a, mid) => swing(a, mid) ** 2;
  /* 밝기를 말로 */
  const word = I => (I > .96 ? '그대로 밝다' : I > .62 ? '조금 어둡다' : I > .38 ? '절반쯤' : I > .02 ? '많이 어둡다' : '캄캄하다');
  /* ── 액정 화면 ── v 는 전압(%), 앞 편광판은 0 가로(뒤 판과 엇갈림) · 1 세로(나란함) */
  const stand = v => { const u = clamp((v - 10) / 80, 0, 1); return u * u * (3 - 2 * u); };   // 액정이 일어선 정도 0~1
  const turn = v => 90 * (1 - stand(v));                                      // 빛의 방향을 돌리는 각
  const pixel = (v, front) => zero(Math.cos((turn(v) - (front ? 0 : 90)) * RAD)) ** 2;
  const level = I => Math.round(255 * clamp(I, 0, 1));                        // 디지털 값 0~255
  const COLORS = 256 ** 3;
  function name(r, g, b) {
    const a = Math.max(r, g, b), d = a - Math.min(r, g, b);
    if (a < 45) return '검정';
    if (d < 50) return a > 200 ? '하양' : '회색';
    const h = 60 * (a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4);
    return [[18, '빨강'], [46, '주황'], [72, '노랑'], [165, '초록'], [200, '하늘'], [262, '파랑'], [345, '자주'], [361, '빨강']].find(k => h < k[0])[1];
  }
  const api = {RAD, pass, swing, light, word, stand, turn, pixel, level, COLORS, name};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E23_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
