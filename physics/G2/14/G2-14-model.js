/* G2-14 LC 회로의 전기 진동. 브라우저(window.G2_14)와 Node 테스트(tests/G2-14-model.test.cjs)에서 같이 쓴다.
   진동: 10 V 로 충전한 축전기(μF)를 코일(mH)에 잇는다. 저항은 없다고 본다. 시간 ms, 진동수 kHz, 전하 μC, 전류 mA, 에너지 μJ
   잦아들기: 라디오의 회로. 코일 0.1 μH, 가변 축전기 pF, 저항 Ω, 진동수 MHz, 시간 ns. 방송 전파는 언제나 93.1 MHz 로 민다 */
(function (root) {
  'use strict';
  const {PI, sqrt, exp, log, cos, sin, hypot} = Math, TAU = 2 * PI, V = 10;
  /* ── 진동 ── */
  const root1 = (L, C) => sqrt(L * C / 1000);                          // √(LC) (ms): mH × μF = 10⁻⁹ s²
  const period = (L, C) => TAU * root1(L, C);
  const freq = (L, C) => 1 / period(L, C);
  const q0 = (C, v = V) => C * v;
  const i0 = (L, C, v = V) => q0(C, v) / root1(L, C);                  // μC ÷ ms = mA. ½CV² = ½LI²
  /* 이은 뒤 a (라디안) 만큼 지난 때. 전하와 전류는 최댓값의 몫 */
  const swing = a => ({q: cos(a), i: sin(a), uC: cos(a) ** 2, uL: sin(a) ** 2});
  const energy = (C, v = V) => C * v * v / 2;                          // μJ
  /* 짧은 시간마다 전하는 전류만큼, 전류는 전하만큼 바뀐다. n 걸음 뒤의 [전하, 전류] (최댓값의 몫) */
  function walk(a, n) {
    let q = 1, i = 0; const d = a / n;
    for (let k = 0; k < n; k++) { i += q * d / 2; q -= i * d; i += q * d / 2; }
    return [q, i];
  }
  /* ── 잦아들기 ── */
  const COIL = .1, CAST = 93.1;
  const tune = C => 1000 / (TAU * sqrt(COIL * C));                     // μH × pF = 10⁻¹⁸ s² → MHz
  const capFor = f => (1000 / (TAU * f)) ** 2 / COIL;                  // f (MHz) 에 맞는 pF
  const beat = C => 1000 / tune(C);                                    // 한 번 오가는 시간 (ns)
  const keep = (R, C) => exp(-R * beat(C) / 1000 / COIL);              // 한 번 오간 뒤 남는 에너지의 몫 e^(−RT/L)
  const loss = (R, C) => 1 - keep(R, C);
  const halfN = (R, C) => 2 * log(2) / -log(keep(R, C));               // 진폭이 반이 될 때까지 오간 횟수
  const halfT = (R, C) => halfN(R, C) * beat(C);                       // ns. 2L ln2 ÷ R
  /* 방송이 미는 회로의 전류. 저항 1 Ω 회로를 딱 맞췄을 때를 100 으로 */
  const react = (C, f = CAST) => TAU * f * COIL - 1e6 / (TAU * f * C);
  const reply = (R, C, f = CAST) => 100 / hypot(R, react(C, f));
  /* 저항과 전원이 있는 회로를 한 걸음씩 풀기: 시간은 방송이 한 번 미는 시간을 1 로, 전류는 1 Ω 회로를 딱 맞췄을 때를 1 로.
     가만히 있던 회로에 방송이 닿은 뒤 n 번 미는 동안. 한 번에 S 걸음 */
  function build(R, C, n, S = 40) {
    const T = 1 / CAST, w0 = TAU * tune(C) * T, g = R * T / COIL, F = T / COIL, d = 1 / S, out = [0];
    const f = (t, q, i) => [i, F * sin(TAU * t) - g * i - w0 * w0 * q];
    let q = 0, i = 0;
    for (let k = 0; k < n * S; k++) {
      const t = k * d, a = f(t, q, i), b = f(t + d / 2, q + a[0] * d / 2, i + a[1] * d / 2), c = f(t + d / 2, q + b[0] * d / 2, i + b[1] * d / 2), e = f(t + d, q + c[0] * d, i + c[1] * d);
      q += d * (a[0] + 2 * b[0] + 2 * c[0] + e[0]) / 6; i += d * (a[1] + 2 * b[1] + 2 * c[1] + e[1]) / 6;
      out.push(i);
    }
    return out;
  }
  const api = {V, root: root1, period, freq, q0, i0, swing, energy, walk, COIL, CAST, tune, capFor, beat, keep, loss, halfN, halfT, react, reply, build};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_14 = api;
})(typeof window !== 'undefined' ? window : globalThis);
