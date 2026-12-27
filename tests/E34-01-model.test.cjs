// E34-01 불확정성과 원자모형: node --test tests/E34-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E34/01/E34-01-model.js');
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('위치의 폭을 절반으로 줄이면 운동량의 퍼짐은 2배, 두 값의 곱은 언제나 h/4π', () => {
  for (const x of [.1, .25, .5, 1]) { near(M.dp(x / 2) / M.dp(x), 2, 1e-9); near(x * 1e-9 * M.dp(x) * 1e-25, M.H / 4 / Math.PI, 1e-40); }
  near(M.dp(.1), 5.27, .01); near(M.dv(.1), 579, 1); near(M.dv(.2), 289, 1); near(M.dv(.5), 116, 1);
});

test('좁게 가둔 전자가 1 fs 뒤에는 느슨하게 가둔 전자보다 넓게 퍼진다', () => {
  assert.equal(M.later(.1, 0), .1);
  near(M.later(.1, 1), .587, .002); near(M.later(.5, 1), .513, .002);
  assert.ok(M.later(.1, 1) > M.later(.5, 1));
});

test('야구공은 0.1 nm 까지 좁혀도 우주의 나이 동안 0.002 mm 도 어긋나지 않는다', () => {
  near(M.ballDrift(.1, 4.35e17) * 1e6, 1.58, .02);
  assert.ok(M.dv(.1) / M.dv(.1, M.BALL) > 1e29);
});

test('원자의 에너지는 0.053 nm 에서 가장 낮고 −13.6 eV 이다', () => {
  near(M.sum(M.A0), -13.6, 1e-9);
  for (let r = .02; r <= .2; r += .001) assert.ok(M.sum(r) >= -13.6 - 1e-9);
  near(M.kin(M.A0 / 2), 4 * M.kin(M.A0), 1e-9); near(M.pot(M.A0 / 2), 2 * M.pot(M.A0), 1e-9);
});

test('전자는 0.053 nm 에서 가장 자주 발견되고, 그보다 먼 곳에서 발견될 확률은 약 68% 이다', () => {
  let best = 0, at = 0; for (let r = .001; r < .3; r += .0001) if (M.often(r) > best) { best = M.often(r); at = r; }
  near(at, M.A0, .0002); near(1 - M.inside(M.A0), .677, .001);
  for (const u of [.1, .5, .9]) near(M.inside(M.pick(u)), u, 1e-6);
  const f = M.finds(1000), n = f.filter(q => q.r < M.A0).length;
  assert.ok(n > 290 && n < 355, `${n}`);
  for (const q of f) assert.ok(Math.hypot(q.x, q.y) <= q.r + 1e-9);
});
