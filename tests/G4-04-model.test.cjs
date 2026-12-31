// G4-04 중력 시간 지연과 GPS 모형: node --test tests/G4-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/04/G4-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const DAY = M.DAY;

test('신호 사이가 늘어난 몫은 붙은 속력 ÷ 빛의 속력 = gh/c²', () => {
  near(M.slow(1000), 9.8 * 1000 / M.C ** 2, 1e-20);
  near(M.climb(1000) * 1e6, 3.34, .01); near(M.gained(1000) * 1e5, 3.27, .01);
  near(M.slow(1000) * 1e13, 1.09, .01);
});

test('빨라지는 로켓에서 천장이 받는 신호 사이가 늘어난 몫도 aH/c² 이다', () => {
  for (const [a, H] of [[.001, 1], [.002, 2], [.004, .5]]) near((M.stretch(0, .01, a, H, 1) - 1) / (a * H), 1, .02);
  near(M.stretch(0, 1, 0, 2, 1), 1);              // 빨라지지 않으면 그대로
  assert.ok(M.stretch(0, 1, .08, 1.6, 1) > 1);
});

test('33 cm 위의 시계는 79년 동안 약 90 ns 앞선다', () => {
  near(M.apart(.33, 79 * M.YEAR) * 1e9, 90, 1);
  near(M.apart(1e4, DAY) * 1e9, 94, .5);          // 비행기 높이에서 하루
  near(M.apart(1947, DAY) * 1e9, 18.3, .1);       // 한라산에서 하루
});

test('문제: 1340 m 산에서 42시간이면 약 22 ns, 1년에 1 μs 벌어지는 높이는 약 290 m', () => {
  near(M.apart(1340, 42 * 3600) * 1e9, 22.1, .1);
  near(1e-6 / M.YEAR / M.slow(1), 291, 1);
  near(M.apart(10 ** 2.5, M.YEAR) * 1e6, 1.09, .01);
  assert.ok(M.apart(10 ** 2.4, M.YEAR) * 1e6 < .9 && M.apart(10 ** 2.6, M.YEAR) * 1e6 > 1.3);
});

test('지구 중심의 시계는 땅의 시계보다 느리다', () => {
  assert.ok(M.core > 0);
  near(M.core * 4.54e9, 1.58, .05);               // 고른 공으로 어림하면 약 1.6년. 실제 밀도를 넣은 논문 값은 2.5년
});

test('높이 몫은 조금씩 약해지는 중력을 더한 값이고, 낮은 곳에서는 gh/c² 과 같다', () => {
  near(M.steps(2.02e7, 4000) / M.high(2.02e7), 1, 1e-6);
  near(M.high(1000) / M.slow(1000), 1, .003);
  near(M.mean(2.02e7), 2.35, .005); near(M.mean(2.02e7) * 2.02e7 / M.C ** 2 / M.high(2.02e7), 1, 1e-12);
  near(M.us(M.G * 2.02e7 / M.C ** 2), 190, 1);    // 중력이 그대로라고 보면 네 배 넘게 커진다
});

test('GPS 위성(2만 200 km): +45.7, −7.2, 합쳐서 하루 38.5 μs 빠르다', () => {
  const h = 2.02e7;
  near(M.us(M.high(h)), 45.7, .05); near(M.us(M.fast(h)), -7.2, .05); near(M.us(M.net(h)), 38.5, .05);
  near(M.speed(h), 3873, 5);
  near(M.off(h), 11.5, .1);
  near(M.off(h) / 24 * 1000, 481, 2);             // 문제: 1시간이면 약 480 m
});

test('문제: 정지 위성(3만 5,786 km)도 초속 3.1 km 로 날아 속력 몫이 하루 −4.5 μs 다', () => {
  const h = 3.5786e7;
  near(M.speed(h) / 1000, 3.07, .01); near(M.us(M.fast(h)), -4.54, .02); near(M.us(M.high(h)), 51, .2);
});

test('두 몫은 지구 반지름의 절반 높이에서 비기고, 우주정거장에서는 느려진다', () => {
  near(M.EVEN / 1000, 3185.5, .1); near(M.net(M.EVEN), 0, 1e-22);
  assert.ok(Math.abs(M.us(M.net(3.2e6))) < .1);
  near(M.us(M.high(4e5)), 3.55, .02); near(M.us(M.fast(4e5)), -28.3, .05); near(M.us(M.net(4e5)), -24.7, .05);
  near(M.net(4e5) * M.YEAR / 2 * 1000, -4.5, .1); // 반년이면 약 0.0045초
  for (const h of [2e5, 1e6, 3e6]) assert.ok(M.net(h) < 0);
  for (const h of [3.4e6, 1e7, 3.6e7]) assert.ok(M.net(h) > 0);
});

test('정지 위성도 초속 3.1 km 로 날아 하루에 4.5 μs 늦어진다', () => {
  near(M.speed(3.5786e7) / 1000, 3.07, .01); near(M.us(M.fast(3.5786e7)), -4.54, .02);
});
