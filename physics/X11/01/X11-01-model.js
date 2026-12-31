/* X11-01 극좌표의 운동: 레이더 위를 곧게 지나가는 비행기와 도는 막대에 끼운 구슬의 계산 모형. 브라우저(window.X11_01)와 Node 테스트(tests/X11-01-model.test.cjs)에서 같이 쓴다.
   1부: 길이 km, 속력 m/s, 각 rad, 시간 s. 레이더는 원점, 비행기는 높이 d 를 속도 v 로 지난다. x 는 가장 가까운 자리를 지나온 거리(km, 지나기 전은 음수).
        θ 는 왼쪽 지평선에서 비행기 쪽으로 잰 각이라 비행기가 오른쪽으로 가면 커진다.
   2부: 길이 m, 막대는 일정한 각속도 w 로 돌고 마찰이 없다. r'' = r w², r(0) = r0, r'(0) = 0 */
(function (root) {
  'use strict';
  const {sqrt, cosh, sinh, acosh, atan2, PI} = Math;

  /* ── 1부 레이더 ── */
  /* 속도의 두 조각과 가속도의 네 항. 반환 m/s, rad/s, m/s² */
  function polar(v, d, x) {
    const r = sqrt(x * x + d * d), R = r * 1000, rd = v * x / r, vt = v * d / r, td = vt / R;
    const cf = R * td * td, co = 2 * rd * td;          // rθ'² 과 2r'θ'
    return {r, R, th: PI - atan2(d, x), rd, vt, td, cf, co, rdd: v * v * d * d / (r * r * R), rthdd: -2 * v * v * d * x / (r * r * R)};
  }
  const time = (v, x) => x * 1000 / v;                  // 가장 가까운 때부터 잰 시간
  const spin = (v, d) => v / (d * 1000);                // 가장 가까울 때 빔이 도는 빠르기(가장 빠르다)

  /* 1초에 lim rad 넘게 돌지 못하는 빔이 비행기를 따라가는 각. 시간 간격 h 마다 [x, 비행기 각, 빔 각] */
  function chase(v, d, lim, x0 = -5.5, x1 = 5.5, h = .05) {
    const out = [];
    let b = polar(v, d, x0).th, x = x0;
    for (; x <= x1 + 1e-9; x += v * h / 1000) {
      const th = polar(v, d, x).th;
      b += Math.max(-lim * h, Math.min(lim * h, th - b));
      out.push([x, th, b]);
    }
    return out;
  }

  /* ── 2부 도는 막대 ── */
  const LEN = 1, MASS = .1;                             // 막대 1 m, 구슬 100 g
  const rAt = (r0, a) => r0 * cosh(a);                  // 막대가 a rad 돌았을 때의 자리
  const vAt = (r0, w, a) => r0 * w * sinh(a);           // 그때 막대를 따라 가는 속력
  const angle = (r0, L = LEN) => acosh(L / r0);         // 끝에 닿을 때까지 도는 각
  const endTime = (r0, w, L = LEN) => angle(r0, L) / w;
  const endSpeed = (r0, w, L = LEN) => w * sqrt(L * L - r0 * r0);
  const push = (w, rd, m = MASS) => 2 * m * rd * w;     // 막대가 옆에서 미는 힘
  /* 끝을 떠나는 방향: 막대 방향에서 도는 쪽으로 잰 각 */
  const leave = (r0, w, L = LEN) => atan2(w * L, endSpeed(r0, w, L));
  /* 막대가 없을 때(곧게 갈 때) t 초 뒤의 자리: r 과, 놓은 방향에서 돈 각 */
  const free = (r0, w, t) => ({r: r0 * sqrt(1 + w * w * t * t), a: Math.atan(w * t)});

  const api = {polar, time, spin, chase, LEN, MASS, rAt, vAt, angle, endTime, endSpeed, push, leave, free};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X11_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
