/* C1-09 두 번 맺히는 상: 물체와 스크린을 고정하고 렌즈만 옮길 때, 그리고 렌즈를 겹친 카메라와 눈의 계산 모형.
   브라우저(window.C1_09)와 Node 테스트(tests/C1-09-model.test.cjs)에서 같이 쓴다. 얇은 렌즈로 본다.
   광학대의 길이는 cm(물체가 0). 카메라의 길이는 mm, 렌즈의 세기는 도수 D(= 1 ÷ m 로 적은 초점 거리) */
(function (root) {
  'use strict';
  const {sqrt, abs} = Math;
  const LENS = 20, WIDE = 6, TALL = 4;                              // 광학대 렌즈의 초점 거리와 지름, 물체의 키 (cm)
  const image = (f, a) => (abs(a - f) < 1e-9 ? Infinity : 1 / (1 / f - 1 / a));
  const sum = (f, a) => (a > f ? a + image(f, a) : Infinity);       // 물체에서 상까지. a = 2f 에서 가장 짧은 4f
  /* 또렷한 상이 맺히는 렌즈의 두 자리(물체에서 잰 거리). 없으면 빈 배열 */
  const spots = (f, D) => { const q = D * D - 4 * D * f; return q < -1e-9 ? [] : q < 1e-9 ? [D / 2] : [(D - sqrt(q)) / 2, (D + sqrt(q)) / 2]; };
  const measure = (D, s) => (D * D - s * s) / (4 * D);              // 두 자리 사이 거리 s 로 잰 초점 거리
  /* 렌즈에서 c 만큼 떨어진 스크린에서 물체의 한 점이 번진 폭 (cm) */
  const blur = (f, a, c) => WIDE * abs(1 - c * (1 / f - 1 / a));
  const size = (a, c) => c / a;                                     // 렌즈 한가운데를 지난 빛이 정하는 크기
  /* ── 도수 ── */
  const CAM = 20, EYE = 17;                                         // 50 mm 카메라 렌즈의 도수, 눈의 수정체에서 망막까지 (mm)
  const near = cm => 100 / cm;                                      // cm 앞의 물체에서 온 빛이 벌어진 정도 (D)
  const focal = P => 1000 / P;                                      // mm
  const sensor = (P, q) => 1000 / (P - q);                          // 상이 맺히는 곳까지 (mm). q = 1 ÷ 물체까지의 거리(m)
  const eye = q => 1000 / EYE + q;                                  // q 만큼 벌어진 빛을 망막에 모으는 데 드는 눈의 도수
  const api = {LENS, WIDE, TALL, CAM, EYE, image, sum, spots, measure, blur, size, near, focal, sensor, eye};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.C1_09 = api;
})(typeof window !== 'undefined' ? window : globalThis);
