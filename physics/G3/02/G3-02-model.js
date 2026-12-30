/* G3-02 이중 슬릿 무늬의 밝기: 두 빛의 화살표(위상자)를 더한 밝기와, 슬릿의 폭이 만드는 덮개의 계산 모형. 브라우저(window.G3_02)와 Node 테스트(tests/G3-02-model.test.cjs)에서 같이 쓴다.
   빛의 파장 600 nm, 스크린까지 2 m. 자리 x, 슬릿의 폭 a, 슬릿 사이 간격 d 는 모두 mm. 각이 작아서 sin θ = x/L 로 본다.
   밝기는 빛 하나만 왔을 때를 1 로 센다(첫째 부분). 둘째 부분은 무늬 한가운데를 1 로 센다 */
(function (root) {
  'use strict';
  const LAM = 600e-6, L = 2000, WL = LAM * L, D0 = .2, PI = Math.PI, {sin, cos, sqrt, abs, ceil, round} = Math;   // WL = 1.2 mm²
  const gap = d => WL / d;                                              // 밝은 줄 사이
  const cover = a => WL / a;                                            // 가운데에서 덮개의 첫 어둠까지
  /* ── 화살표 둘 ── */
  const phase = (x, d = D0) => 360 * x / gap(d);                        // 어긋난 각(°)
  const arrow = (r, f) => sqrt(Math.max(0, 1 + r * r + 2 * r * cos(f * PI / 180)));   // 길이 1 과 r 인 두 화살표를 이은 길이
  const bright = (r, f) => arrow(r, f) ** 2;                            // 밝기 = 길이의 제곱
  const mean = (r, n = 720) => { let s = 0; for (let i = 0; i < n; i++) s += bright(r, 360 * (i + .5) / n); return s / n; };   // 어긋난 각을 고루 훑은 평균
  /* ── 슬릿의 폭 ── */
  const sinc2 = b => (abs(b) < 1e-7 ? 1 : (sin(b) / b) ** 2);
  const env = (x, a) => sinc2(PI * a * x / WL);                         // 슬릿 하나의 회절 무늬
  const comb = (x, d) => cos(PI * d * x / WL) ** 2;                     // 아주 좁은 두 슬릿의 줄무늬
  const real = (x, a, d) => env(x, a) * comb(x, d);
  const ratio = (a, d) => d / a;
  const missing = (a, d) => { const k = ratio(a, d), n = round(k); return abs(k - n) < 1e-6 ? n : 0; };   // 처음으로 빠지는 줄의 번호(없으면 0)
  const lines = (a, d) => 2 * ceil(ratio(a, d) - 1e-6) - 1;             // 덮개 안에 보이는 밝은 줄
  /* 폭을 n 조각으로 나눠 조각마다의 작은 화살표(길이 1/n)를 이어 붙인 점들. 가운데 조각이 똑바로(0°) 선다 */
  function chain(x, a, n = 12) {
    const all = 2 * PI * a * x / WL, P = [[0, 0]];
    for (let i = 0; i < n; i++) { const f = all * ((i + .5) / n - .5), p = P[i]; P.push([p[0] + cos(f) / n, p[1] + sin(f) / n]); }
    return P;
  }
  const api = {LAM, L, WL, D0, gap, cover, phase, arrow, bright, mean, env, comb, real, ratio, missing, lines, chain};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
