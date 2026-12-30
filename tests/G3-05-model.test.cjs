// G3-05 회절격자 모형: node --test tests/G3-05-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/05/G3-05-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('밝은 줄에서는 화살표가 모두 같은 쪽이라 밝기가 N² 배', () => {
  for (const N of M.LIST) for (const f of [0, 360, 720]) near(M.bright(N, f), N * N, 1e-3 * N * N);
  near(M.bright(100, 0) / M.bright(10, 0), 100);
});

test('식으로 셈한 합은 화살표를 하나씩 이어 붙인 길이와 같다', () => {
  for (const N of [2, 5, 10, 20]) for (const f of [10, 36, 100, 200, 350]) { const [x, y] = M.chain(N, f).at(-1); near(Math.hypot(x, y), M.sum(N, f), 1e-9); }
});

test('360° ÷ N 에서 처음 깜깜해진다. 36° 면 슬릿 10개', () => {
  for (const N of M.LIST) { near(M.sum(N, M.dark(N)), 0, 1e-9); for (let k = .05; k < 1; k += .05) assert.ok(M.sum(N, k * M.dark(N)) > .01); }
  assert.deepEqual(M.LIST.filter(N => Math.abs(M.dark(N) - 36) < 1e-9), [10]);
  near(M.sum(2, 36), 1.902, .001); near(M.sum(5, 36), 3.236, .001);
});

test('밝기를 한 칸(360°) 모두 더하면 N 배: 빛이 생겨나지 않는다', () => {
  for (const N of [2, 4, 8, 20]) { let s = 0; for (let f = 0; f < 3600; f++) s += M.bright(N, f / 10) / 3600; near(s, N, 1e-6); }
});

test('격자: 1 mm 에 600줄이면 600 nm 빛이 21.1°, 1000줄이면 500 nm 빛이 꼭 30°', () => {
  near(M.gap(600), 1.667, .001); near(M.angle(600, 600), 21.1, .01); near(M.angle(1000, 500), 30, 1e-9);
  for (let n = 200; n <= 1200; n += 50) if (n !== 1000) assert.ok(Math.abs(M.angle(n, 500) - 30) > 1);
  assert.ok(M.angle(600, 700) > M.angle(600, 400));
});

test('CD 의 홈은 초록 레이저를 약 19° 꺾는다', () => near(M.angle(1000 / M.CD, 532), 19.4, .05));

test('나트륨의 두 줄은 줄이 약 1000개일 때 겨우 나뉜다', () => {
  near(M.need(...M.NA), 982, 1);
  const dip = N => { let top = 0; for (let x = 588; x < 590.6; x += .01) top = Math.max(top, M.pair(x, N)); return M.pair(589.3, N) / top; };
  assert.ok(dip(300) > .98); near(dip(1000), .8, .04); assert.ok(dip(3000) < .12);
});

test('2차 600 nm 와 3차 400 nm 는 같은 자리에 온다', () => near(M.sine(300, 600, 2), M.sine(300, 400, 3), 1e-12));
