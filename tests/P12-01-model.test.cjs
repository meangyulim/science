// 등가속도 운동 계산 확인: node --test tests/P12-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P12/01/P12-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('가속도 4 m/s²: 1초에 2 m, 2초에 8 m, 4초에 32 m', () => {
  for (const [t, v, s] of [[1, 4, 2], [2, 8, 8], [3, 12, 18], [4, 16, 32]]) { near(M.speed(4, t), v); near(M.dist(4, t), s); }
});

test('1초마다 간 거리는 1 : 3 : 5 : 7 이고 늘 가속도만큼 늘어난다', () => {
  for (const a of [1, 2, 3.5, 4]) {
    const d = [1, 2, 3, 4].map(n => M.nth(a, n));
    d.forEach((x, i) => near(x / d[0], 2 * i + 1));
    for (let i = 1; i < 4; i++) near(d[i] - d[i - 1], a);
    near(d.reduce((x, y) => x + y), M.dist(a, 4));
  }
});

test('간 거리는 평균 속도 × 시간이고, 속도 – 시간 그래프의 넓이와 같다', () => {
  for (const [a, t] of [[4, 4], [2, 3], [3, 2.5]]) {
    near(M.mean(a, t) * t, M.dist(a, t));
    let sum = 0; const N = 20000;
    for (let i = 0; i < N; i++) sum += M.speed(a, (i + .5) / N * t) * t / N;
    near(sum, M.dist(a, t), 1e-6);
  }
});

test('문제의 답: 10초 뒤 20 m/s 면 100 m, 가속도 2 m/s²의 네 번째 1초는 7 m, 4초에 24 m 가려면 3 m/s²', () => {
  near(M.dist(20 / 10, 10), 100);
  near(M.nth(2, 4), 7);
  near(M.dist(3, 4), 24);
  near(M.timeFor(4, 32), 4);
});

test('멈추기: 10 m/s 는 10 + 10 = 20 m, 20 m/s 는 20 + 40 = 60 m', () => {
  near(M.stopDist(10, 1, 5), 20);
  near(M.reactDist(20, 1), 20);
  near(M.brakeDist(20, 5), 40);
  near(M.stopDist(20, 1, 5), 60);
  near(M.stopTime(20, 1, 5), 5);
  near(M.kmh(20), 72);
});

test('속력이 2배면 공주거리는 2배, 제동거리는 4배', () => {
  for (const v of [5, 8, 10]) { near(M.reactDist(2 * v, .8) / M.reactDist(v, .8), 2); near(M.brakeDist(2 * v, 5) / M.brakeDist(v, 5), 4); }
});

test('움직이는 차의 자리와 속도가 이어지고, 끝에는 정지거리에서 멈춘다', () => {
  for (const [v, r, d] of [[20, 1, 5], [12, .6, 5], [10, 1, 2.5]]) {
    const T = M.stopTime(v, r, d);
    near(M.carAt(v, r, d, T).x, M.stopDist(v, r, d)); near(M.carAt(v, r, d, T + 3).v, 0); near(M.carAt(v, r, d, T + 3).x, M.stopDist(v, r, d));
    let x = 0; const N = 40000;
    for (let i = 0; i < N; i++) x += M.carAt(v, r, d, (i + .5) / N * T).v * T / N;
    near(x, M.stopDist(v, r, d), 1e-3);
  }
});

test('문제의 답: 50 m 안에 서려면 0.5초 안에, 젖은 길은 제동거리만 2배', () => {
  near(M.latest(50, 20, 5), .5);
  near(M.reactDist(20, 2) - M.reactDist(20, 1), 20);
  near(M.brakeDist(10, 2.5) / M.brakeDist(10, 5), 2);
});
