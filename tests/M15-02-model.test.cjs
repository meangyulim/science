// M15-02 우주선의 발사 모형: node --test tests/M15-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/M15/02/M15-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('공을 던질 때마다 공과 수레의 운동량을 더하면 그대로다', () => {
  const [V, m, u] = [60, 5, 4], v = M.throws(V, m, u, 4);
  let left = V;
  for (let i = 1; i < v.length; i++) { const p0 = left * v[i - 1]; left -= m; near(left * v[i] + m * (v[i] - u), p0, 1e-9); }
  /* 가벼워질수록 한 번에 더 많이 빨라진다 */
  for (let i = 2; i < v.length; i++) assert.ok(v[i] - v[i - 1] > v[i - 1] - v[i - 2]);
});

test('미는 힘은 가스의 양과 빠르기에 각각 비례한다', () => {
  assert.equal(M.push(2, 1), 2); assert.equal(M.push(1, 3), 3); assert.equal(M.push(2, 3), 6);
});

test('가스를 내뿜는 동안 가벼워져서 점점 더 빨리 빨라진다', () => {
  let d0 = 0;
  for (let t = 1; t <= 8; t++) { const d = M.speed(1, 1, t) - M.speed(1, 1, t - 1); assert.ok(d > d0); d0 = d; }
  near(M.speed(1, 2, 5) / M.speed(1, 1, 5), 2);
});

test('같은 무게로 만들면 한 단으로는 모자라고 두 단, 세 단이면 궤도에 오른다', () => {
  const [a, b, c] = [1, 2, 3].map(M.rocket);
  assert.equal(a.ok, false); assert.equal(b.ok, true); assert.equal(c.ok, true);
  assert.ok(a.k > .65 && a.k < .8 && b.k > 1.1 && c.k > b.k);
  for (const r of [a, b, c]) { const f = r.stages.reduce((s, x) => s + x.fuel, 0), sh = r.stages.reduce((s, x) => s + x.shell, 0); near(f + sh + M.LOAD, M.ALL, 1e-9); near(sh / f, M.SHELL / (1 - M.SHELL), 1e-9); }
  assert.ok(a.shell > b.shell && b.shell > c.shell);       // 끝까지 싣고 가는 빈 통
});

test('곧장 위로만 가면 몇 단이라도 궤도에 오르지 못한다', () => {
  for (const n of [1, 2, 3]) assert.equal(M.reach(n, 0), 0);
  assert.equal(M.reach(3, 1), 1); assert.equal(M.reach(1, 1), 0);
});
