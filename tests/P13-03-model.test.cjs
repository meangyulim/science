const {test} = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P13/03/P13-03-model.js');
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('P13-03 40 kg 인형이 10 m/s에서 멈추면 충격량은 400 N·s, 0.02초면 20000 N, 0.1초면 4000 N', () => {
  const I = M.change(40, 10);
  close(I, 400);
  close(M.avgForce(I, .02), 20000, 1e-6);
  close(M.avgForce(I, .1), 4000, 1e-6);
});

test('P13-03 충격량이 같으면 시간이 n배일 때 힘은 1/n배이고, 힘 × 시간(넓이)은 그대로다', () => {
  for (const v of [5, 12, 20]) for (const t of [.02, .05, .2]) {
    const I = M.change(40, v), F = M.avgForce(I, t);
    close(F * t, I);
    close(M.avgForce(I, t * 3), F / 3, 1e-6);
    close(M.timeFor(I, F), t);
  }
});

test('P13-03 고르게 멈출 때: T초 뒤 속력은 0이고 평균 속력만큼 더 간다', () => {
  close(M.speedAt(10, .1, 0), 10);
  close(M.speedAt(10, .1, .05), 5);
  close(M.speedAt(10, .1, .3), 0);
  close(M.wentAt(10, .1, .1), .5);
  close(M.wentAt(10, .02, .02), .1);
  close(M.wentAt(10, .1, -.1), -1);
});

test('P13-03 문제: 놀이터 바닥 600 N, 20 m/s에서 5000 N이 되는 시간은 0.16초', () => {
  close(M.avgForce(M.change(30, 4), .2), 600, 1e-9);
  close(M.timeFor(M.change(40, 20), 5000), .16);
});

test('P13-03 봅슬레이: 200 kg을 400 N으로 2초 밀면 4 m/s, 4초 밀면 8 m/s', () => {
  close(M.speedUp(400, 2, 200), 4);
  close(M.speedUp(400, 4, 200), 8);
  close(M.speedUp(300, 6, 200), 9);
  close(M.pushed(400, 4, 200), 16);
});
