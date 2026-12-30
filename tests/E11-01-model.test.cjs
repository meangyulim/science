// E11-01 등전위면 모형: node --test tests/E11-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E11/01/E11-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('10 V 가 1 cm 만에 떨어지면 1000 V/m, +1 μC 은 1 mN 을 받는다', () => {
  near(M.field(10, 1), 1000); near(M.field(10, 2), 500); near(M.field(10, 4), 250); near(M.field(20, 2), 1000);
  near(M.push(1000), 1); near(M.push(250), .25); near(M.work(1, 10), 10);
});

test('지도에서 금속판은 0 번 선이고, 이웃한 선의 간격은 판 쪽 1 cm 에서 반대쪽 4 cm 넘게까지 고르게 넓어진다', () => {
  for (const y of [-20, 0, 7]) near(M.level(-M.A, y), 0, 1e-9);
  const g = Array.from({length: 13}, (_, i) => M.spot(Math.PI * i / 12).gap);
  near(g[12], 1, .01); assert.ok(g[0] > 4);
  for (let i = 1; i < g.length; i++) assert.ok(g[i] < g[i - 1]);
  for (const d of [1, 1.5, 2, 2.5, 3, 3.5, 4]) near(M.at(d).gap, d, .01);
});

test('간격으로 구한 전기장은 그 자리의 기울기와 맞고, 방향은 등전위선에 수직이며 전위가 낮은 쪽이다', () => {
  for (const d of [1, 2, 3, 4]) {
    const p = M.at(d), avg = M.field(10, d), here = p.dir.e * 100 * 10;
    assert.ok(Math.abs(avg / here - 1) < .06, `${d}: ${avg} ${here}`);
    const e = .001, along = M.level(p.x - p.dir.y * e, p.y + p.dir.x * e) - M.level(p.x + p.dir.y * e, p.y - p.dir.x * e);
    near(along, 0, 1e-6);
    assert.ok(M.level(p.x + p.dir.x * .1, p.y + p.dir.y * .1) < M.level(p.x, p.y));
  }
});

test('+2 nC 에서 30 cm 는 200 V/m · 60 V, 60 cm 는 50 V/m · 30 V 이고 20 cm 는 450 V/m 이다', () => {
  near(M.E(2, 30), 200, 1e-6); near(M.V(2, 30), 60, 1e-6); near(M.E(2, 60), 50, 1e-6); near(M.V(2, 60), 30, 1e-6);
  near(M.E(2, 20), 450, 1e-6); near(M.gap(2, 30), 5, 1e-6); near(M.gap(2, 60), 20, 1e-6); near(M.gap(4, 30), 2.5, 1e-6);
  near(M.rOf(2, 120), 15, 1e-6); near(M.E(2, 15), 800, 1e-6);
});

test('+ 와 − 의 가운데는 바깥이나 위쪽보다 전기장이 세고, + 두 개의 가운데 위에서는 위쪽을 향한다', () => {
  const pm = [{q: 20, x: -14, y: 0}, {q: -20, x: 14, y: 0}], pp = [{q: 20, x: -14, y: 0}, {q: 20, x: 14, y: 0}], e = (c, x, y) => Math.hypot(...M.pull(c, x, y));
  assert.ok(e(pm, 0, 0) > 1.8 * e(pm, -28, 0)); assert.ok(e(pm, -28, 0) > e(pm, 0, 18));
  const [x, y] = M.pull(pp, 0, 13); near(x, 0, 1e-12); assert.ok(y > 0);
  for (const [p] of M.iso(pp, 1.6, [-44, 44, -27, 27])) near(M.volt(pp, ...p), 1.6, .06);
});
