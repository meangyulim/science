// M34-01 소음 제거 모형: node --test tests/M34-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M34/01/M34-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('딱 반대(1칸)면 0, 똑같이 겹치면(0칸, 2칸) 2배', () => { near(M.left(1, 1), 0); near(M.left(0, 1), 2); near(M.left(2, 1), 2); near(M.left(.5, 1), Math.SQRT2); });

test('크기가 다르면 다 지워지지 않는다', () => { near(M.left(1, .6), .4); near(M.left(1, 1.4), .4); for (const k of [0, .3, 1, 1.7]) near(M.left(k, 0), 1); });

test('셈한 크기가 두 물결을 자리마다 더한 것의 가장 큰 값과 같다', () => {
  for (const k of [0, .4, .9, 1, 1.3]) for (const a of [.5, 1, 1.5]) {
    let top = 0;
    for (let i = 0; i < 4000; i++) top = Math.max(top, M.wave(i / 4000, 0, 1) + M.wave(i / 4000, k, a));
    near(top, M.left(k, a), 1e-5);
  }
});

test('같은 0.1 ms 를 늦어도 낮은 소리는 잘 지워지고 높은 소리는 못 지운다', () => {
  const d = 1e-4;
  assert.ok(M.rest(100, d) < .07); near(M.rest(1000, d), .618, 1e-3); near(M.rest(M.same(d), d), 1); assert.ok(M.rest(3000, d) > 1.6); near(M.rest(5000, d), 2);
  for (const f of [100, 700, 2000]) near(M.rest(f, 0), 0);
});

test('갈라진 관: 170 Hz 는 길이 차 1 m 에서, 340 Hz 는 0.5 m 에서 지워진다', () => {
  near(M.half(170), 1); near(M.out(170, 1), 0); near(M.out(340, .5), 0); near(M.out(340, 1), 1); near(M.out(170, 0), 1); near(M.out(85, 1), Math.SQRT1_2);
});
