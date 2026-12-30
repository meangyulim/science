/* G3-03 뉴턴 링과 무반사 코팅: 얇은 틈과 얇은 막에서 되돌아온 두 빛의 간섭. 브라우저(window.G3_03)와 Node 테스트(tests/G3-03-model.test.cjs)에서 같이 쓴다.
   뉴턴 링: 렌즈의 굽은 반지름 R 은 m, 가운데에서 잰 거리 r 은 mm, 틈과 파장은 nm. 두 빛의 세기는 같다고 본다. 아래 유리에서 되돌아온 빛만 뒤집힌다(반 파장).
   코팅: 공기(1) · 플루오린화 마그네슘 막(1.38) · 유리(1.52) 에 수직으로 들어온 빛. 막 안에서 여러 번 오간 빛까지 넣은 정확한 식. 굴절률은 색마다 같다고 본다 */
(function (root) {
  'use strict';
  const {sqrt, sin, cos, PI} = Math;
  const gap = (R, r) => r * r / (2 * R) * 1000;                       // r²/2R (nm)
  const ring = (m, lam, R) => sqrt(m * lam * R / 1000);               // m 째 어두운 고리의 반지름 (mm)
  const bright = (t, lam) => sin(2 * PI * t / lam) ** 2;              // 0 어둠 ~ 1 가장 밝음
  const radius = (r, m, lam) => r * r * 1000 / (m * lam);             // 고리를 재서 구한 렌즈의 반지름 (m)
  const WATER = 1.33;
  /* ── 막 ── */
  const NF = 1.38, NG = 1.52;
  const r1 = (NF - 1) / (NF + 1), r2 = (NG - NF) / (NG + NF);         // 앞면과 뒷면에서 되돌아온 물결의 높이(들어온 빛을 1 로)
  const bare = () => ((NG - 1) / (NG + 1)) ** 2;
  const late = (t, lam) => 2 * NF * t / lam;                          // 뒷면에 다녀온 빛이 늦은 정도(파장)
  const reflect = (t, lam) => { const c = 2 * r1 * r2 * cos(2 * PI * late(t, lam)); return (r1 * r1 + r2 * r2 + c) / (1 + r1 * r1 * r2 * r2 + c); };
  const best = lam => lam / (4 * NF);                                 // 가장 얇은 무반사 두께 (nm)
  const pass = (R, n) => (1 - R) ** n;                                // 유리 면 n 개를 지난 빛
  /* 파장마다의 세기를 눈에 보이는 색으로 (CIE 1931 등색 함수의 근사, Wyman·Sloan·Shirley 2013). f 가 1 이면 흰빛의 밝기 */
  const gs = (x, mu, p, q) => Math.exp(-.5 * ((x - mu) / (x < mu ? p : q)) ** 2);
  const cmf = l => [1.056 * gs(l, 599.8, 37.9, 31) + .362 * gs(l, 442, 16, 26.7) - .065 * gs(l, 501.1, 20.4, 26.2), .821 * gs(l, 568.8, 46.9, 40.5) + .286 * gs(l, 530.9, 16.3, 31.1), 1.217 * gs(l, 437, 11.8, 36) + .681 * gs(l, 459, 26, 13.8)];
  const lin = ([X, Y, Z]) => [3.2406 * X - 1.5372 * Y - .4986 * Z, -.9689 * X + 1.8758 * Y + .0415 * Z, .0557 * X - .204 * Y + 1.057 * Z];
  const gam = c => (c <= .0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - .055);
  const WL = Array.from({length: 36}, (_, i) => 380 + i * 10), CM = WL.map(cmf), add = f => CM.reduce((s, c, i) => s.map((v, j) => v + c[j] * f(WL[i])), [0, 0, 0]), WHITE = lin(add(() => 1));
  const rgb = (f, gain = 1) => { const v = lin(add(f)).map((q, i) => Math.max(0, q / WHITE[i]) * gain), k = 1 / Math.max(1, ...v); return v.map(q => Math.round(255 * gam(q * k))); };
  /* 흰빛을 비췄을 때 막에서 되돌아온 빛의 색. 가장 센 색이 1 이 되게 밝혀서 색만 본다 */
  const tone = t => { const v = lin(add(l => reflect(t, l))).map((q, i) => Math.max(0, q / WHITE[i])), k = 1 / Math.max(...v); return v.map(q => Math.round(255 * gam(q * k))); };
  const api = {NF, NG, WATER, r1, r2, gap, ring, bright, radius, bare, late, reflect, best, pass, rgb, tone};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
