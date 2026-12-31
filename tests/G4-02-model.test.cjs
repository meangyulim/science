// G4-02 로런츠 변환과 시공간 도표 모형: node --test tests/G4-02-model.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../physics/G4/02/G4-02-model.js');
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} ≠ ${b}`);
const is = (p, x, t) => { near(p.x, x); near(p.t, t); };

test('빛의 60%: (3광초, 5초)는 우주선에서 (0, 4초), (5광초, 7초)는 (1광초, 5초)', () => {
  near(M.gamma(.6), 1.25);
  is(M.ship(3, 5, .6), 0, 4); is(M.ship(5, 7, .6), 1, 5);
  near(5 - .6 * 7, .8); near(7 - .6 * 5, 4);               // 선에서 떨어진 만큼 × 1.25
});

test('문제의 값: (4, 5)는 80% 에서 바로 옆, (5, 4)는 80% 에서 0초', () => {
  is(M.ship(4, 5, .8), 0, 3); is(M.ship(5, 4, .8), 3, 0);
  near(4 * M.gamma(.8), 20 / 3);                            // 거리를 빼먹은 값
});

test('되돌리면 처음 값이고, 빛은 누구에게나 빛의 선 위에 있다', () => {
  for (const b of [-.8, .3, .9]) { const p = M.ship(2, 7, b); is(M.earth(p.x, p.t, b), 2, 7); const q = M.ship(4, 4, b); near(q.x, q.t); }
});

test('느릴 때는 갈릴레이 변환과 같아진다', () => {
  const b = 1e-6, p = M.ship(5, 7, b), q = M.galilei(5, 7, b);
  near(p.x, q.x, 1e-11); near(p.t, q.t, 1e-5); assert.ok(Math.abs(M.gamma(.1) - 1) < .0051);
});

test('두 축은 빛의 선 쪽으로 같은 각만큼 기운다', () => {
  for (const b of [.2, .6, .9]) {
    const T = M.earth(0, 1, b), X = M.earth(1, 0, b);
    near(Math.atan2(T.x, T.t), Math.atan2(X.t, X.x)); near(Math.atan2(T.x, T.t), Math.atan(b));
    near(M.interval(T.x, T.t), 1); near(M.interval(X.x, X.t), -1);   // 눈금 하나의 끝은 쌍곡선 위
  }
});

test('빛을 보냈다가 되돌려 받은 두 때의 한가운데가 그 사건의 시각이다', () => {
  const b = .6, E = M.earth(2, 0, b), r = M.radar(E.x, E.t, b);
  near(r.a, -2); near(r.z, 2);
  /* 보낸 자리와 받은 자리가 정말 45° 선으로 이어진다 */
  const A = M.earth(0, -2, b), Z = M.earth(0, 2, b);
  near(E.x - A.x, E.t - A.t); near(E.x - Z.x, Z.t - E.t);
});

test('시간² − 거리² 은 모두에게 같다', () => {
  for (const [x, t] of [[3, 5], [5, 3], [4, 4], [2, 7]]) for (const b of [-.8, -.3, 0, .6, .8]) { const p = M.ship(x, t, b); near(M.interval(p.x, p.t), M.interval(x, t), 1e-9); }
  near(M.interval(3, 5), 16); near(M.own(3, 5), 4);
  const p = M.ship(3, 5, .8); near(p.t, 13 / 3); near(p.x, -5 / 3);
});

test('빛이 닿는 두 사건의 순서는 바뀌지 않고, 닿지 않는 두 사건은 빠르게 날면 바뀐다', () => {
  for (let b = -.99; b < 1; b += .01) { assert.ok(M.ship(3, 5, b).t > 0); assert.ok(M.ship(4, 4, b).t > 0); }
  near(M.flip(5, 3), .6); near(M.ship(5, 3, .6).t, 0); assert.ok(M.ship(5, 3, .5).t > 0); near(M.ship(5, 3, .8).t, -5 / 3);
  assert.equal(M.kind(5, 2), -1); assert.equal(M.kind(2, 5), 1); assert.equal(M.kind(3, 3), 0);
});

test('쌍둥이: 60% 로 5년 가고 5년 오면 지구 10년, 여행자 8년', () => { near(M.twin(10, .6), 8); near(M.own(3, 5), 4); });
