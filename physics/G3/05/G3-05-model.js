/* G3-05 회절격자: 슬릿 N 개의 화살표를 이어 붙인 합, 줄의 폭과 밝기, 격자가 꺾는 각과 두 색을 나누는 힘의 계산 모형. 브라우저(window.G3_05)와 Node 테스트(tests/G3-05-model.test.cjs)에서 같이 쓴다.
   이웃한 슬릿에서 온 빛이 어긋난 각 f 는 도(°), 슬릿 하나의 화살표 길이와 밝기는 1. 격자는 1 mm 에 새긴 줄 n, 줄 사이 간격 d 는 μm, 파장은 nm */
(function (root) {
  'use strict';
  const {PI, sin, cos, abs, asin, round, exp} = Math, RAD = PI / 180;
  const LIST = [2, 3, 4, 5, 6, 8, 10, 15, 20, 30, 50, 100], slits = q => LIST[Math.max(0, Math.min(LIST.length - 1, round(q)))];
  /* 화살표 N 개를 f 도씩 돌려 이어 붙인 길이 */
  const sum = (N, f) => { const a = sin(f * RAD / 2); return abs(a) < 1e-9 ? N : abs(sin(N * f * RAD / 2) / a); };
  const bright = (N, f) => sum(N, f) ** 2;
  const dark = N => 360 / N;                                               // 밝은 줄의 한가운데에서 첫 어둠까지
  const chain = (N, f) => { const p = [[0, 0]]; for (let i = 0; i < N; i++) { const [x, y] = p[i], a = -i * f * RAD; p.push([x + cos(a), y + sin(a)]); } return p; };
  /* ── 격자 ── */
  const gap = n => 1000 / n;                                               // μm
  const sine = (n, lam, m = 1) => m * lam / 1000 / gap(n);
  const angle = (n, lam, m = 1) => { const s = sine(n, lam, m); return s > 1 ? NaN : asin(s) / RAD; };
  const CD = 1.6, NA = [589, 589.6];                                       // CD 의 홈 사이 μm, 나트륨의 노란 두 줄 nm
  const need = (a, b, m = 1) => (a + b) / 2 / abs(a - b) / m;              // 두 색을 겨우 나누는 데 필요한 줄의 수
  /* 줄 N 개를 비춘 격자가 만든 빛 lam 의 무늬를, 파장으로 눈금을 매긴 자리 x(nm) 에서 잰 밝기(가장 밝을 때 1) */
  const line = (x, lam, N) => bright(N, 360 * x / lam) / N ** 2;
  const pair = (x, N) => line(x, NA[0], N) + line(x, NA[1], N);
  /* ── 여러 등의 빛띠(400~700 nm) ── */
  const hump = (l, c, w) => exp(-(((l - c) / w) ** 2)), H = [656.3, 486.1, 434, 410.2], SUN = [430.8, 486.1, 517.5, 527, 589.3, 656.3];
  const sun = l => .92 * SUN.reduce((k, c) => k * (1 - .85 * hump(l, c, 1.5)), 1);
  const sodium = l => hump(l, 589.3, 1.7);
  const hydrogen = l => H.reduce((k, c, i) => k + [1, .85, .6, .4][i] * hump(l, c, 1.7), 0);
  const led = l => Math.min(1, .95 * hump(l, 450, 13) + .8 * hump(l, 565, 72));
  const api = {LIST, slits, sum, bright, dark, chain, gap, sine, angle, CD, NA, need, line, pair, H, SUN, sun, sodium, hydrogen, led};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_05 = api;
})(typeof window !== 'undefined' ? window : globalThis);
