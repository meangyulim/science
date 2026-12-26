// 힘과 가속도 계산 확인: node --test tests/P12-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P12/02/P12-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);

test('30 N 으로 밀면 10 kg 은 3 m/s², 30 kg 은 1 m/s²', () => {
  near(M.acc(30, 10), 3);
  near(M.acc(30, 30), 1);
  near(M.speed(30, 10, 3), 9);
  near(M.dist(30, 30, 3), 4.5);
});

test('가속도는 힘에 비례하고 질량에 반비례한다', () => {
  for (const [F, m] of [[20, 10], [35, 25], [60, 40]]) {
    near(M.acc(2 * F, m), 2 * M.acc(F, m));
    near(M.acc(F, 2 * m), M.acc(F, m) / 2);
    near(M.share(F, m, 1), M.acc(F, m));
  }
});

test('마찰이 있으면 알짜힘으로 센다: 같으면 가속하지 않는다', () => {
  near(M.acc(50, 20, 10), 2);
  near(M.acc(30, 20, 30), 0);
  near(M.acc(10, 20, 30), 0);
  near(M.acc(60, 30), 2);
});

test('실로 이은 둘: 수레 4 kg 과 추 1 kg 은 함께 2 m/s², 실의 힘은 8 N', () => {
  near(M.both(4, 1), 2);
  near(M.tension(4, 1), 8);
  near(M.byHand(10, 4), 2.5);
  near(M.both(3, 2), 4);
  near(M.both(4, 4), 5);
});

test('두 물체에 따로 운동 법칙을 써도 가속도가 같다', () => {
  for (const [A, m] of [[4, 1], [3, 2], [2, 3], [8, 6]]) {
    const T = M.tension(A, m), a = M.both(A, m);
    near(T / A, a);
    near((M.weight(m) - T) / m, a);
    assert.ok(T < M.weight(m), '추가 떨어지는 동안 실의 힘은 추의 무게보다 작다');
  }
});

test('수레와 추를 바꿔 달면 가속도는 달라져도 실의 힘은 같다', () => {
  for (const [A, m] of [[3, 2], [4, 1], [6, 5]]) near(M.tension(A, m), M.tension(m, A));
});
