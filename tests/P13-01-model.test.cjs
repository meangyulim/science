const {test} = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P13/01/P13-01-model.js');
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('P13-01 60 kg과 30 kg이 600 N으로 0.2초 밀면 둘 다 120 kg·m/s, 속력은 2 m/s와 4 m/s', () => {
  close(M.impulse(600, .2), 120);
  close(M.speed(600, .2, 60), 2);
  close(M.speed(600, .2, 30), 4);
});

test('P13-01 정지해 있던 두 사람의 운동량을 더하면 언제나 0이고, 속력은 질량에 반비례한다', () => {
  for (const F of [300, 450, 750]) for (const b of [25, 40, 80]) {
    const vA = M.speed(F, .2, 60), vB = M.speed(F, .2, b);
    close(M.total([[60, -vA], [b, vB]]), 0);
    close(vB / vA, 60 / b);
    close(M.other(60, vA, b), vB);
  }
});

test('P13-01 밀려난 거리: 미는 동안은 고르게 빨라지고 손을 뗀 뒤로는 등속이다', () => {
  close(M.moved(600, .2, 60, .2), .2);          // 미는 동안 ½ × 10 × 0.2² = 0.2 m
  close(M.moved(600, .2, 30, .2), .4);
  close(M.moved(600, .2, 60, 1.2) - M.moved(600, .2, 60, .2), 2);   // 손을 뗀 뒤 1초 동안 2 m
  assert.equal(M.moved(600, .2, 60, -1), 0);
});

test('P13-01 대포의 반동: 10 kg 포탄을 200 m/s로 쏘면 1000 kg 대포는 2 m/s로 밀린다', () => close(M.other(10, 200, 1000), 2));

test('P13-01 직접 맞추는 문제: 40 kg인 친구가 3 m/s가 되는 힘은 600 N 하나뿐이다', () => {
  const ok = [];
  for (let F = 300; F <= 750; F += 50) if (Math.abs(M.speed(F, .2, 40) - 3) < 1e-9) ok.push(F);
  assert.deepEqual(ok, [600]);
});

test('P13-01 로켓: 100 m/s로 날다 4000 kg 뒷단이 80 m/s가 되면 2000 kg 앞부분은 140 m/s', () => {
  close(M.lost(4000, 100, 80), 80000);
  close(M.front(2000, 4000, 100, 80), 140);
  close(M.front(2000, 2000, 100, 0), 200);       // 질량이 같은 뒷단이 멈추면 2배
  close(M.front(2000, 3000, 100, 80), 130);      // 직접 맞추는 문제
  close(M.front(2000, 3000, 100, 100), 100);     // 뒷단이 그대로면 앞부분도 그대로
});

test('P13-01 로켓: 나누기 전과 뒤의 운동량이 같고, 앞이 얻은 만큼 뒤가 잃는다', () => {
  for (const m2 of [1000, 2500, 4000]) for (const v2 of [0, 40, 90]) {
    const v1 = M.front(2000, m2, 100, v2);
    close(M.total([[2000, v1], [m2, v2]]), (2000 + m2) * 100, 1e-6);
    close(2000 * (v1 - 100), M.lost(m2, 100, v2), 1e-6);
  }
});
