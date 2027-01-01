/* X32-01 상태 수와 온도: 계산 모형. 브라우저(window.X32_01)와 Node 테스트(tests/X32-01-model.test.cjs)에서 같이 쓴다.
   원자마다 한 방향으로만 떠는 진동자(아인슈타인 고체)로 보고, 에너지는 크기가 같은 알갱이로 센다(영점 에너지는 빼고 센다).
   원자 N 개가 알갱이 q 개를 나누는 방법: Ω = (q+N−1)!/(q!(N−1)!). 엔트로피는 k 를 단위로 잰 ln Ω.
   온도는 큰 수의 어림(스털링)으로 1/T = (k/ε) ln(1 + N/q). 알갱이 하나 ε 은 k × 208 K (약 0.018 eV)로 잡았다 */
(function (root) {
  'use strict';
  const {log, exp, sqrt, PI, round, max, min} = Math;
  const TH = 208, KB = 8.617333e-5;
  const choose = (n, r) => { let v = 1; for (let i = 1; i <= r; i++) v = v * (n - r + i) / i; return round(v); };
  const ways = (N, q) => (q < 0 ? 0 : choose(q + N - 1, min(q, N - 1)));
  const all = (L, R, q) => Array.from({length: q + 1}, (_, a) => ways(L, a) * ways(R, q - a));          // 왼쪽이 a 개일 때마다의 방법의 수
  const top = (L, R, q) => { const v = all(L, R, q); return v.indexOf(max(...v)); };
  /* 나누는 방법을 모두 늘어놓는다 */
  const list = (N, q) => (N === 1 ? [[q]] : Array.from({length: q + 1}, (_, i) => list(N - 1, i).map(r => [q - i, ...r])).flat());
  /* ln Γ (란초스). 정수가 아닌 값에서도 매끄럽다 */
  const LG = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
  const lg = x => { if (x < .5) return log(PI / Math.abs(Math.sin(PI * x))) - lg(1 - x); x -= 1; let a = .99999999999980993; const t = x + 7.5; LG.forEach((c, i) => { a += c / (x + i + 1); }); return .5 * log(2 * PI) + (x + .5) * log(t) - t + log(a); };
  const S = (N, q) => lg(q + N) - lg(q + 1) - lg(N);                       // ln Ω
  const gain = (N, q) => (q + N) / (q + 1);                                // 한 알 더 받으면 방법이 몇 배
  const lose = (N, q) => q / (q + N - 1);                                  // 한 알 잃으면 몇 배
  const T = (N, q) => TH / log(1 + N / q);                                 // K
  const meet = (A, B, Q) => Q * A / (A + B);                               // 온도가 같아지는 나눔
  /* 크기가 같은 두 덩어리(원자마다 평균 한 알)에서 나눔이 흩어진 정도를 전체 알갱이 수로 나눈 값 */
  const width = N => 1 / (2 * sqrt(N));
  const shape = (N, f) => exp(S(N, 2 * N * f) + S(N, 2 * N * (1 - f)) - 2 * S(N, N));   // 가장 높은 자리를 1 로
  /* 열의 흐름: 온도 차에 비례하는 빠르기로 건너간다. [왼쪽 에너지] 를 dt 마다 */
  const relax = (A, B, Q, a0, c, dt, n) => { const P = [a0]; let a = a0; for (let i = 0; i < n; i++) { for (let j = 0; j < 4; j++) a -= c * (T(A, a) - T(B, Q - a)) * dt / 4; P.push(a); } return P; };
  /* 움직이는 벽: 온도가 같은 두 기체(알갱이 A, B 개)가 부피 1 을 나눈다. x 는 왼쪽의 몫. 미는 힘은 압력 차 */
  const wall = (A, B, x0, k, c, dt, n) => { const P = [x0]; let x = x0, v = 0; for (let i = 0; i < n; i++) { for (let j = 0; j < 8; j++) { v += (k * (A / x - B / (1 - x)) - c * v) * dt / 8; x += v * dt / 8; } P.push(x); } return P; };
  /* 진동자 하나의 평균 에너지(ε 단위), t = kT/ε */
  const mean = t => 1 / (exp(1 / t) - 1);
  const digits = (N, q) => { let v = 1n; const r = BigInt(Math.min(q, N - 1)), n = BigInt(q + N - 1); for (let i = 1n; i <= r; i++) v = v * (n - r + i) / i; return v; };
  const api = {TH, KB, choose, ways, all, top, list, S, gain, lose, T, meet, width, shape, relax, wall, mean, digits};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X32_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
