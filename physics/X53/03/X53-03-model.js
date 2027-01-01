/* X53-03 사각 장벽의 투과율: ① 네모난 벽과 전자(정확한 투과율, 어림한 식, 공명) ② 알파 붕괴(쿨롱 벽을 얇은 네모 벽으로 잘라 곱하기).
   브라우저(window.X53_03)와 Node 테스트(tests/X53-03-model.test.cjs)에서 같이 쓴다. ①은 eV, nm, 전자. ②는 MeV, fm, 초 */
(function (root) {
  'use strict';
  const {sqrt, sinh, sin, cos, cosh, exp, abs, log, log10, acos, PI, min, max} = Math;

  /* ── ① 네모난 벽 ── */
  const K1 = 5.1232;                                            // √(2m · 1 eV)/ħ (nm⁻¹)
  const kap = (E, V) => K1 * sqrt(abs(V - E));                  // 벽 속의 κ (E > V 이면 k)
  const T = (E, V, a) => {                                      // 정확한 투과율
    const d = V - E, q = kap(E, V) * a;
    if (abs(d) < 1e-7) return 1 / (1 + (K1 * a) ** 2 * V / 4);  // E = V 의 극한
    return 1 / (1 + V * V * (d > 0 ? sinh(q) : sin(q)) ** 2 / (4 * E * abs(d)));
  };
  const Tap = (E, V, a) => 16 * E * (V - E) / (V * V) * exp(-2 * kap(E, V) * a);   // κa 가 클 때 어림한 식
  const halfWave = (E, V) => PI / kap(E, V);                    // 벽 속 물결의 반 파장(E > V)
  /* 정지 상태의 파동 함수(복소수 [실수부, 허수부]). 벽은 0 ≤ x ≤ a, 너머로 나가는 파동만 있다. 들어오는 파동의 크기가 1 */
  const wave = (E, V, a) => {
    const k = K1 * sqrt(E), d = V - E, q = max(1e-6, kap(E, V)), up = d > 0;
    /* 너머 ψ = e^{ik(x−a)}. 벽 속은 끝(x = a)에서 거꾸로 푼다: ψ = c(u) + ik s(u)/q, u = x − a */
    const c = u => (up ? cosh(q * u) : cos(q * u)), s = u => (up ? sinh(q * u) : sin(q * u)) / q, dc = u => (up ? 1 : -1) * q * q * s(u);
    const p0 = [c(-a), k * s(-a)], d0 = [dc(-a), k * c(-a)];   // x = 0 에서의 ψ 와 ψ′
    /* 왼쪽 ψ = A e^{ikx} + B e^{−ikx}: A = (ψ + ψ′/ik)/2, B = (ψ − ψ′/ik)/2, ψ′/ik = [d₁/k, −d₀/k] */
    const A = [(p0[0] + d0[1] / k) / 2, (p0[1] - d0[0] / k) / 2], B = [(p0[0] - d0[1] / k) / 2, (p0[1] + d0[0] / k) / 2], n = A[0] ** 2 + A[1] ** 2;
    const div = z => [(z[0] * A[0] + z[1] * A[1]) / n, (z[1] * A[0] - z[0] * A[1]) / n], r = div(B);
    const at = x => {
      if (x < 0) { const C = cos(k * x), S = sin(k * x); return [C + r[0] * C + r[1] * S, S + r[1] * C - r[0] * S]; }
      if (x <= a) return div([c(x - a), k * s(x - a)]);
      return div([cos(k * (x - a)), sin(k * (x - a))]);
    };
    return {k, q, at, R: r[0] ** 2 + r[1] ** 2, T: 1 / n};
  };

  /* ── ② 알파 붕괴 ── */
  const MU = 3727.4, HC = 197.327, KE = 1.43996, CC = 2.998e23; // 알파의 질량(MeV), ħc(MeV·fm), e²/4πε₀(MeV·fm), 빛의 빠르기(fm/s)
  const R0 = 9, YEAR = 3.156e7;                                 // 핵과 알파가 맞닿는 거리(fm). 모든 핵에서 같게 둔 모형
  const coul = (Z, r) => 2 * Z * KE / r;                        // 알파(2e)와 남은 핵(Ze)의 전기 위치 에너지
  const exit = (E, Z) => 2 * Z * KE / E;                        // 벽이 끝나는 곳
  const kr = (E, Z, r) => sqrt(2 * MU * max(0, coul(Z, r) - E)) / HC;   // 그 자리의 κ (fm⁻¹)
  /* 얇은 네모 벽 n 개로 자른다. 조각마다 e^(−2κ·폭) */
  const slices = (E, Z, n) => { const b = exit(E, Z), w = (b - R0) / n; return Array.from({length: n}, (_, i) => { const r = R0 + (i + .5) * w; return {r, w, V: coul(Z, r), lg: -2 * kr(E, Z, r) * w / Math.LN10}; }); };
  const lgSum = (E, Z, n) => slices(E, Z, n).reduce((s, q) => s + q.lg, 0);
  /* 끝없이 잘게 잘랐을 때의 값(가모프의 식) */
  const lgP = (E, Z) => { const b = exit(E, Z), x = R0 / b; return -2 * sqrt(2 * MU * E) / HC * b * (acos(sqrt(x)) - sqrt(x * (1 - x))) / Math.LN10; };
  const speed = E => sqrt(2 * E / MU) * CC;                     // 핵 속 알파의 빠르기(fm/s). 핵 속 바닥을 0 으로 둔 모형
  const knock = E => speed(E) / (2 * R0);                       // 1초에 벽을 두드리는 횟수
  const lgHalf = (E, Z) => log10(log(2) / knock(E)) - lgP(E, Z);
  /* 실제 핵: 붕괴 에너지 Q(MeV), 남은 핵의 전하 Z, 반감기(초) */
  const REAL = [
    {n: '토륨-232', z: 88, E: 4.08, t: 1.40e10 * YEAR}, {id: 'U', n: '우라늄-238', z: 90, E: 4.27, t: 4.46e9 * YEAR}, {n: '라듐-226', z: 86, E: 4.87, t: 1600 * YEAR},
    {n: '폴로늄-210', z: 82, E: 5.41, t: 138.4 * 86400}, {n: '라돈-222', z: 84, E: 5.59, t: 3.82 * 86400}, {n: '폴로늄-218', z: 82, E: 6.11, t: 186}, {n: '폴로늄-216', z: 82, E: 6.91, t: .144},
    {n: '폴로늄-214', z: 82, E: 7.83, t: 1.64e-4}, {id: 'Po', n: '폴로늄-212', z: 82, E: 8.95, t: 2.94e-7},
  ];
  const api = {K1, kap, T, Tap, halfWave, wave, MU, HC, KE, R0, YEAR, coul, exit, kr, slices, lgSum, lgP, speed, knock, lgHalf, REAL};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X53_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
