// X53-05 사다리 연산자 모형: node --test tests/X53-05-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X53/05/X53-05-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = (f, a = -12, b = 12, n = 12000) => { const h = (b - a) / n; let s = 0; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h); return s * h; };
const R2 = Math.SQRT2, diff = (f, q, h = 1e-4) => (f(q + h) - f(q - h)) / (2 * h);
const Up = f => q => (q * f(q) - diff(f, q)) / R2, Dn = f => q => (q * f(q) + diff(f, q)) / R2;
const Q = Array.from({length: 41}, (_, i) => -5 + i / 4);
test('파동 함수: 확률의 합이 1 이고 서로 겹침이 0, 기울기는 수치 미분과 같다', () => {
  for (let i = 0; i < 7; i++) { for (let j = 0; j < 7; j++) near(sum(q => M.psi(i, q) * M.psi(j, q)), i === j ? 1 : 0, 1e-8); for (const q of Q) near(M.slope(i, q), diff(x => M.psi(i, x), q), 1e-6); }
});
test('수치 미분으로 올리기: a†ψₙ = √(n+1) ψₙ₊₁', () => { for (let n = 0; n < 6; n++) for (const q of Q) { near(Up(x => M.psi(n, x))(q), Math.sqrt(n + 1) * M.psi(n + 1, q), 1e-6); near(M.up(n, q), M.size(n, 0) * M.psi(M.next(n, 0), q), 1e-10); } });
test('수치 미분으로 내리기: aψₙ = √n ψₙ₋₁, aψ₀ = 0', () => {
  for (let n = 1; n < 6; n++) for (const q of Q) { near(Dn(x => M.psi(n, x))(q), Math.sqrt(n) * M.psi(n - 1, q), 1e-6); near(M.down(n, q), M.size(n, 1) * M.psi(M.next(n, 1), q), 1e-10); }
  for (const q of Q) { near(Dn(x => M.psi(0, x))(q), 0, 1e-7); near(M.down(0, q), 0, 1e-12); }
});
test('문제: 크기가 2배가 되는 칸은 3, aa† 와 a†a 는 3 과 2 배이고 차이는 1', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].filter(n => M.size(n, 0) === 2), [3]);
  const f = q => M.psi(2, q); for (const q of [-2, -.3, .8, 1.9]) { near(Dn(Up(f))(q), 3 * f(q), 1e-4); near(Up(Dn(f))(q), 2 * f(q), 1e-4); }
});
test('⟨x⟩ = 0, ⟨x²⟩ = (n + ½)x₀², 결과 모양의 넓이는 n+1', () => {
  for (let n = 0; n < 6; n++) { near(sum(q => q * M.psi(n, q) ** 2), 0, 1e-9); near(sum(q => q * q * M.psi(n, q) ** 2), M.x2(n), 1e-8); near(sum(q => M.up(n, q) ** 2), n + 1, 1e-8); near(sum(q => M.slope(n, q) ** 2), n + .5, 1e-8); }
  near(M.x2(3, 4), 56); near(M.x2(0, 4.8), 11.52);
});
test('x 는 이웃 칸만 잇는다. x³ 은 바닥을 1, 3 번 칸에만 잇는다', () => {
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) near(sum(q => q * M.psi(i, q) * M.psi(j, q)), M.link(i, j), 1e-8);
  for (let j = 0; j < 6; j++) { const v = sum(q => q ** 3 * M.psi(0, q) * M.psi(j, q)); if (j === 1 || j === 3) assert.ok(v > .8); else near(v, 0, 1e-8); }
});
test('결맞은 상태: 칸의 몫으로 더한 파동이 폭이 그대로인 종이고 진자처럼 오간다', () => {
  const al = 1.5; for (const t of [0, .7, 2, 4.4]) for (const q of [-2.5, -1, 0, .6, 2]) { let a = 0, b = 0; for (let k = 0; k < 40; k++) { const c = Math.sqrt(M.share(k, al)) * M.psi(k, q); a += c * Math.cos(k * t); b -= c * Math.sin(k * t); } near(a * a + b * b, M.coh(q, al, t), 1e-9); }
  near(sum(q => q * M.coh(q, al, .7)), R2 * al * Math.cos(.7), 1e-8); near(sum(q => q * M.beat(q, 0)), 1 / R2, 1e-8); near(sum(q => q * M.beat(q, 1.1)), Math.cos(1.1) / R2, 1e-8); near(sum(q => M.beat(q, 1.1)), 1, 1e-8);
});
