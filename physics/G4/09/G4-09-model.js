/* G4-09 파동 함수와 슈뢰딩거 방정식: 파동 함수에서 확률을 읽고, 벽의 높이가 정해진 우물에서 맞는 에너지를 찾는다. 브라우저(window.G4_09)와 Node 테스트(tests/G4-09-model.test.cjs)에서 같이 쓴다.
   길이는 nm, 에너지는 eV(우물 바닥이 0). ħ²/2m = 0.0381 eV·nm² 라서 굽은 정도는 ψ″ = −26.2 (E − U) ψ 이다 */
(function (root) {
  'use strict';
  const {sqrt, exp, sin, cos, tan, PI, abs, max, min, log, floor} = Math;
  /* ── 1. 읽기: 0~1 nm 에 갇힌 전자의 파동 함수 하나. 왼쪽은 +, 오른쪽은 − 로 볼록하다 ── */
  const S = .1535, Q = .3, MID = .5, NORM = 1 / (sqrt(PI) * (.5 + Q * Q) * S);
  const psi = x => { const u = (x - MID) / S; return -sqrt(NORM) * (u + Q) * exp(-u * u / 2); };   // 1/√nm
  const rho = x => psi(x) ** 2;                                               // 확률 밀도(1/nm)
  const NODE = MID - Q * S, MEAN = MID + S * Q / (.5 + Q * Q), PEAK = MID + S * (-Q + sqrt(Q * Q + 4)) / 2, LOW = MID + S * (-Q - sqrt(Q * Q + 4)) / 2;
  /* 넓이: 얇은 조각을 더한다(심프슨) */
  const add = (f, a, b, n = 200) => { if (b <= a) return 0; const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += f(a + i * h) * (i % 2 ? 4 : 2); return s * h / 3; };
  const chance = (c, w) => add(rho, c - w / 2, c + w / 2);                    // 가운데 c, 폭 w 인 구간에서 찾을 확률
  const dice = n => { let s = n; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; };
  /* 똑같이 준비한 전자를 n 번 찾은 자리 */
  const finds = (n, seed = 11) => {
    const T = [0], N = 1400; for (let i = 1; i <= N; i++) T.push(T[i - 1] + rho(-.2 + (i - .5) * .001) * .001);
    const d = dice(seed); return Array.from({length: n}, () => { const u = d() * T[N]; let a = 0, b = N; while (b - a > 1) { const c = floor((a + b) / 2); if (T[c] < u) a = c; else b = c; } return -.2 + (a + (u - T[a]) / (T[b] - T[a])) * .001; });
  };

  /* ── 2. 풀기: 폭 1 nm, 벽의 높이 U ── */
  const HM = .0380998, K = 1 / HM, L = 1, OUT = .4;                           // ħ²/2m, 우물의 폭, 벽 속으로 더 그리는 길이
  const inK = E => K * E, outK = (E, U) => K * (U - E);                       // 높이가 1일 때 굽는 정도(1/nm²): 안에서는 축 쪽, 벽 속에서는 바깥쪽
  const lam = E => 2 * PI / sqrt(K * E);                                      // 우물 안 물결의 길이
  /* 왼쪽 벽 속에서 잦아드는 모양으로 출발해 h 씩 나아가며 꺾는다(룽게·쿠타). 점의 목록 [[x, ψ], …] */
  function shoot(E, U, h = .005, out = OUT) {
    const q = sqrt(outK(E, U)); let x = -out, y = exp(-q * out), v = q * y; const P = [[x, y, v]], f = (y, a) => a * y;
    for (const [end, a] of [[0, outK(E, U)], [L, -inK(E)], [L + out, outK(E, U)]]) {
      const n = max(1, Math.round((end - x) / h)), d = (end - x) / n;
      for (let i = 0; i < n; i++) {
        const k1 = v, l1 = f(y, a), k2 = v + d * l1 / 2, l2 = f(y + d * k1 / 2, a), k3 = v + d * l2 / 2, l3 = f(y + d * k2 / 2, a), k4 = v + d * l3, l4 = f(y + d * k3, a);
        y += d * (k1 + 2 * k2 + 2 * k3 + k4) / 6; v += d * (l1 + 2 * l2 + 2 * l3 + l4) / 6; x += d; P.push([x, y, v]);
      }
      x = end; P[P.length - 1][0] = end;
    }
    return P;
  }
  const crest = P => { let m = 0; for (const p of P) if (p[0] >= -1e-9 && p[0] <= L + 1e-9) m = max(m, abs(p[1])); return m; };
  /* 끝에서의 높이가 우물 안 가장 높은 곳의 몇 배인지. 처음에 위로 볼록하게 출발한다 */
  const tail = (E, U, h = .02, out = OUT) => { const P = shoot(E, U, h, out); return P[P.length - 1][1] / crest(P); };
  /* 벽 속에서 끝없이 커지는 몫의 계수: 0 이면 잦아든다. 정확한 식(코사인과 사인, 지수)으로 구한 것 */
  const miss = (E, U) => { const k = sqrt(inK(E)), q = sqrt(outK(E, U)), y = cos(k * L) + q / k * sin(k * L), v = -k * sin(k * L) + q * cos(k * L); return (y + v / q) / 2; };
  /* 맞는 에너지들: miss 가 0 을 지나는 곳을 좁혀 간다 */
  function levels(U) {
    const R = []; let a = U * 1e-6, fa = miss(a, U); const N = 2000;
    for (let i = 1; i <= N; i++) { const b = U * (i === N ? 1 - 1e-9 : i / N), fb = miss(b, U); if (fa * fb < 0) { let p = a, q = b, fp = fa; for (let j = 0; j < 60; j++) { const c = (p + q) / 2, fc = miss(c, U); if (fp * fc <= 0) q = c; else { p = c; fp = fc; } } R.push((p + q) / 2); } a = b; fa = fb; }
    return R;
  }
  const nodes = P => { let n = 0; for (let i = 1; i < P.length; i++) if (P[i][0] <= L && P[i][1] * P[i - 1][1] < 0) n++; return n; };
  const api = {S, Q, MID, NODE, MEAN, PEAK, LOW, psi, rho, add, chance, finds, HM, K, L, OUT, inK, outK, lam, shoot, crest, tail, miss, levels, nodes};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_09 = api;
})(typeof window !== 'undefined' ? window : globalThis);
