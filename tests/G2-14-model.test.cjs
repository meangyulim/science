// G2-14 LC 회로의 전기 진동 모형: node --test tests/G2-14-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G2/14/G2-14-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('10 mH 와 1 μF 이면 0.63 ms 에 한 번, 약 1.59 kHz, 가장 큰 전류는 100 mA', () => {
  near(M.root(10, 1), .1); near(M.period(10, 1), .628, .001); near(M.freq(10, 1), 1.59, .003);
  near(M.q0(1), 10); near(M.i0(10, 1), 100);
});

test('L 이나 C 가 4배면 2배 오래 걸린다. 처음 전압은 상관없다', () => {
  near(M.period(40, 1) / M.period(10, 1), 2); near(M.period(10, 4) / M.period(10, 1), 2); near(M.period(10, 4), 1.26, .005);
  near(M.i0(10, 1, 20) / M.i0(10, 1, 10), 2); near(M.i0(40, 1), 50);
});

test('전기장의 에너지와 자기장의 에너지를 더하면 언제나 50 μJ 이고 ½LI² 이 처음의 ½CV² 과 같다', () => {
  near(M.energy(1), 50);
  for (let a = 0; a < 7; a += .3) { const s = M.swing(a); near(s.uC + s.uL, 1); }
  for (const [L, C] of [[10, 1], [40, 2], [50, 5]]) near(L * M.i0(L, C) ** 2 / 2 / 1000, M.energy(C), 1e-9);   // mH × mA² = nJ
});

test('전류는 전하의 기울기이고, 한 걸음씩 이어 가도 같은 진동이 나온다', () => {
  for (const a of [.4, 1.2, 2.5]) near((M.swing(a + 1e-6).q - M.swing(a - 1e-6).q) / 2e-6, -M.swing(a).i, 1e-6);
  const [q, i] = M.walk(Math.PI, 4000); near(q, -1, 1e-5); near(i, 0, 1e-5);
});

test('문제: 약 0.5 kHz 는 20 mH × 5 μF 이나 50 mH × 2 μF', () => {
  near(M.freq(20, 5), .503, .001); near(M.freq(50, 2), .503, .001);
  let n = 0; for (let L = 10; L <= 50; L += 10) for (let C = 1; C <= 5; C++) if (Math.abs(M.freq(L, C) - .5) < .01) n++;
  assert.equal(n, 2);
});

test('라디오: 0.1 μH 와 29.2 pF 이면 93.1 MHz, 107.7 MHz 는 21.8 pF', () => {
  near(M.tune(29.2), 93.1, .1); near(M.capFor(93.1), 29.2, .05); near(M.capFor(107.7), 21.8, .05); near(M.capFor(.931) / M.capFor(93.1), 1e4, 1e-6);
  near(M.beat(29.2), 10.7, .05);
});

test('2 Ω 이면 한 번 오갈 때 에너지의 약 19%를 잃고 약 6.5번 만에 진폭이 반이 된다. 4 Ω 이면 절반 만에', () => {
  near(M.loss(2, 29.2), .19, .005); near(M.keep(2, 29.2) ** 3, .52, .01); near(.81 ** 3, .53, .002);
  near(M.halfN(2, 29.2), 6.45, .05); near(M.halfN(4, 29.2) * 2, M.halfN(2, 29.2)); near(M.halfT(2, 29.2), 69.3, .1);
  near(Math.sqrt(M.keep(2, 29.2)) ** M.halfN(2, 29.2), .5);
});

test('딱 맞으면 저항만 남고, 밀기 시작하면 그 크기까지 자란다', () => {
  const C = M.capFor(93.1);
  near(M.reply(1, C), 100, 1e-6); near(M.reply(2, C), 50, 1e-6); assert.ok(M.reply(1, 25) < 15 && M.reply(1, 34) < 15);
  const top = a => Math.max(...a.slice(-80).map(Math.abs));
  for (const [R, c] of [[2, C], [4, C], [4, 25], [8, 34]]) near(top(M.build(R, c, 120)) * 100, M.reply(R, c), .6);
  assert.ok(Math.max(...M.build(2, C, 3).map(Math.abs)) < .3);   // 처음 세 번 밀었을 때는 아직 작다
});

test('문제: 10 mH·5 μF 은 0.71 kHz, L × C 를 2배로 하면 0.5 kHz. 107.7 → 93.1 MHz 는 C 1.34배, 진동수 100분의 1 은 C 1만 배', () => {
  near(M.freq(10, 5), .712, .001); near(M.freq(20, 5), .503, .001); near(M.freq(50, 2), M.freq(20, 5)); near(M.period(10, 4), 1.257, .001);
  near((107.7 / 93.1) ** 2, 1.338, .001); near(21.8 * 1.338, 29.2, .05); near(M.tune(21.8), 107.7, .2); near(M.tune(29.2 * 1e4), M.tune(29.2) / 100, 1e-6);
});
