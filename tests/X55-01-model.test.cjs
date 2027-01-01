// X55-01 섭동론 모형: node --test tests/X55-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X55/01/X55-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const bump = (V, c, w) => { const [a, b] = M.ends(c, w); return {V, a, b}; };
const add = (f, a, b, n = 4000) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };

/* 다른 방법: 왼쪽 벽에서 파동을 이어 가 오른쪽 벽에서 0 이 되는 에너지를 찾는다(쏘기). 바닥은 [끝, 높이] 조각들 */
const shoot = (pieces, n) => {
  const K = Math.PI ** 2 / M.E0;                       // ψ'' = −K(E − U)ψ
  const nodes = E => {
    let y = 0, d = 1, x = 0, c = 0;
    for (const [to, U] of pieces) {
      const m = Math.max(1, Math.ceil((to - x) * 200)), h = (to - x) / m, q = K * (E - U), k = Math.sqrt(Math.abs(q));
      const C = q > 0 ? Math.cos(k * h) : Math.cosh(k * h), S = k < 1e-9 ? h : (q > 0 ? Math.sin(k * h) : Math.sinh(k * h)) / k;
      for (let i = 0; i < m; i++) { const z = y * C + d * S; d = -q * S * y + d * C; if (z * y < 0 || z === 0) c++; y = z; }
      x = to;
    }
    return c;
  };
  let a = -5, b = 60; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; if (nodes(c) >= n) b = c; else a = c; }
  return (a + b) / 2;
};
const floor = q => [[q.a, 0], [q.b, q.V], [1, 0]].filter((p, i, A) => p[0] > (i ? A[i - 1][0] : 0));
const slope = T => Array.from({length: 2000}, (_, i) => [(i + 1) / 2000, T * ((i + .5) / 2000 - .5)]);

test('1 nm 상자 속 전자의 바닥 상태는 0.376 eV', () => { near(M.E0, .37603, 1e-5); near(M.level(2), 4 * M.E0); });

test('1차 값은 턱 위에 있을 확률 곱하기 높이다', () => {
  const q = bump(.3, .5, .2);
  for (const n of [1, 2, 3]) near(M.first(q, n), .3 * add(x => M.psi(n, x) ** 2, q.a, q.b), 1e-7);
  near(M.prob(1, .4, .6), .3871, 1e-4); near(M.prob(2, .4, .6), .0486, 1e-4);
  near(M.first(q, 1), .1161, 1e-4); near(M.first(q, 2), .0146, 1e-4);
});

test('이어 주는 세기는 직접 적분한 값과 같다', () => {
  for (const [n, k] of [[1, 2], [1, 3], [2, 3], [1, 4]]) {
    near(M.link(n, k, 0, .5), add(x => M.psi(n, x) * M.psi(k, x), 0, .5), 1e-6);
    near(M.lean(n, k), add(x => (x - .5) * M.psi(n, x) * M.psi(k, x), 0, 1), 1e-6);
  }
});

test('대각화한 값은 쏘기로 푼 값과 같다', () => {
  for (const q of [bump(.3, .5, .2), bump(.6, .25, .2), bump(1, .25, .5), bump(2, .25, .5), bump(-2, .25, .5), bump(1, .5, 1)]) for (const n of [1, 2, 3]) near(M.exact(q)[n - 1].E, shoot(floor(q), n), 1e-4);
  const q = bump(1, .25, .5); near(M.solve(q, 44)[0].E, shoot(floor(q), 1), 1e-5);
  for (const n of [1, 2]) near(M.exact({tilt: 1})[n - 1].E, shoot(slope(1), n), 1e-5);
});

test('상태의 넓이의 합은 1이고 다른 상태와 겹치지 않는다', () => {
  const R = M.exact(bump(1, .25, .5));
  near(add(x => M.wave(R[0].v, x) ** 2, 0, 1), 1, 1e-6); near(add(x => M.wave(R[0].v, x) * M.wave(R[1].v, x), 0, 1), 0, 1e-6);
  near(M.inside(R[0].v, 0, .5), add(x => M.wave(R[0].v, x) ** 2, 0, .5), 1e-5);
});

test('바닥 상태의 2차 값은 언제나 음수이고, 실제 값은 1차 값을 넘지 못한다', () => {
  for (const V of [-2, -.5, .3, 1, 2]) for (const c of [.1, .25, .5]) for (const w of [.1, .2]) { const q = bump(V, c, w); assert.ok(M.second(q, 1) < 0); assert.ok(M.rise(q, 1) <= M.first(q, 1) + 1e-9); }
});

test('왼쪽 절반을 1 eV 올리면 1차 0.50, 2차 −0.166, 둘째 상태는 위로 밀린다', () => {
  const q = bump(1, .25, .5);
  near(M.first(q, 1), .5); near(M.first(q, 2), .5); near(M.elem(q, 1, 2), 4 / (3 * Math.PI)); near(M.elem(q, 1, 3), 0);
  near(M.second(q, 1), -.1662, 1e-4); assert.ok(M.second(q, 2) > .1); assert.ok(M.rise(q, 2) > .5);
  near(M.mix(q, 1, 2), -.3762, 1e-3);
});

test('남는 어긋남은 높이의 세제곱 이상으로 줄어든다', () => {
  const left = V => Math.abs(M.rise(bump(V, .25, .5), 1) - M.first(bump(V, .25, .5), 1) - M.second(bump(V, .25, .5), 1));
  assert.ok(left(.2) < left(.4) / 7.5);
  const q = bump(.3, .5, .2), e1 = M.rise(q, 1) - M.first(q, 1); near(e1, M.second(q, 1), 2e-4);
});

test('바닥 전체를 올리면 섞이지 않고 1차가 정확하다', () => {
  const q = bump(1, .5, 1); near(M.second(q, 1), 0, 1e-12); near(M.rise(q, 1), 1, 1e-9); near(M.rise(q, 2), 1, 1e-9);
});

test('고른 전기장: 가운데를 기준으로 1차는 0, 2차는 음수이고 세기의 제곱에 비례한다', () => {
  near(M.first({tilt: 1}, 1), 0); near(M.second({tilt: 1}, 1), -.0288, 2e-4); near(M.second({tilt: 2}, 1) / M.second({tilt: 1}, 1), 4, 1e-9);
  near(M.rise({tilt: 1}, 1), M.second({tilt: 1}, 1), 1e-3); near(M.rise({tilt: 1}, 1), M.rise({tilt: -1}, 1), 1e-9);
});

test('문제의 답', () => {
  const best = [.1, .15, .2, .25, .3, .35, .4, .45, .5].map(c => [M.rise(bump(.3, c, .2), 2), c]).sort((a, b) => b[0] - a[0])[0][1]; near(best, .25);
  near(M.first(bump(.5, .5, .01), 1), .01, 1e-5);
  for (const c of [.2, .5, .7]) near(M.first(bump(.3, c, .2), 50), .06, 1e-3);
  near(-(.3 ** 2) / 1.2, -.075);
});

test('1000번 찾은 자리는 확률만큼 턱 위에서 나온다', () => {
  for (const n of [1, 2]) near(M.finds(n, 1000).filter(x => x > .4 && x < .6).length / 1000, M.prob(n, .4, .6), .03);
});
