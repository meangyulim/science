/* G3-01 거울이 만드는 상: 오목 거울과 볼록 거울의 계산 모형. 브라우저(window.G3_01)와 Node 테스트(tests/G3-01-model.test.cjs)에서 같이 쓴다.
   길이는 cm(자동차 옆 거울은 m). 거울의 한가운데를 0, 앞쪽을 +, 거울 뒤쪽을 − 로 잡는다. 볼록 거울은 초점이 뒤에 있으니 f 가 −.
   축 가까이의 빛만 다룬다(가장자리 빛이 어긋나는 것은 E22-02 거울과 수차) */
(function (root) {
  'use strict';
  const {abs, atan, cos, asin, PI} = Math;
  const focus = (R, k = 1) => k * R / 2;                                  // k = 1 오목, −1 볼록
  const image = (f, a) => (abs(1 / f - 1 / a) < 1e-9 ? Infinity : 1 / (1 / f - 1 / a));   // 1/a + 1/b = 1/f
  const size = (f, a) => image(f, a) / a;                                 // + 거꾸로 선 상, − 바로 선 상
  /* 물체의 높이 h 에서 나와 거울의 높이 y 에 닿은 빛이 되돌아와 거울 앞 x 를 지날 때의 높이 */
  const at = (f, a, h, y, x) => y + ((y - h) / a - y / f) * x;
  /* 물체에서 나온 세 줄기가 거울에 닿는 높이: 나란한 빛 · 초점을 지나는 빛 · 공의 중심을 지나는 빛 */
  const hit = (f, a, h) => ({flat: h, foc: -h * f / (a - f), mid: -h * 2 * f / (a - 2 * f)});
  /* 축에 나란히 높이 y 로 들어온 빛이 축과 만나는 곳(공 모양 그대로 셈한 값). 두 변이 같은 세모의 밑변이 R */
  const cross = (R, y) => R - R / (2 * cos(asin(y / R)));
  /* 자기 얼굴을 볼 때 거울 위에서 차지하는 크기(얼굴 크기의 몇 배). 평면거울이면 ½. − 면 거꾸로 */
  const own = (f, d) => f / (2 * f - d);
  /* 눈이 거울에서 e 떨어져 있을 때, 평면거울이라면 얼마나 멀리 있는 것처럼 작게 보이는가 */
  const seems = (f, a, e) => { const b = abs(image(f, a)); return (e + b) * a / b - e; };
  /* 폭 w 인 거울을 e 앞에서 볼 때 보이는 범위(°). 거울 속 자기 눈의 자리에서 거울 끝을 내다본 각 */
  const span = (f, w, e) => 2 * atan(w / 2 / abs(f ? image(f, e) : e)) * 180 / PI;
  const api = {focus, image, size, at, hit, cross, own, seems, span};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
