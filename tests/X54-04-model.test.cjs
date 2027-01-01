// X54-04 각운동량의 합성 모형: node --test tests/X54-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X54/04/X54-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const {sqrt, abs} = Math, HS = [0, .5, 1, 1.5, 2, 2.5, 3];

test('상태 수 (2j₁+1)(2j₂+1) = Σ(2j+1), j 는 |j₁−j₂| 부터 j₁+j₂ 까지', () => {
  for (const a of HS) for (const b of HS) {
    assert.equal(M.split(a, b).reduce((s, n) => s + n, 0), M.states(a, b));
    const q = M.js(a, b); assert.equal(q.length, M.kinds(a, b)); near(q[0], abs(a - b)); near(q[q.length - 1], a + b);
  }
  assert.deepEqual(M.split(.5, .5), [3, 1]);
});

test('m = m₁ + m₂ 로 센 개수와 j 마다 나눈 개수가 칸마다 같다', () => {
  for (const a of HS) for (const b of HS) for (let m = -(a + b); m <= a + b; m++) {
    let n = 0; for (let p = -a; p <= a; p++) if (abs(m - p) <= b + 1e-9) n++;
    assert.equal(n, M.js(a, b).filter(j => abs(m) <= j + 1e-9).length);
  }
});

/* 대칭 행렬의 고윳값: 야코비 돌리기 */
const eig = A => {
  A = A.map(r => r.slice()); const n = A.length;
  for (let s = 0; s < 60; s++) for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
    if (abs(A[p][q]) < 1e-15) continue;
    const t = .5 * Math.atan2(2 * A[p][q], A[q][q] - A[p][p]), c = Math.cos(t), d = Math.sin(t);
    for (let k = 0; k < n; k++) { const x = A[k][p], y = A[k][q]; A[k][p] = c * x - d * y; A[k][q] = d * x + c * y; }
    for (let k = 0; k < n; k++) { const x = A[p][k], y = A[q][k]; A[p][k] = c * x - d * y; A[q][k] = d * x + c * y; }
  }
  return A.map((r, i) => r[i]).sort((x, y) => x - y);
};
test('두 스핀의 S² 을 4×4 행렬로 셈하면 고윳값은 2ħ² 셋과 0 하나', () => {
  const S = M.S2(), e = eig(S); [0, 2, 2, 2].forEach((v, i) => near(e[i], v, 1e-10));
  const on = v => S.map(r => r.reduce((s, x, i) => s + x * v[i], 0));
  on(M.TRIP).forEach((x, i) => near(x, 2 * M.TRIP[i])); on(M.SING).forEach(x => near(x, 0));
});

test('↑↓ + ↓↑ 는 옆으로 재면 늘 같은 쪽, ↑↓ − ↓↑ 는 늘 반대쪽', () => { near(M.same(M.TRIP), 1); near(M.same(M.SING), 0); });

test('두 스핀 화살 사이의 각: 나란한 쪽 70.5°, 반대쪽 180°, 이어 붙인 합의 크기', () => {
  near(M.angle(.5, .5, 1), 70.5288, 1e-3); near(M.angle(.5, .5, 0), 180, 1e-5);
  const r = sqrt(.5), add = (a, za, b, zb) => Math.hypot(r * Math.cos(a) + r * Math.cos(b), r * Math.sin(a) + r * Math.sin(b), za + zb);
  near(add(0, .5, 0, -.5), sqrt(2)); near(add(0, .5, Math.PI, -.5), 0); near(add(-Math.PI / 4, .5, Math.PI / 4, .5), sqrt(2));
});

test('L·S 는 나란히 l/2, 거꾸로 −(l+1)/2. 상태 수로 더하면 0', () => {
  near(M.LS(1, 1), .5); near(M.LS(1, 0), -1); near(M.LS(2, 0), -1.5); near(M.LS(0, 1), 0);
  for (const l of [1, 2, 3, 4, 7]) {
    near(M.LS(l, 1), l / 2); near(M.LS(l, 0), -(l + 1) / 2);
    near(M.LS(l, 1) * M.num2(l, 1) + M.LS(l, 0) * M.num2(l, 0), 0, 1e-12);
    assert.equal(M.num2(l, 1) + M.num2(l, 0), M.states(l, .5));
  }
  for (const [a, b] of [[1, 1], [2, 1.5], [3, .5]]) near(M.js(a, b).reduce((s, j) => s + (2 * j + 1) * M.dot(a, b, j), 0), 0, 1e-12);
});

test('세기의 비 2:1, 나트륨 두 줄의 에너지 차 약 2.1 meV', () => {
  assert.equal(M.num2(1, 1) / M.num2(1, 0), 2); near(M.gap, 2.13, .01); near(1240 * .597 / 589.3 ** 2 * 1000, 2.13, .01);
  assert.ok(M.eV(M.D2) > M.eV(M.D1)); near(M.eV(589.3), 2.104, .001); assert.ok(M.eV(589.3) / (M.gap / 1000) > 950);
});

test('수소의 21 cm 전파: 1420 MHz, 5.87 µeV, 따뜻하면 나란한 쪽에 3/4', () => {
  near(M.cm, 21.106, .001); near(M.micro, 5.874, .001); near(M.warm(100), .75, .001); assert.ok(M.warm(.001) < 1e-6);
});

test('문제: ½, 3/2, 5/2 만 나오는 짝은 1 과 3/2 뿐', () => {
  const hit = []; for (const a of [.5, 1, 1.5, 2]) for (const b of [.5, 1, 1.5, 2]) if (String(M.js(a, b)) === '0.5,1.5,2.5') hit.push([a, b]);
  assert.deepEqual(hit, [[1, 1.5], [1.5, 1]]); assert.equal(M.states(1, 1.5), 12);
});

test('문제: 스핀 ½ 셋을 더하면 8 = 4 + 2 + 2', () => {
  const all = M.js(.5, .5).flatMap(j => M.js(j, .5)).sort(); assert.deepEqual(all, [.5, .5, 1.5]); assert.equal(all.reduce((s, j) => s + 2 * j + 1, 0), 8);
});

test('문제: L·S = −3/2 ħ² 은 l = 2, 거꾸로 하나뿐', () => {
  const hit = []; for (const l of [1, 2, 3]) for (const p of [0, 1]) if (abs(M.LS(l, p) + 1.5) < 1e-9) hit.push([l, p]); assert.deepEqual(hit, [[2, 0]]);
});
