/* X55-01 섭동론: 폭 1 nm 상자 속 전자. 바닥에 턱을 놓거나 바닥을 기울였을 때의 1차 · 2차 어림과, 상자의 사인 함수로 만든 행렬을 대각화한 정확한 값.
   자리 x 는 nm(0~1), 에너지는 eV */
(root => {
  'use strict';
  const {PI, sin, cos, sqrt, abs, max, min} = Math;
  const HC = 1239.841984, MC2 = 510998.95;          // eV·nm, eV
  const E0 = HC * HC / (8 * MC2);                   // h²/8mL², L = 1 nm → 0.376 eV
  const N = 20;                                     // 행렬의 크기
  const level = n => E0 * n * n;
  const psi = (n, x) => sqrt(2) * sin(n * PI * x);
  /* 턱의 두 끝. c 는 가운데, w 는 폭 */
  const ends = (c, w) => [max(0, c - w / 2), min(1, c + w / 2)];
  const S = (j, a, b) => (j ? (sin(j * PI * b) - sin(j * PI * a)) / (j * PI) : b - a);
  /* a~b 에서만 1 인 턱이 상태 n 과 k 를 이어 주는 정도. n = k 이면 턱 위에 있을 확률 */
  const link = (n, k, a, b) => S(n - k, a, b) - S(n + k, a, b);
  const prob = (n, a, b) => link(n, n, a, b);
  /* 가운데를 0 으로 잡고 기울인 바닥 (x − ½) */
  const lean = (n, k) => ((n + k) % 2 ? -8 * n * k / (PI * PI * (n * n - k * k) ** 2) : 0);
  const elem = (q, n, k) => (q.tilt ? q.tilt * lean(n, k) : q.V * link(n, k, q.a, q.b));

  const first = (q, n) => elem(q, n, n);
  const share = (q, n, k) => elem(q, k, n) ** 2 / (level(n) - level(k));
  const second = (q, n, K = 300) => { let s = 0; for (let k = 1; k <= K; k++) if (k !== n) s += share(q, n, k); return s; };
  /* 1차에서 상태 k 가 섞이는 정도 */
  const mix = (q, n, k) => elem(q, k, n) / (level(n) - level(k));

  /* 대칭 행렬의 야코비 대각화. 고윳값을 작은 것부터. A, V 는 줄을 이어 붙인 배열 */
  const jacobi = R => {
    const n = R.length, A = new Float64Array(n * n), V = new Float64Array(n * n);
    for (let i = 0; i < n; i++) { V[i * n + i] = 1; for (let j = 0; j < n; j++) A[i * n + j] = R[i][j]; }
    for (let w = 0; w < 30; w++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += A[i * n + j] ** 2;
      if (off < 1e-18) break;
      for (let p = 0; p < n; p++) for (let r = p + 1; r < n; r++) {
        const z = A[p * n + r]; if (abs(z) < 1e-11) continue;
        const h = (A[r * n + r] - A[p * n + p]) / (2 * z), t = (h < 0 ? -1 : 1) / (abs(h) + sqrt(h * h + 1)), c = 1 / sqrt(t * t + 1), s = t * c;
        for (let i = 0, a = p, b = r; i < n; i++, a += n, b += n) { let x = A[a], y = A[b]; A[a] = c * x - s * y; A[b] = s * x + c * y; x = V[a]; y = V[b]; V[a] = c * x - s * y; V[b] = s * x + c * y; }
        for (let i = 0, a = p * n, b = r * n; i < n; i++, a++, b++) { const x = A[a], y = A[b]; A[a] = c * x - s * y; A[b] = s * x + c * y; }
      }
    }
    return Array.from({length: n}, (_, j) => ({E: A[j * n + j], v: Array.from({length: n}, (_, i) => V[i * n + j])})).sort((a, b) => a.E - b.E);
  };
  const solve = (q, size = N) => jacobi(Array.from({length: size}, (_, i) => Array.from({length: size}, (_, j) => elem(q, i + 1, j + 1) + (i === j ? level(i + 1) : 0))))
    .map((r, i) => (r.v[i] < 0 ? {E: r.E, v: r.v.map(x => -x)} : r));
  /* 값이 바뀔 때 한 번만 대각화하고 담아 둔다 */
  const box = new Map();
  const exact = q => {
    const key = q.tilt ? 't' + q.tilt.toFixed(4) : `${q.V.toFixed(4)},${q.a.toFixed(4)},${q.b.toFixed(4)}`;
    let r = box.get(key); if (!r) { if (box.size > 4000) box.clear(); box.set(key, r = solve(q)); } return r;
  };
  const rise = (q, n) => exact(q)[n - 1].E - level(n);
  const wave = (v, x) => { let s = 0; for (let i = 0; i < v.length; i++) s += v[i] * sin((i + 1) * PI * x); return s * sqrt(2); };
  /* 정확한 상태가 구간 a~b 에 있을 확률 */
  const inside = (v, a, b) => { let s = 0; for (let i = 0; i < v.length; i++) for (let j = 0; j < v.length; j++) s += v[i] * v[j] * link(i + 1, j + 1, a, b); return s; };
  /* |ψₙ|² 대로 뽑은 자리 (늘 같은 난수) */
  const finds = (n, count, seed = 11) => {
    const F = x => x - sin(2 * n * PI * x) / (2 * n * PI), out = []; let r = seed;
    for (let i = 0; i < count; i++) { r = (r * 48271) % 2147483647; const u = r / 2147483647; let a = 0, b = 1; for (let k = 0; k < 30; k++) { const c = (a + b) / 2; if (F(c) < u) a = c; else b = c; } out.push((a + b) / 2); }
    return out;
  };
  const api = {E0, level, psi, ends, link, prob, lean, elem, first, second, share, mix, solve, exact, rise, wave, inside, finds};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X55_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
