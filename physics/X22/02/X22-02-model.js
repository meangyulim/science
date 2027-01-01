/* X22-02 동축 케이블: 심과 그물 사이의 전기장 · 전위 · 1 m 의 전기 용량. 브라우저(window.X22_02)와 Node 테스트(tests/X22-02-model.test.cjs)에서 같이 쓴다.
   길이 mm, 전압 kV, 전기장 kV/mm, 1 m 의 전기 용량 pF/m. a 는 심의 반지름, b 는 그물의 안쪽 반지름. 케이블은 아주 길고 그물은 빈틈없는 원통이라고 본다.
   공기는 1 mm 에 약 3 kV 에서 불꽃이 튄다고 본다(가는 심은 실제로 조금 더 버틴다) */
(function (root) {
  'use strict';
  const {log, PI, E: EUL} = Math;
  const V = 3, AIR = 3, K0 = 2 * PI * 8.854;                       // 2πε₀ = 55.6 pF/m
  const EPS = [1, 1.5, 2.3];                                       // 공기, 발포 폴리에틸렌, 폴리에틸렌
  const ln = (a, b) => log(b / a);
  const field = (a, b, r, v = V) => (r < a || r > b ? 0 : v / (r * ln(a, b)));     // 1/r
  const top = (a, b, v = V) => field(a, b, a, v);                  // 심 표면
  const pot = (a, b, r, v = V) => (r <= a ? v : r >= b ? 0 : v * ln(r, b) / ln(a, b));
  const best = b => b / EUL;                                       // 심 표면의 전기장이 가장 약한 굵기
  const cap = (er, a, b) => K0 * er / ln(a, b);
  /* 두 겹: a 에서 c 까지 e1, c 에서 b 까지 e2. 구간마다 ln/ε 를 더한다 */
  const cap2 = (e1, a, c, e2, b) => K0 / (ln(a, c) / e1 + ln(c, b) / e2);
  const field2 = (e1, a, c, e2, b, r, v = V) => cap2(e1, a, c, e2, b) / K0 * v / (r * (r < c ? e1 : e2));
  const part = (e1, a, c, e2, b, v = V) => { const q = cap2(e1, a, c, e2, b) / K0 * v; return [q * ln(a, c) / e1, q * ln(c, b) / e2]; };
  const plate = (er, a, b) => K0 * er * a / (b - a);               // 넓이 2πa, 간격 b − a 인 평행판
  /* 1/r 로 줄어드는 힘에 밀려 가만히 출발한 알갱이: u = r/r0, u'' = 1/u. 시각은 한 번만 셈해 둔다 */
  const TAB = (() => { const d = .002, L = [[0, 1]]; let u = 1, w = 0, t = 0; while (u < 34) { const a1 = 1 / u, um = u + w * d / 2, wm = w + a1 * d / 2, am = 1 / um; u += wm * d; w += am * d; t += d; L.push([t, u]); } return L; })();
  const look = (v, i, j) => { let a = 0, b = TAB.length - 1; if (v >= TAB[b][i]) return TAB[b][j]; while (b - a > 1) { const c = (a + b) >> 1; if (TAB[c][i] <= v) a = c; else b = c; } return TAB[a][j] + (TAB[b][j] - TAB[a][j]) * (v - TAB[a][i]) / (TAB[b][i] - TAB[a][i]); };
  const when = u => look(u, 1, 0), where = t => look(Math.max(0, t), 0, 1);
  const api = {V, AIR, K0, EPS, ln, field, top, pot, best, cap, cap2, field2, part, plate, when, where};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X22_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
