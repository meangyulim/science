// P23-01 축전기의 에너지 저장 모형: node --test tests/P23-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P23/01/P23-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('300 V 로 모으면 120 mC, 18 J', () => { near(M.charge(300), 120); near(M.energy(300), 18); });

test('전하는 전압에, 에너지는 전압의 제곱에 비례한다', () => {
  near(M.charge(200) / M.charge(100), 2); near(M.energy(200) / M.energy(100), 4);
  near(M.energy(100), 2); near(M.energy(200), 8);
});

test('덩이마다 끌어올린 높이를 모두 더하면 ½QV 와 같다', () => {
  for (const V of [100, 150, 200, 250, 300]) {
    let sum = 0;
    for (let k = 0; k < M.lumps(V); k++) sum += M.LUMP * M.climb(k) / 1000;
    near(sum, M.energy(V));
  }
});

test('덩이를 끌어올린 평균 높이는 전압의 절반이다', () => {
  const n = M.lumps(300);
  let a = 0;
  for (let k = 0; k < n; k++) a += M.climb(k) / n;
  near(a, 150);
  for (let k = 0; k < n / 2; k++) near(M.climb(n - 1 - k) - 150, 150 - M.climb(k));   // 튀어나온 만큼 빈 곳에 꼭 맞는다
});

test('0.001초 만에 내보내면 18 kW, 시간이 절반이면 2배', () => { near(M.power(300, 1), 18); near(M.power(300, .5), 36); });

test('사진이 알맞은 8 J 은 200 V 에서만', () => { assert.deepEqual([100, 150, 200, 250, 300].filter(V => Math.abs(M.energy(V) - M.RIGHT) < 1e-9), [200]); });

test('가까울수록 전하가 더 모이고, 여덟 개가 되는 거리는 1.0 mm 뿐이다', () => {
  const D = Array.from({length: 16}, (_, i) => (5 + i) / 10);
  for (let i = 1; i < D.length; i++) assert.ok(M.near(D[i]) < M.near(D[i - 1]) && M.count(D[i]) <= M.count(D[i - 1]));
  assert.deepEqual(D.filter(d => M.count(d) === M.NEED), [1]);
  assert.ok(M.on(1) && M.on(.5) && !M.on(1.1) && !M.on(2));
});
