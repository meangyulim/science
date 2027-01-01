/* X53-05 사다리 연산자의 계산 모형. 브라우저(window.X53_05)와 Node 테스트(tests/X53-05-model.test.cjs)에서 같이 쓴다.
   길이는 x₀ = √(ħ/mω) 를 1 로 잰다(q = x/x₀). a = (q + d/dq)/√2, a† = (q − d/dq)/√2 */
(function (root) {
  'use strict';
  const {sqrt, exp, cos, PI, max, abs} = Math;
  /* n 번 칸의 파동 함수. 확률의 합이 1 이 되게 맞춘 것을 점화식으로 셈한다 */
  const psi = (n, q) => {
    if (n < 0) return 0;
    let a = 0, b = PI ** -.25 * exp(-q * q / 2);
    for (let k = 0; k < n; k++) { const c = sqrt(2 / (k + 1)) * q * b - sqrt(k / (k + 1)) * a; a = b; b = c; }
    return b;
  };
  const slope = (n, q) => (n > 0 ? sqrt(2 * n) * psi(n - 1, q) : 0) - q * psi(n, q);   // 기울기
  const mul = (n, q) => q * psi(n, q);                                                // x 를 곱한 것
  const up = (n, q) => (mul(n, q) - slope(n, q)) / sqrt(2), down = (n, q) => (mul(n, q) + slope(n, q)) / sqrt(2);
  const size = (n, op) => sqrt(op ? n : n + 1);        // op 0 올리기, 1 내리기
  const next = (n, op) => (op ? n - 1 : n + 1);
  const energy = n => (n < 0 ? 0 : n + .5);             // ħω
  const link = (i, j) => (abs(i - j) === 1 ? sqrt(max(i, j) / 2) : 0);   // x 를 사이에 둔 겹침(x₀)
  const back = n => 2 * n + 1;                          // 두 번 옮겨 제자리로 오는 몫의 합
  const x2 = (n, L = 1) => back(n) / 2 * L * L;         // ⟨x²⟩
  /* 결맞은 상태: 내림 연산을 해도 모양이 그대로이고 α 배가 된다. 확률은 폭이 그대로인 종 */
  const coh = (q, al, t) => exp(-((q - sqrt(2) * al * cos(t)) ** 2)) / sqrt(PI);
  const share = (k, al) => { let p = exp(-al * al); for (let i = 1; i <= k; i++) p *= al * al / i; return p; };
  const beat = (q, t) => (psi(0, q) ** 2 + psi(1, q) ** 2) / 2 + psi(0, q) * psi(1, q) * cos(t);   // (ψ₀ + ψ₁)/√2 의 확률
  const api = {psi, slope, mul, up, down, size, next, energy, link, back, x2, coh, share, beat};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X53_05 = api;
})(typeof window !== 'undefined' ? window : globalThis);
