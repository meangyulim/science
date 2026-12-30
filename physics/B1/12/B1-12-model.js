/* B1-12 축전기의 연결: 6 μF 축전기에 둘째 축전기를 나란히(병렬) 또는 한 줄로(직렬) 이어 12 V 전지에 잇는다. 충전한 축전기를 빈 축전기에 이어 전하를 나눈다.
   브라우저(window.B1_12)와 Node 테스트(tests/B1-12-model.test.cjs)에서 같이 쓴다. 단위: μF, V, μC, μJ */
(function (root) {
  'use strict';
  const C1 = 6, V0 = 12;
  /* ── ① 잇기. w: 0 병렬, 1 직렬 ── */
  const total = (w, c, a = C1) => (w ? a * c / (a + c) : a + c);
  const charge = (w, c) => total(w, c) * V0;                           // 전지가 옮긴 전하
  const each = (w, c) => (w ? [charge(1, c), charge(1, c)] : [C1 * V0, c * V0]);   // 저마다 모은 전하
  const volts = (w, c) => { const q = each(w, c); return [q[0] / C1, q[1] / c]; }; // 저마다 걸린 전압
  const gap = c => 1 / c;                                              // 판의 넓이가 같을 때 틈의 비
  /* ── ② 다시 나누기: 전압 v 로 충전한 a 와 빈 b ── */
  const share = (a, b, v = 6) => { const q = a * v, t = a + b, V = q / t, u0 = q * v / 2, u = q * V / 2; return {q, t, V, q1: a * V, q2: b * V, u0, u, lost: u0 - u}; };
  /* 극을 거꾸로 이은 두 축전기 (둘 다 v 로 충전) */
  const flip = (a, b, v) => { const q = (a - b) * v, V = q / (a + b); return {q, V, u0: (a + b) * v * v / 2, u: q * V / 2}; };
  /* 저항 r (상대값)로 이었을 때 t 뒤의 두 전압. 시간 상수 r·ab/(a+b) */
  const during = (a, b, v, r, t) => { const {V} = share(a, b, v), e = Math.exp(-t / (r * a * b / (a + b))); return [V + (v - V) * e, V - V * e]; };
  /* 그동안 저항에서 나온 열 ∫I²r dt 를 잘게 더해 구한다 */
  const heat = (a, b, v, r, n = 20000) => { const T = 20 * r * a * b / (a + b), h = T / n; let s = 0; for (let i = 0; i < n; i++) { const [x, y] = during(a, b, v, r, (i + .5) * h); s += (x - y) ** 2 / r * h; } return s; };
  const api = {C1, V0, total, charge, each, volts, gap, share, flip, during, heat};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.B1_12 = api;
})(typeof window !== 'undefined' ? window : globalThis);
