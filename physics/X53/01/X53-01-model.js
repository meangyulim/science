/* X53-01 고리 위의 입자: ① 고리에 드는 파장(경계 조건, 에너지, 벤젠) ② 고리에 꿴 선속(에너지가 밀리고 h/e 마다 되풀이)의 계산 모형.
   브라우저(window.X53_01)와 Node 테스트(tests/X53-01-model.test.cjs)에서 같이 쓴다.
   길이 nm, 에너지 eV(② 의 노선은 μeV), 선속은 h/e 를 한 칸으로. 전자는 고리 위에서만 움직이고 다른 힘은 받지 않는다.
   부호: 위에서 보아 시계 반대 방향으로 도는 것이 n > 0, 위에서 아래로 내려가는 선속이 Φ > 0.
   전자의 전하가 −e 라서 위로 향하는 선속 Φz 에는 (n + eΦz/h)² 이고, Φ = −Φz 로 적으면 (n − Φ/(h/e))² 이 된다 */
(function (root) {
  'use strict';
  const {PI, abs, round, cos, sin} = Math, TAU = 2 * PI;
  const H = 6.62607015e-34, HB = H / TAU, ME = 9.1093837e-31, Q = 1.602176634e-19, CL = 299792458;
  const E1 = r => HB * HB / (2 * ME * (r * 1e-9) ** 2) / Q;         // n = 1 의 에너지 eV
  const energy = (n, r, F = 0) => E1(r) * (n - F) ** 2;
  const around = r => TAU * r;
  const wave = (n, r) => (n ? around(r) / abs(n) : Infinity);       // 파장 nm
  const mom = (n, r) => HB * abs(n) / (r * 1e-9) * 1e24;            // 운동량의 크기 10⁻²⁴ kg·m/s
  const box = (n, L) => (n * H / (L * 1e-9)) ** 2 / (8 * ME) / Q;   // 길이 L 인 상자
  /* 한 바퀴 돌아왔을 때의 어긋남: cos(uφ) 가 처음 높이와 얼마나 다른가 */
  const miss = u => 1 - cos(TAU * u);
  /* 전자를 낮은 칸부터 두 개씩: 차례대로 들어가는 칸의 n */
  const fill = N => Array.from({length: N}, (_, i) => (i < 2 ? 0 : (k => (k % 2 ? -1 : 1) * (((i - 2) >> 2) + 1))((i - 2) % 4)));
  const total = (N, r) => fill(N).reduce((a, n) => a + energy(n, r), 0);
  /* 꽉 찬 칸에서 다음 칸으로(전자 4k + 2 개) 뛸 때의 에너지와 흡수하는 빛의 파장 nm */
  const gap = (r, N = 6) => { const k = (N - 2) / 4; return energy(k + 1, r) - energy(k, r); };
  const light = e => H * CL / (e * Q) * 1e9;
  const HE = H / Q;                                                 // 선속 한 칸 Wb
  const field = (F, r) => F * HE / (PI * (r * 1e-9) ** 2);          // 고리 안을 고르게 채울 때의 자기장 T
  const best = F => round(F), low = F => (F - round(F)) ** 2;       // 가장 낮은 칸의 n, 그 에너지(E₁ 배)
  /* 고리를 N 조각으로 자른 셈(경계 조건과 선속을 이웃 사이 위상으로): 원형 행렬의 고윳값, E₁ 배 */
  const chain = (n, F, N = 2000) => { const d = TAU / N; return (2 - 2 * cos((n - F) * d)) / (d * d); };
  const api = {H, HB, ME, Q, HE, E1, energy, around, wave, mom, box, miss, fill, total, gap, light, field, best, low, chain, sin};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X53_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
