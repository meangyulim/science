// I3-04 동시성의 상대성 모형: node --test tests/I3-04-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/I3/04/I3-04-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);

test('제 길이 300 m, 빛의 60%: 앞의 빛 0.2 μs, 뒤의 빛 0.8 μs, 번개의 시간 차 0.6 μs', () => {
  near(M.half(300), .5); near(M.meetFront(300, .6), .2); near(M.meetBack(300, .6), .8); near(M.gap(300, .6), .6);
  near(M.short(300, .6), 240);
});

test('기차에서 잰 번개의 시각은 땅의 동시 사건을 로런츠 변환한 값과 같다. 앞이 먼저다', () => {
  for (const L0 of [300, 900]) for (const b of [.1, .6, .8]) {
    const h = M.short(L0, b) / 2, F = M.boost(h, 0, b), B = M.boost(-h, 0, b), s = M.struck(L0, b);
    near(F.x, L0 / 2, 1e-9); near(B.x, -L0 / 2, 1e-9);        // 기차에서는 앞뒤 끝 그대로
    near(F.t, s.front, 1e-12); near(B.t, s.back, 1e-12);
    assert.ok(F.t < B.t); near(B.t - F.t, M.gap(L0, b), 1e-12);
  }
});

test('빛이 오는 시간(앞뒤 똑같이 L₀/2c)을 빼고 셈해도 시간 차가 그대로 남는다', () => {
  const L0 = 600, b = .8, T = M.half(L0), s = M.struck(L0, b);
  near(M.meetFront(L0, b) - T, s.front); near(M.meetBack(L0, b) - T, s.back);
  near(M.meetBack(L0, b) - M.meetFront(L0, b), M.gap(L0, b));
});

test('땅의 시계로 잰 만남을 기차 시계로 바꾸면 1/γ 배다', () => {
  for (const b of [.3, .6, .8]) { const g = M.meetGround(300, b), k = M.gamma(b); near(g.front / k, M.meetFront(300, b)); near(g.back / k, M.meetBack(300, b)); }
  near(M.meetGround(300, .6).front, .25); near(M.meetGround(300, .6).back, 1); near(M.meetGround(300, .6).stand, .4);
});

test('문제: 600 m 기차에서 1.6 μs 는 빛의 80%, 900 m · 80% 는 2.4 μs, 짧아진 길이를 쓰면 1.44 μs', () => {
  near(M.gap(600, .8), 1.6); near(M.gap(900, .8), 2.4); near(M.gap(M.short(900, .8), .8), 1.44); near(900 / M.c, 3);
});

test('기차에서 동시인 두 번개는 땅에서 뒤가 먼저다', () => {
  const F = M.boost(150, 0, -.6), B = M.boost(-150, 0, -.6);   // 기차 → 땅은 속력의 부호를 바꾼다
  assert.ok(B.t < F.t);
});

test('시속 300 km, 400 m 고속 열차에서는 약 0.37조분의 1초', () => { near(M.daily(300 / 3.6, 400) * 1e12, .37, .005); });

test('굴: 빛의 80% 면 땅에서 기차 180 m, 기차에서 굴 144 m, 문은 나가는 쪽이 1.07 μs 먼저 닫힌다', () => {
  near(M.short(300, .8), 180); near(M.room(.8), 60); near(M.hole(.8), 144);
  const d = M.doors(.8);
  assert.ok(d.out.t < 0 && d.into.t > 0); near(M.doorGap(.8), 1.0667, 1e-3); near(M.doorGap(.6), .6);
  near(d.out.x, 200); near(M.spare(.8), 50);                 // 앞 끝에서 50 m 앞에서 닫힌다
  near(M.doorGap(.8), M.gamma(.8) * .8 * M.HOLE / M.c);
});

test('부딪치는지는 두 관성계의 답이 언제나 같다. 빛의 60% 에서 딱 맞는다', () => {
  near(M.room(.6), 0); near(M.spare(.6), 0);
  for (let b = 0; b <= .9001; b += .1) if (Math.abs(b - .6) > .01) assert.equal(M.room(b) > 0, M.spare(b) > 0, `b = ${b}`);
});
