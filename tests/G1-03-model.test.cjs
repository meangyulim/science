// G1-03 퍼텐셜 에너지 곡선 모형: node --test tests/G1-03-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/03/G1-03-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('왼쪽 바닥 0 J, 봉우리 3 J, 오른쪽 바닥 1 J 이고 그곳에서 힘이 0이다', () => {
  near(M.U(M.LEFT), 0, 1e-4); near(M.U(M.TOP), 3, 1e-4); near(M.U(M.RIGHT), 1, 1e-4);
  for (const x of [M.LEFT, M.TOP, M.RIGHT]) near(M.force(x), 0, 1e-6);
});

test('힘은 기울기의 반대: −30 cm 에서 왼쪽으로 8.6 N, 25 cm 에서 오른쪽으로 6.4 N', () => {
  for (const x of [-70, -30, 0, 25, 60]) near(M.force(x), -(M.U(x + .01) - M.U(x - .01)) / .0002, 1e-4);
  near(M.force(-30), -8.6, .05); near(M.force(25), 6.4, .05); near(M.U(25), 2.2, .05);
});

test('되돌아오는 자리에서는 운동 에너지가 0이다', () => {
  for (const E of [.5, 1, 2, 2.9, 3.1, 4.5]) for (const x of M.reach(E)) near(M.U(x), E, 1e-6);
  const [a, b] = M.reach(2); near(a, -69.6, .1); near(b, -20.7, .1); near(b - a, 49, .5);
});

test('3 J 까지는 왼쪽에 갇히고, 넘으면 오른쪽 골짜기까지 간다', () => {
  for (const E of [1, 2, 2.8, 2.9, 3]) assert.ok(M.reach(E)[1] <= M.TOP);
  for (const E of [3.1, 3.2, 4.5]) assert.ok(M.reach(E)[1] > M.RIGHT);
});

test('오가는 동안 전체 에너지가 그대로이고 두 끝 사이에만 있다', () => {
  for (const E of [1, 2, 3.2, 4.5]) {
    const S = M.swing(E), [a, b] = S.range, d = .002;
    near(S.at(0), a, .01); near(S.at(S.T), b, .2);
    for (let i = 1; i < 40; i++) { const t = S.T * i / 40, v = (S.at(t + d) - S.at(t - d)) / 200 / d; near(v * v / 2 + M.U(S.at(t)), E, .03); }
  }
});

test('문제: 2.5 J 가운데 0.5 J 이 쌓인 자리에서는 2 m/s', () => {
  near(M.U(-38.9), .5, .01); near(M.speed(2.5, -38.9), 2, .01); near(Math.sqrt(2 * 2.5), 2.2, .05); near(Math.sqrt(2 * .5), 1);
});

test('아르곤 두 원자: 0.376 nm 에서 힘 0, 깊이 12.3 meV. 가까우면 밀고 멀면 당긴다', () => {
  near(M.pull(M.RM), 0, 1e-9); near(M.pair(M.RM), -12.3); near(M.pair(50), 0, 1e-6);
  assert.ok(M.pull(.35) > 0 && M.pull(.43) < 0 && M.pull(.5) < 0); near(M.pull(.43), -14, .5);
  for (const r of [.34, .376, .43, .6]) near(M.pull(r), -(M.pair(r + 1e-5) - M.pair(r - 1e-5)) / 2e-5 * M.PN, 1e-3);
});

test('바닥은 약 1 N/m 용수철과 같다', () => {
  near(M.STIFF, 1, .01);
  near(-(M.pull(M.RM + 1e-5) - M.pull(M.RM - 1e-5)) / 2e-5 / 1000, M.STIFF, 1e-3);
  near(M.bowl(.38), M.pair(.38), .02); assert.ok(M.bowl(.43) - M.pair(.43) > 5);
});

test('에너지가 클수록 두 끝의 가운데가 멀어진다', () => {
  let was = M.RM; for (let e = .5; e <= 12; e += .5) { const [a, b] = M.ends(e); near(M.pair(a), e - M.EPS, 1e-6); near(M.pair(b), e - M.EPS, 1e-6); assert.ok(M.middle(e) > was); was = M.middle(e); }
  near(M.pair(M.ends(8.2)[1]), M.pair(.5), .1);
});

test('문제: 4.3 meV 를 가진 두 원자를 떼려면 8.0 meV. 상온의 평균 운동 에너지는 약 39 meV', () => { near(M.EPS - 4.3, 8, 1e-9); near(1.5 * .0861733 * 300, 39, .5); });
