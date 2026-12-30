// E32-01 중첩과 측정 모형: node --test tests/E32-01-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/E32/01/E32-01-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('나란하면 늘 0, 수직이면 늘 1, 45°면 반반, 30°면 넷에 셋', () => {
  near(M.zero(20, 20), 1); near(M.zero(0, 90), 0); near(M.zero(0, 45), .5); near(M.zero(30, 0), .75); near(M.zero(135, 45), 0);
});

test('한 번 잰 광자를 같은 방향으로 다시 재면 언제나 같은 결과다', () => {
  const r = M.dice(3);
  for (let i = 0; i < 500; i++) { const a = r() * 90, q = M.measure(a, 0, r()); assert.equal(M.measure(q.to, 0, r()).bit, q.bit); }
});

test('사이에 다른 방향으로 재면 처음 결과가 지워져 반반이 된다', () => {
  const r = M.dice(5); let same = 0;
  for (let i = 0; i < 8000; i++) { const q = M.measure(M.measure(0, 45, r()).to, 0, r()); if (q.bit === 0) same++; }
  near(same / 8000, .5, .02);
});

test('양자 암호: 절반쯤 남고, 엿듣지 않으면 어긋나지 않고, 모두 엿들으면 4분의 1이 어긋난다', () => {
  const run = spy => { const r = M.dice(11); let k = 0, w = 0; for (let i = 0; i < 40000; i++) { const q = M.send(r, spy); if (q.keep) k++; if (q.wrong) w++; } return [k / 40000, w / k]; };
  const [k, w] = run(false), [, v] = run(true);
  near(k, .5, .01); assert.equal(w, 0); near(v, .25, .01); near(M.wrong(1), .25);
});

test('10개를 견주면 94 %, 11개부터 95 %를 넘게 들킨다', () => {
  near(M.caught(1, 10), .944, .001); assert.ok(M.caught(1, 10) < .95 && M.caught(1, 11) > .95);
  assert.equal(M.caught(0, 40), 0); assert.equal(M.states(3), 8); assert.equal(M.states(10), 1024);
});
