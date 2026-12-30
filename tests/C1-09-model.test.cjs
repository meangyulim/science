// C1-09 두 번 맺히는 상 모형: node --test tests/C1-09-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/C1/09/C1-09-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('예제: 90 cm 를 띄우고 30 cm 떨어진 두 자리면 초점 거리 20 cm, 배율 2배와 ½배', () => {
  near(M.measure(90, 30), 20);
  const [p, q] = M.spots(20, 90);
  near(p, 30); near(q, 60); near(M.image(20, 30), 60); near(M.image(20, 60), 30);
  near(M.size(30, 60), 2); near(M.size(60, 30), .5);
});

test('두 자리에서 물체 쪽과 스크린 쪽 거리가 서로 바뀌고 두 크기를 곱하면 1', () => {
  for (const [f, D] of [[20, 90], [20, 100], [16, 100], [12, 55]]) {
    const [p, q] = M.spots(f, D);
    near(p + q, D); near(M.sum(f, p), D, 1e-6); near(M.blur(f, p, q), 0, 1e-9); near(M.blur(f, q, p), 0, 1e-9);
    near(M.size(p, q) * M.size(q, p), 1); near(M.measure(D, q - p), f, 1e-9);
  }
});

test('4f 보다 좁으면 어디서도 또렷하지 않다', () => {
  assert.equal(M.spots(20, 75).length, 0); assert.deepEqual(M.spots(20, 80), [40]);
  for (let a = 21; a < 200; a++) assert.ok(M.sum(20, a) >= 80 - 1e-9);
  for (let a = 5; a < 75; a++) assert.ok(M.blur(20, a, 75 - a) > .05);
});

test('45 cm 에 두면 스크린보다 9 cm 앞에서 모인다', () => { near(M.image(20, 45), 36); near(M.blur(20, 45, 45), 1.5); });

test('문제: 새 렌즈의 초점 거리와 물체의 키', () => {
  const [p, q] = M.spots(16, 100); near(p, 20); near(q, 80); near(M.measure(100, 60), 16);
  near(Math.sqrt(9 * 4), 6);
});

test('카메라: 가까운 것을 찍을수록 렌즈를 내민다', () => {
  near(M.focal(20), 50); near(M.sensor(20, 0), 50);
  near(M.sensor(20, M.near(50)), 1000 / 18); near(M.sensor(20, M.near(25)), 62.5);
});

test('붙인 렌즈는 도수를 더한다', () => {
  near(M.focal(2 + 2), 250); near(1 / (1 / 500 + 1 / 500), 250);
  near(M.focal(2 + 4), 166.67, .01);                                 // 50 cm 와 25 cm 렌즈를 붙이면 16.7 cm
  near(M.sensor(20 + 4, M.near(25)), 50);                            // +4 D 접사 렌즈를 대면 25 cm 앞이 내밀지 않아도 맺힌다
});

test('눈은 25 cm 앞을 볼 때 4 D 만큼 두꺼워진다', () => {
  near(M.eye(0), 58.82, .01); near(M.eye(M.near(25)) - M.eye(0), 4);
  near(M.sensor(M.eye(2) - 2, 0), 17, 1e-9);                         // 2 D 센 근시 눈에 −2 D 안경을 대면 망막에 맺힌다
});
