// X54-01 각운동량의 양자화 모형: node --test tests/X54-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X54/01/X54-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {PI, sin, cos, sqrt} = Math;

test('크기는 √(l(l+1))ħ, 한 방향 성분은 2l+1 개', () => {
  near(M.len(1), sqrt(2)); near(M.len(2), sqrt(6)); near(M.len(3), sqrt(12));
  for (const l of [0, 1, 2, 3, 4]) { const a = M.list(l); assert.equal(a.length, 2 * l + 1); assert.equal(a[0], -l + 0); assert.equal(a[2 * l], l); }
});

test('세 방향이 똑같으니 L² 은 Lz² 평균의 세 배다', () => { for (const l of [0, 1, 2, 3, 4, 7]) near(3 * M.list(l).reduce((s, m) => s + m * m, 0) / (2 * l + 1), l * (l + 1), 1e-12); });

test('화살은 축에 나란할 수 없다: 옆 성분이 늘 √l 이상 남는다', () => {
  for (const l of [1, 2, 3, 4]) for (const m of M.list(l)) { assert.ok(M.side(l, m) >= sqrt(l) - 1e-12); near(M.side(l, m) ** 2 + m * m, M.len(l) ** 2, 1e-12); }
  near(M.tilt(1, 1), 45, 1e-9); near(M.tilt(2, 2), 35.264, 1e-3); near(M.side(2, 2), sqrt(2));
});

test('문제: 30° 가 되는 것은 l = 3, m = 3 하나뿐이다', () => {
  const hit = []; for (let l = 1; l <= 4; l++) for (const m of M.list(l)) if (Math.abs(M.tilt(l, m) - 30) < 2) hit.push([l, m]);
  assert.deepEqual(hit, [[3, 3]]); near(M.tilt(3, 3), 30, 1e-9);
});

test('문제: l 이 커지면 가장 작은 각은 0 에 가까워진다', () => { let p = 90; for (const l of [1, 2, 3, 5, 10, 30, 100]) { const a = M.tilt(l, l); assert.ok(a < p); p = a; } near(M.tilt(100, 100), 5.71, .01); });

/* 공 위의 적분: cos θ 와 φ 를 고르게 나눈다 */
const sum = f => { const N = 400, K = 48; let s = 0; for (let i = 0; i < N; i++) { const x = -1 + 2 * (i + .5) / N; for (let j = 0; j < K; j++) s += f(x, 2 * PI * (j + .5) / K); } return s * (2 / N) * (2 * PI / K); };
test('구면 조화 함수는 넓이의 합이 1 이고 서로 직교한다(수치 적분)', () => {
  const S = []; for (let l = 0; l <= 3; l++) for (const m of M.list(l)) S.push([l, m]);
  for (const a of S) for (const b of S) near(sum((x, f) => M.real(...a, x, f) * M.real(...b, x, f)), a === b ? 1 : 0, 2e-4);
});

test('구면 조화 함수의 각운동량: −∇² Y = l(l+1) Y (차분으로 셈)', () => {
  const h = 1e-3, t = 1.1, f = .7;
  for (const [l, m] of [[1, 0], [2, 1], [3, 2], [4, -3], [4, 0]]) {
    const Y = (a, b) => M.real(l, m, cos(a), b), d = (sin(t + h / 2) * (Y(t + h, f) - Y(t, f)) - sin(t - h / 2) * (Y(t, f) - Y(t - h, f))) / (h * h * sin(t)) + (Y(t, f + h) - 2 * Y(t, f) + Y(t, f - h)) / (h * h * sin(t) ** 2);
    near(-d, l * (l + 1) * Y(t, f), 1e-4);
  }
});

test('마디는 원뿔 l − |m| 개와 세로 면 |m| 개로 모두 l 개', () => { for (let l = 0; l <= 4; l++) for (const m of M.list(l)) assert.equal(M.cones(l, m).length + Math.abs(m), l); near(M.cones(2, 0)[1], 1 / sqrt(3), 1e-9); near(M.cones(2, 1)[0], 0, 1e-9); });

test('Lz = 2ħ 인 l = 2 에서 Lx 를 재면 1 : 4 : 6 : 4 : 1, 퍼짐은 1ħ 로 불확정성의 한계와 같다', () => {
  assert.deepEqual(M.list(2).map(k => Math.round(M.across(2, 2, k) * 16 * 1e9) / 1e9), [1, 4, 6, 4, 1]);
  for (const l of [1, 2, 3, 4]) for (const m of M.list(l)) {
    near(M.list(l).reduce((s, k) => s + M.across(l, m, k), 0), 1, 1e-12); near(M.list(l).reduce((s, k) => s + k * M.across(l, m, k), 0), 0, 1e-12);
    const v = M.list(l).reduce((s, k) => s + k * k * M.across(l, m, k), 0); near(v, M.side(l, m) ** 2 / 2, 1e-9); assert.ok(v >= Math.abs(m) / 2 - 1e-12);
  }
});

test('CO 의 115.27 GHz 선에서 원자 사이의 거리 0.113 nm', () => {
  near(M.dist(115.2712), .11309, 2e-5); near(M.inertia(.11309), 1.4561, 5e-4); near(M.first(M.inertia(M.dist(115.2712))), 115.2712, 1e-9);
  near(M.first(M.inertia(.113)), 115.46, .01);
});

test('칸은 2, 4, 6, 8 로 벌어지고 선은 고른 간격이다', () => {
  const I = 1.456, e = l => M.energy(l, I) / (M.HB ** 2 / (2e-46 * I));
  assert.deepEqual([0, 1, 2, 3].map(l => Math.round(e(l + 1) - e(l))), [2, 4, 6, 8]);
  for (let l = 0; l < 5; l++) { near((M.energy(l + 1, I) - M.energy(l, I)) / M.H * 1e-9, M.line(l, I), 1e-6); near(M.line(l + 1, I) - M.line(l, I), M.first(I), 1e-9); }
});

test('문제: l = 2 → 3 은 346 GHz, ¹³C 로 바꾸면 첫 선이 110.2 GHz', () => {
  const r = M.dist(115.2712); near(M.line(2, M.inertia(r)), 345.8, .1); near(M.first(M.inertia(r, M.C13)), 110.19, .02);
});

test('온도가 오르면 많이 있는 칸이 올라간다', () => {
  const I = M.inertia(.113); assert.equal(M.best(I, 10), 1); assert.equal(M.best(I, 100), 4); near(M.share(I, 100).reduce((a, b) => a + b, 0), 1, 1e-12);
  let p = -1; for (let T = 5; T <= 100; T += 5) { const b = M.best(I, T); assert.ok(b >= p); p = b; assert.ok(Math.abs(b - M.top(I, T)) <= .75); }
});
