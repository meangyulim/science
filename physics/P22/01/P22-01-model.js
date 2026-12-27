/* P22-01 저항의 연결과 소비 전력: 똑같은 전구의 직렬·병렬연결과 220 V 멀티탭. 브라우저(window.P22_01)와 Node 테스트(tests/P22-01-model.test.cjs)에서 같이 쓴다.
   전구의 저항은 밝기가 달라져도 그대로라고 본다. 전선과 전지의 저항은 없다. */
(function (root) {
  'use strict';
  const V0 = 6, R0 = 6;                                              // 전지 6 V, 전구 하나 6 Ω
  const SERIES = 0, PARALLEL = 1;
  const total = (c, n) => (c === PARALLEL ? R0 / n : R0 * n);        // 합성 저항
  const current = (c, n) => V0 / total(c, n);                        // 전지에서 나오는 전류
  const part = (c, n) => (c === PARALLEL ? {V: V0, I: V0 / R0} : {V: V0 / n, I: current(c, n)});   // 전구 하나가 받는 전압과 전류
  const each = (c, n) => { const p = part(c, n); return p.V * p.I; };
  const all = (c, n) => V0 * current(c, n);
  /* 저항이 다른 두 전구 */
  const pair = (c, a, b, V = V0) => (c === PARALLEL ? [V * V / a, V * V / b] : (I => [I * I * a, I * I * b])(V / (a + b)));

  /* 집 안의 콘센트: 기구의 소비 전력(W)은 흔한 값을 어림한 것 */
  const HOME = 220, LIMIT = 16;
  const GEAR = [['선풍기', 50], ['노트북', 60], ['전기밥솥', 1000], ['전기난로', 2000], ['헤어드라이어', 1600]];
  const amp = W => W / HOME;
  const watt = on => GEAR.reduce((a, [, w], i) => a + (on >> i & 1 ? w : 0), 0);
  const first = n => { let a = 0; for (let i = 0; i < GEAR.length; i++) a += GEAR[i][1] * Math.min(1, Math.max(0, n - i)); return a; };   // 왼쪽부터 n 개
  const heat = I => (I / LIMIT) ** 2 * 100;                          // 같은 전선이면 열은 전류의 제곱. 정격 16 A 일 때를 100 으로
  const count = on => { let n = 0; for (let i = 0; i < GEAR.length; i++) n += on >> i & 1; return n; };
  const api = {V0, R0, SERIES, PARALLEL, total, current, part, each, all, pair, HOME, LIMIT, GEAR, amp, watt, first, heat, count};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P22_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
