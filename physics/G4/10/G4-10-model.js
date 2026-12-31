/* G4-10 무한 퍼텐셜 상자: 벽을 넘을 수 없는 상자 속 전자의 파장, 운동량, 에너지와 내놓는 빛. 브라우저(window.G4_10)와 Node 테스트(tests/G4-10-model.test.cjs)에서 같이 쓴다.
   길이는 nm, 에너지는 eV, 운동량은 10⁻²⁵ kg·m/s. 벽에서 파동 함수가 0 이라 반 파장이 n 개 들어맞는다: λ = 2L/n, E = n²h²/8mL² */
(function (root) {
  'use strict';
  const H = 6.62607e-34, HB = H / (2 * Math.PI), ME = 9.10938e-31, EV = 1.602177e-19, HC = 1239.84, {sqrt, sin, cos, PI} = Math;
  const lam = (n, L) => 2 * L / n;                                            // 들어맞는 물결의 파장
  const mom = (n, L) => H / (lam(n, L) * 1e-9) / 1e-25;                       // p = h/λ
  const energy = (n, L, m = ME) => n * n * H * H / (8 * m * (L * 1e-9) ** 2) / EV;
  const psi = (n, L, x) => (x < 0 || x > L ? 0 : sqrt(2 / L) * sin(n * PI * x / L));
  const rho = (n, L, x) => psi(n, L, x) ** 2;
  /* a 와 b 사이에서 찾을 확률 */
  const chance = (n, L, a, b) => { const F = x => x / L - sin(2 * n * PI * x / L) / (2 * n * PI); return F(b) - F(a); };
  /* 위치와 운동량의 퍼짐(표준 편차): 운동량은 +p 와 −p 가 반반이라 퍼짐이 곧 p 다 */
  const dx = (n, L) => L * sqrt(1 / 12 - 1 / (2 * n * n * PI * PI));
  const product = n => dx(n, 1) * 1e-9 * mom(n, 1) * 1e-25 / HB;              // Δx·Δp (ħ 를 단위로). 너비와 상관없다
  /* ── 빛 ── */
  const gap = (n, L) => energy(n + 1, L) - energy(n, L);                      // 바로 위 계단에서 내려올 때 내놓는 에너지
  const nm = E => HC / E;                                                     // 광자의 파장
  const freq = E => E * EV / H;                                               // 광자의 진동수(Hz)
  const need = (n, wl) => sqrt((2 * n + 1) * energy(1, 1) / (HC / wl));       // 그 파장이 나오는 너비
  /* 1번과 2번 모양이 반반 섞였을 때의 확률 밀도. ph 는 두 모양의 어긋난 정도(빛의 진동수로 돈다) */
  const slosh = (L, x, ph) => { const a = psi(1, L, x), b = psi(2, L, x); return (a * a + b * b) / 2 + a * b * cos(ph); };
  const center = (L, ph) => L / 2 - 16 * L / (9 * PI * PI) * cos(ph);
  /* 긴 탄소 사슬 색소: 탄소 c 개, 양 끝에 질소. 결합 c + 1 개와 양 끝으로 조금 넘친 길이를 상자로 보고, 전자 c + 3 개를 둘씩 채운다 */
  const DYE = [[3, 309], [5, 409], [7, 512]], BOND = .139, END = .22;         // 실제로 잰 흡수 파장(nm), 결합 길이, 양 끝에서 넘친 길이의 합(모형 값)
  const dye = c => { const L = (c + 1) * BOND + END, n = (c + 3) / 2; return {L, n, E: gap(n, L), nm: nm(gap(n, L))}; };
  /* 1 g 구슬을 10 cm 상자에 넣었을 때 가장 느린 속력(m/s) */
  const beadV = (m = 1e-3, L = .1) => H / (2 * m * L);
  const api = {H, HB, ME, EV, HC, lam, mom, energy, psi, rho, chance, dx, product, gap, nm, freq, need, slosh, center, DYE, BOND, END, dye, beadV};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_10 = api;
})(typeof window !== 'undefined' ? window : globalThis);
