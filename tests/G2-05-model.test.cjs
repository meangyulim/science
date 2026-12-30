// G2-05 정전기 차폐 모형: node --test tests/G2-05-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/05/G2-05-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('겉면에 쏠린 전하는 도체 속 어디서나 바깥 전기장을 지운다', () => {
  for (const [o, L] of [[M.car(), [[0, .9], [.5, 1.2], [-1.8, .7], [1.8, .6], [-.5, .5]]], [M.box(), [[0, 0], [.7, .7], [-.8, .2]]]]) {
    near(o.q.reduce((a, b) => a + b, 0), 0, 1e-9);
    for (const p of L) { const [x, y] = o.raw(...p); near(x, 0, .002); near(y, -1, .002); }
  }
});

test('전하가 옮겨 간 몫이 f 이면 속에는 1 − f 가 남는다', () => { const o = M.box(); near(o.E(.2, .3, .4)[1], .6); near(o.E(.2, .3, 1)[1], 0); });

test('위로 향한 전기장에서 지붕은 +, 바닥은 −. 둥근 지붕의 전하는 고른 판보다 많다', () => {
  const o = M.car(), top = o.el.reduce((k, e, i) => (e.y > o.el[k].y ? i : k), 0), low = o.el.findIndex(e => Math.abs(e.x) < .1 && e.y < .4);
  assert.ok(o.sigma[top] > 1.2); assert.ok(o.sigma[low] < 0);
});

test('겉면 바로 밖에서 전기장은 겉면에 수직이고 세기는 쏠린 전하에 비례한다', () => {
  const o = M.box();
  for (const i of [10, 30, 55, 70, 90]) { const e = o.el[i], d = .004, [x, y] = o.E(e.x + e.nx * d, e.y + e.ny * d), n = x * e.nx + y * e.ny, t = x * e.tx + y * e.ty; near(n, o.sigma[i], .06); if (Math.abs(n) > .4) assert.ok(Math.abs(t / n) < .06, `${i} ${t / n}`); }
});

test('땅에서는 전기력선이 수직으로 선다', () => { for (const x of [-3, -1, 0, 2]) near(M.car().E(x, 1e-7)[0], 0, 1e-5); });

test('철망: 살이 12개면 약 15%, 20개면 약 5%가 남는다. 가운데뿐 아니라 속 전체가 비슷하다', () => {
  near(Math.hypot(...M.net(12).E(0, 0)), .15, .005); near(Math.hypot(...M.net(20).E(0, 0)), M.LEAK, .005);
  for (const p of [[.4, 0], [0, .4], [-.4, -.4]]) near(Math.hypot(...M.net(20).E(...p)), M.LEAK, .008);
});

test('상자 속에 남은 전기장', () => { near(M.left(0, 10), 10); near(M.left(1, 10), .5); near(M.left(2, 10), 0); near(M.left(1, 12), .6); });

test('문제: 겉면의 전기장이 1000 V/m 이면 1 m² 에 8.85 nC', () => { near(M.sheet(1000), 8.85, 1e-9); near(1000 / (4 * Math.PI * 9), 8.84, .01); });

test('겉면의 전하를 같은 양씩 나눈 자리', () => { const o = M.box(), F = M.flux(o), n = 10, L = Array.from({length: n}, (_, i) => F * (i + .5) / n), up = M.split(o, 1, L), dn = M.split(o, -1, L); assert.equal(up.length, n); assert.equal(dn.length, n); for (const s of up) assert.ok(M.spot(o, s)[1] > 0); for (const s of dn) assert.ok(M.spot(o, s)[1] < 0); });

test('속 빈 공: 안쪽 벽은 −q, 바깥 벽은 q, 접지하면 0', () => {
  near(M.inner(2), -2); near(M.outer(2, 0), 2); near(M.outer(2, 1), 0); near(M.outer(3, 0, -1), 2);
  near(M.far(2), 450, 1e-9); near(M.far(-3), -675, 1e-9); near(M.far(M.outer(2, 1)), 0);
});

test('치우친 구슬: 선은 안쪽 벽에 수직으로 닿고, 벽의 전하를 모두 더하면 언제나 같다', () => {
  for (const d of [0, .3, .7]) {
    let s = 0; const n = 720; for (let i = 0; i < n; i++) s += M.wall(d, 2 * Math.PI * i / n) / n; near(s, 1, 1e-6);
    for (const f of [.4, 1.5, 2.8, 4]) { const a = M.bend(d, 1, f), b = M.bend(d, .999, f); near(Math.hypot(...a), 1, 1e-9); const u = [a[0] - b[0], a[1] - b[1]], k = Math.hypot(...u); near((u[0] * a[0] + u[1] * a[1]) / k, 1, 1e-4); }
    near(M.bend(d, 0, 1)[0], d, 1e-12);
  }
});
