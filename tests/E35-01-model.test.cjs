// E35-01 별의 핵융합: node --test tests/E35-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E35/01/E35-01-model.js');
const near = (a, b, e) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('수소 넷이 헬륨 하나가 되면 0.0287 u, 약 0.71% 가벼워지고 26.7 MeV 가 나온다', () => {
  near(4 * M.MH - M.MHE, .0287, 1e-4); near(M.FRAC * 100, .712, .001);
  near((4 * M.MH - M.MHE) * 931.494, 26.73, .01);
});

test('수소 1 g 은 7.1 mg 을 잃고 석탄 약 25톤만큼의 에너지를 낸다', () => {
  const E = M.energy(M.lost(0));
  near(M.lost(0) * 1000, 7.12, .01); near(E / 1e11, 6.4, .01); near(M.coal(E), 24.8, .1); near(M.homes(E), 49.4, .2);
  near(M.energy(M.lost(3)) / E, 1000, 1e-6);
});

test('1000만 K 보다 차가우면 합쳐지지 않고, 뜨거울수록 양성자가 빠르고 더 가까이 다가간다', () => {
  assert.equal(M.lost(3, 900), 0); assert.ok(M.lost(3, 1000) > 0);
  near(M.speed(1500), 610, 1); near(M.speed(1200) / M.speed(300), 2, 1e-9); near(M.near(300) / M.near(1500), 5, 1e-9);
  assert.ok(M.near(1500) > 100, '고전적으로는 닿지 못한다(터널 효과)');
});

test('태양은 1초에 수소 약 6억 톤을 합치고 약 426만 톤 가벼워진다', () => {
  near(M.sunLoss / 1e4, 426, 1); near(M.sunBurn / 1e8, 6, .05); near(M.sunRay, 499, 1);
  assert.ok(M.sunCoal > 4000 && M.sunCoal < 4500);
});

test('무거운 별일수록 중심이 뜨겁고 밝고 겉이 뜨겁지만 수명은 짧다', () => {
  assert.deepEqual([0, 1, 2, 3, 4].map(i => +M.mass(i).toFixed(6)), M.STEP);
  for (let i = 1; i < 5; i++) { const a = M.STEP[i - 1], b = M.STEP[i]; for (const f of ['core', 'bright', 'skin', 'radius']) assert.ok(M[f](b) > M[f](a), f); assert.ok(M.life(b) < M.life(a)); }
  near(M.life(1), 100, 1e-9); near(M.skin(1), 5780, 1e-6); near(M.core(1), 1500, 1e-6);
  assert.ok(M.life(2) > 10 && M.life(2) < 20); assert.ok(M.life(5) > .8 && M.life(5) < 1.8); assert.ok(M.life(10) > .2 && M.life(10) < .4);
  assert.ok(M.life(.5) > 138, '우주의 나이보다 길다');
});
