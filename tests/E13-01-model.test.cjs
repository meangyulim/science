// E13-01 전류가 만드는 자기장 모형: node --test tests/E13-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E13/01/E13-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('6 A 도선에서 4 cm 떨어진 곳의 자기장은 3 × 10⁻⁵ T 이고 나침반은 45° 돌아간다', () => {
  near(M.B(6, 4), 2e-7 * 6 / .04 * 1e5); near(M.B(6, 4), 3); near(M.turn(6, 4), 45); near(M.turn(9, 6), 45);
  near(M.B(12, 4), 2 * M.B(6, 4)); near(M.B(6, 2), 2 * M.B(6, 4)); near(M.B(6, 6) * 6, M.B(6, 2) * 2);
  assert.ok(M.turn(12, 2) < 90); near(M.turn(0, 4), 0);
});

test('전류가 위로 흐르면 위에서 보아 시계 반대 방향이고, 남쪽의 나침반은 동쪽으로 돈다', () => {
  const [ex, ey] = M.wire(6, 4, 0); near(ex, 0); assert.ok(ey > 0);          // 동쪽에서는 북쪽을 향한다
  assert.ok(M.wire(6, 0, 4)[0] < 0); assert.ok(M.needle(6, 0, -4)[0] > 0); assert.ok(M.needle(-6, 0, -4)[0] < 0);
  near(Math.hypot(...M.wire(6, 3, -2)), M.B(6, Math.hypot(3, 2)), 1e-9);
});

test('나란한 두 도선: 같은 전류면 한가운데에서, 3 A 와 9 A 면 3 A 쪽 3 cm 에서 0 이다', () => {
  near(M.pair(6, 6, 10, 5), 0); near(M.zero(3, 9, 12), 3); near(M.pair(3, 9, 12, 3), 0, 1e-9); assert.ok(Math.abs(M.pair(3, 9, 12, 6)) > .5);
});

test('고리의 자기장은 비오 사바르 법칙을 잘게 나누어 더한 값과 같다', () => {
  for (const [x, y] of [[0, 1e-6], [.5, .5], [1, -.7], [0, 2], [2, 1.5]]) {
    let a = 0, b = 0; const n = 2000;
    for (let i = 0; i < n; i++) { const t = 2 * Math.PI * (i + .5) / n, ry = y - Math.cos(t), rz = -Math.sin(t), R = Math.hypot(x, ry, rz) ** 3; a += (-Math.sin(t) * rz - Math.cos(t) * ry) / R; b += Math.cos(t) * x / R; }
    const q = M.loop(x, y); near(q[0], a / n, 1e-6); near(q[1], b / n, 1e-6);
  }
});

test('코일은 감은 수와 전류에 비례해 세지고, 안쪽은 고르며 바깥보다 훨씬 세다', () => {
  near(M.strength(20, 1), 2); near(M.strength(40, -2), 8); near(M.clips(30, 2, 1), 12); near(M.clips(40, 1.5, 1), 12); near(M.clips(20, 1, 1), 4); near(M.clips(40, 2, 0), 0);
  near(M.coil(20, 0, 0)[0] / M.coil(10, 0, 0)[0], 2, .15);
  assert.ok(Math.abs(M.coil(20, .8, 0)[0] / M.coil(20, 0, 0)[0] - 1) < .05); assert.ok(Math.abs(M.coil(20, 0, 2)[0]) < .1 * M.coil(20, 0, 0)[0]);
});
