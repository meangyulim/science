// G1-07 회전 운동 방정식 모형: node --test tests/G1-07-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/07/G1-07-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('12 kg 도르래에 3 kg 과 1 kg 추를 걸면 2 m/s², 장력은 24 N 과 12 N', () => {
  near(M.acc(12, 3), 2); near(M.heavy(12, 3), 24); near(M.light(12, 3), 12);
  near(M.torque(12, 3), 2.4); near(M.inertia(12), .24); near(M.spin(12, 3), 10);
  assert.deepEqual(Object.values(M.share(12, 3)).map(v => +v.toFixed(9)), [6, 2, 12]);
});

test('도르래가 가벼우면(M = 0) 장력이 같아지고 앞 과목의 답이 나온다', () => {
  near(M.acc(0, 3), 5); near(M.heavy(0, 3), 15); near(M.light(0, 3), 15); near(M.torque(0, 3), 0);
});

test('어떤 값에서도 세 물체의 운동 방정식을 함께 만족한다', () => {
  for (const P of [0, 1, 2, 5, 8, 12]) for (const m of [1, 2, 3, 5]) {
    const a = M.acc(P, m), T = M.heavy(P, m), t = M.light(P, m), s = M.share(P, m);
    near(m * 10 - T, m * a); near(t - 10, a); near((T - t) * M.R, M.inertia(P) * M.spin(P, m));
    near(a, M.R * M.spin(P, m)); near(s.heavy + s.light + s.pulley, M.extra(m)); assert.ok(T >= t - 1e-12);
  }
  near(M.acc(12, 1), 0); near(M.heavy(12, 1), 10); near(M.light(12, 1), 10);   // 두 추가 같으면 고르게 돌고 장력도 같다
});

test('문제: 2 kg 도르래면 4 m/s², 8 kg 도르래면 2.5 m/s²', () => {
  near(M.acc(2, 3), 4); near(M.acc(8, 3), 2.5); near(20 / (4 + 2), 10 / 3);
});

test('3 kg, 2 m 막대를 수평에서 놓으면 30 N·m ÷ 4 = 7.5 rad/s², 끝은 15 m/s²', () => {
  near(M.rodTorque(2, 0), 30); near(M.rodI(2), 4); near(M.rodSpin(2, 0), 7.5); near(M.tip(2, 0), 15);
  near(M.rodTorque(2, 60), 15); near(M.rodSpin(2, 60), 3.75); near(M.tip(2, 60), 7.5);
  near(M.rodAt(2, 0, 1), 7.5);   // 가운데는 g 보다 천천히
});

test('끝의 가속도는 길이와 상관없고 ⅔ 자리에서 g 와 같다', () => {
  for (const L of [1, 1.5, 2, 2.5]) { for (const a of [0, 30, 70]) near(M.tip(L, a), 15 * Math.cos(a * Math.PI / 180)); near(M.rodAt(L, 0, M.stay(L)), 10); }
  near(M.stay(1.5), 1);
});

test('넘어지는 시간표가 에너지 보존과 맞는다', () => {
  for (const [L, a] of [[2, 30], [2, 60], [1, 80], [2.5, 10]]) {
    const F = M.fall(L, a), d = 1e-3, r = Math.PI / 180;
    near(F.at(0), a, 1e-9); near(F.at(F.T), 0, 1e-6);
    const t = F.T * .7, w = (F.at(t - d) - F.at(t + d)) * r / 2 / d, s = Math.sin(a * r) - Math.sin(F.at(t) * r);
    near(w * w, 3 * 10 / L * s, w * w * .003);
  }
});

test('30° 에서 놓은 막대의 끝은 같은 높이의 공보다 먼저 닿는다', () => {
  assert.ok(M.fall(2, 30).T < M.ball(1)); near(M.ball(1), .447, .001);
});

test('수평에서 놓은 막대 위의 동전: ⅔ 자리 안쪽은 막대가 공보다 덜 내려간다', () => {
  const t = .34, a = M.swing(2, t) * Math.PI / 180, free = M.drop(10, t);
  assert.ok(1.2 * Math.tan(a) < free && 1.5 * Math.tan(a) > free);
  near(M.swing(2, .01), 7.5 * .01 ** 2 / 2 * 180 / Math.PI, 1e-4);
});

test('문제: 가운데는 7.5 m/s² 라 경첩이 7.5 N 으로 받치고, 막대가 6배 길면 6배 천천히 넘어진다', () => {
  near(30 - 3 * M.rodAt(2, 0, 1), 7.5); near(M.rodSpin(.2, 80) / M.rodSpin(1.2, 80), 6);
});
