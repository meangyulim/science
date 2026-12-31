/* G4-01 회전 좌표계: 도는 원판 위의 공과 도는 지구의 계산 모형. 브라우저(window.G4_01)와 Node 테스트(tests/G4-01-model.test.cjs)에서 같이 쓴다.
   단위 m·s·rad. x 는 오른쪽, y 는 위쪽, 각은 반시계가 +. 원판과 북반구의 땅은 위에서 보면 반시계로 돈다.
   원판 위의 공에는 마찰이 없다고 본다(원판이 공을 끌고 가지 못한다). 지구가 도는 각속도는 7.292×10⁻⁵ rad/s */
(function (root) {
  'use strict';
  const {sin, cos, PI, hypot} = Math, RAD = PI / 180;
  const R = 2;                                                  // 원판의 반지름
  const turn = ([x, y], a) => [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a)];
  /* ── 원판 ── */
  const cross = v => R / v;                                     // 가운데에서 테두리까지 걸린 시간
  const angle = (w, v) => w * cross(v);                         // 그동안 원판이 돈 각
  const miss = (w, v) => R * angle(w, v);                       // 테두리를 따라 잰, 휘어 보이는 거리
  const side = (w, v, t) => v * t * w * t;                      // t 초 뒤 옆으로 벗어난 호의 길이 = (vt)(ωt) = ½(2ωv)t²
  const ground = (v, t) => [0, v * t];                          // 땅에서 본 공: 위쪽으로 곧게
  const disc = (w, v, t) => turn(ground(v, t), -w * t);         // 원판에서 본 공: 원판이 돈 만큼 되돌린 자리
  const discV = (w, v, t) => { const [x, y] = disc(w, v, t), [a, b] = turn([0, v], -w * t); return [a + w * y, b - w * x]; };   // v′ = v − ω×r
  /* 원판에 탄 사람이 더해야 하는 힘(1 kg 마다). 원심력 ω²r 은 바깥으로, 코리올리 힘 2ωv′ 은 움직이는 방향의 오른쪽으로(반시계일 때) */
  const fict = (w, [x, y], [a, b]) => ({cen: [w * w * x, w * w * y], cor: [2 * w * b, -2 * w * a]});
  /* 두 힘만 넣고 원판 위에서 한 걸음씩 이어 간 길 */
  function ride(w, v, T, n = 2000) {
    let q = [0, 0, 0, v];
    const h = T / n, P = [[0, 0]], f = ([x, y, a, b]) => { const {cen, cor} = fict(w, [x, y], [a, b]); return [a, b, cen[0] + cor[0], cen[1] + cor[1]]; }, add = (p, k, s) => p.map((u, i) => u + k[i] * s);
    for (let i = 0; i < n; i++) {
      const a = f(q), b = f(add(q, a, h / 2)), c = f(add(q, b, h / 2)), d = f(add(q, c, h));
      q = q.map((u, j) => u + (a[j] + 2 * b[j] + 2 * c[j] + d[j]) * h / 6);
      P.push([q[0], q[1]]);
    }
    return P;
  }
  const gravity = (r, rpm) => { const w = rpm * 2 * PI / 60; return r * w * w; };   // 우주 정거장 바닥에서 느끼는 중력
  /* ── 지구 ── */
  const OMEGA = 7.292e-5, DAY = 2 * PI / OMEGA / 3600;          // 한 바퀴 23.93시간
  const spin = lat => 360 * sin(lat * RAD);                     // 하루 동안 발밑의 땅이 도는 각(°). 북반구는 반시계(+)
  const pend = lat => DAY / sin(lat * RAD);                     // 푸코 진자가 한 바퀴 도는 시간(시간)
  const cor = (v, lat) => 2 * OMEGA * v * sin(lat * RAD);       // 코리올리 가속도(m/s²). 북반구는 오른쪽(+)
  const bend = (v, lat, t = 3600) => cor(v, lat) * t * t / 2;   // t 초 동안 옆으로 휜 거리
  /* 가운데의 저기압으로 모여드는 공기: 안쪽으로 당기는 힘 P, 코리올리 힘(f > 0 이면 오른쪽), 쓸림 k. 크기는 그림에 맞춘 값 */
  function swirl(f, a0, o = {}) {
    const P = o.P ?? .5, k = o.k ?? .9, h = .02, L = [];
    let x = cos(a0), y = sin(a0), a = 0, b = 0;
    for (let i = 0; i < 900; i++) {
      if (i % 5 === 0) L.push([x, y, a, b]);
      const r = hypot(x, y) || 1e-9, s = P * Math.min(1, r / .25);
      a += (-s * x / r + f * b - k * a) * h;
      b += (-s * y / r - f * a - k * b) * h;
      x += a * h;
      y += b * h;
      if (hypot(x, y) < .1) break;
    }
    return L;
  }
  const api = {R, turn, cross, angle, miss, side, ground, disc, discV, fict, ride, gravity, OMEGA, DAY, spin, pend, cor, bend, swirl};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
