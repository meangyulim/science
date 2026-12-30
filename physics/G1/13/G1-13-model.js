/* G1-13 분자의 속력 분포: 계산 모형. 브라우저(window.G1_13)와 Node 테스트(tests/G1-13-model.test.cjs)에서 같이 쓴다.
   R = 8.31 J/(mol·K), M 은 몰질량(kg/mol), 속력은 m/s. 달의 탈출 속도 2380 m/s, 지구 11200 m/s.
   x 는 문턱 속력이 가장 많은 속력의 몇 배인지. 문턱보다 빠른 분자의 비율 = erfc(x) + 2x/√π · e^(−x²) (1 에 아주 가까운 넓이의 끝부분이라 로그로도 계산한다)
   gasbox 는 딱딱한 공이 상자 안에서 서로 부딪치는 3차원 모형이다. 늘 같은 난수를 써서 결과가 언제나 같다. */
(function (root) {
  'use strict';
  const R = 8.31, MOON = 2380, EARTH = 11200, {sqrt, exp, log10, PI, max} = Math;
  const vp = (T, M) => sqrt(2 * R * T / M);            // 가장 많은 속력
  const mean = (T, M) => sqrt(8 * R * T / PI / M);     // 평균 속력
  const rms = (T, M) => sqrt(3 * R * T / M);           // 제곱평균제곱근 속력
  /* erfc(x)·e^(x²) (x ≥ 0) */
  const erfcx = x => { const t = 1 / (1 + x / 2); return t * exp(-1.26551223 + t * (1.00002368 + t * (.37409196 + t * (.09678418 + t * (-.18628806 + t * (.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-.82215223 + t * .17087277))))))))); };
  const pdf = x => 4 / sqrt(PI) * x * x * exp(-x * x); // 가장 많은 속력을 1 로 놓은 분포. 넓이는 1
  const tail = x => (x <= 0 ? 1 : exp(-x * x) * (erfcx(x) + 2 * x / sqrt(PI)));
  const logTail = x => (x <= 0 ? 0 : -x * x * Math.LOG10E + log10(erfcx(x) + 2 * x / sqrt(PI)));
  const between = (a, b, T, M) => { const u = vp(T, M); return tail(max(0, a) / u) - tail(b / u); };   // 속력이 a 와 b 사이인 분자의 비율
  const crowd = (T, M) => { const u = vp(T, M); return between(u - 50, u + 50, T, M); };             // 가장 많은 속력 둘레의 100 m/s 칸
  const over = (v, T, M) => v / vp(T, M);
  /* 느린 쪽부터 차례로 q 번째(0~1)인 분자의 속력 (가장 많은 속력 = 1) */
  const pick = q => { let a = 0, b = 6; for (let i = 0; i < 40; i++) { const c = (a + b) / 2; if (1 - tail(c) < q) a = c; else b = c; } return (a + b) / 2; };

  /* 무게가 같은 두 공의 부딪침: n 은 두 공의 중심을 잇는 방향(길이 1). 그 방향의 빠르기만 서로 바꾼다 */
  const hit = (u, v, n) => { const d = u.reduce((s, a, i) => s + (a - v[i]) * n[i], 0); return [u.map((a, i) => a - d * n[i]), v.map((a, i) => a + d * n[i])]; };
  /* 상자 W×1×D 에 반지름 r 인 공 N 개. 처음에는 모두 빠르기 1, 방향만 제각각 */
  function gasbox(N = 150, seed = 5, r = .042, W = 1.3, D = .8) {
    let s = seed; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, L = [W, 1, D], P = [], V = [];
    while (P.length < N) { const p = L.map(l => r + rnd() * (l - 2 * r)); if (P.every(q => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 + (q[2] - p[2]) ** 2 > 4 * r * r)) P.push(p); }
    for (let i = 0; i < N; i++) { const z = 2 * rnd() - 1, a = 2 * PI * rnd(), q = sqrt(1 - z * z); V.push([q * Math.cos(a), q * Math.sin(a), z]); }
    const G = {N, r, L, P, V, t: 0, hits: 0, last: new Float32Array(N).fill(-9)};
    G.speed = i => sqrt(V[i][0] ** 2 + V[i][1] ** 2 + V[i][2] ** 2);
    G.step = dt => {
      for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) { P[i][k] += V[i][k] * dt; if (P[i][k] < r && V[i][k] < 0 || P[i][k] > L[k] - r && V[i][k] > 0) V[i][k] *= -1; }
      for (let i = 0; i < N; i++) for (let j = i + 1; j < N; j++) {
        const x = P[i][0] - P[j][0]; if (x > 2 * r || x < -2 * r) continue;
        const y = P[i][1] - P[j][1], z = P[i][2] - P[j][2], d = x * x + y * y + z * z; if (d > 4 * r * r || !d) continue;
        const c = (V[i][0] - V[j][0]) * x + (V[i][1] - V[j][1]) * y + (V[i][2] - V[j][2]) * z; if (c >= 0) continue;
        const q = sqrt(d), [u, v] = hit(V[i], V[j], [x / q, y / q, z / q]); V[i] = u; V[j] = v; G.hits++; G.last[i] = G.last[j] = G.t;
      }
      G.t += dt;
    };
    /* 속력의 막대그래프: 가장 많은 속력을 1 로 놓고 폭 w 인 칸마다 분포의 높이 */
    G.bars = (w = .25, n = 14) => { const h = new Array(n).fill(0), u = sqrt(2 / 3); for (let i = 0; i < N; i++) { const k = Math.floor(G.speed(i) / u / w); if (k < n) h[k] += 1 / N / w; } return h; };
    return G;
  }
  const api = {R, MOON, EARTH, vp, mean, rms, pdf, tail, logTail, between, crowd, over, pick, hit, gasbox};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_13 = api;
})(typeof window !== 'undefined' ? window : globalThis);
