/* G2-13 RC 회로: 축전기의 충전과 방전. 브라우저(window.G2_13)와 Node 테스트(tests/G2-13-model.test.cjs)에서 같이 쓴다.
   충전: 10 V 전원. 저항은 kΩ, 전기 용량은 μF, 시간은 s, 전하는 μC, 전류는 mA. 전원과 도선의 저항은 없다고 본다
   방전: 심장 제세동기. 100 μF 축전기에 2000 V(200 J). 몸의 저항은 Ω, 시간은 ms, 전류는 A, 에너지는 J.
   실제 기기는 도중에 전류의 방향을 한 번 뒤집고 끝나기 전에 끊지만, 여기서는 한 방향으로 끝까지 흐른다고 본다 */
(function (root) {
  'use strict';
  const {exp, log} = Math;
  /* ── 충전 ── */
  const V = 10;
  const tau = (R, C) => R * C / 1000;                                  // RC (s)
  const volt = (t, R, C) => V * (1 - exp(-t / tau(R, C)));             // 축전기의 전압
  const charge = (t, R, C) => C * volt(t, R, C);                       // 모인 전하
  const current = (t, R, C) => (V - volt(t, R, C)) / R;                // 남은 전압 ÷ 저항
  /* 짧은 시간 dt 마다 (남은 전압 ÷ 저항) × dt 만큼 전하를 더하는 계단. [시간, 전하] 의 목록 */
  function stairs(dt, T, R, C) {
    const P = [[0, 0]];
    for (let t = 0, q = 0, n = Math.round(T / dt), i = 0; i < n; i++) { q += (V - q / C) / R * dt * 1000; t += dt; P.push([t, q]); }
    return P;
  }
  const until = (v, R, C) => -tau(R, C) * log(1 - v / V);              // 축전기가 v 가 되는 때
  /* 전지가 옮긴 에너지와 저장된 에너지, 저항이 낸 열 (mJ). 저항의 크기와 상관없다 */
  const supplied = C => C * V * V / 1000;
  const stored = C => supplied(C) / 2;
  function heat(R, C, n = 40000) {                                     // I²R 을 조금씩 더한 값
    const T = tau(R, C) * 16, dt = T / n;
    let W = 0;
    for (let i = 0; i < n; i++) W += current((i + .5) * dt, R, C) ** 2 * R * dt;
    return W;
  }
  /* ── 방전 ── */
  const V0 = 2000, CAP = 100;
  const span = R => R * CAP / 1000;                                    // RC (ms)
  const half = R => span(R) * log(2);                                  // 반으로 주는 시간
  const left = (t, R) => V0 * exp(-t / span(R));                       // 남은 전압
  const amp = (t, R) => left(t, R) / R;                                // 몸을 지나는 전류
  const Q0 = V0 * CAP / 1e6;                                           // 처음 전하 0.2 C
  const E0 = CAP * 1e-6 * V0 * V0 / 2;                                 // 200 J
  const given = (t, R) => E0 * (1 - (left(t, R) / V0) ** 2);           // 몸에 전해진 에너지
  const api = {V, tau, volt, charge, current, stairs, until, supplied, stored, heat, V0, CAP, span, half, left, amp, Q0, E0, given};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_13 = api;
})(typeof window !== 'undefined' ? window : globalThis);
