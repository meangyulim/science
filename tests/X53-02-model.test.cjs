// X53-02 계단 퍼텐셜 모형: node --test tests/X53-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X53/02/X53-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const pairs = [[4, 3], [1, -3], [4.5, 4], [6, 1], [2, 1.9], [1, 2], [1, 5], [2, 2.5]];

test('되돌아올 확률과 넘어갈 확률의 합은 언제나 1, 공식과 같다', () => {
  for (const [E, V] of pairs) {
    near(M.R(E, V) + M.T(E, V), 1, 1e-12); near(M.T(E, V), M.ratio(E, V) * M.dens(E, V), 1e-12);
    if (E > V) { const a = M.k1(E), b = M.k2(E, V); near(M.R(E, V), ((a - b) / (a + b)) ** 2, 1e-12); near(M.T(E, V), 4 * a * b / (a + b) ** 2, 1e-12); }
    else { near(M.R(E, V), 1, 1e-12); near(M.T(E, V), 0); }
  }
});

test('이음매에서 파동과 기울기가 이어지고, 확률 흐름은 어디서나 같다', () => {
  for (const [E, V] of pairs) {
    const a = M.wave(0, E, V), b = M.wave(1e-12, E, V);
    for (const i of [0, 1]) { near(a.v[i], b.v[i], 1e-9); near(a.d[i], b.d[i], 1e-8); }
    for (const x of [-3, -1.37, -.2, 0, .1, .8, 2.6]) near(M.flow(x, E, V), M.T(E, V), 1e-9);
    const h = 1e-5; for (const x of [-.7, .4]) for (const i of [0, 1]) near((M.wave(x + h, E, V).v[i] - M.wave(x - h, E, V).v[i]) / (2 * h), M.wave(x, E, V).d[i], 1e-5);
  }
});

test('문제의 답: 4 eV 와 3 eV 는 1/9, 내려가는 1 eV 와 −3 eV 도 1/9, 4.5 eV 와 4 eV 는 1/4', () => {
  near(M.R(4, 3), 1 / 9, 1e-12); near(M.R(1, -3), 1 / 9, 1e-12); near(M.R(4.5, 4), 1 / 4, 1e-12);
  near(M.dens(4, 3), 16 / 9, 1e-12); near(M.T(4, 3), 8 / 9, 1e-12); near(M.ratio(4, 3), .5, 1e-12);
  assert.ok(M.R(4.5, 3.9) < .22 && M.R(4.5, 4.1) > .28);
  near(M.R(300, 3) * 1e6, 6.3, .1);
});

test('높은 계단: 깊이 1/κ 는 모자란 에너지가 4배면 절반, 표면의 |ψ|² 은 4E/V', () => {
  near(M.depth(1, 2), .1952, 1e-4); near(M.depth(1, 5) / M.depth(1, 2), .5, 1e-12); near(M.depth(1, 1.25) / M.depth(1, 2), 2, 1e-12);
  for (const V of [2, 5, 400]) near(M.dens(1, V), 4 / V, 1e-12);
  const d = M.depth(1, 2), p = x => { const {v} = M.wave(x, 1, 2); return v[0] ** 2 + v[1] ** 2; };
  near(p(d) / p(1e-12), Math.exp(-2), 1e-9);
});

test('파동 뭉치: 부딪치는 동안에도 확률의 합이 1 이고, 끝나면 R 과 T 로 나뉜다', () => {
  for (const [E, V] of [[4, 3], [1, -3], [1, 2], [6, 1]]) {
    const P = M.pack(E, V, 1.6, -6), h = .02, a = -14, n = 1601, sum = t => { const d = M.density(P, t, a, h, n); let l = 0, r = 0; d.forEach((v, i) => { if (a + i * h <= 0) l += v * h; else r += v * h; }); return [l, r]; };
    const hit = 6 / P.v1;
    for (const k of [0, .6, 1, 1.3, 1.7]) { const [l, r] = sum(hit * k); near(l + r, 1, 4e-3); }
    const [l, r] = sum(hit * 1.9); near(l, M.packR(P), 5e-3); near(l, M.R(E, V), .02);
  }
});
