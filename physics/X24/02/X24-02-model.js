/* X24-02 사이클로이드와 표류의 계산 모형. 브라우저(window.X24_02)와 Node 테스트(tests/X24-02-model.test.cjs)에서 같이 쓴다.
   전기장 E 는 위(+y), 자기장 B 는 화면 밖(⊙). 단위: E kV/m, B mT, 질량 u, 시간 μs, 길이 cm, 속력 km/s (100 km/s = 10 cm/μs).
   +e 를 띤 이온. u = 1.66×10⁻²⁷ kg, e = 1.60×10⁻¹⁹ C. 빛의 속력보다 훨씬 느려서 상대성 효과는 넣지 않는다(rel 만 예외) */
(function (root) {
  'use strict';
  const {sin, cos, abs, sqrt, PI} = Math, U = 1.66e-27, Q = 1.6e-19;
  const drift = (E, B) => E / B * 1000;                          // E/B, km/s
  const spin = (B, m) => Q * B * 1e-3 / (m * U) * 1e-6;          // ω = qB/m, 라디안/μs
  const turn = (B, m) => 2 * PI / spin(B, m);                    // 한 바퀴, μs. 속력과 관계없다
  const radius = (c, B, m) => abs(c) / 10 / spin(B, m);          // 원운동의 속력 c(km/s)에서 반지름, cm
  const height = (E, B, m) => 2 * radius(drift(E, B), B, m);     // 가만히 놓은 전하가 튀어 오르는 높이 2mE/qB², cm
  /* 오른쪽으로 v0 로 떠난 뒤 t μs. s 는 전하의 부호. vd 를 바로 주면 전기장이 아닌 힘의 표류도 그릴 수 있다 */
  function go(t, vd, w, v0 = 0, s = 1) {
    const c = v0 - vd, a = w * t;
    return {x: (vd * t + c / w * sin(a)) / 10, y: s * c / w * (cos(a) - 1) / 10, vx: vd + c * cos(a), vy: -s * c * sin(a)};
  }
  const energy = (v, m) => m * U * (v * 1000) ** 2 / 2 / Q;      // 운동 에너지, eV
  const work = (E, y) => E * 1000 * y / 100;                     // 전기장이 한 일 qEy, eV
  /* 자기장 없이 전기장만: 높이 cm */
  const lift = (t, E, m) => Q * E * 1000 / (m * U) * (t * 1e-6) ** 2 / 2 * 100;
  /* 빛의 속력에 가까울 때: 길이 c/ω, 시간 1/ω 를 1 로. k = E/cB. 룽게–쿠타로 T 까지, [x, y, 속력/c] */
  function rel(k, T, dt = .01) {
    let s = [0, 0, 0, 0];
    const out = [[0, 0, 0]], f = ([, , px, py]) => { const g = sqrt(1 + px * px + py * py), vx = px / g, vy = py / g; return [vx, vy, vy, k - vx]; };
    const add = (a, b, h) => a.map((v, i) => v + b[i] * h);
    for (let i = 0; i < Math.round(T / dt); i++) {
      const a = f(s), b = f(add(s, a, dt / 2)), c = f(add(s, b, dt / 2)), d = f(add(s, c, dt));
      s = s.map((v, j) => v + dt * (a[j] + 2 * b[j] + 2 * c[j] + d[j]) / 6);
      const p2 = s[2] * s[2] + s[3] * s[3]; out.push([s[0], s[1], sqrt(p2 / (1 + p2))]);
    }
    return out;
  }
  const api = {U, Q, drift, spin, turn, radius, height, go, energy, work, lift, rel};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X24_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
