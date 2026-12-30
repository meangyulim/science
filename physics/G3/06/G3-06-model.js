/* G3-06 원형 구멍과 분해능: 둥근 구멍의 회절 무늬(베셀 함수), 조각 화살표, 두 전조등과 눈동자, 망원경의 지름과 파장의 계산 모형. 브라우저(window.G3_06)와 Node 테스트(tests/G3-06-model.test.cjs)에서 같이 쓴다.
   각은 라디안. 무늬 속의 자리 q 와 두 별의 사이 sep 은 첫 어두운 고리까지의 각을 1 로 센다 */
(function (root) {
  'use strict';
  const {PI, sin, cos, abs, sqrt, max, floor} = Math;
  /* 베셀 함수 J₁(x) = (1/2π)∫ cos(τ − x sin τ)dτ. 한 바퀴를 고르게 나눠 더하면 아주 정확하다 */
  const J1 = x => { let s = 0; const n = 64; for (let i = 0; i < n; i++) { const t = 2 * PI * i / n; s += cos(t - x * sin(t)); } return s / n; };
  const ZERO = (() => { let a = 3, b = 4.5; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (J1(c) > 0) a = c; else b = c; } return (a + b) / 2; })();
  const K = ZERO / PI;                                                     // 1.22
  const airy = q => { const x = ZERO * abs(q); return x < 1e-6 ? 1 : (2 * J1(x) / x) ** 2; };
  const T = Array.from({length: 501}, (_, i) => airy(i / 50));             // 0~10 까지의 표: 그림을 빨리 그리려고
  const fast = q => { const v = abs(q) * 50, i = floor(v); return i >= 500 ? 0 : T[i] + (T[i + 1] - T[i]) * (v - i); };
  const two = (q, sep) => fast(q - sep / 2) + fast(q + sep / 2);           // 두 빛은 서로 남남이라 밝기끼리 더한다
  const top = sep => { let k = 0; for (let i = 0; i <= 60; i++) k = max(k, two(sep / 2 * 1.2 * i / 60, sep)); return k; };
  const dip = sep => two(0, sep) / top(sep);                               // 가운데 밝기 ÷ 봉우리 밝기
  /* 구멍을 세로 띠 n 개로 나눈 화살표. 양 끝의 길이 x 파장만큼 어긋난다. 모두 곧게 폈을 때 길이가 1 */
  const strips = (n, round) => { const w = Array.from({length: n}, (_, i) => { const u = (i + .5) / n * 2 - 1; return round ? sqrt(1 - u * u) : 1; }), s = w.reduce((a, b) => a + b, 0); return w.map(v => v / s); };
  const chain = (x, n, round) => { const p = [[0, 0]]; strips(n, round).forEach((w, i) => { const a = -2 * PI * x * (i + .5) / n, [X, Y] = p[i]; p.push([X + w * cos(a), Y + w * sin(a)]); }); return p; };
  /* ── 두 전조등 ── */
  const GAP = 1.5, GREEN = 550;                                            // 전조등 사이 m, 눈이 가장 잘 보는 빛 nm
  const spread = (D, nm = GREEN) => 1.22 * nm * 1e-9 / (D * 1e-3);         // 지름 D mm 인 눈동자에서 퍼지는 각
  const apart = r => GAP / (r * 1000);                                     // r km 떨어진 두 전조등 사이의 각
  const limit = (D, nm) => GAP / spread(D, nm) / 1000;                     // 겨우 둘로 보이는 거리 km
  const EYE = 17, CONE = 2.7, SHARP = PI / 180 / 60;                       // 눈의 안쪽 거리 mm(공기로 고친 값), 시세포 사이 μm, 시력 1.0 의 1분
  const onEye = a => a * EYE * 1000;                                       // 망막 위의 거리 μm
  /* ── 더 큰 눈 ── */
  const WAVES = [.55e-6, 2e-6, 1.3e-3], SEC = 180 * 3600 / PI, MOON = 384400e3, EARTH = 1.2742e7, HUBBLE = 2.4, WEBB = 6.5, RING = 42e-6;
  const theta = (D, w) => 1.22 * w / D;
  const secs = (D, w) => theta(D, w) * SEC;                                // 각초
  const onMoon = (D, w) => theta(D, w) * MOON;                             // 달 위의 거리 m
  const needed = (d, w) => 1.22 * w * MOON / d;                            // 달 위의 d m 를 나누는 데 필요한 지름
  const size = e => 10 ** e;
  const api = {J1, ZERO, K, airy, fast, two, top, dip, strips, chain, GAP, GREEN, spread, apart, limit, EYE, CONE, SHARP, onEye, WAVES, SEC, MOON, EARTH, HUBBLE, WEBB, RING, theta, secs, onMoon, needed, size};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G3_06 = api;
})(typeof window !== 'undefined' ? window : globalThis);
