// E22-02 거울과 수차 모형: node --test tests/E22-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E22/02/E22-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('공 모양 거울: 가운데 가까운 빛은 반지름의 절반인 30 cm 에 모인다', () => {
  near(M.cross(0, .01), 30, 1e-4); assert.equal(M.F, 30);
});

test('가장자리 빛일수록 거울에 더 가까운 곳에서 축을 만난다', () => {
  let p = 30;
  for (const y of [5, 10, 15, 20, 25]) { const z = M.cross(0, y); assert.ok(z < p); p = z; near(z, 60 - 30 / Math.cos(Math.asin(y / 60)), 1e-9); }
  near(M.cross(0, 20), 28.18, .005);
});

test('포물면 거울은 어디에 닿은 빛이든 초점에 모은다', () => { for (const y of [1, 8, 20, 25]) { near(M.cross(1, y), 30, 1e-9); near(M.at(1, y, 30), 0, 1e-9); } near(M.smear(1, 50), 0, 1e-9); });

test('들어온 각과 되돌아간 각은 같다', () => {
  for (const sh of [0, 1]) for (const y of [6, 18, 25]) {
    const s = M.sag(sh, y), z = M.cross(sh, y), n = sh ? Math.atan(y / 60) : Math.asin(y / 60), out = Math.atan2(y, z - s);
    near(out - n, n, 1e-9);
  }
});

test('거울의 폭을 절반으로 줄이면 번진 폭은 8분의 1쯤으로 준다. 폭 40 cm 의 가장자리는 1 mm 만 다르다', () => {
  near(M.smear(0, 40), 2.94, .01); near(M.smear(0, 40) / M.smear(0, 20), 10, 0.5); near(M.smear(0, 20) / M.smear(0, 10), 8.3, .3); near(M.gap(20), .98, .01);
  assert.ok(M.smear(0, 20) < .5 && M.smear(0, 25) > .5);
});

test('렌즈 한 장: 파란빛은 앞에서, 빨간빛은 뒤에서 모인다', () => {
  near(M.focus(0, 'b'), 98.93, .01); near(M.focus(0, 'r'), 100.48, .01); near(M.split(0), 1.55, .01);
  near(M.blur(0, 'b', M.focus(0, 'b')), 0); assert.ok(M.blur(0, 'r', M.focus(0, 'b')) > 1.5);
  let best = 1e9, at = 0; for (let x = 97; x <= 102; x += .01) if (M.worst(0, x) < best) { best = M.worst(0, x); at = x; }
  near(at, 99.7, .03); near(best, .78, .01);
});

test('두 장을 붙이면 빨강과 파랑이 한곳에 모이고, 거울은 모든 색이 같다', () => { near(M.split(1), 0); near(M.split(2), 0); assert.ok(M.worst(1, 100) < .05); near(M.worst(2, 100), 0); });
