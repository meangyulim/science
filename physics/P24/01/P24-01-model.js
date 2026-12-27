/* P24-01 자성체: 자석 곁의 물질과 전자석 기중기의 계산 모형. 브라우저(window.P24_01)와 Node 테스트(tests/P24-01-model.test.cjs)에서 같이 쓴다.
   단위 T·A/m·N. 조각은 1 cm³ 이고, 자석의 자기장은 5 cm 멀어질 때마다 약 3분의 1 이 된다고 본다.
   자화율(20 ℃, SI): 알루미늄 +2.2×10⁻⁵, 구리 −9.6×10⁻⁶. 철이 모두 줄 섰을 때의 자화 1.71×10⁶ A/m */
(function (root) {
  'use strict';
  const MU0 = 4 * Math.PI * 1e-7, MS = 1.71e6, CHI = [null, 2.2e-5, -9.6e-6], FAR = 0.05, VOL = 1e-6;
  const FULL = MU0 * MS / 3;                                     // 공 모양 철이 모두 줄 서는 바깥 자기장(약 0.72 T)
  /* 자화(A/m). 철은 곧 모두 줄 서서 더 늘지 않고, 나머지는 자기장에 비례한다. (−)는 자석과 반대 방향 */
  const magnet = (kind, B) => (kind === 0 ? MS * Math.min(1, B / FULL) : CHI[kind] * B / MU0);
  const line = (kind, B) => magnet(kind, B) / MS * 1e6;          // 모두 줄 선 철을 100만으로 잡은 값
  const force = (kind, B) => magnet(kind, B) * (B / FAR) * VOL;  // 자화 × 자기장이 변하는 정도 × 부피. (−)는 밀려남
  const field = d => Math.exp(-d / (FAR * 100));                 // 자석 앞 d cm 의 자기장
  const away = B => (B > 0 ? -FAR * 100 * Math.log(B) : 99);     // 그 자기장이 되는 거리(cm)
  /* 전자석 기중기: 40 A 에서 심이 모두 줄 선다. 당기는 힘은 자석의 세기의 제곱에 비례한다 */
  const SAT = 40, TOP = 2, KEEP = [.01, .9];
  const core = I => 100 * Math.min(1, I / SAT);                  // 심이 자석이 된 정도(%)
  const lift = p => TOP * (p / 100) ** 2;                        // 들 수 있는 고철(t)
  const left = (kind, I) => core(I) * KEEP[kind];                // 전류를 끊은 뒤 남은 정도(%). 0 연철, 1 자석용 합금
  /* 반자성체가 떠오르는 데 필요한 B × (B 가 변하는 정도) (T²/m) */
  const hover = (rho, chi, g = 9.8) => rho * g * MU0 / Math.abs(chi);
  const api = {MU0, MS, CHI, FULL, SAT, TOP, KEEP, magnet, line, force, field, away, core, lift, left, hover};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P24_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
