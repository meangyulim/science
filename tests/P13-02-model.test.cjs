const {test} = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/P13/02/P13-02-model.js');
const close = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);

test('P13-02 20 t 화차가 3 m/s로 와서 멈춘 40 t 화차에 붙으면 1 m/s', () => {
  close(M.stick(20000, 3, 40000), 1);
  close(M.stick(20000, 3, 20000), 1.5);
  close(M.given(20000, 3, 40000), 40000);        // 6만 가운데 4만을 넘겨준다
});

test('P13-02 붙기 전과 뒤의 운동량이 같고, 한쪽이 잃은 만큼 다른 쪽이 얻는다', () => {
  for (const [m1, v1, m2, v2] of [[20, 3, 40, 0], [200, 4, 300, -1], [200, 2, 300, -5], [70, 5, 90, 2]]) {
    const u = M.stick(m1, v1, m2, v2), J = M.given(m1, v1, m2, v2);
    close(m1 * v1 + m2 * v2, (m1 + m2) * u);
    close(m1 * (v1 - u), J);
    close(m2 * (u - v2), J);
  }
});

test('P13-02 마주 오면 합의 부호가 나중에 가는 쪽을 정한다', () => {
  close(M.stick(200, 3, 300, -2), 0);            // +600 − 600
  close(M.stick(200, 4, 300, -1), 1);            // +800 − 300 = +500
  assert.ok(M.stick(200, 4, 300, -4) < 0);       // 속력이 같으면 무거운 쪽으로
  close(M.stick(200, 6, 300, -4), 0);            // 직접 맞추는 문제
  close(M.stick(60, 6, 100, -3), .375);          // 가벼워도 빠르면 이긴다
});

test('P13-02 튕겨서 따로 움직여도 합은 같다: 1 kg 4 m/s → −2 m/s 이면 3 kg 은 2 m/s', () => {
  const u2 = M.other(1, 4, 3, 0, -2);
  close(u2, 2);
  close(1 * 4, 1 * -2 + 3 * u2);
});

test('P13-02 5 m/s로 온 20 t 화차가 붙어서 2 m/s가 되는 상대는 30 t 하나뿐이다', () => {
  const ok = [];
  for (let m = 10; m <= 60; m += 10) if (Math.abs(M.stick(20, 5, m) - 2) < 1e-9) ok.push(m);
  assert.deepEqual(ok, [30]);
  close(M.stick(20, 4, 60), 1);                  // 4분의 1이 되려면 3배 무거운 화차
  close(M.stick(40, M.stick(20, 4, 20), 40), 1); // 20 t, 40 t에 차례로 붙어도 한 번에 붙은 것과 같다
});

test('P13-02 자리: 부딪친 순간이 0, 앞뒤로 각자의 속도로 움직인다', () => {
  close(M.place(3, 1, -2), -6);
  close(M.place(3, 1, 2), 2);
  close(M.place(3, 1, 0), 0);
});
