// X56-01 아인슈타인 계수와 레이저 모형: node --test tests/X56-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/X56/01/X56-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const sum = a => a.reduce((p, q) => p + q, 0);

test('세 화살표가 비기는 빛의 세기가 플랑크 식과 같다', () => {
  for (const f of [5, 125, 353, 600]) for (const T of [300, 3000, 6000, 12000]) {
    const w = M.up(f, T), n = M.occ(f, T), a = M.lanes(w, n); near(a.abs / (a.spon + a.stim), 1, 1e-9); near(M.u(f, T) / M.planck(f, T), 1, 1e-12); near(w / (1 - w) / M.ratio(f, T), 1, 1e-12);
  }
});

test('유도 방출 ÷ 저절로 내려오기 = 1/(e^(hf/kT) − 1), 그 값은 원자의 비율만으로도 나온다', () => {
  for (const [f, T] of [[125, 6000], [500, 6000], [30, 300]]) { const w = M.up(f, T), a = M.lanes(w, M.occ(f, T)); near(a.stim / a.spon, 1 / (Math.exp(M.x(f, T)) - 1), 1e-9); near(M.level(w), M.occ(f, T), 1e-9); }
});

test('화면의 값: 125조 Hz, 6000 K 은 hf/kT = 1.00, 100개 가운데 27개, 27 + 16 = 43', () => { near(M.x(125, 6000), 1, .001); near(M.up(125, 6000), .269, .001); const a = M.lanes(M.up(125, 6000), M.occ(125, 6000)); near(a.spon, 26.9, .05); near(a.stim, 15.65, .05); near(a.abs, 42.5, .1); near(M.AB(125), 1.208, .002); near(M.u(125, 6000), .703, .002); });

test('500조 Hz, 6000 K 에서는 내려온 100개 가운데 98개가 저절로. 300 K 에서는 4.3조 Hz 가 갈림길, 전파 1 GHz 에서는 6000배', () => { const n = M.occ(500, 6000); near(100 / (1 + n), 98.2, .05); near(M.even(4.333), 300, .1); near(M.occ(.001, 300), 6251, 2); });

test('빛만 늘고 주는 상자: 수치로 푼 값과 같고, 어디서 출발해도 한 세기로 간다', () => {
  const w = M.up(125, 6000); for (const n0 of [0, 1.3]) { let n = n0; const h = 1e-4; for (let i = 0; i < 3e4; i++) { const k = v => w * (1 + v) - (1 - w) * v, a = k(n); n += h * k(n + h / 2 * a); } near(n, M.grow(w, n0, 3), 1e-7); near(M.grow(w, n0, 60), M.occ(125, 6000), 1e-9); }
});

test('극한: 낮은 진동수에서는 u 가 8πf²kT/c³ 으로, A/B 는 진동수의 세제곱', () => { near(M.u(.5, 12000) / (8 * Math.PI * (5e11) ** 2 / M.CC ** 3 * M.KB * 12000 * 1e15), 1, .002); near(M.AB(200) / M.AB(100), 8, 1e-12); });

test('두 칸만으로는 위 칸이 절반을 넘지 못한다 (식과 수치 모두)', () => { for (const p of [.1, 1, 10, 1000]) { const q = M.fill(2, p); assert.ok(q.up < .5 && M.inv(2, p) < 0); near(p * (q.lo - q.up), q.up, 1e-9); } for (const p of [.3, 3, 30]) { let top = 0; const N = M.solve(2, p, {T: 20, each: (t, v) => { top = Math.max(top, v[1]); }}); near(N[1], M.fill(2, p).up, 1e-9); assert.ok(top < .5); near(sum(N.slice(0, 2)), 1, 1e-9); } });

test('세 칸과 네 칸의 속도식을 푼 값이 정상 상태의 식과 같다', () => {
  for (const p of [.25, 1, 1.5, 3]) {
    const k = 200, A = M.solve(3, p, {k}), a1 = (p + k) / (k + 2 * p + k * p); near(A[0], a1, 1e-8); near(A[1], k * p * a1 / (p + k), 1e-8); near(sum(A.slice(0, 3)), 1, 1e-9); near(A[1], M.fill(3, p).up, .02); near(A[0], M.fill(3, p).lo, .01);
    const B = M.solve(4, p, {k}), d = 1 / ((p + k) / p + 2 + k); near(B[2], k * d, 1e-8); near(B[1], d, 1e-8); near(sum(B.slice(0, 4)), 1, 1e-9); near(B[2], M.fill(4, p).up, .02); assert.ok(B[2] > B[1]);
  }
  assert.ok(M.inv(3, .95) < 0 && M.inv(3, 1.05) > 0 && M.inv(4, .01) > 0);
});

test('문턱에서 늘어나는 몫 = 잃는 몫. 잃는 몫 10% 이면 네 칸 0.25, 세 칸 1.5', () => { for (const lv of [3, 4]) for (const L of [.02, .1, .25, .3]) near(M.gain(lv, M.thr(lv, L)), L, 1e-12); near(M.thr(4, .1), .25, 1e-12); near(M.thr(3, .1), 1.5, 1e-12); assert.equal(M.thr(2, .1), Infinity); });

test('빛까지 함께 풀면 문턱 아래에서는 빛이 없고, 위에서는 위 − 아래가 묶이고 빛이 식대로', () => {
  for (const [lv, p] of [[4, .15], [3, 1.2]]) { const N = M.solve(lv, p, {L: .1, k: 400, c: 60, T: 40, h: .002}); assert.ok(N[N.length - 1] < 1e-4); }
  for (const [lv, p] of [[4, .6], [4, 1], [3, 3]]) { const k = 400, N = M.solve(lv, p, {L: .1, k, c: 60, T: 60, h: .002}), q = M.laser(lv, p, .1), b = lv === 3 ? 0 : 1; near(N[b + 1] - N[b], .2, 1e-5); near(N[N.length - 1] * .2, q.out, .03); near(q.lo + q.up + q.base, 1, 1e-12); }
  near(M.laser(4, .6, .1).out, .8 * (.6 - .25), 1e-12); near(M.laser(3, 3, .1).out, .4 * 1.5, 1e-12); assert.ok(M.laser(4, .2501, .1).out < 1e-3);
});

test('문제: 130조 Hz 는 9000 K 에서 반반, 1/3 이면 1/2, 두 배의 진동수에서 8배, 네 칸 25% 는 1.00, 세 칸 10% 는 위 칸 60%', () => {
  near(M.occ(130, 9000), 1, .001); near(M.HK * 130, 6239, 1); for (const T of [8900, 9100]) assert.ok(Math.abs(M.occ(130, T) - 1) > .012); near(M.level(.25), .5, 1e-12); near(M.AB(250) / M.AB(125), 8, 1e-12);
  near(M.thr(4, .25), 1, 1e-12); for (const p of [.95, 1.05]) assert.ok(Math.abs(M.gain(4, p) - .25) > .005); near(M.fill(3, M.thr(3, .1)).up, .6, 1e-12); near(M.laser(4, 2, .1).d, M.laser(4, 1, .1).d, 1e-12); near(M.laser(4, 2, .1).up, .2, 1e-12);
});
