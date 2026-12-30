// G3-04 마이컬슨 간섭계 모형: node --test tests/G3-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G3/04/G3-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('거울을 반 파장 옮길 때마다 무늬 하나가 지나간다', () => {
  near(M.count(.3, 600), 1); near(M.count(.15, 600), .5); near(M.count(3, 600), 10); near(M.count(3, 500), 12);
  near(M.center(M.count(.15, 600)), 0, 1e-12); near(M.center(M.count(.3, 600)), 1);
  near(M.moved(60, 500), M.FOIL);
});

test('머리카락 굵기 80 μm 만큼 옮기면 600 nm 빛의 무늬가 약 270개 지나간다', () => {
  near(M.count(M.HAIR, 600), 266.67, .01);
});

test('한 바퀴 지나가면 무늬는 처음과 똑같고, 그 사이에 고리가 바깥으로 밀려난다', () => {
  for (const r of [0, .3, .7, 1]) near(M.ring(0, r), M.ring(1, r), 1e-12);
  const first = N => Math.sqrt(N / M.RING);                       // 가운데에서 태어난 밝은 고리의 반지름
  near(M.ring(.4, first(.4)), 1); assert.ok(first(.8) > first(.4));
});

test('10 cm 유리관의 공기를 빼는 동안 600 nm 빛의 무늬 90개면 굴절률은 1.00027', () => {
  near(M.airCount(M.AIR, .1, 600), 90, 1e-6); near(M.airIndex(90, .1, 600), 1.00027, 1e-12);
});

test('10⁻²¹ 의 중력파에 4 km 팔은 4×10⁻¹⁸ m, 양성자 지름의 약 400분의 1만큼 달라진다', () => {
  near(M.stretch(4, 1), 4); near(M.PROTON / M.stretch(4, 1), 425); near(M.stretch(10, 1), 10);
  near(M.travel(4, 300), 1200);
});

test('빛은 10억분의 1 파장쯤 어긋나고, 세기가 절반이면 팔이 2배여야 같다', () => {
  near(M.shift(4, 1, 300), 1.128, .001); near(M.shift(8, .5, 300), M.shift(4, 1, 300));
});

test('두 블랙홀의 떨림은 0.2초 동안 약 35 Hz 에서 250 Hz 로 빨라지며 커진다', () => {
  near(M.freq(.2), 33, 1.5); near(M.freq(M.tEnd), 250, 1e-6);
  near(M.chirp(0), 1); assert.ok(Math.abs(M.chirp(-.18)) < .35); assert.ok(Math.abs(M.chirp(.02)) < .01);
  near(M.chirp(-1e-9), M.chirp(1e-9), 1e-5);
});
