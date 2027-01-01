// X16-01 베르누이 방정식 모형: node --test tests/X16-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X16/01/X16-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('단면적이 4분의 1이면 4배 빠르고 압력은 1875 Pa 낮다', () => {
  near(M.speed2(40, .5), 2);
  near(M.press(40, .5), 2125);
  near(M.cm(M.press(40, .5)), 21.25);
  near(M.litre(.5), 8);
});

test('문제의 답: 절반으로 좁히면 375 Pa, 6 cm 들어 올리면 2200 Pa, 12 cm 차이면 0.4 m/s', () => {
  near(M.P1 - M.press(80, .5), 375);
  near(M.press(40, .4, 6), 2200);
  near(M.venturi(12, 40), .4);
  near(M.P1 - M.press(40, .4), 1200);
});

test('압력이 한 일은 운동 에너지와 높이로 모두 바뀐다', () => {
  const w = M.work(40, .5, .8);
  near(w.into, 3.2); near(w.out, 1.7); near(w.k2 - w.k1, 1.5);
  for (const [a, v, z] of [[40, .5, 0], [55, .6, 8], [120, .3, 3]]) { const q = M.work(a, v, 1.3, z); near(q.into - q.out - q.lift, q.k2 - q.k1); }
});

test('관을 따라 어디서나 압력 + ½ρv² + ρgh 가 같고 지나가는 양도 같다', () => {
  for (const [a, v, z] of [[40, .5, 8], [100, .6, 4]]) for (let x = -5; x < 105; x += 3) {
    const q = M.at(x, a, v, z);
    near(q.p + M.head(q.u) + M.RHO * M.G * q.h / 100, M.P1 + M.head(v), 1e-6);
    near(q.u * M.area(x, a), M.A1 * v, 1e-9);
  }
});

test('막대를 끝까지 옮겨도 좁은 곳의 압력은 대기압보다 낮아지지 않는다', () => assert.ok(M.press(40, .6, 8) > 0));

test('부피로 센 자리: 넓은 곳의 5 cm 는 좁은 곳에서 20 cm 가 된다', () => {
  const L = M.lane(40, 0, 100), dq = 800 / L.V, q = L.vol(42), p = L.vol(10);
  near(L.pos(p + dq) - 10, 5, .02);
  near(L.pos(q + dq) - 42, 20, .02);
  near(L.pos(L.vol(33)), 33, 1e-6);
});

test('피토관: 50 m/s 에서 1500 Pa, 2배 빠르면 4배, 960 Pa 이면 40 m/s', () => {
  near(M.dyn(1.2, 50), 1500);
  near(M.dyn(1.2, 100), 6000);
  near(M.back(1.2, 960), 40);
  near(M.dyn(.6, 80), 1920);
  near(M.dial(1.2, 70), 70, 1e-9);
  near(M.dial(.6, 80), 80 / Math.SQRT2, 1e-9);
});

test('둥근 관 둘레의 흐름: 맨 앞에서 멈추고, 뒤쪽 옆면에서는 바깥과 같다', () => {
  near(M.cp(-.5, 1e-9), 1, 1e-6);
  const c = M.cp(6, M.skin(6));
  assert.ok(Math.abs(c) < .02, `옆 구멍 ${c}`);
  /* 겉면을 지나는 흐름은 겉면을 뚫지 않는다 */
  for (const x of [-.4, 0, 1, 3]) { const y = M.skin(x), h = 1e-4, s = (M.skin(x + h) - M.skin(x - h)) / (2 * h), [u, v] = M.flow(x, y); near(v / u, s, 1e-3); }
  /* 유량이 보존된다: 지나는 길 두 개 사이의 흐름 */
  const far = M.skin(-60, .8), side = M.skin(5, .8), body = M.skin(5);
  let f = 0; const n = 400; for (let i = 0; i < n; i++) { const y = body + (side - body) * (i + .5) / n; f += M.flow(5, y)[0] * y * (side - body) / n; }
  near(f, far * far / 2, 2e-3);
});

test('앞 구멍이 막힌 채 300 m 올라가면 약 92 m/s 를 가리키고, 강물이 20 cm 올라오면 2 m/s', () => {
  near(M.iced(1.2, 50, 0), 50, 1e-9);
  near(M.iced(1.2, 50, 300), 92.2, .05);
  near(M.back(M.RHO, M.RHO * M.G * .2), 2);
});

test('표준 대기: 5 km 에서 0.736 kg/m³, 밀도가 절반인 0.6 은 약 7 km', () => {
  near(M.alt(.7364), 5000, 15);
  near(M.alt(.59), 7000, 15);
  assert.equal(Math.round(M.alt(.6) / 1000), 7);
  assert.ok(M.alt(1.2) < 500);
});
