/* X54-02 수소의 지름 방향 확률: 길이는 보어 반지름 a₀, 에너지는 eV 로 센다 */
((root) => {
  'use strict';
  const {exp, sqrt, PI, max, abs, cos, sin} = Math;
  const A0 = .0529177, RY = 13.6057, HA = 2 * RY;
  const ST = [[1, 0, '1s'], [2, 0, '2s'], [2, 1, '2p'], [3, 0, '3s'], [3, 1, '3p'], [3, 2, '3d']].map(([n, l, k]) => ({n, l, k}));
  const fact = n => (n < 2 ? 1 : n * fact(n - 1));
  /* 이어진 라게르 다항식 L_k^a(x) */
  const lag = (k, a, x) => { let p = 1, q = 1 + a - x; if (!k) return p; for (let i = 1; i < k; i++) [p, q] = [q, ((2 * i + 1 + a - x) * q - (i + a) * p) / (i + 1)]; return q; };
  const R = (n, l, r, Z = 1) => { const x = 2 * Z * r / n; return sqrt((2 * Z / n) ** 3 * fact(n - l - 1) / (2 * n * fact(n + l))) * exp(-x / 2) * x ** l * lag(n - l - 1, 2 * l + 1, x); };
  const P = (n, l, r, Z = 1) => (r * R(n, l, r, Z)) ** 2;            // 1/a₀
  const D = (n, l, r, Z = 1) => R(n, l, r, Z) ** 2 / (4 * PI);       // 방향을 평균한 밀도, 1/a₀³
  const area = r => 4 * PI * r * r;                                  // a₀²
  const add = (f, a, b, n = 2000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
  const far = (n, Z = 1) => (n * n * 3 + 14 * n) / Z;
  const within = (n, l, r, Z = 1) => add(x => P(n, l, x, Z), 0, r, 1200);
  const in1s = (r, Z = 1) => { const x = Z * r; return 1 - (1 + 2 * x + 2 * x * x) * exp(-2 * x); };
  const mean = (n, l, Z = 1) => (3 * n * n - l * (l + 1)) / (2 * Z);
  const nodes = (n, l, Z = 1) => { const out = [], h = .02 / Z; for (let r = h / 2; r < far(n, Z); r += h) { let a = r, b = r + h; if (R(n, l, a, Z) * R(n, l, b, Z) >= 0) continue; for (let i = 0; i < 50; i++) { const c = (a + b) / 2; if (R(n, l, a, Z) * R(n, l, c, Z) <= 0) b = c; else a = c; } out.push((a + b) / 2); } return out; };
  /* 봉우리들: P 의 기울기가 + 에서 − 로 바뀌는 곳 */
  const peaks = (n, l, Z = 1) => { const out = [], h = .02 / Z, d = r => P(n, l, r + 1e-4, Z) - P(n, l, r - 1e-4, Z); for (let r = h; r < far(n, Z); r += h) { if (!(d(r) > 0 && d(r + h) <= 0)) continue; let a = r, b = r + h; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (d(c) > 0) a = c; else b = c; } out.push((a + b) / 2); } return out; };
  const top = (n, l, Z = 1) => peaks(n, l, Z).reduce((a, b) => (P(n, l, b, Z) > P(n, l, a, Z) ? b : a));
  const level = (n, Z = 1) => -RY * Z * Z / (n * n);
  /* 유효 퍼텐셜(eV)과, 같은 에너지와 각운동량 √(l(l+1))ħ 을 가진 고전 입자의 거리. u 는 한 바퀴를 1로 잰 시간 */
  const veff = (l, r) => HA * (l * (l + 1) / (2 * r * r) - 1 / r);
  const ecc = (n, l) => sqrt(max(0, 1 - l * (l + 1) / (n * n)));
  const swing = (n, l, u) => { const e = ecc(n, l), w = ((u % 1) + 1) % 1 * 2 * PI; let a = 0, b = 2 * PI; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (c - e * sin(c) < w) a = c; else b = c; } return n * n * (1 - e * cos((a + b) / 2)); };
  /* 리튬: 안쪽 두 전자(1s, 보이는 전하 2.7)에 가려진 핵이 거리 r 에서 얼마로 보이는가 */
  const seen = r => 3 - 2 * in1s(r, 2.7);
  /* 거리 재기 N 번: 확률을 N 칸으로 고르게 나누어 한 칸에 한 번씩(차례는 흩어서). 모두 모으면 셈한 확률과 같다 */
  const gcd = (a, b) => (b ? gcd(b, a % b) : a), stride = N => { let k = Math.round(N * .618034); while (gcd(k, N) > 1) k++; return k; };
  const finds = (n, l, N, Z = 1) => { const L = far(n, Z), K = 3000, k0 = stride(N), h = L / K, c = [0]; for (let i = 1; i <= K; i++) c.push(c[i - 1] + (P(n, l, (i - 1) * h, Z) + 4 * P(n, l, (i - .5) * h, Z) + P(n, l, i * h, Z)) * h / 6);
    return Array.from({length: N}, (_, i) => { const u = ((i * k0 % N) + .5) / N * c[K]; let a = 0, b = K; while (b - a > 1) { const q = (a + b) >> 1; if (c[q] < u) a = q; else b = q; } return h * (a + (u - c[a]) / max(1e-15, c[b] - c[a])); }); };
  const api = {A0, RY, ST, R, P, D, area, add, far, within, in1s, mean, nodes, peaks, top, level, veff, ecc, swing, seen, finds, abs};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X54_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
