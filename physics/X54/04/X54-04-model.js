/* X54-04 각운동량의 합성: ① 두 각운동량을 더해 나오는 j 와 상태 수, 스핀 ½ 둘, 수소의 21 cm 전파 ② 나트륨의 노란 두 줄(L·S)의 계산 모형.
   브라우저(window.X54_04)와 Node 테스트(tests/X54-04-model.test.cjs)에서 같이 쓴다.
   각운동량은 ħ 의 몇 배, L·S 는 ħ², 각은 도, 파장은 nm(공기에서 잰 값), 진동수는 MHz, 온도는 K */
(function (root) {
  'use strict';
  const {abs, round, sqrt, acos, exp, min, max, PI} = Math;
  const H = 6.62607015e-34, QE = 1.602176634e-19, CL = 299792458, KB = 1.380649e-23, HC = H * CL / QE * 1e9;   // HC: eV·nm
  const half = x => round(2 * x) / 2;
  const len = j => sqrt(j * (j + 1));
  const js = (a, b) => { const q = []; for (let j = abs(a - b); j <= a + b + 1e-9; j++) q.push(j); return q; };   // 나올 수 있는 j
  const kinds = (a, b) => round(2 * min(a, b)) + 1;
  const states = (a, b) => round(2 * a + 1) * round(2 * b + 1);
  const split = (a, b) => js(a, b).map(j => round(2 * j + 1)).reverse();                                          // 큰 j 부터 상태 수
  const dot = (a, b, j) => (j * (j + 1) - a * (a + 1) - b * (b + 1)) / 2;                                         // j₁·j₂ ÷ ħ²
  const angle = (a, b, j) => acos(max(-1, min(1, dot(a, b, j) / (len(a) * len(b))))) * 180 / PI;                 // 두 화살 사이의 각
  /* 두 스핀 ½ 의 S² 행렬(단위 ħ²). 차례는 ↑↑, ↑↓, ↓↑, ↓↓. S² = 3/2 + 2 s₁·s₂ 를 파울리 행렬로 셈한다 */
  const SX = [[0, .5], [.5, 0]], SY = [[0, -.5], [.5, 0]], SZ = [[.5, 0], [0, -.5]];                              // SY 는 i 를 뺀 값(둘을 곱하면 i² = −1)
  const kron = (A, B) => Array.from({length: 4}, (_, r) => Array.from({length: 4}, (_, c) => A[r >> 1][c >> 1] * B[r & 1][c & 1]));
  const S2 = () => { const x = kron(SX, SX), y = kron(SY, SY), z = kron(SZ, SZ); return x.map((q, r) => q.map((v, c) => (r === c ? 1.5 : 0) + 2 * (v - y[r][c] + z[r][c]))); };
  const Q = Math.SQRT1_2, TRIP = [0, Q, Q, 0], SING = [0, Q, -Q, 0];
  /* 두 스핀을 모두 옆(x)으로 재었을 때 같은 쪽이 나올 확률 */
  const same = v => { const a = [[Q, Q], [Q, -Q]]; let p = 0; for (const u of a) { let s = 0; for (let i = 0; i < 4; i++) s += u[i >> 1] * u[i & 1] * v[i]; p += s * s; } return p; };
  /* 수소의 21 cm 전파 */
  const NU = 1420.405751768, cm = CL / (NU * 1e6) * 100, micro = H * NU * 1e6 / QE * 1e6;                          // µeV
  const warm = T => { const q = 3 * exp(-H * NU * 1e6 / (KB * T)); return q / (1 + q); };                          // 나란한 쪽(상태 셋)에 있는 몫
  /* 스핀–궤도: s = ½ */
  const jOf = (l, up) => (up ? l + .5 : abs(l - .5));
  const LS = (l, up) => (l ? dot(l, .5, jOf(l, up)) : 0);
  const num2 = (l, up) => round(2 * jOf(l, up) + 1);
  /* 나트륨의 D 선 */
  const D2 = 588.995, D1 = 589.592, eV = nm => HC / nm, gap = (eV(D2) - eV(D1)) * 1000;                          // meV
  const api = {HC, half, len, js, kinds, states, split, dot, angle, S2, TRIP, SING, same, NU, cm, micro, warm, jOf, LS, num2, D2, D1, eV, gap};
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.X54_04 = api;
})(typeof window === 'undefined' ? globalThis : window);
