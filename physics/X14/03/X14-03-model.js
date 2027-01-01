/* X14-03 강제 진동과 공명의 계산 모형. 브라우저(window.X14_03)와 Node 테스트(tests/X14-03-model.test.cjs)에서 같이 쓴다.
   ẍ + 2γẋ + ω₀²x = f cos ωt  (f = F₀/m). 시간이 지나면 x = A cos(ωt − δ).
   건물: 땅의 가속도 진폭이 f 로 정해져 있고 x 는 땅에서 본 꼭대기의 자리. 용수철: 손을 D cos ωt 로 흔들면 f = ω₀²D */
(function (root) {
  'use strict';
  const {sqrt, exp, cos, sin, atan2, max} = Math;
  const off = (w, w0) => w0 * w0 - w * w;                       // 어긋남
  const drag = (w, g) => 2 * g * w;                             // 저항의 몫
  const amp = (w, g, w0, f) => f / sqrt(off(w, w0) ** 2 + drag(w, g) ** 2);
  const lag = (w, g, w0) => atan2(drag(w, g), off(w, w0));      // 0 ~ π, 힘보다 늦는 각
  const peak = (g, w0) => sqrt(max(0, w0 * w0 - 2 * g * g));    // 폭이 가장 큰 진동수
  const Q = (g, w0) => w0 / (2 * g);
  const steady = (ph, w, g, w0, f) => { const A = amp(w, g, w0, f), d = lag(w, g, w0); return {x: A * cos(ph - d), v: -A * w * sin(ph - d)}; };
  /* 저항이 있는 자유 진동 (γ < ω₀) */
  function free(t, g, w0, x0, v0) {
    const w = sqrt(w0 * w0 - g * g), e = exp(-g * t), B = (v0 + g * x0) / w, c = cos(w * t), s = sin(w * t);
    return {x: e * (x0 * c + B * s), v: e * ((B * w - g * x0) * c - (x0 * w + g * B) * s)};
  }
  /* 가만히 있다가 t = 0 부터 힘 f cos(ωt + p) 를 받을 때 */
  function start(t, w, g, w0, f, p = 0) {
    const a = steady(p, w, g, w0, f), b = steady(w * t + p, w, g, w0, f), h = free(t, g, w0, -a.x, -a.v);
    return {x: b.x + h.x, v: b.v + h.v};
  }
  /* 한 걸음: 힘의 위상이 ph 에서 ph + ω dt 로 가는 동안 (룽게–쿠타) */
  function step(q, ph, w, g, w0, f, dt) {
    const a = (x, v, s) => f * cos(ph + w * s) - 2 * g * v - w0 * w0 * x, {x, v} = q;
    const k1 = v, l1 = a(x, v, 0), k2 = v + l1 * dt / 2, l2 = a(x + k1 * dt / 2, k2, dt / 2), k3 = v + l2 * dt / 2, l3 = a(x + k2 * dt / 2, k3, dt / 2), k4 = v + l3 * dt, l4 = a(x + k3 * dt, k4, dt);
    q.x = x + dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6;
    q.v = v + dt * (l1 + 2 * l2 + 2 * l3 + l4) / 6;
    return q;
  }
  /* 힘이 한 바퀴 동안 하는 일의 평균 빠르기 (질량 1) */
  const power = (w, g, w0, f) => f * amp(w, g, w0, f) * w * sin(lag(w, g, w0)) / 2;
  const own = n => 1 / (.1 * n);                                // 건물의 고유 진동수(Hz): 주기 약 0.1초 × 층수
  const api = {off, drag, amp, lag, peak, Q, steady, free, start, step, power, own};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X14_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
