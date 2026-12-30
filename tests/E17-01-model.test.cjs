'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E17/01/E17-01-model.js');
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('평균 전압: 없으면 0, 하나면 최고의 1/π, 넷이면 2/π', () => {
  near(M.wave(0, 0).avg, 0, 1e-9);
  near(M.wave(1, 0).avg, 10 / Math.PI, 1e-3);
  near(M.wave(2, 0).avg, 20 / Math.PI, 1e-3);
});
test('다이오드 넷이면 어느 때에도 거꾸로 걸리지 않는다', () => {
  assert.ok(Math.min(...M.wave(0, 0).v) < -9.9);
  assert.ok(Math.min(...M.wave(1, 0).v) >= 0 && Math.min(...M.wave(2, 0).v) >= 0);
});
test('축전기가 클수록 출렁임이 준다. 1000 μF 이면 1 V 아래', () => {
  let last = 11;
  for (let C = 0; C <= 1000; C += 100) { const r = M.wave(2, C).rip; assert.ok(r <= last + 1e-9); last = r; }
  assert.ok(last < 1);
  assert.ok(M.wave(1, 500).rip > M.wave(2, 500).rip * 1.6);
});
test('5 V 가 넘는 동안만 충전: 0, 33, 67, 100 %', () => {
  near(M.wave(0, 0).ch, 0, .5); near(M.wave(1, 0).ch, 33.3, .5); near(M.wave(2, 0).ch, 66.7, .5); near(M.wave(2, 500).ch, 100, 1e-9);
});
test('진리표', () => {
  const t = g => [[0, 0], [0, 1], [1, 0], [1, 1]].map(([a, b]) => M.gate(g, a, b)).join('');
  assert.equal(t(0), '0001'); assert.equal(t(1), '0111'); assert.equal(t(2), '1100');
});
test('반가산기는 정말로 더한다', () => {
  for (const a of [0, 1]) for (const b of [0, 1]) { const r = M.add(a, b); assert.equal(r.carry * 2 + r.sum, a + b); }
});
