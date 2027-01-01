/* X25-02 경계면의 반사율: 두 물질의 경계에 수직으로 들어온 빛의 진폭과 세기. 브라우저(window.X25_02)와 Node 테스트(tests/X25-02-model.test.cjs)에서 같이 쓴다.
   들어온 전기장의 진폭을 1 로 센다. 자기장은 B = nE/c 라서 n × E 로 센다. 자성이 없고 빛을 흡수하지 않는 물질이다 */
(function (root) {
  'use strict';
  const {PI, sin, cos, sqrt, log} = Math;
  const r = (a, b) => (a - b) / (a + b);                          // 되돌아온 전기장의 진폭 (−면 뒤집혔다)
  const t = (a, b) => 2 * a / (a + b);                            // 지나간 전기장의 진폭
  const R = (a, b) => r(a, b) ** 2;                               // 되돌아온 빛의 세기
  const T = (a, b) => b / a * t(a, b) ** 2;                       // 지나간 빛의 세기. 세기는 n × 진폭²
  /* 되돌아온 진폭을 x 로 두고 전기장만 이어 붙였을 때 경계 양쪽의 값 */
  const match = (x, a, b) => ({E: [1 + x, 1 + x], B: [a * (1 - x), b * (1 + x)]});
  /* 경계 x = 0 을 지나는 파. k 는 왼쪽 물질에서의 파수, 오른쪽은 n 에 비례해 커진다. x 쪽의 전기장과 자기장 */
  function field(x, ph, a, b, k, ra = r(a, b), ta = t(a, b)) {
    if (x <= 0) { const i = cos(k * x - ph), q = ra * cos(k * x + ph); return {E: i + q, B: a * (i - q)}; }
    const q = ta * cos(k * b / a * x - ph); return {E: q, B: b * q};
  }
  const keep = (R1, N) => (1 - R1) ** N;                          // 면을 N 개 지나고 남은 빛 (되돌아온 빛이 다시 오는 것은 세지 않는다)
  const pane = R1 => 2 * R1 / (1 + R1);                           // 유리 한 장: 두 면 사이를 오가는 빛까지 모두 더한 반사
  const faces = (R1, q) => log(q) / log(1 - R1);                  // 남은 빛이 q 가 되는 면의 수
  /* 얇은 막: 굴절률 a | 막 f, 두께 d(막 속의 파장으로 센다) | b. 되돌아온 진폭 [실수, 허수] */
  function film(a, f, b, d) {
    const p = r(a, f), q = r(f, b), w = 4 * PI * d, c = cos(w), s = -sin(w), nr = p + q * c, ni = q * s, dr = 1 + p * q * c, di = p * q * s, D = dr * dr + di * di;
    return [(nr * dr + ni * di) / D, (ni * dr - nr * di) / D];
  }
  const filmR = (a, f, b, d) => { const z = film(a, f, b, d); return z[0] ** 2 + z[1] ** 2; };
  /* 위에서 본 둥근 막대(반지름 1, 굴절률 b)에 높이 h 로 들어온 광선. 둘레의 굴절률은 a. 두 점과 나가는 방향, 첫 면에서 되돌아온 방향. 막대를 비껴가면 null */
  function trace(h, a, b) {
    if (Math.abs(h) >= 1) return null;
    const p = [-sqrt(1 - h * h), h], bend = (d, n, m1, m2) => { const c = -(d[0] * n[0] + d[1] * n[1]), k = m1 / m2, q = 1 - k * k * (1 - c * c); return q < 0 ? null : [k * d[0] + (k * c - sqrt(q)) * n[0], k * d[1] + (k * c - sqrt(q)) * n[1]]; };
    const d1 = bend([1, 0], p, a, b); if (!d1) return null;
    const L = -2 * (p[0] * d1[0] + p[1] * d1[1]), q = [p[0] + d1[0] * L, p[1] + d1[1] * L], d2 = bend(d1, [-q[0], -q[1]], b, a), c = -p[0];
    return {p, q, d1, d2, back: [1 - 2 * c * c, 2 * c * p[1]]};
  }
  const api = {r, t, R, T, match, field, keep, pane, faces, film, filmR, trace};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X25_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
