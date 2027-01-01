/* X24-03 LRC 회로의 과도 응답의 계산 모형. 브라우저(window.X24_03)와 Node 테스트(tests/X24-03-model.test.cjs)에서 같이 쓴다.
   전지 V, 저항 R, 코일 L, 축전기 C 를 차례로 이은 회로의 스위치를 t = 0 에 닫는다. L q″ + R q′ + q/C = V, 처음에는 전하도 전류도 0.
   단위: V, Ω, mH, μF, ms, mA, μC, μJ. 전지와 코일의 저항은 R 에 함께 넣어 센다 */
(function (root) {
  'use strict';
  const {sin, cos, exp, log, sqrt, abs, max, PI} = Math;
  const w0 = (L, C) => 1 / sqrt(L * 1e-3 * C * 1e-6);            // 저항이 없을 때의 빠르기, /s
  const gam = (R, L) => R / (2 * L * 1e-3);                      // 줄어드는 빠르기 γ = R/2L, /s
  const crit = (L, C) => 2 * sqrt(L * 1e-3 / (C * 1e-6));        // 임계 저항 2√(L/C), Ω
  const w1 = (R, L, C) => sqrt(max(0, w0(L, C) ** 2 - gam(R, L) ** 2)); // 출렁이는 빠르기, /s. 임계를 넘으면 0
  const period = (R, L, C) => { const w = w1(R, L, C); return w > 1e-6 ? 2 * PI / w * 1000 : Infinity; }; // 한 번 출렁이는 시간, ms
  const slope = (V, L) => V / (L * 1e-3);                        // 닫은 순간 전류의 기울기 V/L, A/s
  /* e^{−γt}cos 과 e^{−γt}sin/ω 를 모자람 · 임계 · 지나침에서 모두 맞게. t 는 초 */
  function base(t, g, w2) {
    const d = w2 - g * g;
    if (abs(d) < 1e-7 * w2) { const e = exp(-g * t); return [e * (1 - d * t * t / 2), e * t * (1 - d * t * t / 6)]; }
    if (d > 0) { const w = sqrt(d), e = exp(-g * t); return [e * cos(w * t), e * sin(w * t) / w]; }
    const k = sqrt(-d), a = exp(-w2 / (g + k) * t), b = exp(-(g + k) * t); return [(a + b) / 2, (a - b) / (2 * k)];
  }
  /* 높이 1 의 계단을 넣었을 때의 응답. t · 1/γ · 1/ω₀ 의 단위만 같으면 된다(ns 에서도 쓴다) */
  const unit = (t, g, w) => { if (t <= 0) return 0; const [c, s] = base(t, g, w * w); return 1 - c - g * s; };
  /* 닫고 t ms 뒤: 축전기 vc · 저항 vr · 코일 vl 의 전압(V), 전류 i(mA), 전하 q(μC) */
  function go(t, R, L, C, V = 10) {
    if (t <= 0) return {vc: 0, vr: 0, vl: V, i: 0, q: 0};
    const H = L * 1e-3, g = gam(R, L), [c, s] = base(t / 1000, g, w0(L, C) ** 2), i = V / H * s, vc = V * (1 - c - g * s);
    return {vc, vr: R * i, vl: V - R * i - vc, i: i * 1000, q: C * vc};
  }
  const peak = (R, L, C, V = 10) => { const w = w1(R, L, C); return w > 1e-6 ? V * (1 + exp(-gam(R, L) * PI / w)) : V; }; // 축전기 전압의 꼭대기, V
  const wrap = (t, R, L, C, V = 10) => { const w = w1(R, L, C); return V * w0(L, C) / w * exp(-gam(R, L) * t / 1000); };   // 10 V 에서 벗어난 폭을 감싸는 선, V
  const rc = (t, R, C, V = 10) => V * (1 - exp(-t / (R * C * 1e-3)));          // 코일이 없는 회로의 축전기 전압
  /* 목표의 band(비율) 안에 들어가 다시 나오지 않을 때까지 걸리는 시간, ms */
  function settle(R, L, C, band = .05) {
    const g = gam(R, L), w = w0(L, C), slow = g > w ? w * w / (g + sqrt(g * g - w * w)) : g, T = -log(band) / slow * 1000 * 1.9 + 6000 / w, N = 4000, out = t => abs(go(t, R, L, C, 1).vc - 1) > band;
    let k = N; while (k > 0 && !out(T * k / N)) k--;
    let a = T * k / N, b = T * (k + 1) / N; for (let j = 0; j < 30; j++) { const c = (a + b) / 2; if (out(c)) a = c; else b = c; } return b;
  }
  /* 에너지(μJ): 전지가 한 일, 축전기, 코일, 저항에서 난 열 */
  function energy(t, R, L, C, V = 10) { const s = go(t, R, L, C, V), bat = V * s.q, cap = C * s.vc ** 2 / 2, coil = L * 1e-3 * (s.i * 1e-3) ** 2 / 2 * 1e6; return {bat, cap, coil, heat: bat - cap - coil}; }
  /* 첫 꼭대기를 (tp ms, vp V) 에 두는 C 와 R */
  const fit = (tp, vp, L, V = 10) => { const w = PI / tp * 1000, g = -log((vp - V) / V) * w / PI; return {R: 2 * L * 1e-3 * g, C: 1e6 / (L * 1e-3 * (w * w + g * g))}; };
  const api = {w0, gam, crit, w1, period, slope, unit, go, peak, wrap, rc, settle, energy, fit};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X24_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
