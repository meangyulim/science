/* G1-04 질량중심의 운동: 공중에서 터진 불꽃과 물 위의 배에서 걷는 사람. 브라우저(window.G1_04)와 Node 테스트(tests/G1-04-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s·N·s, g = 10 m/s², 공기와 물의 저항은 없다고 본다.
   불꽃: 4 kg, 옆으로 10 m/s · 위로 30 m/s 로 쏘아 3초 뒤 꼭대기(옆으로 30 m, 높이 45 m)에서 터진다. 터지지 않으면 60 m 에 떨어진다 */
(function (root) {
  'use strict';
  const G = 10, ALL = 4, V = 10, UP = 30, T0 = UP / G, X0 = V * T0, H = UP * UP / (2 * G), LAND = 2 * X0;
  /* 질량중심: [[질량, x, y], …] 의 무게를 둔 평균 */
  const center = list => {
    const M = list.reduce((a, p) => a + p[0], 0);
    return [1, 2].map(k => list.reduce((a, p) => a + p[0] * (p[k] || 0), 0) / M);
  };
  const path = t => [V * t, UP * t - G * t * t / 2];                       // 터지지 않았을 때
  /* 터지며 두 조각이 충격량 J 를 반대로 주고받는다. th 는 앞 조각이 튀는 각(0 이면 옆으로) */
  const split = (J, m, th = 0) => {
    const c = Math.cos(th), s = Math.sin(th), n = ALL - m;
    return {n, a: [V + J * c / m, J * s / m], b: [V - J * c / n, -J * s / n]};
  };
  const vcm = (J, m) => { const q = split(J, m); return (m * q.a[0] + q.n * q.b[0]) / ALL; };
  /* 꼭대기에서 v 로 나간 조각. 땅에 닿으면 그 자리에 멈춘다 */
  const drop = v => (v[1] + Math.sqrt(v[1] * v[1] + 2 * G * H)) / G;       // 땅에 닿을 때까지(터진 뒤)
  const fly = (v, e) => { const q = Math.max(0, Math.min(e, drop(v))); return [X0 + v[0] * q, H + v[1] * q - G * q * q / 2]; };
  function burst(t, J, m, th = 0) {
    if (t <= T0) { const p = path(Math.max(0, t)); return {a: p, b: p, c: p}; }
    const q = split(J, m, th), a = fly(q.a, t - T0), b = fly(q.b, t - T0);
    return {a, b, c: center([[m, ...a], [q.n, ...b]])};
  }
  const land = (J, m) => { const q = split(J, m); return {a: fly(q.a, 99)[0], b: fly(q.b, 99)[0]}; };
  /* 여러 조각: 질량이 같고 사방으로 고르게 튄다. 바깥 16개 13 m/s, 안쪽 8개 7 m/s */
  const RAYS = [[16, 13, 0], [8, 7, .2]].flatMap(([n, u, a]) => Array.from({length: n}, (_, i) => { const r = a + i * 2 * Math.PI / n; return [V + u * Math.cos(r), u * Math.sin(r)]; }));
  const many = t => RAYS.map(v => fly(v, t - T0));
  /* 배: 사람 m, 배 B, 배 위에서 걸은 거리 L. 바깥에서 가로로 미는 힘이 없다 */
  const LEN = 3;
  const boat = (m, B, L = LEN) => m * L / (m + B);
  /* 걸은 비율 k(0~1)일 때의 자리. 배의 가운데를 0, 사람은 배 가운데에서 L/2 뒤에서 출발한다 */
  const deck = (m, B, k, L = LEN) => { const b = -boat(m, B, L) * k, p = b - L / 2 + L * k; return {b, p, c: center([[m, p], [B, b]])[0]}; };
  /* 배면뛰기: 바의 가운데가 (0, 0). 몸의 부분마다 [질량의 비율, x, y] */
  const FLOP = [[.08, .66, -.3], [.5, .24, .08], [.2, -.2, .04], [.12, -.42, -.36], [.1, .5, -.35]];
  const api = {G, ALL, V, UP, T0, X0, H, LAND, LEN, center, path, split, vcm, drop, fly, burst, land, RAYS, many, boat, deck, FLOP};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_04 = api;
})(typeof window !== 'undefined' ? window : globalThis);
