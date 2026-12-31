/* X14-02 감쇠 진동의 계산 모형. 브라우저(window.X14_02)와 Node 테스트(tests/X14-02-model.test.cjs)에서 같이 쓴다.
   저항은 속력에 비례한다고 본다: mẍ = −kx − bẋ → ẍ + 2γẋ + ω₀²x = 0, γ = b/2m, ω₀ = √(k/m).
   단위 kg · m · s. 문은 같은 식에서 x 를 각 θ 로 바꾼 것이고 γ 와 ω₀ 를 바로 쓴다 */
(function (root) {
  'use strict';
  const {sqrt, exp, cos, sin, abs, atan2, PI} = Math;
  const gamma = (b, m) => b / (2 * m);                         // 폭이 줄어드는 빠르기 (1/s)
  const omega0 = (k, m) => sqrt(k / m);                        // 저항이 없을 때
  const omega1 = (g, w0) => sqrt(Math.max(0, w0 * w0 - g * g)); // 저항이 있을 때 (γ < ω₀)
  const period = (g, w0) => 2 * PI / omega1(g, w0);
  const ratio = (g, w0) => exp(-g * period(g, w0));            // 한 번 오간 뒤의 폭
  const kind = (g, w0) => (abs(g - w0) < 1e-6 ? 1 : g < w0 ? 0 : 2);   // 0 모자람, 1 딱 맞음, 2 지나침
  /* 처음 자리 x0, 처음 속도 v0 에서 놓은 뒤 t 초의 자리와 속도. 세 경우 모두 정확한 해 */
  function state(t, g, w0, x0 = 1, v0 = 0) {
    const d = w0 * w0 - g * g, B = v0 + g * x0, e = exp(-g * t);
    let c, s;                                                   // x = x0·c + B·s. c 와 s 에는 e^(−γt) 가 들어 있다
    if (abs(d) < 1e-9) { c = e; s = e * t; }
    else if (d > 0) { const w = sqrt(d); c = e * cos(w * t); s = e * sin(w * t) / w; }
    else { const q = sqrt(-d), p = exp((q - g) * t), r = exp((-q - g) * t); c = (p + r) / 2; s = (p - r) / (2 * q); }
    const x = x0 * c + B * s;
    return {x, v: -g * x - x0 * d * s + B * c};
  }
  const energy = (x, v, k, m) => k * x * x / 2 + m * v * v / 2;
  /* 진폭과 위상: x = A e^(−γt) cos(ω₁t − φ). 가만히 놓아도 저항이 있으면 A 는 처음 폭보다 조금 크다 */
  const polar = (g, w0, x0 = 1, v0 = 0) => { const w = omega1(g, w0), s = (v0 + g * x0) / w; return {A: sqrt(x0 * x0 + s * s), phi: atan2(s, x0), w}; };
  /* 특성 방정식 s² + 2γs + ω₀² = 0 의 두 근 [실수, 허수] */
  const roots = (g, w0) => { const d = w0 * w0 - g * g, q = sqrt(abs(d)); return d > 0 ? [[-g, q], [-g, -q]] : [[-g + q, 0], [-g - q, 0]]; };
  /* 가만히 놓은 문이 맞은편으로 넘어가는 가장 큰 폭(처음의 몇 배) */
  const over = (g, w0) => (g < w0 ? exp(-g * PI / omega1(g, w0)) : 0);
  /* |x| 가 처음의 tol 배 안으로 들어와 다시 나가지 않는 때. 모자란 저항이면 tol 을 넘는 마지막 꼭짓점 뒤를, 아니면 내려가는 곡선을 반으로 나눠 찾는다 */
  function settle(g, w0, tol) {
    let a = 0, b;
    if (g < w0) {
      const h = PI / omega1(g, w0), q = over(g, w0);
      let n = q < 1 ? Math.floor(Math.log(tol) / Math.log(q)) : 1e4;
      if (q ** n <= tol) n--;
      a = Math.max(0, n) * h;
      b = a + h * (1 - atan2(omega1(g, w0), g) / PI + 1e-9);      // 다음에 0 을 지나는 때
    } else for (b = 1; abs(state(b, g, w0).x) > tol; b *= 2) a = b;
    for (let j = 0; j < 44; j++) { const c = (a + b) / 2; if (abs(state(c, g, w0).x) > tol) a = c; else b = c; }
    return b;
  }
  /* 과속 방지 턱을 넘는 차의 몸통: ẍ + 2γ(ẋ − ḣ) + ω₀²(x − h) = 0. h(t) 는 바퀴 높이. 룽게–쿠타로 적분한다 */
  function ride(g, w0, h, T, dt = .002) {
    let x = 0, v = 0;
    const out = [], dh = t => (h(t + 1e-4) - h(t - 1e-4)) / 2e-4, a = (t, x, v) => -2 * g * (v - dh(t)) - w0 * w0 * (x - h(t));
    for (let i = 0; i <= Math.round(T / dt); i++) {
      const t = i * dt;
      out.push(x);
      const k1 = v, l1 = a(t, x, v), k2 = v + l1 * dt / 2, l2 = a(t + dt / 2, x + k1 * dt / 2, k2), k3 = v + l2 * dt / 2, l3 = a(t + dt / 2, x + k2 * dt / 2, k3), k4 = v + l3 * dt, l4 = a(t + dt, x + k3 * dt, k4);
      x += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
      v += dt * (l1 + 2 * l2 + 2 * l3 + l4) / 6;
    }
    return t => { const u = Math.max(0, Math.min(out.length - 1.001, t / dt)), i = Math.floor(u); return out[i] + (out[i + 1] - out[i]) * (u - i); };
  }
  const api = {gamma, omega0, omega1, period, ratio, kind, state, energy, polar, roots, over, settle, ride};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X14_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
