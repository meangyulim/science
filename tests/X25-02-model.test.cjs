// X25-02 경계면의 반사율 모형: node --test tests/X25-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X25/02/X25-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('공기에서 유리로: 진폭 −0.2 와 0.8, 세기 4% 와 96%', () => {
  near(M.r(1, 1.5), -.2); near(M.t(1, 1.5), .8); near(M.R(1, 1.5), .04); near(M.T(1, 1.5), .96);
  near(M.r(1.5, 1), .2); near(M.t(1.5, 1), 1.2); near(M.R(1.5, 1), .04); near(M.T(1.5, 1), .96);      // 나갈 때도 같은 4%, 뒤집히지는 않는다
});

test('어떤 두 물질이든 되돌아온 빛과 지나간 빛을 더하면 1 이고, 앞뒤를 바꾸어도 반사율이 같다', () => {
  for (const a of [1, 1.33, 1.47, 2.42]) for (const b of [1, 1.2, 1.5, 2.6]) { near(M.R(a, b) + M.T(a, b), 1); near(M.R(a, b), M.R(b, a)); assert.equal(M.r(a, b) < 0, b > a); }
  near(M.R(1.47, 1.47), 0);
});

test('경계 양쪽에서 전기장도 자기장도 이어진다. 되돌아온 파가 없으면 자기장이 끊긴다', () => {
  for (const [a, b] of [[1, 1.5], [1.5, 1], [1.33, 2.42]]) for (let i = 0; i < 12; i++) { const p = i * .7, l = M.field(0, p, a, b, 3), q = M.field(1e-12, p, a, b, 3); near(l.E, q.E, 1e-9); near(l.B, q.B, 1e-9); }
  const z = M.match(-.2, 1, 1.5); near(z.B[0], 1.2); near(z.B[1], 1.2); near(z.E[0], .8);
  const o = M.match(0, 1, 1.5); near(o.B[0], 1); near(o.B[1], 1.5);
});

test('문제: 9% 가 되돌아오면 n = 1.86, 다이아몬드는 공기에서 17%, 물속에서 8%, 기름 속에서 6%', () => {
  near(M.R(1, 1.857), .09, 1e-4); near(M.R(1, 2.42), .172, .001); near(M.R(1.33, 2.42), .0845, .0005); near(Math.abs(M.r(1.33, 2.42)), .29, .002); near(M.R(1.47, 2.42), .0596, .0005);
  near(M.R(1, 1.47), .0362, .0001); near(M.R(1.33, 1.47), .0025, .0001); near(M.R(1.6, 1.47), .0018, .0001);
});

test('n₂ 가 아주 크면 진폭 −1 로 되돌아오고 경계의 전기장은 0', () => {
  near(M.r(1, 1e9), -1, 1e-8); near(M.t(1, 1e9), 0, 1e-8); for (const p of [0, 1, 2]) near(M.field(0, p, 1, 1e9, 3).E, 0, 1e-8);
});

test('면을 지날 때마다 0.96 배: 10면이면 66%, 17면이면 절반. 유리 한 장은 약 8%', () => {
  near(M.keep(.04, 10), .665, .001); near(M.keep(.04, 17), .4996, .0005); near(M.faces(.04, .5), 16.98, .01); near(M.keep(.04, 2), .9216); near(M.pane(.04), .0769, .0001);
  /* 오가는 빛을 하나씩 더해도 같다 */
  let s = .04, f = .96 * .96 * .04; for (let i = 0; i < 40; i++) { s += f; f *= .04 * .04; } near(s, M.pane(.04), 1e-12);
});

test('두께가 파장의 4분의 1인 막: 굴절률이 √1.5 면 모두 지워지고 1.38 이면 1.4% 만 남는다', () => {
  near(M.filmR(1, Math.sqrt(1.5), 1.5, .25), 0, 1e-12); near(M.filmR(1, 1.38, 1.5, .25), .0141, .0002); near(M.filmR(1, 1.38, 1.5, 0), .04, 1e-12); near(M.filmR(1, 1.38, 1.5, .5), .04, 1e-12);
  near(M.filmR(1, 1.38, 1.5, .25), ((1.5 - 1.38 ** 2) / (1.5 + 1.38 ** 2)) ** 2, 1e-12);
});

test('둥근 막대의 광선: 굴절률이 같으면 곧게 지나가고, 다르면 스넬의 법칙대로 꺾인다', () => {
  for (const h of [-.8, -.3, .5]) {
    const z = M.trace(h, 1.47, 1.47); near(z.d2[0], 1, 1e-12); near(z.d2[1], 0, 1e-12); near(z.q[1], h, 1e-12);
    const q = M.trace(h, 1, 1.47), s1 = Math.abs(h), s2 = Math.abs(q.d1[0] * q.p[1] - q.d1[1] * q.p[0]); near(s1, 1.47 * s2, 1e-12); near(Math.hypot(...q.d2), 1, 1e-12); near(Math.hypot(...q.q), 1, 1e-12); assert.ok(q.d2[1] * h < 0); near(Math.hypot(...q.back), 1, 1e-12);
    assert.ok(M.trace(h, 1.6, 1.47).d2[1] * h > 0);                    // 둘레가 더 크면 거꾸로 벌어진다
  }
  assert.equal(M.trace(1.2, 1, 1.47), null);
});
