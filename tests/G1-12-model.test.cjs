// G1-12 기체 분자 운동론 모형: node --test tests/G1-12-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G1/12/G1-12-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('500 m/s 질소 분자는 한 번에 4.65 × 10⁻²³ 의 운동량을, 10 cm 상자에서 1초에 2500번 준다', () => {
  near(M.mass(1) * 1e26, 4.652, .001); near(M.kick(500) * 1e23, 4.652, .001); near(M.times(500), 2500, 1e-9); near(M.force(500) * 1e19, 1.163, .001);
  near(M.kick(500) * M.times(500) / M.force(500), 1, 1e-12);
});
test('속력이 2배면 한 번에 2배, 횟수도 2배라 힘은 4배', () => {
  near(M.kick(1000) / M.kick(500), 2, 1e-12); near(M.times(1000) / M.times(500), 2, 1e-12); near(M.force(1000) / M.force(500), 4, 1e-12);
});
test('2.4 × 10²² 개가 모이면 벽 하나를 930 N 으로 밀어 약 0.93 × 10⁵ Pa', () => {
  near(M.wall(2.4e22, 500), 930.3, .1); near(M.wall(2.4e22, 500) / 9.8, 94.9, .1); near(M.pressure(2.4e22, 500) / 1e5, .930, .001); near(M.pressure(2.4e22, 500) / 101325, .918, .001);
});
test('분자가 4분의 1 이면 속력이 2배라야 압력이 같다', () => near(M.pressure(.6e22, 1000), M.pressure(2.4e22, 500), 1e-6));
test('1 g 구슬 1000개가 20 m/s 로 튕기면 40 N, 붙으면 20 N', () => { near(M.shower(1000, .001, 20), 40, 1e-9); near(M.shower(1000, .001, 20, 0), 20, 1e-9); });
test('분자가 100배 많으면 힘의 출렁임은 약 10분의 1', () => {
  const sd = n => { const r = M.record(n, 4000), a = r.reduce((x, y) => x + y) / r.length; near(a, 1, .1); return Math.sqrt(r.reduce((x, y) => x + (y - a) ** 2, 0) / r.length); };
  near(sd(10) / sd(1000), 10, .8); near(sd(1000) / sd(100000), 10, .8);
});
test('많은 분자의 세 방향 몫은 3분의 1 씩', () => { M.split(4000).forEach(v => near(v, 1 / 3, .015)); near(M.split(7).reduce((a, b) => a + b), 1, 1e-12); });
test('300 K 의 평균 운동 에너지는 6.21 × 10⁻²¹ J 이고 절대 온도에 비례한다', () => {
  near(M.energy(300) * 1e21, 6.213, .001); near(M.energy(600) / M.energy(300), 2, 1e-12); near(M.energy(150) / M.energy(300), .5, 1e-12);
  for (const g of [0, 1, 2]) near(M.mass(g) * M.rms(300, g) ** 2 / 2, M.energy(300), 1e-30);
});
test('300 K 의 속력: 헬륨 1367, 질소 517, 산소 484, 제논 239 m/s', () => {
  near(M.rms(300, 0), 1367.3, .1); near(M.rms(300, 1), 516.8, .1); near(M.rmsM(300, 31.998), 483.6, .1); near(M.rms(300, 2), 238.7, .1);
  near(M.GAS[2].M / M.GAS[0].M, 32.8, .1); near(M.rms(300, 0) / M.rms(300, 2), 5.73, .01); near(517 * Math.sqrt(28 / 32), 483.6, .1);
});
test('분자로 계산한 압력과 PV = NkT 가 같다', () => { near(M.ideal(2.4e22, 300) * .001, 99.4, .1); near(M.pressure(2.4e22, M.rms(300, 1)) / M.ideal(2.4e22, 300), 1, 1e-12); });
test('헬륨과 제논을 섞으면 에너지는 보존되고 분자 하나의 평균 운동 에너지가 같아진다', () => {
  const P = M.gas(26, 12, 1), E = () => P.reduce((s, p) => s + p.m * (p.u * p.u + p.w * p.w), 0), e0 = E(); near(M.share(P).he, 1, 1e-9); near(M.share(P).xe, 0, 1e-12);
  M.run(P, 20); near(E() / e0, 1, 1e-9); let h = 0, x = 0; const n = 3000; for (let i = 0; i < n; i++) { M.run(P, .1); const s = M.share(P); h += s.he / n; x += s.xe / n; }
  near(h / x, 1, .1); P.forEach(p => assert.ok(p.x >= 0 && p.x <= M.W && p.y >= 0 && p.y <= M.H));
});
