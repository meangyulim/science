/* X41-01 줄의 파동과 이음매: 줄 위의 속력, 이음매에서 되돌아온 펄스와 넘어간 펄스. 브라우저(window.X41_01)와 Node 테스트(tests/X41-01-model.test.cjs)에서 같이 쓴다.
   당기는 힘 F 는 N, 줄 1 m 의 질량 mu 는 g/m, 길이는 m, 시간은 초. 기울기가 작고 줄이 뻣뻣하지 않으며 잃는 에너지가 없다고 본다 */
(function (root) {
  'use strict';
  const {PI, sin, cos, sqrt} = Math, G = 9.8;
  const v = (F, mu) => sqrt(F / (mu / 1000));                     // 파동의 속력
  const acc = (F, mu, k) => F * k / (mu / 1000);                  // 굽은 정도(y″)가 k 인 곳의 세로 가속도
  const need = (mu, u, k) => mu / 1000 * u * u * k;               // 모양을 지키며 빠르기 u 로 갈 때 1 m 에 필요한 힘
  /* 손이 만드는 펄스: a 초 동안 올라가고 b 초 동안 내려온다. 높이 1. 값과 시간에 대한 기울기 */
  const bump = (t, a, b) => (t <= 0 || t >= a + b ? 0 : t < a ? sin(PI / 2 * t / a) ** 2 : cos(PI / 2 * (t - a) / b) ** 2);
  const rate = (t, a, b) => (t <= 0 || t >= a + b ? 0 : t < a ? PI / 2 / a * sin(PI * t / a) : -PI / 2 / b * sin(PI * (t - a) / b));
  const go = (x, t, u, a, b) => bump(t - x / u, a, b);            // x = 0 에서 손이 만든 펄스가 빠르기 u 로 간다
  /* 이음매 x = 0: 왼쪽 줄의 속력 p, 오른쪽 줄의 속력 q */
  const r = (p, q) => (q - p) / (q + p);                          // 되돌아온 높이 (−면 뒤집혔다)
  const t = (p, q) => 2 * q / (q + p);                            // 넘어간 높이
  const R = (p, q) => r(p, q) ** 2;                               // 되돌아온 에너지의 몫
  const T = (p, q) => p / q * t(p, q) ** 2;                       // 넘어간 에너지의 몫. 당기는 힘이 같으면 μv 는 1/v 에 비례한다
  /* 이음매를 지나는 펄스. 시각 s 는 펄스의 맨 앞이 이음매에 닿은 때부터 센다. y 높이, yx 기울기, yt 세로 속도. 고른 rr, tt 를 넣으면 그 진폭으로 그린다 */
  function joint(x, s, p, q, a, b, rr = r(p, q), tt = t(p, q)) {
    if (x <= 0) {
      const i = s - x / p, o = s + x / p, di = rate(i, a, b), d = rr * rate(o, a, b);
      return {y: bump(i, a, b) + rr * bump(o, a, b), yx: (-di + d) / p, yt: di + d};
    }
    const d = tt * rate(s - x / q, a, b); return {y: tt * bump(s - x / q, a, b), yx: -d / q, yt: d};
  }
  /* 에너지: 운동 ½μẏ² 과 늘어난 몫 ½Fy′² 을 더한 것. F = 1 로 센다(μ = 1/v²). [왼쪽 줄, 오른쪽 줄] */
  function energy(s, p, q, a, b, n = 4000) {
    const w = (a + b) * 1.02, far = Math.abs(s) + w; let A = 0, B = 0;
    for (let i = 0; i < n; i++) {
      const k = (i + .5) / n * far, l = joint(-k * p, s, p, q, a, b), m = joint(k * q + 1e-12, s, p, q, a, b);
      A += .5 * (l.yt ** 2 / (p * p) + l.yx ** 2) * p * far / n; B += .5 * (m.yt ** 2 / (q * q) + m.yx ** 2) * q * far / n;
    }
    return [A, B];
  }
  /* 시각 s 까지 이음매에 닿은 에너지의 몫. 에너지는 세로 속도의 제곱을 시간으로 더한 것에 비례한다 */
  function passed(s, a, b) {
    const f = (x, w) => (x / 2 - w / (4 * PI) * sin(2 * PI * x / w)) / (w * w), all = 1 / (2 * a) + 1 / (2 * b), x = Math.max(0, Math.min(a + b, s));
    return (f(Math.min(x, a), a) + (x > a ? f(x - a, b) : 0)) / all;
  }
  /* 천장에 매달린 밧줄: 아래 끝에서 y 만큼 위의 속력, 거기까지 걸린 시간, s 초 뒤의 높이 */
  const hang = {v: y => sqrt(G * y), time: y => 2 * sqrt(y / G), at: s => G * s * s / 4};
  const api = {G, v, acc, need, bump, rate, go, r, t, R, T, joint, energy, passed, hang};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X41_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
