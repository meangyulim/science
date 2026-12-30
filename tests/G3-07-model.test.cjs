// G3-07 말뤼스 법칙 모형: node --test tests/G3-07-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/07/G3-07-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('30°, 45°, 60°에서 밝기가 3/4, 1/2, 1/4 이 된다', () => {
  near(M.keep(30), .75); near(M.keep(45), .5); near(M.keep(60), .25); near(M.keep(90), 0); near(M.keep(0), 1);
  near(M.lux(400, 30), 300); near(M.lux(400, 60), 100);
  near(M.amp(30), .866, 1e-3); near(M.amp(60), .5);
});

test('돌린 각과 나머지 각의 밝기를 더하면 언제나 처음 밝기다', () => {
  for (let a = 0; a <= 90; a += 5) near(M.lux(400, a) + M.lux(400, 90 - a), 400);
});

test('온갖 방향의 빛은 판을 어떻게 돌려도 절반만 지나간다', () => {
  near(M.natural(180), .5); near(M.natural(36), .5);
  for (const t of [0, 17, 90]) { let s = 0; for (let i = 0; i < 360; i++) s += M.keep(i / 2 - t); near(s / 360, .5); }
});

test('문제: 800 lx 를 60° 돌리면 200 lx, 600 lx 를 450 lx 로 만들려면 30°', () => {
  near(M.lux(800, 60), 200); near(M.lux(600, 30), 450);
  for (let a = 0; a <= 90; a += 5) if (a !== 30) assert.ok(Math.abs(M.lux(600, a) - 450) > 30);
  near(800 * .5 * M.keep(30), 300);                              // 합치기: 전등 800 → 첫 판 400 → 둘째 판 300
});

test('직각으로 겹친 두 판 사이에 한 장이면 1/8, 두 장이면 약 21%', () => {
  near(M.out(0, 90), 0); near(M.out(1, 90), 1 / 8); near(M.out(2, 90), .5 * .75 ** 3); near(M.out(2, 90), .211, 1e-3);
  assert.deepEqual(M.chain([0, 45, 90]).map(v => +v.toFixed(6)), [.5, .25, .125]);
  near(M.chain([0, 30, 60, 90])[3], M.out(2, 90)); near(M.chain([0, 90, 45])[2], 0);   // 바깥에 대면 소용이 없다
});

test('장수를 늘릴수록 더 많이 나오지만 처음 빛의 절반은 넘지 못한다', () => {
  for (let n = 0; n < 60; n++) assert.ok(M.out(n + 1, 90) > M.out(n, 90) && M.out(n, 90) < .5);
  near(M.out(2000, 90), .5, 1e-3); near(M.out(17, 90), .436, 1e-3); near(M.turn(17, 90), 5);
});

test('문제: 60° 두 판 사이에 30° 판을 끼우면 1/4 에서 9/16 으로 는다', () => {
  near(M.keep(60), 1 / 4); near(M.keep(30) * M.keep(30), 9 / 16); near(M.out(1, 60) * 2, 9 / 16);
});

test('세 판의 가운데 판은 45° 일 때 가장 밝다', () => {
  let best = 0; for (let a = 0; a <= 90; a += 1) if (M.three(a) > M.three(best)) best = a;
  assert.equal(best, 45); near(M.three(45), 1 / 8); near(M.three(30), M.three(60)); near(M.three(0), 0);
});
