// E22-01 망원경과 현미경 모형: node --test tests/E22-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E22/01/E22-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('100 cm 대물렌즈는 지름 9 mm 달을 맺고, 5 cm 접안렌즈로 보면 20배다', () => {
  near(M.image(100), 9); near(M.image(50), 4.5); near(M.power(100, 5), 20); near(M.power(80, 2), 40);
});

test('나란히 들어온 빛은 초점에 모이고, 접안렌즈를 지나면 다시 나란해진다', () => {
  for (const [fo, fe] of [[100, 5], [40, 10], [70, 2]]) for (const a of [-.0045, .0045]) {
    const P = [-2, -.7, 0, 1.4, 2], L = fo + fe;
    for (const y of P) near(M.at(fo, fe, a, y, fo), a * fo);                       // 같은 점에 맺힌다
    const k = P.map(y => M.at(fo, fe, a, y, L + 3) - M.at(fo, fe, a, y, L + 2));
    for (const v of k) near(v, -a * fo / fe);                                      // 배율만큼 기울고 뒤집힌다
    for (const y of P) near(M.at(fo, fe, a, y, L + M.pupil(fo, fe)), -y * fe / fo); // 눈을 대는 자리에서는 들어온 방향과 관계없이 모인다
  }
});

test('현미경: 전체 배율은 두 렌즈의 배율을 곱한 값, 배율이 커지면 보이는 넓이는 좁아진다', () => {
  assert.equal(M.total(1, 0), 100); assert.equal(M.total(2, 1), 600); near(M.inner(1), 2.5); near(M.inner(2), 10);
  near(M.field(1, 0), 1.8); near(M.field(0, 0) / M.field(2, 0), 10);
  for (const o of [0, 1, 2]) near(M.total(o, 0) * M.field(o, 0), M.total(o, 1) * M.field(o, 1));   // 눈에 보이는 둥근 자리의 크기는 같다
  for (const i of [0, 1, 2]) near(M.F[i] * M.OB[i], 160);                                         // 대물렌즈의 초점 거리가 짧을수록 배율이 크다
});

test('지름 70 mm 렌즈는 지름 7 mm 눈동자보다 빛을 100배 받는다', () => near(M.light(70, 7), 100));
