// G4-07 상보성 원리 모형: node --test tests/G4-07-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/07/G4-07-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
/* 무늬의 가장 밝은 곳과 가장 어두운 곳에서 바로 잰 또렷함 */
const seen = f => { let hi = -1, lo = 9; for (let i = 0; i <= 3600; i++) { const v = f(i / 3600 * 4 * Math.PI); hi = Math.max(hi, v); lo = Math.min(lo, v); } return (hi - lo) / (hi + lo); };
const mean = f => { let s = 0; for (let i = 0; i < 3600; i++) s += f(i / 3600 * 2 * Math.PI); return s / 3600; };

test('표시 사이의 각이 t 이면 V = cos t, D = sin t 이고 V² + D² = 1', () => {
  for (let t = 0; t <= 90; t += 5) {
    near(M.clear(t), Math.cos(t * Math.PI / 180)); near(M.know(t), Math.sin(t * Math.PI / 180));
    near(M.clear(t) ** 2 + M.know(t) ** 2, 1); near(seen(p => M.light(p, t)), M.clear(t), 1e-6); near(mean(p => M.light(p, t)), 1);
  }
  near(M.clear(60), .5); near(M.know(60), .866, .001); near(M.clear(30), .866, .001);
});

test('길을 가장 잘 짚으면 (1 + D)/2 만큼 맞힌다', () => {
  for (const t of [0, 30, 45, 60, 90]) {
    let best = 0;
    for (let a = -90; a <= 90; a += .05) best = Math.max(best, M.sort(t, a));
    near(best, M.guess(M.know(t)), 1e-5);
  }
  near(M.guess(M.know(30)), .75); near(M.guess(M.know(0)), .5); near(M.guess(M.know(90)), 1);
});

test('지우개를 지나면 무늬가 돌아오고 밝기는 절반이 된다', () => {
  for (const e of [45, -45]) {
    near(M.clear(90, e), 1); near(M.know(90, e), 0); near(M.pass(90, e), .5);
    near(seen(p => M.light(p, 90, e)), 1, 1e-6); near(mean(p => M.light(p, 90, e)), .5);
  }
  for (const t of [0, 20, 45, 70, 90]) for (const e of [45, -45]) { near(M.clear(t, e) ** 2 + M.know(t, e) ** 2, 1); near(mean(p => M.light(p, t, e)), M.pass(t, e)); near(seen(p => M.light(p, t, e)), M.clear(t, e), 1e-5); }
});

test('45° 무늬와 −45° 무늬는 엇갈리고, 더하면 지우개가 없을 때와 같다', () => {
  near(M.light(0, 90, 45), 1); near(M.light(0, 90, -45), 0); near(M.light(Math.PI, 90, 45), 0); near(M.light(Math.PI, 90, -45), 1);
  for (let p = 0; p < 7; p += .3) { near(M.light(p, 90, 45) + M.light(p, 90, -45), 1); for (const t of [0, 35, 60]) near(M.light(p, t, 45) + M.light(p, t, -45), M.light(p, t)); }
});

test('D 가 0.6 이면 V 는 0.8', () => { const t = Math.asin(.6) * 180 / Math.PI; near(M.know(t), .6); near(M.clear(t), .8); });

test('엿보기: 옮겨 간 무늬를 고르게 더하면 V = |sin(2πd/L) ÷ (2πd/L)|', () => {
  for (const [L, d] of [[2000, 500], [1500, 500], [600, 300], [400, 500], [4000, 700]]) {
    const n = 4000, f = p => { let s = 0; for (let i = 0; i < n; i++) s += 1 + Math.cos(p + 2 * Math.PI * M.push(-1 + 2 * (i + .5) / n, L, d)); return s / n; };
    for (const p of [0, 1, 2.5, 4]) near(f(p), M.washed(p, L, d), 1e-5);
    near(M.peekV(L, d) ** 2 + M.peekD(L, d) ** 2, 1);
  }
});

test('알아볼 수 있는 폭이 슬릿 간격과 같아지는 파장에서 무늬가 사라진다', () => {
  for (const d of [200, 300, 500, 1000]) { const L = 2 * d; near(M.blur(L), d); near(M.peekV(L, d), 0, 1e-12); assert.ok(M.peekV(L * 1.5, d) > .4); assert.ok(M.peekV(L * .75, d) < .22); }
  near(M.kick(500), 1.325, .001); near(M.kick(250) / M.kick(500), 2);
  assert.ok(M.LAM.includes(600)); near(M.lam(6), 600); near(M.lam(6.5), Math.sqrt(600 * 800), 1e-6);
});
