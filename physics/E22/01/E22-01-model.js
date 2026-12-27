/* E22-01 망원경과 현미경: 얇은 렌즈 두 장으로 만든 기기의 계산 모형. 브라우저(window.E22_01)와 Node 테스트(tests/E22-01-model.test.cjs)에서 같이 쓴다.
   망원경의 길이는 cm, 통 속 달의 크기는 mm. 달의 겉보기 지름은 0.009 (약 0.5°) 로 본다.
   현미경은 학교에서 쓰는 것처럼 대물렌즈 4 · 10 · 40배, 접안렌즈 10 · 15배. 세포의 길이는 0.25 mm */
(function (root) {
  'use strict';
  const MOON = .009;
  const image = fo => fo * 10 * MOON;                 // 대물렌즈가 초점에 맺은 달의 지름 (mm)
  const power = (fo, fe) => fo / fe;                  // 맨눈으로 볼 때의 몇 배
  /* 대물렌즈(x = 0)의 높이 y0 에 기울기 a 로 들어온 빛이 x 에 갔을 때의 높이. 접안렌즈는 fo + fe 에 있다 */
  function at(fo, fe, a, y0, x) {
    if (x <= 0) return y0 + a * x;
    const b = a - y0 / fo, L = fo + fe;
    if (x <= L) return y0 + b * x;
    const y1 = y0 + b * L;
    return y1 + (b - y1 / fe) * (x - L);
  }
  const pupil = (fo, fe) => fe * (fo + fe) / fo;      // 접안렌즈 뒤에서 모든 빛이 한데 지나는 곳 = 눈을 대는 자리
  const light = (d, eye) => (d / eye) ** 2;           // 받는 빛의 양: 넓이의 비
  /* 현미경 */
  const OB = [4, 10, 40], EY = [10, 15], F = [40, 16, 4], CELL = .25, SEE = [18, 12];
  const inner = o => CELL * OB[o];                    // 통 속에 맺힌 세포의 길이 (mm)
  const total = (o, y) => OB[o] * EY[y];
  const field = (o, y) => SEE[y] / OB[o];             // 보이는 둥근 자리의 실제 지름 (mm)
  const api = {MOON, image, power, at, pupil, light, OB, EY, F, CELL, inner, total, field};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E22_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
