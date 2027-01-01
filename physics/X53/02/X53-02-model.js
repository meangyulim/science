/* X53-02 계단 퍼텐셜: 높이가 V 로 갑자기 바뀌는 곳에 왼쪽에서 들어오는 전자. 브라우저(window.X53_02)와 Node 테스트(tests/X53-02-model.test.cjs)에서 같이 쓴다.
   에너지 eV, 길이 nm, 시간은 ħ/eV(약 0.66 fs). x < 0 이 계단 앞(퍼텐셜 0), x > 0 이 계단 너머(퍼텐셜 V).
   앞: e^{ik₁x} + r e^{−ik₁x}, 너머: t e^{ik₂x}. E < V 이면 k₂ = iκ 가 되어 지수로 준다. 복소수는 [실수부, 허수부] */
(function (root) {
  'use strict';
  const K = 5.123, {sqrt, exp, cos, sin, abs, PI} = Math;    // K = √(2m · 1 eV)/ħ (nm⁻¹)
  const k1 = E => K * sqrt(E), k2 = (E, V) => K * sqrt(Math.max(0, E - V)), kappa = (E, V) => K * sqrt(Math.max(0, V - E));
  const depth = (E, V) => 1 / kappa(E, V);                   // 진폭이 1/e 로 주는 깊이
  const mul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const div = (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; };
  /* 이음매에서 1 + r = t, k₁(1 − r) = k₂t 를 푼 것. a = k₁, b = k₂(복소수) */
  const amps = (a, b) => ({r: div([a - b[0], -b[1]], [a + b[0], b[1]]), t: div([2 * a, 0], [a + b[0], b[1]])});
  const second = (E, V) => [k2(E, V), kappa(E, V)];
  const solve = (E, V) => amps(k1(E), second(E, V));
  const ratio = (E, V) => k2(E, V) / k1(E);
  const R = (E, V) => { const {r} = solve(E, V); return r[0] ** 2 + r[1] ** 2; };
  const T = (E, V) => { const {t} = solve(E, V); return ratio(E, V) * (t[0] ** 2 + t[1] ** 2); };
  const dens = (E, V) => { const {t} = solve(E, V); return t[0] ** 2 + t[1] ** 2; };   // |t|²: 이음매의 |ψ|²(들어온 파가 1)
  /* 정해진 에너지의 파동과 기울기. */
  const wave = (x, E, V) => {
    const a = k1(E), b = second(E, V), {r, t} = solve(E, V);
    if (x <= 0) { const i = [cos(a * x), sin(a * x)], o = mul(r, [i[0], -i[1]]); return {v: [i[0] + o[0], i[1] + o[1]], d: mul([0, a], [i[0] - o[0], i[1] - o[1]])}; }
    const q = exp(-b[1] * x), v = mul(t, [q * cos(b[0] * x), q * sin(b[0] * x)]);
    return {v, d: mul(v, [-b[1], b[0]])};
  };
  /* 확률 흐름 Im(ψ*ψ′) 을 들어온 파의 흐름 k₁ 로 나눈 것 */
  const flow = (x, E, V) => { const {v, d} = wave(x, E, V); return (v[0] * d[1] - v[1] * d[0]) / k1(E); };

  /* ── 파동 뭉치 ── 정해진 에너지의 정확한 해를 종 모양 무게로 더한다. 그래서 확률의 합이 늘 1 이다.
     w: 뭉치의 퍼짐(nm), x0: 떠나는 자리(nm) */
  const NK = 64;
  const pack = (E, V, w = 1.6, x0 = -6) => {
    const c = k1(E), s = 1 / (2 * w), dk = 8 * s / NK, L = [];
    let sum = 0;
    for (let i = 0; i <= NK; i++) {
      const k = c - 4 * s + i * dk; if (k <= 0) continue;
      const e = (k / K) ** 2, g = exp(-(((k - c) / (2 * s)) ** 2)), a = solve(e, V);
      sum += g * g; L.push({k, e, g, r: a.r, t: a.t, b: second(e, V)});
    }
    const n = sqrt(1 / (sum * dk)) * dk / sqrt(2 * PI);
    for (const q of L) q.g *= n;
    return {E, V, w, x0, L, dk, v1: 2 * c / (K * K), v2: 2 * k2(E, V) / (K * K)};
  };
  /* 시각 t 의 |ψ|² 을 x = a + i·h (i = 0…n−1)에서 */
  const density = (P, t, a, h, n, out = new Float64Array(n)) => {
    const re = new Float64Array(n), im = new Float64Array(n), m = Math.min(n, Math.max(0, Math.floor(-a / h + 1e-9) + 1));
    for (const q of P.L) {
      const f = -q.k * P.x0 - q.e * t, cf = q.g * cos(f), sf = q.g * sin(f), c = cos(q.k * h), s = sin(q.k * h);
      let u = cos(q.k * a), v = sin(q.k * a);
      for (let i = 0; i < m; i++) {
        const A = u * (1 + q.r[0]) + v * q.r[1], B = v * (1 - q.r[0]) + u * q.r[1];
        re[i] += A * cf - B * sf; im[i] += A * sf + B * cf;
        const z = u * c - v * s; v = u * s + v * c; u = z;
      }
      if (m < n) {
        const x = a + m * h, d = exp(-q.b[1] * x), p = mul(q.t, [d * cos(q.b[0] * x), d * sin(q.b[0] * x)]), e = exp(-q.b[1] * h), st = [e * cos(q.b[0] * h), e * sin(q.b[0] * h)];
        let A = p[0] * cf - p[1] * sf, B = p[0] * sf + p[1] * cf;
        for (let i = m; i < n; i++) { re[i] += A; im[i] += B; const z = A * st[0] - B * st[1]; B = A * st[1] + B * st[0]; A = z; }
      }
    }
    for (let i = 0; i < n; i++) out[i] = re[i] * re[i] + im[i] * im[i];
    return out;
  };
  /* 뭉치 전체로 본 되돌아오는 몫: 섞인 에너지마다의 R 을 무게대로 더한 것 */
  const packR = P => { let a = 0, b = 0; for (const q of P.L) { a += q.g ** 2 * (q.r[0] ** 2 + q.r[1] ** 2); b += q.g ** 2; } return a / b; };
  const api = {K, k1, k2, kappa, depth, solve, ratio, R, T, dens, wave, flow, pack, density, packR};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X53_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
