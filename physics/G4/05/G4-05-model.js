/* G4-05 흑체 복사와 양자 가설: 계산 모형. 브라우저(window.G4_05)와 Node 테스트(tests/G4-05-model.test.cjs)에서 같이 쓴다.
   첫째 내용은 파장(nm)으로 나눈 세기, 둘째 내용은 진동수(10¹⁴ Hz)로 나눈 세기만 쓴다. 두 곡선은 봉우리의 자리가 다르다(넓이는 같다).
   에너지는 eV, 온도는 K. 모두 이상적인 흑체로 본다.
   눈에 보이는 색: 플랑크 곡선 × CIE 1931 색 맞춤 함수(Wyman 외 2013의 가우스 근사) → XYZ → sRGB */
(function (root) {
  'use strict';
  const {exp, PI, max, min} = Math;
  const H = 6.62607015e-34, C = 299792458, KB = 1.380649e-23, Q = 1.602176634e-19;
  const WIEN = 2.897771955e6;                                             // nm·K
  const SIGMA = 5.670374419e-8;                                           // W/m²K⁴
  const C2 = H * C / KB * 1e9;                                            // nm·K
  const peak = T => WIEN / T;                                             // 봉우리 파장 (nm)
  const total = T => SIGMA * T ** 4;                                      // 1 m² 에서 1초에 나오는 에너지 (W/m²)
  /* 파장 1 nm 마다의 세기 (W/m²/nm) */
  const spec = (L, T) => (L <= 0 ? 0 : 2 * PI * H * C * C * 1e36 / L ** 5 / (exp(min(700, C2 / (L * T))) - 1));
  const sum = (f, a, b, n = 400) => { let s = 0; const d = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + d * (i + .5)); return s * d; };
  const visible = T => sum(L => spec(L, T), 380, 750, 200) / total(T);    // 눈에 보이는 빛의 몫

  /* ── 눈에 보이는 색 ── */
  const lobe = (L, m, a, b) => exp(-.5 * ((L - m) / (L < m ? a : b)) ** 2);
  const cmf = L => [
    1.056 * lobe(L, 599.8, 37.9, 31) + .362 * lobe(L, 442, 16, 26.7) - .065 * lobe(L, 501.1, 20.4, 26.2),
    .821 * lobe(L, 568.8, 46.9, 40.5) + .286 * lobe(L, 530.9, 16.3, 31.1),
    1.217 * lobe(L, 437, 11.8, 36) + .681 * lobe(L, 459, 26, 13.8),
  ];
  const xyz = T => [0, 1, 2].map(i => sum(L => spec(L, T) * cmf(L)[i], 380, 780, 200));
  const luma = T => 683 * xyz(T)[1];                                       // 눈이 느끼는 밝기
  /* sRGB 0~255. 가장 큰 값을 255 로 맞춰 색만 남긴다(밝기는 따로) */
  const color = T => {
    const [X, Y, Z] = xyz(T), lin = [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z].map(v => max(0, v)), top = max(...lin, 1e-300);
    return lin.map(v => { const k = v / top; return 255 * (k <= .0031308 ? 12.92 * k : 1.055 * k ** (1 / 2.4) - .055); });
  };
  /* 빛깔(0 빨강 ~ 60 노랑 ~ 240 파랑)과 진하기(0 흰색 ~ 1) */
  const tone = ([r, g, b]) => {
    const M = max(r, g, b), m = min(r, g, b), d = M - m || 1e-9;
    return {hue: M === r ? 60 * (((g - b) / d + 6) % 6) : M === g ? 60 * ((b - r) / d + 2) : 60 * ((r - g) / d + 4), sat: (M - m) / M};
  };
  const DRAPER = 798;                                                      // 이보다 차가우면 눈에 빛이 보이지 않는다
  const name = T => {
    if (T < DRAPER) return '안 보임';
    const c = color(T), {hue, sat} = tone(c);
    if (sat < .13) return '흰색';
    if (c[2] >= c[0]) return '푸른 흰색';
    if (sat < .62) return '노란 흰색';
    return hue < 20 ? '붉은색' : '주황색';
  };

  /* ── 에너지 덩어리. f 는 10¹⁴ Hz ── */
  const chunk = f => H * f * 1e14 / Q;                                     // hf (eV)
  const heat = T => KB * T / Q;                                            // kT (eV)
  const ratio = (f, T) => chunk(f) / heat(T);
  const share = x => (x < 1e-6 ? 1 : x / (exp(min(700, x)) - 1));          // 평균 에너지 ÷ kT
  const have = (x, n = 1) => exp(-n * x);                                  // 덩어리를 n 개 넘게 가진 떨림의 비율
  const at = (x, n) => (1 - exp(-x)) * exp(-n * x);                        // 꼭 n 개 가진 비율
  /* 진동수 10¹⁴ Hz 마다의 세기 (W/m²). 떨리는 방법의 수(f²) × 평균 에너지 */
  const ways = f => 2 * PI * (f * 1e14) ** 2 / (C * C) * 1e14;
  const old = (f, T) => ways(f) * KB * T;
  const real = (f, T) => old(f, T) * share(ratio(f, T));
  const api = {H, C, KB, Q, WIEN, SIGMA, DRAPER, peak, total, spec, sum, visible, cmf, color, luma, tone, name, chunk, heat, ratio, share, have, at, old, real};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_05 = api;
})(typeof window !== 'undefined' ? window : globalThis);
