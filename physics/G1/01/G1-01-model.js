/* G1-01 공기 저항과 종단 속도: 안개비 방울(저항이 속력에 비례)과 낙하산(저항이 속력의 제곱에 비례)의 계산 모형.
   브라우저(window.G1_01)와 Node 테스트(tests/G1-01-model.test.cjs)에서 같이 쓴다. g = 10 m/s².
   방울: m dv/dt = mg − bv, b = 3πηd (스토크스, 공기 η ≈ 1.79×10⁻⁵ Pa·s). 지름 0.08 mm 이면 m/b ≈ 0.020 초라서 그 값에 맞췄다.
   낙하산: m dv/dt = mg − kv², k = 0.32 + 0.6336 S (kg/m, S 는 낙하산 넓이 m²). 몸만이면 80 kg 이 50 m/s, S = 50 이면 5 m/s */
(function (root) {
  'use strict';
  const G = 10, {exp, sqrt, PI, min, max} = Math;
  /* ── 방울: 지름 d (mm), 시간 t (초), 속력 cm/s ── */
  const mass = d => 1e6 * PI / 6 * d ** 3;                        // ng (물 1 mm³ = 1 mg): d = 0.08 → 268 ng
  const tau = d => .02 * (d / .08) ** 2;                          // 시간 상수 m/b (초)
  const drag = d => mass(d) / tau(d);                             // b (ng/s)
  const vt = d => 100 * G * tau(d);                               // 종단 속도 mg/b (cm/s)
  const frac = (t, d) => 1 - exp(-t / tau(d));
  const speed = (t, d) => vt(d) * frac(t, d);
  const fall = (t, d) => vt(d) * (t - tau(d) * frac(t, d));       // 떨어진 거리 (cm)
  const left = (v, d) => G * (1 - v / vt(d));                     // 남은 가속도 g − bv/m (m/s²)
  /* 짧은 시간 dt 마다 가속도를 새로 구해 속력을 더하기: [0, v1, v2, …] (cm/s) */
  function pieces(dt, n, d) {
    const v = [0];
    for (let i = 0; i < n; i++) v.push(v[i] + 100 * left(v[i], d) * dt);
    return v;
  }
  const stokes = (d, eta = 1.79e-5) => 100 * 1000 * G * (d / 1000) ** 2 / (18 * eta);   // 확인용 (cm/s)

  /* ── 낙하산: 질량 m (kg), 넓이 S (m²), 속력 m/s ── */
  const K0 = .32, KS = .6336;
  const coef = S => K0 + KS * S;                                  // 1 m/s 일 때의 저항 (N)
  const air = (v, S) => coef(S) * v * v;
  const term = (m, S) => sqrt(m * G / coef(S));
  const jump = v => v * v / 2 / G;                                // 이 속력이 되도록 뛰어내리는 높이 (m)
  /* 낙하산이 T 초에 걸쳐 퍼질 때의 시간표. 처음에는 몸만의 종단 속도. 넓이는 처음 느리게, 뒤로 갈수록 빨리 커진다 */
  function open(m, S, T = 3, end = 8, dt = .005) {
    const k = t => (t <= 0 ? K0 : t >= T ? coef(S) : K0 * (coef(S) / K0) ** (t / T)), f = (t, v) => G - k(t) * v * v / m;
    const row = [];
    let v = term(m, 0), y = 0;
    for (let i = 0; i * dt <= end + 1e-9; i++) {
      const t = i * dt;
      row.push({t, v, y, k: k(t), R: k(t) * v * v, a: f(t, v)});
      const v2 = v + f(t + dt / 2, v + f(t, v) * dt / 2) * dt;
      y += (v + v2) / 2 * dt;
      v = v2;
    }
    return t => row[max(0, min(row.length - 1, Math.round(t / dt)))];
  }
  /* 가만히 있다가 떨어질 때(몸만): v = vt·tanh(gt/vt) */
  const dive = (m, t, S = 0) => term(m, S) * Math.tanh(G * t / term(m, S));
  const api = {G, mass, tau, drag, vt, frac, speed, fall, left, pieces, stokes, coef, air, term, jump, open, dive};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
