/* E35-01 별의 핵융합: 수소가 헬륨으로 합쳐질 때 줄어드는 질량과 나오는 에너지, 별의 질량과 수명. 브라우저(window.E35_01)와 Node 테스트(tests/E35-01-model.test.cjs)에서 같이 쓴다.
   원자 질량은 u, 온도는 만 K, 수소의 양은 10^p g(p = 0~6). 원자 질량으로 셈하면 양전자가 전자와 만나 사라지며 내는 에너지까지 들어간다 */
(function (root) {
  'use strict';
  const C = 2.998e8, KB = 1.381e-23, MP = 1.6726e-27, KE2 = 2.307e-28;
  const MH = 1.007825, MHE = 4.002602, FRAC = (4 * MH - MHE) / (4 * MH);
  const NEED = 1000;                                                          // 수소 핵융합이 본격으로 일어나는 온도(만 K)
  const fused = T => T >= NEED;
  const grams = p => 10 ** p;
  const lost = (p, T = 1500) => (fused(T) ? grams(p) * FRAC : 0);             // 줄어든 질량(g)
  const energy = g => g / 1000 * C * C;                                       // 줄어든 질량(g) → J
  const COAL = 2.58e7;                                                        // 석탄 1 kg 을 태운 열(J)
  const coal = E => E / COAL / 1000;                                          // 톤
  const HOME = 300 * 12 * 3.6e6;                                              // 한 달에 300 kWh 쓰는 집의 1년(J)
  const homes = E => E / HOME;
  const speed = T => Math.sqrt(3 * KB * T * 1e4 / MP) / 1000;                 // 양성자의 빠르기(km/s)
  const near = T => KE2 / (3 * KB * T * 1e4) / 1e-15;                         // 그 빠르기로 정면으로 달려들 때 다가가는 거리(10⁻¹⁵ m)
  /* 태양 */
  const SUN = {L: 3.828e26, M: 1.989e30, R: 1.496e11};
  const sunLoss = SUN.L / (C * C) / 1000;                                     // 1초에 줄어드는 질량(톤)
  const sunBurn = sunLoss / FRAC;                                             // 1초에 합쳐지는 수소(톤)
  const sunRay = SUN.R / C;                                                   // 빛이 지구까지 오는 시간(초)
  const sunCoal = SUN.M * COAL / SUN.L / 3.156e7;                             // 태양이 석탄이라면 타는 햇수
  /* 주계열성의 대푯값: 질량, 밝기, 겉 온도(K), 반지름 (태양 = 1) */
  const TAB = [[.21, .0079, 3120, .32], [.47, .063, 3920, .63], [.69, .16, 4410, .74], [.78, .4, 5240, .85], [.93, .79, 5610, .93], [1, 1, 5780, 1], [1.1, 1.26, 5920, 1.05], [1.3, 2.5, 6540, 1.2], [1.7, 6, 7240, 1.3], [2.1, 20, 8620, 1.7], [3.2, 80, 10800, 2.5], [6.5, 800, 16400, 3.8], [18, 20000, 30000, 7.4]];
  const CORE = [[.5, 900], [1, 1500], [2, 2100], [5, 2700], [10, 3100]];       // 중심 온도(만 K)의 대략값
  const read = (T, k) => M => { let i = 0; while (i < T.length - 2 && M > T[i + 1][0]) i++; const a = T[i], b = T[i + 1], q = Math.log(M / a[0]) / Math.log(b[0] / a[0]); return a[k] * (b[k] / a[k]) ** q; };
  const bright = read(TAB, 1), skin = read(TAB, 2), radius = read(TAB, 3), core = read(CORE, 1);
  const life = M => 100 * M / bright(M);                                      // 억 년. 태양은 약 100억 년
  /* 막대의 칸 → 질량. 칸 사이는 비율로 잇는다 */
  const STEP = [.5, 1, 2, 5, 10];
  const mass = i => { const a = Math.max(0, Math.min(3, Math.floor(i))); return STEP[a] * (STEP[a + 1] / STEP[a]) ** (i - a); };
  const api = {C, MH, MHE, FRAC, NEED, fused, grams, lost, energy, coal, homes, speed, near, SUN, sunLoss, sunBurn, sunRay, sunCoal, STEP, mass, bright, skin, radius, core, life};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E35_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
