/* G2-04 전기 쌍극자: +10 nC 과 −10 nC 이 붙은 막대가 만드는 전기장, 고른 전기장 속에서 받는 돌림힘과 에너지.
   브라우저(window.G2_04)와 Node 테스트(tests/G2-04-model.test.cjs)에서 같이 쓴다. k = 9 × 10⁹ N·m²/C² → kq = 90 V·m (10 nC)
   ① 거리 r 과 간격 d 는 cm, 전기장 V/m, 전위 V. 거리는 막대의 가운데에서 잰다.
   ② 막대의 길이 10 cm, 전기장 kV/m, 힘 μN, 돌림힘 μN·m, 에너지 μJ */
(function (root) {
  'use strict';
  const {sin, cos, PI, hypot} = Math;
  const Q = 10, K = 9, KQ = K * Q;                                     // V·m
  /* ── ① 만드는 전기장: 막대의 축 위, + 쪽 ── */
  const one = r => KQ / (r / 100) ** 2;                                // 전하 하나가 r cm 에서
  const plus = (r, d) => one(r - d / 2), minus = (r, d) => one(r + d / 2);
  const left = (r, d) => plus(r, d) - minus(r, d);                     // 지워지고 남은 것
  const moment = (d, q = Q) => q * d / 100;                            // p = qd (nC·m)
  const far = (r, d) => 2 * KQ * (d / 100) / (r / 100) ** 3;           // 멀리서 어림한 값 2kqd/r³
  const share = (r, d) => 2 * d / r;                                   // 하나의 세기 가운데 남는 몫(어림)
  /* 축에서 th(rad) 만큼 돌아간 곳의 전위. + 가 th = 0 쪽 */
  const volt = (r, d, th) => { const x = r * cos(th), y = r * sin(th); return KQ * 100 * (1 / hypot(x - d / 2, y) - 1 / hypot(x + d / 2, y)); };
  const voltFar = (r, d, th) => KQ * (d / 100) * cos(th) / (r / 100) ** 2;
  /* 전기장 (cm 좌표). 화살표와 전기력선에 쓴다 */
  const field = (x, y, d) => { const f = (c, s) => { const dx = x - c, r = hypot(dx, y) || 1e-6; return [s * dx / r ** 3, s * y / r ** 3]; }, a = f(d / 2, 1), b = f(-d / 2, -1); return [(a[0] + b[0]) * KQ * 1e4, (a[1] + b[1]) * KQ * 1e4]; };
  /* + 전하에서 각 a 로 나온 전기력선 */
  function trace(a, d, R = 60, h = .25) {
    let x = d / 2 + .6 * cos(a), y = .6 * sin(a); const p = [[x, y]];
    for (let i = 0; i < 4000; i++) {
      const [u, v] = field(x, y, d), e = hypot(u, v), [u2, v2] = field(x + u / e * h / 2, y + v / e * h / 2, d), e2 = hypot(u2, v2);
      x += u2 / e2 * h; y += v2 / e2 * h; p.push([x, y]);
      if (hypot(x + d / 2, y) < .6 || hypot(x, y) > R * 3) break;
    }
    return p;
  }
  /* ── ② 돌림힘 ── */
  const LEN = 10;                                                      // cm
  const force = E => Q * E;                                            // nC × kV/m = μN
  const width = deg => LEN * sin(deg * PI / 180);                      // 두 힘이 벌어진 폭 (cm)
  const torque = (E, deg) => force(E) * width(deg) / 100;              // μN·m
  const energy = (E, deg) => -moment(LEN) * E * cos(deg * PI / 180);   // −pE cosθ (μJ)
  /* 살짝 잦아들며 흔들리는 막대: θ″ = −w² sinθ − cθ′. 처음 각도(도)에서 가만히 놓은 뒤 t 초마다의 각도 */
  function swing(deg, T = 12, w = 3, c = .28, dt = .01) { let a = deg * PI / 180, v = 0; const out = [deg]; for (let i = 0; i < T / dt; i++) { const f = -w * w * sin(a) - c * v; v += f * dt; a += v * dt; out.push(a * 180 / PI); } return t => out[Math.min(out.length - 1, Math.max(0, Math.round(t / dt)))]; }
  /* 고르지 않은 전기장: 가까운 쪽이 a, 먼 쪽이 b 떨어진 알갱이가 받는 두 힘의 비 */
  const pulls = (a, b) => ({near: b * b, far: a * a, net: b * b - a * a});
  const WATER = 6.2e-30, OVEN = 2.45e9;                                // 물 분자의 쌍극자 모멘트(C·m), 전자레인지의 진동수(Hz)
  const api = {Q, K, KQ, one, plus, minus, left, moment, far, share, volt, voltFar, field, trace, LEN, force, width, torque, energy, swing, pulls, WATER, OVEN};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
