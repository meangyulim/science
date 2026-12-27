/* E22-02 거울과 수차: 오목 거울에서 되돌아온 빛과, 색마다 초점이 다른 렌즈의 계산 모형. 브라우저(window.E22_02)와 Node 테스트(tests/E22-02-model.test.cjs)에서 같이 쓴다.
   거울은 반지름 60 cm 인 공의 안쪽(모양 0) 또는 같은 초점의 포물면(모양 1). 길이는 cm, 거울 한가운데에서 별 쪽으로 잰다.
   렌즈는 초점 거리 100 cm, 지름 100 mm. 굴절률은 흔한 광학 유리(N-BK7) 의 값: 빨강 656 nm · 초록 546 nm · 파랑 486 nm */
(function (root) {
  'use strict';
  const R = 60, F = R / 2;
  const sag = (sh, y) => (sh ? y * y / (2 * R) : R - Math.sqrt(R * R - y * y));      // 거울 면이 앞으로 나온 정도
  /* 축에 나란히 들어와 높이 y 에 닿은 빛이 축과 만나는 곳. 닿은 점에서 공의 중심으로 그은 선을 가운데 두고 같은 각으로 되돌아온다 */
  function cross(sh, y) {
    const n = Math.atan(sh ? y / R : y / Math.sqrt(R * R - y * y));                  // 수직선이 축과 이루는 각
    return Math.abs(y) < 1e-9 ? F : sag(sh, y) + y / Math.tan(2 * n);
  }
  /* 되돌아온 빛이 거울에서 x 만큼 떨어진 곳을 지날 때의 높이 */
  const at = (sh, y, x) => { const z = cross(sh, y), s = sag(sh, y); return y * (z - x) / (z - s); };
  const smear = (sh, D) => 2 * Math.abs(at(sh, D / 2, F));                           // 초점에 둔 스크린에서 별빛이 번진 폭
  const gap = y => (sag(0, y) - sag(1, y)) * 10;                                     // 공 모양과 포물면의 차이 (mm)
  /* 렌즈와 색 */
  const N = {r: 1.51432, g: 1.51872, b: 1.52238}, ND = 1.5168, L = 100, W = 100;
  const one = c => L * (ND - 1) / (N[c] - 1);
  /* k: 0 렌즈 한 장, 1 두 장(빨강과 파랑이 한곳에 모이게 맞춘 것), 2 거울 */
  const focus = (k, c) => (k === 0 ? one(c) : k === 1 ? {r: 100.03, g: 99.98, b: 100.03}[c] : L);
  const split = k => focus(k, 'r') - focus(k, 'b');
  const blur = (k, c, x) => W * Math.abs(x - focus(k, c)) / focus(k, c);         // 스크린이 x 에 있을 때 그 색이 번진 폭 (mm)
  const worst = (k, x) => Math.max(blur(k, 'r', x), blur(k, 'g', x), blur(k, 'b', x));
  const api = {R, F, sag, cross, at, smear, gap, focus, split, blur, worst, L};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E22_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
