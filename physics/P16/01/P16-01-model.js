/* P16-01 열효율과 영구기관: 에너지 장부의 계산 모형. 브라우저(window.P16_01)와 Node 테스트(tests/P16-01-model.test.cjs)에서 같이 쓴다. 단위 J, 바퀴.
   ① 열기관: 받은 열 Q = 한 일 W + 버린 열. 버린 열은 0 이 될 수 없다(열역학 제2법칙).
   ② 도는 기계: 처음 준 에너지에서 바퀴마다 마찰과 시킨 일만큼 빠져나간다. 새로 들어오는 것은 없다(에너지 보존).
      바퀴마다 같은 양이 빠지면 회전이 고르게 느려진다 */
(function (root) {
  'use strict';
  /* 버리는 몫 r(%) */
  const waste = (Q, r) => Q * r / 100;
  const work = (Q, r) => Q - waste(Q, r);
  const eff = (Q, W) => 100 * W / Q;                             // 열효율 (%)
  const possible = r => r > 0;                                   // 열을 모두 일로 바꾸는 열기관은 없다

  const drain = (f, u) => f + u;                                 // 한 바퀴마다 빠져나가는 에너지
  const turns = (E, p) => (p > 0 ? E / p : Infinity);            // 멈출 때까지 도는 바퀴 수
  /* 처음 회전이 1초에 n0 바퀴일 때, t 초 뒤까지 돈 바퀴 수와 남은 에너지. 에너지 ∝ 회전 빠르기² */
  function spin(E, p, t, n0 = 1) {
    const N = turns(E, p);
    if (!isFinite(N)) return {n: n0 * t, left: E, rate: n0, T: Infinity};
    const T = 2 * N / n0, u = Math.min(t, T), n = n0 * u - n0 * u * u / (2 * T);
    return {n, left: Math.max(0, E - p * n), rate: n0 * (1 - u / T), T};
  }

  /* 치우친 바퀴: 테에 경첩으로 단 막대 끝의 구슬. 오른쪽(내려가는 쪽)에서는 바깥으로 눕고 왼쪽에서는 테에 붙어 매달린다.
     a 는 경첩의 각(꼭대기 0, 시계 방향), R 테의 반지름, L 막대 길이. 구슬의 자리 [x, y](위가 +) */
  function ball(a, R = 1, L = .42) {
    const q = ((a % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI), hx = R * Math.sin(q), hy = R * Math.cos(q), out = q < Math.PI * .5 ? Math.min(1, q / .5) : q < Math.PI ? 1 - Math.max(0, (q - Math.PI * .5) / (Math.PI * .5)) : 0;
    /* 막대의 방향: 바깥으로 눕기(out = 1)와 바로 아래로 매달리기(0) 사이 */
    const d = [out * Math.sin(q), out * Math.cos(q) - (1 - out)], l = Math.hypot(d[0], d[1]) || 1;
    return [hx + L * d[0] / l, hy + L * d[1] / l];
  }
  const heightSum = (a, n = 8) => { let s = 0; for (let i = 0; i < n; i++) s += ball(a + 2 * Math.PI * i / n)[1]; return s; };   // 구슬 높이의 합 ∝ 위치 에너지

  /* 물레방아: 물 m kg 이 h m 내려오며 주는 에너지와, 다시 퍼 올리는 데 드는 에너지 (g = 10) */
  const fall = (m, h) => m * 10 * h;
  const lifted = (m, h, f, u) => Math.max(0, (fall(m, h) - f - u) / (10 * h));   // 마찰 f, 시킨 일 u 를 빼고 퍼 올릴 수 있는 물 (kg)

  const api = {waste, work, eff, possible, drain, turns, spin, ball, heightSum, fall, lifted};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P16_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
