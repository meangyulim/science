// G4-12 기본 입자와 표준 모형: node --test tests/G4-12-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/12/G4-12-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('위 둘 아래 하나는 +1, 위 하나 아래 둘은 0, 위 셋은 +2, 아래 셋은 −1', () => {
  assert.equal(M.third(2, 1), 3); assert.equal(M.third(1, 2), 0); assert.equal(M.third(3, 0), 6); assert.equal(M.third(0, 3), -3);
  assert.equal(M.made(2, 1)[0], '양성자'); assert.equal(M.made(1, 2)[0], '중성자');
});

test('전하의 합은 쿼크가 셋씩 모일 때만 정수다', () => {
  for (let u = 0; u < 9; u++) for (let d = 0; d < 9; d++) assert.equal(M.whole(u, d), (u + d) % 3 === 0, `${u} ${d}`);
  const n = []; for (let u = 0; u <= 3; u++) for (let d = 0; d <= 3; d++) if (u + d && M.whole(u, d)) { n.push(`${u}${d}`); assert.ok(M.made(u, d)); } else assert.equal(M.made(u, d), null);
  assert.deepEqual(n, ['03', '12', '21', '30', '33']);
});

test('쿼크의 질량은 양성자 질량의 약 1% 뿐이다', () => {
  near(M.quarks(2, 1), 9.02, .01); near(M.share(2, 1) * 100, .96, .01); near(M.share(1, 2) * 100, 1.23, .01);
  near(M.body(60), .65, .02);
});

test('산소 원자핵(양성자 8, 중성자 8)에는 위 쿼크가 24개 있다', () => assert.equal(8 * 2 + 8 * 1, 24));

test('반쿼크는 전하가 반대: 위와 반아래는 +1, 위와 반위는 0, 아래와 반위는 −1', () => {
  assert.equal(2 + 1, 3); assert.equal(2 - 2, 0); assert.equal(-1 - 2, -3);
  // 양성자(위 위 아래) → 중성자(위 아래 아래) + 파이온(위 반아래): 전하가 그대로
  assert.equal(M.third(2, 1), M.third(1, 2) + 3);
});

test('델타 입자의 수명은 10⁻²³초보다 짧다', () => { near(M.DELTA, 5.6e-24, .1e-24); assert.ok(M.DELTA < 1e-23); });

test('휘는 반지름은 p/(0.3B): 2 T 에서 2 GeV/c 는 3.3 m, 3 GeV/c 는 5 m, 6 GeV/c 는 10 m', () => {
  near(M.radius(2), 3.33, .01); near(M.radius(3), 5, 1e-9); near(M.radius(6), 10, 1e-9); near(M.radius(3.8 * .3, 3.8), 1, 1e-9);
  const e = 1.602177e-19, c = 2.998e8, p = 3e9 * e / c; near(p / e / 2, 5, .01);   // SI 로 다시: R = p/(qB)
});

test('자기장이 화면에서 나올 때 위로 가는 양전자는 오른쪽, 전자는 왼쪽으로 휜다', () => {
  assert.ok(M.force(1, 0, 1, 2)[0] > 0 && M.force(-1, 0, 1, 2)[0] < 0);
  for (const q of [1, -1]) for (const phi of [0, .7, Math.PI / 2, 2.4, -1]) for (const B of [2, -2]) {
    const T = M.track(q, 4, phi, B), [x0, y0] = T.pos(.5), [x1, y1] = T.pos(.6), [x2, y2] = T.pos(.7), F = M.force(q, x1 - x0, y1 - y0, B), a = [x2 - 2 * x1 + x0, y2 - 2 * y1 + y0];
    assert.ok(F[0] * a[0] + F[1] * a[1] > 0, `${q} ${phi} ${B}`);                      // 실제로 꺾인 쪽이 힘의 쪽
  }
  assert.ok(M.track(1, 2, Math.PI / 2).pos(1.5)[0] > .1 && M.track(-1, 2, Math.PI / 2).pos(1.5)[0] < -.1);
});

test('그린 자취의 반지름이 셈한 반지름과 같고, 중성인 입자는 곧게 간다', () => {
  for (const p of [1, 2, 6, 20]) { const T = M.track(-1, p, .3), [a, b, c] = [.3, .9, 1.5].map(T.pos), d = (u, v) => Math.hypot(u[0] - v[0], u[1] - v[1]);
    const S = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])); near(d(a, b) * d(b, c) * d(a, c) / 2 / S / M.radius(p), 1, 1e-6); }
  const [x, y] = M.track(0, 5, 0).pos(3); near(x, 3); near(y, 0);
});

test('멈추는 층: 전자와 광자는 결정 벽, 양성자는 쇠벽, 뮤온과 중성미자는 끝까지', () => {
  const [e, ep, g, p, mu, nu] = M.KIND;
  for (const k of [e, ep, g]) assert.ok(k.end > M.EC[0] && k.end < M.EC[1]);
  assert.ok(p.end > M.HC[0] && p.end < M.HC[1]); for (const k of [mu, nu]) assert.ok(k.end > M.MU2[1]);
});

test('보이는 운동량에 모자란 운동량을 더하면 0이 된다', () => {
  const L = [[5, 3.4], [4, 1.2], [3, 5.2]], [x, y] = M.lost(L); near(L.reduce((a, [p, f]) => a + p * Math.cos(f), x), 0); near(L.reduce((a, [p, f]) => a + p * Math.sin(f), y), 0);
});

test('62.5 GeV 광자 둘이 반대로 나오면 125 GeV, 70 과 60 GeV 가 150° 로 벌어져도 약 125 GeV', () => { near(M.pair(62.5, 62.5, 180), 125, 1e-9); near(M.pair(70, 60, 150), 125.2, .1); });
