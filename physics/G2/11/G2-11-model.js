/* G2-11 전자기파의 발생: 흔들리는 쌍극자의 전기력선(헤르츠의 정확한 식), 갑자기 움직인 전하의 전기력선, 나아가는 파면.
   브라우저(window.G2_11)와 Node 테스트(tests/G2-11-model.test.cjs)에서 같이 쓴다. 단위 m·s·V·T
   쌍극자 p₀cos ωt 의 전기력선은 sin²θ·f(x, φ) 가 일정한 곡선이다. x = 2πr/λ, φ = ωt, f = sin(x − φ) + cos(x − φ)/x */
(function (root) {
  'use strict';
  const {PI, sin, cos, sqrt, asin} = Math, EPS0 = 8.8541878e-12, MU0 = 1.25663706e-6, C0 = 1 / sqrt(MU0 * EPS0);
  const lam = f => C0 / (f * 1e6);                               // 진동수 MHz → 파장 m
  const half = f => lam(f) / 2;                                  // 반파장 안테나의 길이
  const tune = L => C0 / (2 * L) / 1e6;                          // 길이 L m 안테나에 맞는 진동수 MHz
  const amp = th => sin(th * PI / 180);                          // 안테나 축에서 잰 각 → 옆으로 볼 때와 견준 전기장
  const power = th => amp(th) ** 2;                              // 세기는 그 제곱
  const wave = (x, ph) => sin(x - ph) + cos(x - ph) / x;
  /* 값이 c 인 전기력선들. x0 에서 x1 까지. 곡선마다 [x, θ] 의 줄(위쪽 절반)과 닫혔는지 */
  function lines(c, ph, x0, x1, dx = .06) {
    const out = [], on = x => { const f = wave(x, ph); return f / c >= 1 ? asin(sqrt(c / f)) : null; };
    const edge = (a, b) => { for (let i = 0; i < 22; i++) { const m = (a + b) / 2; if (on(m) == null) a = m; else b = m; } return b; };   // a 밖, b 안
    let cur = null, px = x0, pv = on(x0);
    if (pv != null) cur = {p: [[x0, pv]], open: 1};
    for (let x = x0 + dx; x < x1 + dx / 2; x += dx) {
      const v = on(x);
      if (v != null && pv == null) { const e = edge(px, x); cur = {p: [[e, PI / 2]]}; for (let j = 1; j < 7; j++) { const q = e + (x - e) * (j / 7) ** 2; cur.p.push([q, on(q) ?? PI / 2]); } }
      if (v == null && pv != null) { const e = edge(x, px); for (let j = 6; j > 0; j--) { const q = e - (e - px) * (j / 7) ** 2; cur.p.push([q, on(q) ?? PI / 2]); } cur.p.push([e, PI / 2]); out.push(cur); cur = null; }
      if (v != null) cur.p.push([x, v]);
      px = x; pv = v;
    }
    if (cur) { cur.cut = 1; out.push(cur); }
    return out;
  }
  /* 한 줄 위를 움직이는 전하의 전기력선(정확한 식): 늦은 시각 s 에 전하와 함께 가며 잰 각 a 로 떠난 소식이 빛의 속력으로 퍼진 자리를
     이으면 전기력선 하나가 된다. 길이는 빛이 1초에 가는 거리로 잰다. pos(s), vel(s) 는 전하의 자리와 속력(빛의 속력의 몇 배) */
  function news(a, s, t, pos, vel) {
    const b = vel(s), ca = cos(a), k = 1 + b * ca, x = (ca + b) / k, y = sin(a) * sqrt(1 - b * b) / k;
    return [pos(s) + (t - s) * x, (t - s) * y];
  }
  /* 멈춰 있던 전하가 0초부터 T 동안 고르게 빨라져 속력 v 로 간다 */
  const push = (v, T) => ({pos: s => (s <= 0 ? 0 : s < T ? v * s * s / (2 * T) : v * (s - T / 2)), vel: s => (s <= 0 ? 0 : s < T ? v * s / T : v)});
  const shake = (A, w) => ({pos: s => A * sin(w * s), vel: s => A * w * cos(w * s)});
  /* 나아가는 파면: 앞쪽은 0, 뒤쪽은 고른 E 와 B. 속력 v 로 갈 때 두 법칙이 말하는 자기장 */
  const byFaraday = (E, v) => E / v;                             // 세로 네모: E h = B h v
  const byMaxwell = (E, v) => MU0 * EPS0 * E * v;                // 누운 네모: B w = μ₀ε₀ E w v
  const peakE = S => sqrt(2 * S / (C0 * EPS0));                  // 평균 세기 S(W/m²)인 빛의 전기장 최댓값
  const intensity = E => C0 * EPS0 * E * E / 2;
  const api = {EPS0, MU0, C0, lam, half, tune, amp, power, wave, lines, news, push, shake, byFaraday, byMaxwell, peakE, intensity};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_11 = api;
})(typeof window !== 'undefined' ? window : globalThis);
