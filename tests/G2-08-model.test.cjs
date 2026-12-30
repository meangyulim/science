// G2-08 암페어 법칙 모형: node --test tests/G2-08-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/08/G2-08-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('10 A 둘레를 한 바퀴 더하면 어느 길이든 μ₀I = 12.6 μT·m, 비켜 가면 0', () => {
  near(M.loop(10), 12.566, .001);
  for (const k of [0, 1, 2]) near(M.sum(k, 10), M.loop(10), 1e-9);
  near(M.sum(3, 10), 0);
});

test('돈 각으로 센 합은 자기장을 잘게 나눠 더한 것과 같다', () => {
  const W = [{x: 0, y: 0, I: 10}, {x: 2.5, y: 1, I: -5}, {x: 14, y: 2, I: 20}];
  for (const P of M.PATHS) {
    let s = 0;
    for (let i = 1; i < P.length; i++) for (let j = 0; j < 40; j++) {
      const u = (j + .5) / 40, x = P[i - 1][0] + (P[i][0] - P[i - 1][0]) * u, y = P[i - 1][1] + (P[i][1] - P[i - 1][1]) * u, B = M.field(W, x, y);
      s += (B[0] * (P[i][0] - P[i - 1][0]) + B[1] * (P[i][1] - P[i - 1][1])) / 40 / 100;
    }
    const T = M.walk(W, P); near(s, T[T.length - 1][1], 1e-3);
  }
});

test('반지름 5 cm 는 40 μT × 0.31 m, 10 cm 는 20 μT × 0.63 m', () => {
  near(M.wire(10, 5), 40); near(M.wire(10, 10), 20);
  near(M.length(0), .314, .001); near(M.length(1), .628, .001);
  near(M.mean(0, 10), 40, .01); near(M.mean(1, 10), 20, .01);
});

test('비켜 간 길은 얻은 만큼 잃는다', () => {
  const T = M.walk([{x: 0, y: 0, I: 10}], M.PATHS[3]), s = T.map(q => q[1]);
  assert.ok(Math.max(...s) - Math.min(...s) > 1); near(s[s.length - 1], 0);
});

test('여러 도선은 둘러싼 것만, 방향은 부호로 센다', () => {
  const W = [{x: 0, y: 0, I: 10}, {x: 3, y: 2, I: -5}, {x: 20, y: 0, I: 30}], T = M.walk(W, M.PATHS[1]);
  near(T[T.length - 1][1], M.loop(5), 1e-9);
  near(M.loop(15), 18.85, .01);
});

test('솔레노이드: 1 m 에 1000번, 2 A 면 2.5 mT. 네모의 길이와 상관없다', () => {
  near(M.inside(1000, .02, 2), 40); near(M.loop(40), 50.27, .01);
  near(M.coil(1000, 2), 2.513, .001);
  for (const l of [.01, .02, .3]) near(M.loop(M.inside(1000, l, 2)) / l / 1000, M.coil(1000, 2), 1e-9);
  near(M.coil(1000, 4), 5.03, .01); near(M.coil(2000, 2), 5.03, .01);
});

test('KSTAR: 코일 16개, 56번씩, 35.2 kA, 반지름 1.8 m 에서 3.5 T', () => {
  near(M.donut(16 * 56 * 35200, 1.8), 3.5, .01); near(16 * 56, 896);
});

test('굵은 도선 속: 반지름의 절반인 곳은 겉의 절반', () => {
  near(M.thick(.5), .5); near(M.thick(1), 1); near(M.thick(2), .5);
  near(.5 * .5 / .5, M.thick(.5));                               // 둘러싼 전류 ¼ ÷ 길이 ½
});
