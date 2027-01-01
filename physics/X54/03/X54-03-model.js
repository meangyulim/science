/* X54-03 스핀 ½ 의 계산 모형. 브라우저(window.X54_03)와 Node 테스트(tests/X54-03-model.test.cjs)에서 같이 쓴다.
   1부: 길이 3.5 cm 의 고르지 않은 자석을 지나는 은 원자. 기울기 G 는 T/cm, 속력 v 는 m/s, 거리는 mm. 스크린은 자석 바로 뒤에 있다.
   2부: 스핀 ½ 의 상태는 복소수 둘 [위, 아래]. 각은 z 축에서 x 축 쪽으로 기울인 각(도) */
(function (root) {
  'use strict';
  const {sin, cos, sqrt, PI, hypot} = Math, RAD = PI / 180;
  const MUB = 9.2740100783e-24, U = 1.66053906660e-27, MAG = 107.8682 * U, L = .035, HBAR = 1.054571817e-34;
  /* ── 1부 ── */
  const force = (G, c = 1) => MUB * G * 100 * c;              // N. c 는 작은 자석이 기운 각의 cos(고전), 스핀 ½ 은 ±1 뿐
  const time = v => L / v;                                     // s
  const bend = (G, v, c = 1) => force(G, c) / MAG * time(v) ** 2 / 2 * 1e3;   // 한쪽으로 휜 거리 mm
  const split = (G, v) => 2 * bend(G, v);                      // 두 줄 사이 mm = μB (dB/dz) L² / (M v²)
  const lines = s => Math.round(2 * s + 1);                    // 스핀 s 가 갈라지는 줄의 수
  /* ── 2부 ── 복소수는 [실수, 허수] */
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]], add = (a, b) => [a[0] + b[0], a[1] + b[1]], abs2 = a => a[0] * a[0] + a[1] * a[1], conj = a => [a[0], -a[1]];
  const o = [0, 0], e = [1, 0], i = [0, 1], n = [-1, 0], ni = [0, -1];
  const PAULI = {x: [[o, e], [e, o]], y: [[o, ni], [i, o]], z: [[e, o], [o, n]]};
  const act = (A, s) => A.map(r => add(mul(r[0], s[0]), mul(r[1], s[1])));
  const dot = (a, b) => add(mul(conj(a[0]), b[0]), mul(conj(a[1]), b[1]));
  const plus = d => [[cos(d * RAD / 2), 0], [sin(d * RAD / 2), 0]], minus = d => [[-sin(d * RAD / 2), 0], [cos(d * RAD / 2), 0]];
  const sigma = d => [[[cos(d * RAD), 0], [sin(d * RAD), 0]], [[sin(d * RAD), 0], [-cos(d * RAD), 0]]];   // 기울인 방향의 행렬 σz cos + σx sin
  const EIG = {x: [[[1 / sqrt(2), 0], [1 / sqrt(2), 0]], [[1 / sqrt(2), 0], [-1 / sqrt(2), 0]]], y: [[[1 / sqrt(2), 0], [0, 1 / sqrt(2)]], [[1 / sqrt(2), 0], [0, -1 / sqrt(2)]]], z: [[e, o], [o, e]]};
  const turn = (d, s) => { const c = cos(d * RAD / 2), q = sin(d * RAD / 2); return [add(mul([c, 0], s[0]), mul([-q, 0], s[1])), add(mul([q, 0], s[0]), mul([c, 0], s[1]))]; };   // y 축 둘레로 d 도 돌리기
  const amp = d => cos(d * RAD / 2);                           // 기울인 자석의 위 성분
  const up = d => amp(d) ** 2, down = d => sin(d * RAD / 2) ** 2;
  /* 첫 자석에서 위로 나온 원자를 1 로 보고, 자석 k 개를 지난 끝의 [위, 아래]. 셋이면 셋째는 다시 z 방향 */
  const chain = (d, k) => (k < 3 ? [up(d), down(d)] : [up(d) * up(d), up(d) * down(d)]);
  /* 늘 같은 난수: 몇 번째 원자의 몇 번째 재기 */
  const roll = (k, j = 0) => { let x = (k * 2654435761 + j * 40503 * 65537 + 1013904223) >>> 0; x ^= x >>> 15; x = Math.imul(x, 2246822519) >>> 0; x ^= x >>> 13; x = Math.imul(x, 3266489917) >>> 0; x ^= x >>> 16; return (x >>> 0) / 4294967296; };
  const api = {MUB, MAG, L, HBAR, force, time, bend, split, lines, PAULI, EIG, act, dot, abs2, plus, minus, sigma, turn, amp, up, down, chain, roll, norm: s => hypot(...s[0], ...s[1])};
  if (typeof module === 'object' && module.exports) module.exports = api; else root.X54_03 = api;
})(typeof window === 'object' ? window : globalThis);
