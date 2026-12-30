// G1-10 궤도의 모양과 에너지 모형: node --test tests/G1-10-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/10/G1-10-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const rel = (a, b, e = 1e-9) => near(a / b, 1, e);

test('지구 중심에서 16,000 km: 5 km/s 면 원, 7.07 km/s 면 벗어난다', () => {
  near(M.vCirc(), 5); near(M.vEsc(), 5 * Math.SQRT2);
  near(M.pot(M.R0), -25); near(M.kin(5), 12.5); near(M.energy(5), -12.5);
  rel(M.shoot(5).far, 16000); rel(M.shoot(5).near, 16000); near(M.period(16000) / 3600, 5.585, .001);
  assert.deepEqual([3.7, 3.8, 5, 6, 7, 7.1].map(M.kind), ['fall', 'ellipse', 'circle', 'ellipse', 'ellipse', 'escape']);
});

test('6 km/s 로 쏘면 전체 에너지 −7 MJ, 긴반지름 28,600 km, 가장 먼 점은 2.57배', () => {
  const o = M.shoot(6);
  near(M.energy(6), -7); near(o.a, 200000 / 7, 1e-6); near(o.far, 41142.857, .01); near(o.near, 16000, 1e-6);
  near(o.far / 16000, 2.571, .001); near(o.T / 3600, 13.33, .01); near(o.T / M.period(16000), 2.386, .001);
});

test('모자란 에너지 × 긴지름은 어느 속력에서나 400,000', () => {
  for (const v of [3.8, 4, 5, 5.5, 6, 6.6, 7]) { const o = M.shoot(v); near(-M.energy(v) * (o.near + o.far), 400000, 1e-4); near(M.axis(M.energy(v)), o.a, 1e-6); }
});

test('4 km/s 로 쏘면 가장 가까운 점이 약 7,500 km, 3.8 km/s 면 지구를 겨우 비껴간다', () => {
  near(M.shoot(4).near, 400000 / 17 - 16000, 1e-6); near(M.shoot(4).near, 7529, 1); near(M.shoot(4).a, 11765, 1);
  near(M.shoot(3.8).near, 6497, 1); assert.ok(M.shoot(3.7).near < M.R); near(M.shoot(7).far, 784000, 1);
});

test('원 궤도의 1.5배인 7.5 km/s 면 아주 먼 곳에서도 2.5 km/s 가 남는다', () => {
  near(M.energy(7.5), 3.125); near(M.left(7.5), 2.5); near(M.kin(7.5) / M.kin(5), 2.25);
  near(M.shoot(7.5).at(4e7).v, 2.5, .01);
});

test('도는 동안 에너지와 각운동량이 그대로이고 한 바퀴 뒤 제자리로 온다', () => {
  for (const o of [M.shoot(4), M.shoot(6), M.shoot(6.8), M.shoot(7.5)]) {
    near(o.at(0).x, -16000, 1e-5); near(o.at(0).y, 0, 1e-5);
    for (let i = 0; i <= 20; i++) { const t = (Number.isFinite(o.T) ? o.T : 2e5) * i / 20, q = o.at(t); near(q.v * q.v / 2 - M.GM / q.r, o.E, 1e-9); const d = .01, a = o.at(t + d); near((q.x * (a.y - q.y) - q.y * (a.x - q.x)) / d / o.h, 1, 1e-5); }
    if (Number.isFinite(o.T)) near(o.at(o.T).x, -16000, 1e-3);
  }
  assert.ok(M.shoot(6).at(100).y < 0);                          // 왼쪽에서 아래로 떠난다
});

test('지구와 같은 자리, 같은 속력이면 방향이 달라도 1년 만에 돌아온다', () => {
  for (const q of [0, 15, 30, 45, 60, 75]) {
    const o = M.toss(1, q, -.6); rel(o.a, 1, 1e-9); rel(o.T, 1, 1e-9); near(o.near + o.far, 2, 1e-9);
    near(o.e, Math.sin(q * Math.PI / 180), 1e-9); near(o.e, M.ecc(1, q), 1e-9); near(o.near, 1 - Math.sin(q * Math.PI / 180), 1e-9);
    near(o.h / 2, M.sweep(1, q), 1e-9); near(Math.PI * o.a * o.b, M.sweep(1, q), 1e-9);   // 1년에 쓴 넓이가 곧 타원의 넓이
    const p = o.at(1); near(p.x, Math.cos(-.6), 1e-9); near(p.y, Math.sin(-.6), 1e-9);
  }
  near(M.sweep(1, 60) / M.sweep(1, 0), .5); near(M.ecc(1, 60), .866, .001); near(M.toss(1, 30).near, .5, 1e-9); near(M.toss(1, 60).b, .5, 1e-9);
});

test('속력이 다르면 크기와 주기가 달라진다', () => {
  for (const [k, q] of [[.8, 0], [.9, 30], [1.1, 45], [1.2, 60]]) { const o = M.toss(k, q); near(o.a, M.sizeAU(k), 1e-9); near(o.T, M.yearOf(o.a), 1e-9); near(o.e, M.ecc(k, q), 1e-9); }
  near(M.sizeAU(1.2), 1.7857, 1e-3); near(M.yearOf(M.sizeAU(1.2)), 2.386, .001);
});

test('핼리 혜성: 0.586 AU 와 35.1 AU 에서 속력이 약 60배 다르다', () => {
  const [a, b] = M.ends(.586, 35.1); near(a, 54.6, .1); near(b, .91, .01); near(a / b, 35.1 / .586, 1e-9); near(a / b, 59.9, .1);
});

test('태양 쪽으로 10 km/s 를 더해도 쓸고 가는 넓이는 그대로라 태양을 비껴간다', () => {
  const u = 10 / M.KMS * 2 * Math.PI, o = M.orbit(1, 0, -u, 2 * Math.PI, M.SUN);
  near(o.h / 2, Math.PI, 1e-9); near(o.near, .749, .001);
});

test('태양 쪽으로만 툭툭 당기면 세모의 넓이가 모두 같다', () => {
  const {P} = M.kicks(1, 30, 1 / 14, 14); assert.equal(P.length, 15);
  for (let i = 1; i < P.length; i++) near(P[i].s, P[1].s, 1e-9);
  near(P[1].s, M.sweep(1, 30) / 14, 1e-9);
});
