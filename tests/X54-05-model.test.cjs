// X54-05 제이만 효과 모형: node --test tests/X54-05-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X54/05/X54-05-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
test('보어 마그네톤과 상수: 57.88 μeV/T, 14.0 GHz/T, 46.69 /(T·m)', () => {
  near(M.one(1), 57.8838, 1e-3); near(M.ghz(1), 13.9962, 1e-3); near(M.KZ, 46.6864, 1e-3); near(M.one(0), 0);
});
test('l = 1 → 0 은 세 길, l = 2 → 1 은 아홉 길, l = 3 → 2 는 열다섯 길. 에너지는 언제나 셋뿐', () => {
  [[1, 3], [2, 9], [3, 15]].forEach(([l, n]) => { assert.equal(M.paths(l).length, n); assert.equal(M.distinct(l, 1), 3); assert.equal(M.distinct(l, 0), 1); });
  for (const p of M.paths(2)) near(M.shift(p, 1.7), M.MUB * 1.7 * p.q, 1e-15);
  for (const q of [1, 0, -1]) assert.equal(M.paths(2).filter(p => p.q === q).length, 3);
});
test('세 무리의 세기의 합은 같다(모든 방향으로 나온 빛을 더하면)', () => {
  for (const l of [1, 2, 3]) { const S = [1, 0, -1].map(q => M.paths(l).filter(p => p.q === q).reduce((s, p) => s + p.w, 0)); near(S[0], S[1]); near(S[2], S[1]); }
});
test('위 칸과 아래 칸의 간격이 다르면 아홉 길이 아홉 줄이 된다', () => { assert.equal(M.distinct(2, 1, 1.2, 1), 9); assert.equal(M.distinct(1, 1, 1.5, 1), 3); });
test('Δλ = λ²eB/(4πmc): 630.25 nm, 0.3 T 에서 5.56 pm, g = 2.5 면 13.9 pm', () => {
  near(M.plain(.3, 1), 5.563, .002); near(M.width(.3, 1), 13.908, .005); near(M.width(.3, 1) / M.plain(.3, 1), 2.5);
  near(M.delta(643.85, 1), 19.35, .01); near(M.delta(501.57, 1), 11.75, .01);
  near(M.width(.3, 0), 11.58, .01); near(M.width(.3, 2), 102.9, .1); near(M.field(M.width(.3, 1), 1), .3);
});
test('직접 센 파장과 어림한 식의 차이는 벌어진 폭의 1만분의 1 도 안 된다', () => {
  for (const [L, B, g] of [[630.25, .3, 2.5], [643.85, 3, 1], [1564.85, .5, 3]]) for (const q of [1, -1]) {
    const d = (M.exact(L, q * g * M.MUB * B) - L) * 1e3, a = -q * M.delta(L, B, g); assert.equal(Math.sign(d), Math.sign(a)); near(d / a, 1, 2e-4);
    near(Math.abs(d - a), (a / 1e3) ** 2 / L * 1e3, 1e-6 * Math.abs(a));   // 어긋남은 Δλ²/λ 만큼
  }
  near(Math.abs((M.exact(630.25, 2.5 * M.MUB * .3) - 630.25) * 1e3 + M.width(.3, 1)), 0, 4e-4);
});
test('편광: 옆에서 보면 셋 다 직선, 자기장을 따라 보면 가운데는 사라지고 바깥 둘은 원', () => {
  const side = Math.PI / 2; for (let f = 0; f < 6.3; f += .1) {
    near(M.motion(0, f, side)[1], 0); near(M.motion(1, f, side)[0], 0, 1e-12); near(M.motion(-1, f, side)[0], 0, 1e-12);
    near(Math.hypot(...M.motion(0, f, 0)), 0, 1e-12); near(Math.hypot(...M.motion(1, f, 0)), 1, 1e-12); near(Math.hypot(...M.motion(-1, f, 0)), 1, 1e-12);
  }
  for (const q of [1, -1]) { const [x, y] = M.motion(q, .3, 0), [u, v] = M.motion(q, .31, 0); assert.equal(Math.sign(x * v - y * u), q); }   // 자기장의 끝에서 보면 q = +1 은 시계 반대
  near(M.seen(side).mid, 1); near(M.seen(side).out, .5); near(M.seen(0).mid, 0); near(M.seen(0).out, 1);
  /* 어느 쪽에서 보아도 세 무리를 모든 방향으로 더하면 같다 */
  let a = 0, b = 0; for (let i = 0; i < 2000; i++) { const t = Math.PI * (i + .5) / 2000, s = Math.sin(t); a += M.seen(t).mid * s; b += M.seen(t).out * s; } near(a / b, 1, 1e-5);
});
test('자기장의 끝에서 볼 때 시계 반대로 도는 전자가 더 빨라진다(로런츠 힘의 방향)', () => {
  const r = [1, 0, 0], v = [0, 1, 0], B = [0, 0, 1], x = [v[1] * B[2] - v[2] * B[1], v[2] * B[0] - v[0] * B[2], 0], F = x.map(c => -c); assert.ok(F[0] * r[0] < 0);   // 전자는 −e: 안쪽으로 당긴다
  assert.ok(M.exact(600, M.shift({m: 1, k: 0}, 1)) < 600);
});
test('흑점 한가운데: 바깥 둘만 남고, 도는 방향을 고르면 한 줄만 남는다', () => {
  const p = M.parts(.3, 1, 0); near(p[1][1], 0); near(p[0][1], .5); near(p[0][0], -13.908, .005);
  const a = M.parts(.3, 1, 0, 1), b = M.parts(.3, 1, 0, -1); near(a[0][1], 1); near(a[2][1], 0); near(b[0][1], 0); near(b[2][1], 1);
  near(M.parts(.3, 1, 1)[0][0], 0, 1e-12); assert.ok(M.deep(14, .3, 1, 0) > M.deep(0, .3, 1, 0) * 5); assert.ok(M.deep(0, .3, 1, 1) > .7);
});
test('문제의 답: 145 μeV 는 2.5 T, 18.5 pm 는 0.40 T, 500 nm 2 T 는 23 pm, 0.08 T 는 굵기에 묻혀 한 줄로 보인다', () => {
  near(M.one(2.5), 144.7, .1); near(M.width(.4, 1), 18.54, .01); near(M.field(18.5, 1), .4, .001); near(M.delta(500, 2), 23.34, .01); assert.ok(M.width(.08, 1) < M.wing(1)); assert.ok(M.deep(0, .08, 1, 0) > M.deep(M.width(.08, 1), .08, 1, 0)); assert.ok(M.deep(0, .3, 1, 0) < M.deep(M.width(.3, 1), .3, 1, 0));
});
