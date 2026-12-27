// P32-01 볼록렌즈의 상 모형: node --test tests/P32-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P32/01/P32-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('초점 거리 10 cm 렌즈: 30 cm 앞의 촛불은 15 cm 뒤에 절반 크기로 거꾸로 맺힌다', () => {
  near(M.meet(10, 30), 15); near(M.size(10, 30), .5); assert.equal(M.kind(10, 30), 'real');
  near(M.meet(10, 15), 30); near(M.size(10, 15), 2);
  near(M.meet(10, 20), 20); near(M.size(10, 20), 1);
});

test('초점 안쪽에 두면 바로 선 큰 상이 렌즈 앞쪽에 보인다', () => {
  near(M.meet(10, 6), -15); near(M.size(10, 6), -2.5); assert.equal(M.kind(10, 6), 'virtual');
});

test('초점에 두면 빛이 나란히 나가 만나지 않는다', () => {
  assert.equal(M.meet(10, 10), Infinity); assert.equal(M.kind(10, 10), 'none');
  near(M.slope(10, 10, 3, 3), M.slope(10, 10, 3, 0));
});

test('한 점에서 나온 빛은 렌즈의 어디를 지나도 같은 점에 모인다', () => {
  for (const [f, d] of [[10, 30], [8, 13], [15, 40], [10, 6]]) {
    const v = M.meet(f, d), h = 3.5;
    for (const y of [-7, -3, 0, 2, 3.5, 7]) near(M.at(f, d, h, y, v), -M.size(f, d) * h, 1e-9);
  }
  near(M.at(10, 30, 3, 3, 10), 0);          // 나란한 빛은 초점을 지난다
  near(M.slope(10, 30, 3, 0), -3 / 30);     // 가운데 빛은 곧게 간다
});

test('마스크 400 nm 를 4분의 1로 줄이면 100 nm, 1 cm 에 5만 줄', () => {
  near(M.line(400, 2), 100); near(M.lines(100), 50000); near(M.line(300, 2), 75);
  near(M.lines(M.line(400, 2)) / M.lines(M.line(400, 0)), 4);
});
