/* E13-01 전류가 만드는 자기장: 곧은 도선 둘레의 나침반, 고리와 코일. 브라우저(window.E13_01)와 Node 테스트(tests/E13-01-model.test.cjs)에서 같이 쓴다.
   전류 A, 거리 cm, 자기장은 10⁻⁵ T 단위. 곧은 도선 B = kI/r, k = 2 × 10⁻⁷ T·m/A.
   위에서 내려다본 좌표: x 동쪽, y 북쪽. 도선은 원점에 서 있고 전류가 위로 흐를 때를 + 로 센다. */
(function (root) {
  'use strict';
  const {PI, sqrt, atan2, atan, abs, cos, sin, hypot, min, max} = Math;
  const EARTH = 3;                                                  // 지구 자기장의 수평 성분(10⁻⁵ T)
  const B = (I, r) => 2 * abs(I) / r;                               // 2×10⁻⁷ × I ÷ (r/100) = 2I/r × 10⁻⁵ T
  const turn = (I, r) => atan(B(I, r) / EARTH) * 180 / PI;          // 도선의 자기장이 지구 자기장에 수직인 자리에서 나침반이 돌아간 각(°)
  /* 곧은 도선이 (x, y) 에 만드는 자기장. 전류가 위로 흐르면 위에서 보아 반시계 방향 */
  const wire = (I, x, y) => { const q = x * x + y * y || 1e-9, k = 2 * I / q; return [-k * y, k * x]; };
  const needle = (I, x, y) => { const [a, b] = wire(I, x, y); return [a, b + EARTH]; };
  /* 두 평행 도선: x = 0 과 x = D 에 있다. 두 도선을 잇는 줄 위에서 북쪽(+) 자기장 */
  const pair = (I1, I2, D, x) => wire(I1, x, 0)[1] + wire(I2, x - D, 0)[1];
  const zero = (I1, I2, D) => D * I1 / (I1 + I2);                   // 같은 방향일 때 두 도선 사이에서 0 이 되는 자리

  /* 코일: 반지름 1, 길이 LEN 인 자리에 N 번 고르게 감는다. 고리 하나를 자기 쌍극자가 아니라 진짜 원형 전류로 계산한다 */
  const LEN = 5;
  const spots = N => Array.from({length: N}, (_, i) => (N === 1 ? 0 : LEN * (i / (N - 1) - .5)));
  /* 제1종·제2종 완전 타원 적분(산술 기하 평균) */
  const KE = m => { let a = 1, b = sqrt(1 - m), c = sqrt(m), s = c * c / 2, p = 1; for (let i = 0; i < 9; i++) { const t = (a + b) / 2; c = (a - b) / 2; b = sqrt(a * b); a = t; p *= 2; s += p * c * c / 2; } const K = PI / (2 * a); return [K, K * (1 - s)]; };
  /* 반지름 1, 축이 x 축인 고리. 고리 한가운데가 1 이 되도록 센다. 돌려주는 값 [축 방향, 축에서 멀어지는 방향] */
  const loop = (x, y) => {
    const r = abs(y), a = (1 + r) ** 2 + x * x, b = (1 - r) ** 2 + x * x, m = 4 * r / a, [K, E] = KE(min(m, .999999)), k = 1 / (PI * sqrt(a)) * 1, d = max(b, 1e-4);
    const ax = k * (K + (1 - r * r - x * x) / d * E), ra = r < 1e-6 ? 0 : k * x / r * (-K + (1 + r * r + x * x) / d * E);
    return [ax, y < 0 ? -ra : ra];
  };
  const coil = (N, x, y) => { let a = 0, b = 0; for (const c of spots(N)) { const q = loop(x - c, y); a += q[0]; b += q[1]; } return [a, b]; };
  /* 코일의 세기: 10번 감고 1 A 일 때를 1 로 센다. 같은 길이에 감으면 감은 수와 전류에 비례한다 */
  const strength = (N, I) => N / 10 * abs(I);
  const clips = (N, I, core) => Math.floor(strength(N, I) * (core ? 2 : 0) + 1e-9);        // 철심에 붙는 클립 수(모형)

  /* 자기력선: (x, y) 에서 자기장을 따라 간다 */
  const trace = (f, x, y, o = {}) => {
    const p = [[x, y]], h = o.h || .06, n = o.n || 900, R = o.R || 9;
    let a = x, b = y, far = 0;
    for (let i = 0; i < n; i++) {
      const s = o.back ? -1 : 1, q = f(a, b), L = hypot(...q) || 1e-9, u = a + s * h / 2 * q[0] / L, v = b + s * h / 2 * q[1] / L, w = f(u, v), M = hypot(...w) || 1e-9;
      a += s * h * w[0] / M; b += s * h * w[1] / M; p.push([a, b]);
      if (abs(a) > R || abs(b) > R) break;
      const d = hypot(a - x, b - y); if (d > h * 6) far = 1; if (far && d < h * .8) { p.push([x, y]); break; }
    }
    return p;
  };
  const api = {EARTH, LEN, B, turn, wire, needle, pair, zero, spots, loop, coil, strength, clips, trace};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.E13_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
