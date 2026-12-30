/* G2-02 대칭으로 구하는 전기장: 가우스 법칙으로 구슬 · 긴 전선 · 넓은 판의 전기장, 그리고 대전된 공의 안과 밖을 구한다.
   브라우저(window.G2_02)와 Node 테스트(tests/G2-02-model.test.cjs)에서 같이 쓴다.
   거리 cm, 넓이 m², 전하 nC, 전기장 N/C. k = 9×10⁹ N·m²/C² 이고 1/ε₀ = 4πk 로 맞춘다(1 nC 의 선속 113 N·m²/C).
   견주기 쉽게 세 모양 모두 1 nC 을 둘러싼다: 구슬은 1 nC, 전선은 1 m 에 1 nC, 판은 0.5 m² 에 1 nC(1 m² 에 2 nC) */
(function (root) {
  'use strict';
  const {PI} = Math;
  const K = 9e9, FLUX = 4 * PI * K * 1e-9, LEN = 1, PATCH = .5, R = 10;
  /* 전기력선이 뚫고 나가는 넓이: 구 전체, 원통의 옆면, 상자의 두 바닥 */
  const area = [r => 4 * PI * (r / 100) ** 2, r => 2 * PI * (r / 100) * LEN, () => 2 * PATCH];
  const field = (w, r, q = 1) => FLUX * q / area[w](r);
  /* 고르게 대전된 반지름 10 cm 공. w 0 속까지 찬 공, 1 속이 빈 껍질. 전체 1 nC */
  const within = (w, r) => (r >= R ? 1 : w ? 0 : (r / R) ** 3);
  const ball = (w, r) => (r < 1e-9 ? 0 : K * within(w, r) * 1e-9 / (r / 100) ** 2);
  /* 찬 공을 아주 작은 조각으로 나눠 직접 더한 전기장: 테스트에서 가우스 법칙의 답과 견준다 */
  function direct(w, r, n = 60) {
    let E = 0, V = 0;
    const x0 = r / 100, S = R / 100;
    for (let i = w ? n - 1 : 0; i < n; i++) {
      const a = w ? S : S * (i + .5) / n, dv = w ? 1 : a * a;
      for (let j = 0; j < n * 4; j++) { const c = -1 + 2 * (j + .5) / (n * 4), d2 = x0 * x0 + a * a - 2 * x0 * a * c; E += dv * (x0 - a * c) / d2 ** 1.5; V += dv; }
    }
    return K * 1e-9 * E / V;
  }
  /* 껍질 속의 한 점에서 가는 뿔을 양쪽으로 뻗었을 때 두 조각까지의 거리(cm). at 가운데에서 떨어진 거리, a 뿔의 방향 */
  function chord(at, a) { const b = at * Math.cos(a), s = Math.sqrt(R * R - at * at + b * b); return [s - b, s + b]; }
  const pair = (r = 1) => ({between: 2 * field(2, r), out: 0});                // 마주 놓은 +판과 −판
  /* 속까지 찬 공의 전하 64개: 반지름 r 안에 든 개수가 r³ 에 비례 */
  const DOTS = Array.from({length: 64}, (_, i) => { const u = R * ((i + .5) / 64) ** (1 / 3), z = 1 - 2 * ((i * .754878 + .31) % 1), a = i * 3.580412, q = Math.sqrt(1 - z * z); return [u * q * Math.cos(a), u * q * Math.sin(a), u * z]; });
  const api = {K, FLUX, LEN, PATCH, R, area, field, within, ball, direct, chord, pair, DOTS};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
