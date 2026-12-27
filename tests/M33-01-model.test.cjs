// M33-01 도플러 효과 모형: node --test tests/M33-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M33/01/M33-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('680 Hz 사이렌, 20 m/s: 앞에서 723 Hz, 뒤에서 642 Hz', () => {
  near(M.heard(680, 20, 1), 722.5); near(M.heard(680, 20, -1), 642.2, .05);
  near(M.lam(680, 0, 1), .5); near(M.lam(680, 20, 1), .4706, 1e-4); near(M.lam(680, 20, -1), .5294, 1e-4);
});

test('640 Hz 를 20 m/s 로 다가오며 울리면 꼭 680 Hz 로 들린다', () => { near(M.heard(640, 20, 1), 680); near(M.heard(640, 20, -1), 604.4, .05); });

test('파장과 진동수를 곱하면 언제나 소리의 속력', () => {
  for (const v of [0, 5, 20, 40]) for (const f of [400, 680, 1000]) for (const q of [1, -1]) near(M.lam(f, v, q) * M.heard(f, v, q), M.V);
  for (const f of [400, 680]) near(M.heard(f, 0, 1), f);
});

test('다가오는 동안 높이는 점점 오르지 않는다. 지나는 순간 뚝 떨어진다', () => {
  const at = t => M.pass(t, 680, 20, 4), far = [-3, -2.5, -2, -1.5].map(t => at(t).f);
  for (let i = 1; i < far.length; i++) assert.ok(far[i] <= far[i - 1] && far[i - 1] - far[i] < 2, `${far}`);
  near(far[0], M.heard(680, 20, 1), 1); near(at(3).f, M.heard(680, 20, -1), 1);
  let last = 1e9;
  for (let t = -3; t <= 3; t += .05) { const f = at(t).f; assert.ok(f <= last + 1e-9); last = f; }
  /* 커지는 것은 소리의 크기 */
  assert.ok(at(-1).loud > at(-2).loud && at(0).loud > .98 && at(2).loud < at(1).loud);
  near(at(4 / 340).f, 680, 1e-6);
});

test('소리가 떠난 때와 닿은 때가 맞는다', () => { for (const t of [-2, -.3, 0, 1.4]) { const p = M.pass(t, 680, 30, 4); near(p.te + p.r / M.V, t, 1e-9); } });

test('속도계: 24 GHz 전파가 144 km/h 공에서 6400 Hz 높아져 돌아온다', () => {
  near(M.shift(24e9, 40), 6400, 1e-6); near(M.speed(6400, 24e9) * 3.6, 144, 1e-9); near(M.shift(24e9, 25), 4000, 1e-6);
  for (const f of [10e9, 24e9, 35e9]) near(M.speed(M.shift(f, 30), f), 30, 1e-9);
});
