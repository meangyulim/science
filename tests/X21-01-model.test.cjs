// X21-01 라플라스 방정식 모형: node --test tests/X21-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X21/01/X21-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const top = {T: 100, R: 0, B: 0, L: 0}, mid = v => v[M.at(M.MID, M.MID)];

test('다 번진 답은 어느 칸이나 이웃 넷의 평균이다(잔차 0)', () => {
  for (const w of [top, {T: 30, R: 60, B: 30, L: 20}, {T: 100, R: 0, B: 100, L: 0}]) assert.ok(M.residual(M.state(w, Infinity)) < 1e-9);
  const q = new Float64Array(M.W ** 2); q[M.at(5, 5)] = 20; assert.ok(M.residual(M.state(M.zero, Infinity, 0, [[5, 5, 20]]), q) < 1e-9);
});

test('한가운데는 네 벽의 평균: 위만 100 V면 25 V, 70 · 60 · 30 · 20 이면 45 V', () => {
  near(mid(M.state(top, Infinity)), 25, 1e-9); near(mid(M.state({T: 70, R: 60, B: 30, L: 20}, Infinity)), 45, 1e-9); near(M.mean({T: 70, R: 60, B: 30, L: 20}), 45);
  for (const n of [0, 3, 12.5, 60]) near(M.centre({T: 70, R: 60, B: 30, L: 20}, n, 1, 8), mid(M.state({T: 70, R: 60, B: 30, L: 20}, n, 1, [[5, 5, 8]])), 1e-9);
});

test('미리 풀어 둔 몫을 더한 것이 직접 되풀이한 것과 같다', () => {
  const w = {T: 80, R: 10, B: 0, L: 35}, v = M.state(w, 0, 1); for (let n = 0; n < 17; n++) M.sweep(v); const u = M.state(w, 17, 1); for (let i = 0; i < v.length; i++) near(v[i], u[i], 1e-9);
});

test('안쪽에는 가장 높은 곳도 낮은 곳도 없다', () => {
  const v = M.state({T: 100, R: 20, B: 70, L: 5}, Infinity); for (let j = 1; j <= M.N; j++) for (let i = 1; i <= M.N; i++) assert.ok(v[M.at(i, j)] < 100 && v[M.at(i, j)] > 5);
});

test('처음에 무엇을 채워도 같은 답: 60번이면 0.5 V 안으로', () => {
  for (const f of [0, 1, 2]) { assert.ok(M.gap(top, 60, f) < .5); assert.ok(M.gap(top, 0, f) > 70); let d = 1e9; for (const n of [10, 20, 30, 40, 50]) { const e = M.gap(top, n, f); assert.ok(e < d * .5); d = e; } }
  near(M.gap(top, 30, 1) / M.gap(top, 20, 1), .37, .03);
});

test('전하 20 V 몫이면 이웃의 평균 22 V, 그 칸은 42 V', () => { const v = M.state(M.zero, Infinity, 0, [[5, 5, 20]]); near(mid(v), 42, .05); near(M.ring(v, 5, 5), 22, .05); near(mid(v) - M.ring(v, 5, 5), 20, 1e-9); });

test('칸 넷짜리 격자는 37.5 V 와 12.5 V', () => { const [a, b] = M.four(100); near(a, 37.5, 1e-9); near(b, 12.5, 1e-9); });

test('칸으로 푼 답이 급수로 푼 답과 1 V 안으로 맞고, 관을 5배 늘이면 50 V 에 가깝다', () => {
  const v = M.state({T: 100, R: 0, B: 100, L: 0}, Infinity); for (const [i, j] of [[5, 5], [3, 6], [7, 4], [5, 8]]) near(v[M.at(i, j)], 100 * M.series(i / 10, j / 10), 1.1);
  near(M.long(1), .25, 1e-6); near(M.long(5), .5, .001); assert.ok(M.long(3) > M.long(2));
});

test('두 공 껍질 사이: 15 cm 에서 33.3 V', () => { const s = M.shell(100, 10, 0, 20); near(s.a, -100); near(s.b, 2000); near(s.V(15), 100 / 3, 1e-9); near(s.V(20), 0, 1e-9); });

test('답을 늘리고 옮겨 만들기: 위 80 V, 나머지 20 V 면 P 는 44 V', () => {
  const P = M.at(3, 7); near(M.state(top, Infinity)[P], 40, .3); near(M.state({T: 80, R: 20, B: 20, L: 20}, Infinity)[P], 44, .2);
  const b = M.state({T: 100, R: 100, B: 100, L: 100}, Infinity); for (const z of b) near(z, 100, 1e-9);
});

test('안장에서 +전하는 0 V 벽으로, −전하는 100 V 벽으로 간다', () => {
  const v = M.state({T: 100, R: 0, B: 100, L: 0}, Infinity), a = M.slide(v, 5.4, 5, 1).at(-1), b = M.slide(v, 5, 5.5, -1).at(-1); assert.ok(a[0] > 9.5); near(a[1], 5, 1e-6); assert.ok(b[1] > 9.5);
});
