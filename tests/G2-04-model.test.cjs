// G2-04 전기 쌍극자 모형: node --test tests/G2-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/04/G2-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('20 cm 에서 2778 − 1860 = 918 V/m, 40 cm 에서 623 − 510 = 113 V/m', () => {
  near(M.plus(20, 4), 2778, .5); near(M.minus(20, 4), 1860, .6); near(M.left(20, 4), 918, .5);
  near(M.plus(40, 4), 623, .5); near(M.minus(40, 4), 510, .5); near(M.left(40, 4), 113, .5);
});

test('2배 멀어지면 전하 하나는 4분의 1, 쌍극자는 약 8분의 1', () => {
  near(M.one(40) / M.one(20), 1 / 4); near(M.left(40, 4) / M.left(20, 4), 1 / 8, .003); near(M.left(80, 4) / M.left(20, 4), 1 / 64, .0004);
  near(M.far(40, 4) / M.far(20, 4), 1 / 8); near(M.far(20, 4), 900);
  assert.ok(M.left(80, 4) / M.far(80, 4) < 1.004);
});

test('남는 몫은 40%, 20% 로 거리에 반비례한다', () => {
  near(M.share(20, 4), .4); near(M.share(40, 4), .2); near(M.one(20), 2250); near(M.one(40), 562.5);
  near(M.one(20) * M.share(20, 4), M.far(20, 4)); near(M.left(20, 4) / M.one(20), .4, .01); near(M.left(40, 4) / M.one(40), .2, .002);
});

test('멀리서는 곱 qd 만 보인다: 10 nC × 8 cm 와 20 nC × 4 cm', () => {
  near(M.moment(8), .8); near(M.moment(4, 20), .8);
  near(M.left(40, 8), 230, .5); near(2 * M.left(40, 4), 226, .5);
});

test('옆에서는 전위가 0, 60° 에서는 절반', () => {
  near(M.volt(20, 4, Math.PI / 2), 0, 1e-9); near(M.voltFar(20, 4, 0), 90); near(M.voltFar(20, 4, Math.PI / 3), 45, 1e-9);
  near(M.volt(20, 4, 0), 90.9, .05); near(M.volt(20, 4, Math.PI / 3), 45, .5); near(M.volt(20, 4, Math.PI), -90.9, .05);
});

test('그림에 쓰는 전기장이 축 위의 값과 같다. 전기력선은 − 전하로 돌아간다', () => {
  near(M.field(20, 0, 4)[0], M.left(20, 4), 1e-6); near(M.field(20, 0, 4)[1], 0);
  assert.ok(M.field(0, 20, 4)[0] < 0); near(M.field(0, 20, 4)[0] / -M.far(20, 4), .5, .01);
  const p = M.trace(1.4, 4).at(-1); assert.ok(Math.hypot(p[0] + 2, p[1]) < .9);
});

test('문제: 3배 멀어지면 약 27분의 1 인 33 V/m', () => { near(M.left(60, 4), 33.4, .1); near(918 / 27, 34); near(918 / 3, 306); near(918 / 9, 102); });

test('문제: 2배 멀어진 곳에서 같은 세기를 만들려면 간격은 8배', () => {
  near(M.left(20, 1), 225.3, .1); near(M.left(40, 8), 229.6, .1);
  const best = [1, 2, 3, 4, 5, 6, 7, 8].filter(d => Math.abs(M.left(40, d) / M.left(20, 1) - 1) < .05); assert.deepEqual(best, [8]);
});

test('20 kV/m 에서 두 힘은 200 μN. 직각이면 20, 30° 면 10 μN·m', () => {
  near(M.force(20), 200); near(M.torque(20, 90), 20); near(M.torque(20, 30), 10, 1e-9); near(M.torque(20, 150), 10, 1e-9); near(M.torque(20, 0), 0); near(M.torque(20, 180), 0, 1e-12);
  for (const d of [15, 60, 105]) near(M.torque(20, d), M.moment(M.LEN) * 20 * Math.sin(d * Math.PI / 180), 1e-9);
});

test('에너지는 나란할 때 −20 μJ 로 가장 낮고, 기울기가 돌림힘이다', () => {
  near(M.energy(20, 0), -20); near(M.energy(20, 90), 0, 1e-9); near(M.energy(20, 180), 20);
  for (const d of [30, 75, 140]) near((M.energy(20, d + .01) - M.energy(20, d - .01)) / (.02 * Math.PI / 180), M.torque(20, d), 1e-4);
});

test('흔들리는 막대는 0° 를 지나며 잦아든다', () => { const f = M.swing(90); near(f(0), 90); let lo = 99; for (let t = 0; t < 4; t += .02) lo = Math.min(lo, f(t)); assert.ok(lo < -50); assert.ok(Math.abs(f(12)) < 25); });

test('문제: 40 kV/m 에서 30° 기울면 20 μN·m', () => { near(M.torque(40, 30), 20, 1e-9); near(M.torque(40, 90), 40); near(M.torque(40, 60), 34.6, .1); });

test('1 cm 종이의 가까운 쪽 4 cm, 먼 쪽 5 cm 면 힘은 25 : 16', () => { const f = M.pulls(4, 5); near(f.near, 25); near(f.far, 16); near(f.net, 9); near((5 / 4) ** 2, 25 / 16); });

test('물 분자의 쌍극자 모멘트 1.85 D 는 약 6.2 × 10⁻³⁰ C·m', () => near(1.855 * 3.33564e-30, M.WATER, .02e-30));
