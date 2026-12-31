// G4-09 파동 함수와 슈뢰딩거 방정식 모형: node --test tests/G4-09-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/09/G4-09-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('확률 밀도를 모두 더하면 1이고, 구간을 나눠 더해도 같다', () => {
  near(M.add(M.rho, -.5, 1.5, 4000), 1, 1e-9);
  near(M.add(M.rho, 0, 1, 2000), 1, 1e-3);   // 장면의 0~1 nm 안에 거의 다 들어 있다
  let s = 0; for (let i = 0; i < 40; i++) s += M.chance((i + .5) / 40, 1 / 40);
  near(s, M.chance(.5, 1), 1e-6);
});

test('깊이 꺼진 0.63 nm 에서 가장 자주 나오고 확률 밀도는 4.0, 솟은 곳은 1.2', () => {
  near(M.psi(.63), -2, .01); near(M.rho(M.PEAK), 4, .02); near(M.rho(M.LOW), 1.2, .01); near(M.rho(M.NODE), 0, 1e-12);
  assert.ok(M.psi(M.LOW) > 0 && M.psi(M.PEAK) < 0);
  for (let x = 0; x <= 1; x += .001) assert.ok(M.rho(x) <= M.rho(M.PEAK) + 1e-9);
  near(M.chance(.64, .12) * 100, 44, .1); near(M.rho(.64) * .12, .48, .005); near(M.chance(.63, .14), .4975, .001); near(M.chance(.33, .2), .172, .001);
});

test('평균 위치 0.58 nm 가 균형점이다', () => {
  near(M.add(x => x * M.rho(x), -.5, 1.5, 4000), M.MEAN, 1e-9); near(M.MEAN, .578, .001); near(M.PEAK, .632, .001);
});

test('1000번 찾은 자리는 넓이가 알려 준 만큼 나온다', () => {
  const f = M.finds(1000); assert.equal(f.length, 1000);
  for (const [c, w] of [[.64, .12], [.33, .2], [.5, .3]]) { const n = f.filter(x => Math.abs(x - c) <= w / 2).length, p = M.chance(c, w); assert.ok(Math.abs(n - 1000 * p) < 3 * Math.sqrt(1000 * p * (1 - p)), `${n} / ${1000 * p}`); }
});

test('맞는 에너지는 폭 1 nm, 벽 3 eV 에서 0.25, 0.98, 2.11 eV 이고 초월 방정식의 답과 같다', () => {
  const V = M.levels(3); assert.equal(V.length, 3); near(V[0], .249, .001); near(V[1], .978, .001); near(V[2], 2.107, .001);
  for (const U of [3, 3.5, 4, 5]) M.levels(U).forEach((E, n) => {
    const z = Math.sqrt(M.K * E) * M.L / 2, r = Math.sqrt(M.K * U) * M.L / 2, q = Math.sqrt(r * r - z * z);   // z tan z = q (짝), −z cot z = q (홀)
    near(n % 2 ? -z * Math.cos(z) / Math.sin(z) : z * Math.tan(z), q, 1e-5);
  });
});

test('행렬로 구한 고유값과도 맞는다', () => {
  /* −(ħ²/2m)ψ″ + Uψ = Eψ 를 칸으로 나눈 삼중 대각 행렬. E 보다 작은 고유값의 수를 세며 좁혀 간다 */
  const U = 3, N = 6000, a = -1.5, h = 4 / N, off = M.HM / h / h, V = i => { const x = a + (i + .5) * h; return x > 0 && x < 1 ? 0 : U; };
  const below = E => { let c = 0, q = 1; for (let i = 0; i < N; i++) { q = 2 * off + V(i) - E - (i ? off * off / q : 0); if (q < 0) c++; } return c; };
  M.levels(U).forEach((E, n) => { let p = 0, q = U; for (let j = 0; j < 40; j++) { const c = (p + q) / 2; if (below(c) > n) q = c; else p = c; } near((p + q) / 2, E, 2e-3); });
});

test('조금씩 꺾어 그린 파동 함수가 정확한 식과 같고, 걸음을 바꿔도 흔들리지 않는다', () => {
  for (const [E, U] of [[.15, 3], [.249, 3], [.9, 4], [2.5, 5]]) {
    const k = Math.sqrt(M.K * E), q = Math.sqrt(M.K * (U - E)), P = M.shoot(E, U, .005), a = Math.exp(-q * M.OUT) * Math.exp(q * M.OUT);
    for (const [x, y] of P) if (x >= 0 && x <= 1) near(y, a * (Math.cos(k * x) + q / k * Math.sin(k * x)), 1e-6);
    near(M.tail(E, U, .02) / M.tail(E, U, .0025), 1, 2e-3);
    near(M.tail(E, U, .01), M.tail(E, U, .0025), 1e-2);
  }
});

test('맞는 에너지에서만 끝이 잦아들고, 그 앞뒤에서는 반대쪽으로 터진다', () => {
  M.levels(3).forEach((E, n) => {
    assert.ok(Math.abs(M.tail(E, 3, .0025)) < .13); assert.ok(M.tail(E - .05, 3) * M.tail(E + .05, 3) < 0); near(M.miss(E, 3), 0, 1e-9);
    assert.equal(M.nodes(M.shoot(E, 3)), n);   // 혹의 수는 마디의 수보다 하나 많다
  });
  assert.ok(M.tail(.15, 3) > 1 && M.tail(.35, 3) < -1);
});

test('에너지가 4배면 파장은 절반, 0.6 eV 는 1.58 nm', () => {
  near(M.lam(.6), 1.583, .001); near(M.lam(2.4), .792, .001); near(M.inK(1), 26.2, .1);
});

test('벽 속에서는 0.12 nm 마다 37%로 줄어 0.36 nm 에서 약 5%', () => {
  const q = Math.sqrt(M.outK(.249, 3)); near(1 / q, .118, .001); near(Math.exp(-q * .12), .37, .01); near(.37 ** 3, .05, .001); near(Math.exp(-q * .36), .05, .004);
});
