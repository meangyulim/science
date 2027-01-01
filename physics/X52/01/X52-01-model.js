/* X52-01 중첩 상태의 시간 변화 모형. 폭 1 nm 인 상자(벽이 아주 높다) 속의 전자.
   φₙ = √2 sin(nπx), x 는 상자의 폭을 1 로 잰 자리. Eₙ = n² h²/(8mL²). 시간은 fs, 에너지는 eV */
((root) => {
  'use strict';
  const {PI, sin, cos, sqrt, abs, round} = Math;
  const H = 4.135667696, L = 1;                              // 플랑크 상수(eV·fs), 상자의 폭(nm)
  const E1 = 6.62607015e-34 ** 2 / (8 * 9.1093837e-31 * 1e-18) / 1.602176634e-19;
  const PAIR = [[1, 2], [1, 3], [2, 3]];
  const En = n => n * n * E1;
  const phi = (n, x) => (x <= 0 || x >= 1 ? 0 : Math.SQRT2 * sin(n * PI * x));
  const gap = (a, b) => En(b) - En(a);
  const beat = (a, b) => H / gap(a, b);                      // 한 번 출렁이는 시간(fs)
  const turn = n => H / En(n);                               // 바늘이 한 바퀴 도는 시간(fs)
  /* 두 상태의 위치 행렬 원소 ∫φₐ x φ_b dx. 홀짝이 같으면 0 */
  const xab = (a, b) => ((a + b) % 2 ? -8 * a * b / (PI * PI * (a * a - b * b) ** 2) : 0);
  /* p: 위 상태의 비율, d: 두 바늘이 벌어진 각(라디안) */
  const rho = (a, b, p, x, d) => (1 - p) * phi(a, x) ** 2 + p * phi(b, x) ** 2 + 2 * sqrt(p * (1 - p)) * phi(a, x) * phi(b, x) * cos(d);
  const mean = (a, b, p, d) => .5 + 2 * sqrt(p * (1 - p)) * xab(a, b) * cos(d);
  const swing = (a, b, p) => 4 * sqrt(p * (1 - p)) * abs(xab(a, b)) * L;   // 평균 위치가 오가는 폭(nm)
  /* 처음 모양: 0 두 상태 반반, 1 왼쪽 절반(가운데 벽을 막 치운 때), 2 중간 절반, 3 포물선 */
  const shape = (q, x) => {
    if (x <= 0 || x >= 1) return 0;
    if (q === 0) return (phi(1, x) + phi(2, x)) / Math.SQRT2;
    if (q === 1) return x < .5 ? 2 * sin(2 * PI * x) : 0;
    if (q === 2) return x > .25 && x < .75 ? 2 * sin(2 * PI * (x - .25)) : 0;
    return sqrt(30) * x * (1 - x);
  };
  const MAX = 48;
  const over = (q, n, to = 1, N = 1200) => { let s = 0; const h = to / N; for (let i = 0; i < N; i++) s += phi(n, (i + .5) * h) * shape(q, (i + .5) * h) * h; return s; };
  const memo = [];
  const coef = q => memo[q] || (memo[q] = Array.from({length: MAX}, (_, i) => { const c = over(q, i + 1); return abs(c) < 1e-9 ? 0 : c; }));
  const prob = (q, n) => coef(q)[n - 1] ** 2;
  const partial = (q, k, x) => { const c = coef(q); let s = 0; for (let n = 1; n <= k; n++) s += c[n - 1] * phi(n, x); return s; };
  /* 평균 에너지: 처음 모양의 기울기로 바로 구한 값(시간이 지나도 그대로) */
  const avg = q => [2.5, 4, 4, 10 / (PI * PI)][q] * E1;
  /* u: 바닥 상태의 바늘이 돈 바퀴 수. 확률 밀도 */
  const evolve = (q, u, x, k = 24) => { const c = coef(q); let a = 0, b = 0; for (let n = 1; n <= k; n++) if (c[n - 1]) { const f = c[n - 1] * phi(n, x), w = 2 * PI * ((n * n * u) % 1); a += f * cos(w); b -= f * sin(w); } return a * a + b * b; };
  /* 에너지 재기: 늘 같은 순서로 나오는 난수. 나온 상태의 번호 1, 2, 3, 4(넷째 위로 모두) */
  const dice = seed => () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const runs = [];
  const results = q => {
    if (runs[q]) return runs[q];
    const r = dice(5 + q), P = [1, 2, 3].map(n => prob(q, n)), out = [];
    for (let i = 0; i < 1000; i++) { let u = r(), n = 1; while (n < 4 && u >= P[n - 1]) { u -= P[n - 1]; n++; } out.push(q === 0 ? Math.min(n, 2) : n); }
    return (runs[q] = out);
  };
  const count = (q, N, n) => { const r = results(q); let c = 0; for (let i = 0; i < N; i++) if (r[i] === n) c++; return c; };
  const TIMES = [10, 30, 100, 300, 1000], times = i => TIMES[Math.max(0, Math.min(4, round(i)))];
  const api = {H, L, E1, PAIR, MAX, En, phi, gap, beat, turn, xab, rho, mean, swing, shape, over, coef, prob, partial, avg, evolve, results, count, times};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X52_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
