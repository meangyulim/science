/* P32-01 볼록렌즈의 상: 얇은 볼록렌즈와 회로 인쇄의 계산 모형. 브라우저(window.P32_01)와 Node 테스트(tests/P32-01-model.test.cjs)에서 같이 쓴다.
   길이는 cm. 렌즈를 0, 물체 쪽을 −, 상 쪽을 + 로 잡는다. 상의 자리는 광선 두 줄기가 만나는 곳으로 구한다(광선 추적) */
(function (root) {
  'use strict';
  /* 물체의 한 점 (−d, h) 에서 나와 렌즈의 높이 y 를 지난 빛의 기울기. 축에 나란한 빛은 초점으로, 가운데를 지난 빛은 곧게 */
  const slope = (f, d, h, y) => (y - h) / d - y / f;
  /* 렌즈를 지난 빛이 x 에 갔을 때의 높이 */
  const at = (f, d, h, y, x) => y + slope(f, d, h, y) * x;
  /* 나란한 빛(y = h)과 가운데 빛(y = 0)이 만나는 곳. 만나지 않으면 Infinity, 렌즈 앞쪽에서 만나면 음수 */
  function meet(f, d) {
    const h = 1, a = slope(f, d, h, h), b = slope(f, d, h, 0);
    return Math.abs(a - b) < 1e-12 ? Infinity : h / (b - a);
  }
  /* 상의 크기는 물체의 몇 배인가. 가운데를 지나는 빛이 만든 닮은 세모. + 거꾸로 선 상, − 바로 선 상 */
  const size = (f, d) => { const v = meet(f, d); return isFinite(v) ? v / d : Infinity; };
  const kind = (f, d) => (Math.abs(d - f) < 1e-9 ? 'none' : d > f ? 'real' : 'virtual');
  /* 회로 인쇄. w 마스크의 선 폭(nm), 상의 크기 r 배 */
  const CUT = [1, 1 / 2, 1 / 4];
  const line = (w, r) => w * CUT[r];
  const lines = nm => 1e7 / (2 * nm);          // 선과 틈의 폭이 같을 때 1 cm 에 들어가는 선의 수
  const api = {slope, at, meet, size, kind, CUT, line, lines};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P32_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
