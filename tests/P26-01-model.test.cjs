// P26-01 무선 충전 모형: node --test tests/P26-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P26/01/P26-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('멀어지거나 어긋날수록 휴대폰 코일을 지나는 자기장이 줄어든다', () => {
  for (let d = 0; d < 20; d++) assert.ok(M.share(d + 1, 0) < M.share(d, 0));
  for (let o = 0; o < 25; o++) assert.ok(M.share(2, o + 1) < M.share(2, o));
  assert.ok(M.share(0, 0) < 1 && M.share(20, 25) > 0);
});

test('2 cm 어긋나면 지나는 몫은 3분의 1, 전력은 절반 아래다', () => {
  near(M.share(2, 20) / M.share(2, 0), 1 / 3, .02);
  near(M.power(2, 20), 3.3, .05); near(M.power(2, 0), 6.9, .05); assert.ok(M.power(2, 20) < M.power(2, 0) / 2);
});

test('1 cm 떨어지면 지나는 몫이 절반 아래다', () => assert.ok(M.share(10, 0) < M.share(2, 0) / 2));

test('건너간 전력과 열을 더하면 언제나 10 W 다', () => {
  for (const [d, o] of [[0, 0], [2, 20], [20, 25]]) { near(M.power(d, o) + M.heat(d, o), 10, 1e-12); assert.ok(M.power(d, o) > 0 && M.power(d, o) < 10); }
});

test('15 Wh 전지는 2시간 10분, 2 cm 어긋나면 4시간 30분쯤 걸린다', () => { near(M.hours(2, 0), 2.18, .01); near(M.hours(2, 20), 4.52, .01); });

test('4 W 가 건너가는 자리: 두꺼운 케이스는 12 mm, 얇은 케이스는 18 mm 쯤', () => {
  const hit = d => { let k = 0; for (let o = 0; o <= 25; o++) if (Math.abs(M.power(d, o) - 4) < Math.abs(M.power(d, k) - 4)) k = o; return k; };
  assert.equal(hit(8), 12); assert.equal(hit(2), 18);
});

test('카드의 칩은 10 cm 까지 켜지고, 세우면 꺼진다', () => {
  assert.ok(M.awake(10) && !M.awake(11)); near(M.volt(10), 3.24, .01); near(M.volt(11), 2.68, .01);
  near(M.volt(4, 60) / M.volt(4, 0), .5, 1e-9); assert.ok(!M.awake(4, 90));
});
