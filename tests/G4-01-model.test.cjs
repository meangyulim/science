// G4-01 회전 좌표계 모형: node --test tests/G4-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/01/G4-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('0.5 rad/s 로 도는 원판에서 1 m/s 로 굴리면 2초 동안 1 rad 돌아 2 m 휘어 보인다', () => {
  near(M.cross(1), 2); near(M.angle(.5, 1), 1); near(M.miss(.5, 1), 2);
  near(M.miss(.5, 2), 1);                       // 문제: 1 m 옆에 앉은 친구에게는 2 m/s
  near(M.miss(1, 1) / M.miss(.5, 1), 2);
});

test('반시계로 돌면 원판에서 본 공은 움직이는 방향의 오른쪽으로 휜다', () => {
  for (const [w, s] of [[.5, 1], [-.5, -1]]) {
    const [x, y] = M.disc(w, 1, 1.5);
    assert.ok(x * s > 0 && y > 0);              // 위로 굴렸으니 오른쪽은 +x
    /* 자취의 굽은 쪽: 속도 × 가속도의 부호가 음수면 오른쪽 */
    const h = 1e-3, a = M.disc(w, 1, 1), b = M.disc(w, 1, 1 + h), c = M.disc(w, 1, 1 + 2 * h);
    assert.ok(((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0])) * s < 0);
    const {cor} = M.fict(w, a, [0, 1]);
    assert.ok(cor[0] * s > 0); near(cor[1], 0);
  }
});

test('땅에서 본 곧은 길을 되돌린 자취와, 두 겉보기 힘만으로 이어 간 자취가 같다', () => {
  for (const [w, v] of [[.5, 1], [1.5, 1], [.3, 4], [-.7, 2]]) {
    const T = M.cross(v), P = M.ride(w, v, T);
    for (const k of [.25, .5, 1]) { const p = P[k * 2000], q = M.disc(w, v, T * k); near(p[0], q[0], 1e-8); near(p[1], q[1], 1e-8); }
  }
});

test('원판에서 본 속도가 자취의 기울기와 같고, 테두리에서는 코리올리 힘이 원심력보다 크다', () => {
  const w = .5, v = 1, t = 1.3, h = 1e-6, a = M.disc(w, v, t - h), b = M.disc(w, v, t + h), u = M.discV(w, v, t);
  near((b[0] - a[0]) / 2 / h, u[0], 1e-6); near((b[1] - a[1]) / 2 / h, u[1], 1e-6);
  const f = M.fict(w, M.disc(w, v, 2), M.discV(w, v, 2));
  near(Math.hypot(...f.cen), .5); near(Math.hypot(...f.cor), Math.SQRT2, 1e-9);
});

test('옆으로 벗어난 거리는 1 : 4 : 9 : 16 으로 늘고 ½(2ωv)t² 과 같다', () => {
  const d = [.5, 1, 1.5, 2].map(t => M.side(.5, 1, t));
  [1, 4, 9, 16].forEach((k, i) => near(d[i] / d[0], k));
  near(d[3], 2 * .5 * 1 * 2 * 2 / 2); near(d[3], M.miss(.5, 1));
});

test('반지름 100 m 정거장을 1분에 3바퀴 돌리면 약 9.9 m/s²', () => {
  near(M.gravity(100, 3), 9.87, .01);
  near(3 * 2 * Math.PI / 60, .314, .001);
});

test('푸코 진자: 극에서 하루 360°, 서울(37.6°)에서 약 220°, 한 바퀴 약 39시간, 30°에서 180°', () => {
  near(M.spin(90), 360); near(M.spin(0), 0); near(M.spin(30), 180); near(M.spin(37.6), 219.7, .1);
  near(M.pend(37.6), 39.2, .1); near(M.pend(37.6) / 4, 9.8, .05); near(M.spin(37.6) / M.DAY, 9.18, .01);
  assert.ok(M.spin(-30) < 0);
});

test('20 m/s 바람은 서울에서 1시간 동안 약 11.5 km 오른쪽으로 휜다. 남반구는 왼쪽', () => {
  near(M.cor(20, 37.6) * 1000, 1.78, .005); near(M.bend(20, 37.6) / 1000, 11.5, .05);
  assert.ok(M.bend(20, -37.6) < 0); near(M.bend(20, 0), 0);
  /* 원판과 같은 셈: 간 거리 × 그동안 땅이 돈 각 */
  near(M.bend(20, 37.6), 20 * 3600 * M.spin(37.6) * Math.PI / 180 / M.DAY, 1e-6);
});

test('세면대: 0.1 m/s 로 흐르는 물의 코리올리 가속도는 중력의 약 100만분의 1', () => {
  const a = M.cor(.1, 37.6);
  near(a, 8.9e-6, 1e-7); assert.ok(10 / a > 1e6 && 10 / a < 1.2e6);
  near(M.bend(.1, 37.6, 2) * 1000, .018, .001);  // 2초에 0.02 mm
});

test('저기압으로 모여드는 공기는 북반구에서 반시계, 남반구에서 시계 방향으로 돈다', () => {
  for (const f of [1.6, -1.6]) for (let i = 0; i < 8; i++) {
    const L = M.swirl(f, i * Math.PI / 4), p = L[Math.floor(L.length * .7)], q = L.at(-1);
    assert.ok((p[0] * p[3] - p[1] * p[2]) * f > 0);
    assert.ok(Math.hypot(q[0], q[1]) < .4);      // 가운데로 모여든다
  }
});
