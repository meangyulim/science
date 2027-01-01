/* X31-02 맥스웰 관계식: 이상적인 고무줄과 기체의 계산 모형. 브라우저(window.X31_02)와 Node 테스트(tests/X31-02-model.test.cjs)에서 같이 쓴다.
   고무줄: 원래 길이 10 cm. 당기는 힘이 사슬의 모양 수에서만 나온다고 본다(힘이 절대 온도에 비례). 길이 cm · 힘 N · 엔트로피 mJ/K.
   기체: 1몰. 이상 기체와 반데르발스 이산화 탄소. 부피 L · 압력 kPa · 온도 K · 엔트로피 J/K (1 kPa·L = 1 J) */
(function (root) {
  'use strict';
  const {log, exp} = Math;
  const T0 = 300, L0 = 10, F0 = 2 /* N */, CL = 875 /* 길이를 고정한 고무줄의 열용량 mJ/K */;
  const lam = L => L / L0, pull = l => l - 1 / (l * l);
  const force = (L, T) => F0 * T / T0 * pull(lam(L));
  const shape = L => -F0 * L0 * 10 / T0 * (lam(L) ** 2 + 2 / lam(L) - 3) / 2;   // 사슬의 모양에서 줄어든 엔트로피(mJ/K). N·cm = 10 mJ
  const coef = L => 1000 * force(L, T0) / T0;                       // 1 K 마다 세지는 힘(mN/K) = 1 m 마다 줄어드는 엔트로피(mJ/K/m)
  const warm = (L, T = T0, from = L0) => T * exp((shape(from) - shape(L)) / CL);   // 열이 드나들 새 없이 from 에서 L 로 늘인 뒤의 온도
  const stretchHeat = (a, b, T) => T * (shape(a) - shape(b));       // 온도를 두고 늘일 때 내놓는 열(mJ)
  /* 힘 f 로 당겨진 고무줄의 온도 T 에서의 길이 */
  const hang = (f, T) => { let a = 1, b = 8; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (F0 * T / T0 * pull(c) < f) a = c; else b = c; } return (a + b) / 2 * L0; };
  /* 마디 n 개가 앞이나 뒤로만 놓이는 사슬에서 끝이 x 마디 앞에 있는 모양의 수 */
  const ways = (n, x) => { const k = (n - x) / 2; if (k < 0 || k % 1) return 0; let w = 1; for (let i = 1; i <= k; i++) w = w * (n - k + i) / i; return Math.round(w); };

  const R = 8.314, A = 364, B = .0427;                              // 이산화 탄소 a(kPa·L²/mol²), b(L/mol)
  const press = (V, T, g) => (g ? R * T / (V - B) - A / (V * V) : R * T / V);
  const slope = (V, g) => R / (V - (g ? B : 0));                    // 부피를 막고 1 K 올릴 때의 압력 (kPa/K)
  const gain = (V, g) => R / (V - (g ? B : 0));                     // 온도를 두고 1 L 늘릴 때의 엔트로피 (J/K/L), S = R ln(V − b) 의 기울기
  const S = (V, g) => R * log(V - (g ? B : 0));
  const inner = (V, T, g) => T * slope(V, g) - press(V, T, g);      // 온도를 두고 1 L 늘릴 때 느는 내부 에너지 (J/L)
  const loop = (V1, V2, T1, T2) => R * (T2 - T1) * log(V2 / V1);    // 이상 기체가 두 온도와 두 부피 사이를 한 바퀴 돌 때 한 일
  const api = {T0, L0, F0, CL, force, shape, coef, warm, stretchHeat, hang, ways, R, A, B, press, slope, gain, S, inner, loop};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X31_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
