// M25-01 엔트로피 모형: node --test tests/M25-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M25/01/M25-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('배열을 하나하나 세면 2ᴺ 이고, 왼쪽에 k 개인 것은 1, 4, 6, 4, 1', () => {
  for (const N of [2, 4]) { const L = M.list(N); assert.equal(L.length, M.ways(N)); for (let k = 0; k <= N; k++) assert.equal(L.filter(a => a.reduce((s, v) => s + v, 0) === k).length, M.pick(N, k)); }
  assert.deepEqual([0, 1, 2, 3, 4].map(k => M.pick(4, k)), [1, 4, 6, 4, 1]);
});

test('모두 한쪽에 모일 확률: 2개면 4분의 1, 10개면 1024분의 1', () => { near(M.all(2), .25); near(1 / M.all(10), 1024); });

test('많을수록 골고루 퍼진 쪽으로 몰린다', () => {
  for (const N of [4, 20, 100]) { let s = 0; for (let k = 0; k <= N; k++) s += M.share(N, k); near(s, 1, 1e-9); }
  assert.ok(M.even(4) < M.even(20) && M.even(20) < M.even(100)); near(M.even(4), .375, 1e-9); near(M.even(20), .737, .001); near(M.even(100), .965, .001);
});

test('기다리는 시간: 4개면 16초, 20개면 약 12일, 60개면 우주의 나이보다 길다', () => {
  near(M.wait(4), 16); near(M.wait(20) / 86400, 12.1, .05); assert.ok(M.years(56) < M.AGE && M.years(60) > M.AGE); near(M.years(100) / 1e22, 4.02, .02);
});

test('뜨거운 쪽에서 찬 쪽으로 가면 전체 엔트로피가 늘고, 거꾸로면 줄어든다', () => {
  near(M.lose(400), 3); near(M.gain(300), 4); near(M.total(400, 300), 1); near(M.total(300, 400), -1); near(M.total(300, 300), 0); near(M.total(600, 300), 2);
  for (let a = 200; a <= 600; a += 50) for (let b = 200; b <= 600; b += 50) assert.equal(Math.sign(+M.total(a, b).toFixed(9)), Math.sign(a - b));
});

test('냉장고: 안쪽은 4.0 줄지만 방이 4.4 늘어서 전체는 늘어난다', () => { near(M.FRIDGE.dc, 4); near(M.FRIDGE.dh, 4.4); assert.ok(M.FRIDGE.dh > M.FRIDGE.dc); });
