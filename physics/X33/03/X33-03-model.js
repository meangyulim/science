/* X33-03 플랑크 복사와 별의 온도: ① 상자 속 빛의 방법을 세고 평균 에너지를 곱한다 ② 별의 온도에서 행성의 온도까지의 계산 모형.
   브라우저(window.X33_03)와 Node 테스트(tests/X33-03-model.test.cjs)에서 같이 쓴다.
   ① 진동수 f 는 10¹⁴ Hz, 에너지 eV. 한 변 1 μm 인 상자와 10¹⁴ Hz 너비로 센다
   ② 별의 크기는 태양과 같게, 별과 행성은 흑체로 본다(행성은 햇빛의 a 만큼을 되비친다). 거리 AU, 온도 K */
(function (root) {
  'use strict';
  const {PI, exp, sqrt, max, min, floor, hypot} = Math;
  const H = 6.62607015e-34, CC = 299792458, KB = 1.380649e-23, Q = 1.602176634e-19, SIG = 5.670374419e-8, WIEN = 2.897771955e6;
  const RSUN = 6.957e8, AU = 1.495978707e11, TSUN = 5772;

  /* ── 1. 모드 세기 ── */
  const hf = f => H * f * 1e14 / Q, kT = T => KB * T / Q;                           // eV
  const ways = f => 8 * PI * (f * 1e14) ** 2 / CC ** 3 * 1e14 * 1e-18;              // 1 μm³, 10¹⁴ Hz 마다
  const each = (f, T) => { const x = hf(f) / kT(T); return x < 1e-9 ? kT(T) : hf(f) / (exp(min(700, x)) - 1); };
  const many = (f, T) => 1 / (exp(min(700, hf(f) / kT(T))) - 1);                    // 모드 하나의 평균 광자 수
  const dens = (f, T) => ways(f) * each(f, T);                                      // eV (1 μm³, 10¹⁴ Hz 마다)
  const XP = 2.821439372, top = T => XP * kT(T) * Q / H / 1e14;                     // 진동수로 나눈 봉우리 10¹⁴ Hz
  const energy = T => 4 * SIG / CC * T ** 4;                                        // J/m³
  /* 한 변이 L 인 상자의 정상파를 하나하나 센다. 진동수는 √(a² + b² + c²) 에 비례. 0 이 하나면 한 가지, 없으면 두 가지(편광) */
  const count = (R, w = 1) => {
    const N = new Array(floor(R / w)).fill(0);
    for (let a = 0; a <= R; a++) for (let b = 0; b <= R; b++) for (let c = 0; c <= R; c++) { const z = (a === 0) + (b === 0) + (c === 0); if (z > 1) continue; const k = floor(hypot(a, b, c) / w); if (k < N.length) N[k] += z ? 1 : 2; }
    return N;
  };
  /* 파장(nm)으로 나눈 세기. 진동수로 나눈 것과 넓이는 같고 봉우리의 자리는 다르다 */
  const byLam = (L, T) => { const f = CC / (L * 1e-9) / 1e14; return dens(f, T) * f / L; };      // eV/μm³/nm

  /* ── 2. 별과 행성 ── */
  const peak = T => WIEN / T;                                                       // nm
  const flux = T => SIG * T ** 4;                                                   // 별 표면 1 m² 에서 W
  const sun = (T, d) => flux(T) * (RSUN / (d * AU)) ** 2;                           // 행성에 닿는 W/m²
  const even = (T, d, a) => (sun(T, d) * (1 - a) / 4 / SIG) ** .25;                 // 평형 온도 K
  const far = (T, a, Te) => (T / Te) ** 2 * sqrt(1 - a) * RSUN / (2 * AU);          // 평형 온도가 Te 인 거리 AU
  const lum = (t, r) => t ** 4 * r * r;                                             // 태양을 1 로 본 밝기(온도와 반지름도 태양의 배수)
  /* 적외선의 e 만큼을 붙잡아 위아래로 되쏘는 공기 한 층이 있을 때 땅의 온도 */
  const green = (Te, e) => Te * (1 - e / 2) ** -.25, AIR = .778;
  /* 데워지고 식는 행성: 처음 온도에서 1초마다 C dT/dt = 받는 것 − σT⁴. 시간은 τ = CT/4σT⁴ 를 1 로 */
  const relax = (T0, Te, n, dt) => { const L = [T0]; let T = T0; for (let i = 0; i < n; i++) { const F = x => Te / 4 * (1 - (x / Te) ** 4), a = F(T), b = F(T + a * dt / 2); T += b * dt; L.push(T); } return L; };

  /* ── 눈에 보이는 색: 플랑크 곡선 × CIE 1931 색 맞춤 함수(Wyman 외 2013의 가우스 근사) ── */
  const C2 = H * CC / KB * 1e9, spec = (L, T) => 1e15 / L ** 5 / (exp(min(700, C2 / (L * T))) - 1);
  const lobe = (L, m, a, b) => exp(-.5 * ((L - m) / (L < m ? a : b)) ** 2);
  const cmf = L => [1.056 * lobe(L, 599.8, 37.9, 31) + .362 * lobe(L, 442, 16, 26.7) - .065 * lobe(L, 501.1, 20.4, 26.2), .821 * lobe(L, 568.8, 46.9, 40.5) + .286 * lobe(L, 530.9, 16.3, 31.1), 1.217 * lobe(L, 437, 11.8, 36) + .681 * lobe(L, 459, 26, 13.8)];
  const rgb = ([X, Y, Z], wash = 0) => { const q = [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z], lo = min(0, ...q), v = q.map(a => a - lo * wash), m = max(...v, 1e-300); return v.map(a => { const k = max(0, a) / m; return 255 * (k <= .0031308 ? 12.92 * k : 1.055 * k ** (1 / 2.4) - .055); }); };
  const color = T => { const s = [0, 0, 0]; for (let L = 384; L < 780; L += 8) { const p = spec(L, T), c = cmf(L); for (let i = 0; i < 3; i++) s[i] += p * c[i]; } return rgb(s); };
  const api = {H, CC, KB, Q, SIG, WIEN, RSUN, AU, TSUN, XP, AIR, hf, kT, ways, each, many, dens, top, energy, count, byLam, peak, flux, sun, even, far, lum, green, relax, cmf, rgb, color};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X33_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
