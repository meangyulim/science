/* X11-02 로켓 방정식: 얼음판 썰매에서 짐을 뒤로 던지기와 여러 단 로켓의 계산 모형. 브라우저(window.X11_02)와 Node 테스트(tests/X11-02-model.test.cjs)에서 같이 쓴다.
   던지는 속력 u 는 언제나 「던진 뒤 썰매에서 본 속력」이다. 그래서 질량 m 인 썰매가 dm 을 던지면 속력이 u·dm/m 만큼 는다.
   1부: 처음 질량 100 kg, f 는 던지는 짐의 비율(0~1), n 은 나눠 던지는 횟수(Infinity 면 아주 잘게). 마찰 없음
   2부: 처음 질량 100 t, 내뿜는 속력은 모든 단이 3.5 km/s, 단마다 가벼워지는 비율이 같다. e 는 단의 무게 가운데 빈 통(엔진 포함)의 비율, p 는 실어 나를 짐의 비율 */
(function (root) {
  'use strict';
  const {log, sqrt, pow, acos, PI} = Math;
  const M0 = 100;

  /* ── 1부 ── */
  /* 마지막 속력 ÷ u. 잘게 나누면 ln(m0/m) */
  function gain(f, n) {
    if (!isFinite(n)) return -log(1 - f);
    let s = 0;
    for (let i = 0; i < n; i++) s += (f / n) / (1 - f * i / n);
    return s;
  }
  /* 한 번 던질 때마다: 던지기 전 질량, 던진 짐, 얻은 속력, 던진 뒤 속력, 땅에서 본 짐의 속도 */
  function throws(f, n, u) {
    const out = [], d = M0 * f / n;
    let m = M0, v = 0;
    for (let i = 0; i < n; i++) { const dv = u * d / m; v += dv; out.push({m, d, dv, v, load: v - u, after: m - d}); m -= d; }
    return out;
  }
  const speedAt = (m, u) => u * log(M0 / m);             // 잘게 뿜을 때 질량이 m 이 된 순간의 속력
  const thrust = (u, rate) => u * rate;

  /* ── 2부 ── */
  const U = 3.5, NEED = 9.4, LOSS = 1.6;                 // km/s: 내뿜는 속력, 궤도까지 필요한 양(어림값), 그 가운데 중력과 공기로 잃는 몫(어림값)
  /* r 단마다 남기는 비율, k 단마다 태우고 가벼워진 배수, v 마지막 속력, list 단마다 [처음, 다 태운 뒤, 통을 버린 뒤] 질량 */
  function rocket(n, e, p) {
    const r = pow(p, 1 / n), k = 1 / (r + e * (1 - r)), list = [];
    let m = M0, v = 0;
    for (let i = 0; i < n; i++) { const all = m * (1 - r), dv = U * log(k); v += dv; list.push({m0: m, m1: m / k, m2: m * r, fuel: all * (1 - e), tank: all * e, dv, v}); m *= r; }
    return {r, k, v, list, fuel: (1 - e) * M0 * (1 - p), tank: e * M0 * (1 - p)};
  }
  const limit = (e, p) => U * (1 - e) * log(1 / p);      // 단을 끝없이 늘릴 때

  /* 높이 200 km 에서 옆으로 v (km/s) 일 때의 길. 케플러 궤도: q 는 떠난 곳에서 땅에 닿는 곳까지의 각(rad), 떨어지지 않으면 null */
  const GM = 398600, RE = 6371, R0 = RE + 200;
  function orbit(v) {
    const h = R0 * v, l = h * h / GM, ec = l / R0 - 1;   // r = l/(1 + ec·cos θ), θ 는 떠난 곳에서 잰 각. ec < 0 이면 떠난 곳이 가장 먼 곳
    const fall = v > 0 && l / (1 - ec) < RE && ec < 0;
    return {l, ec, r: q => l / (1 + ec * Math.cos(q)), far: l / (1 - ec), down: fall ? acos(Math.max(-1, Math.min(1, (l / RE - 1) / ec))) : null, open: ec >= 1};
  }
  const circ = sqrt(GM / R0);

  const api = {M0, gain, throws, speedAt, thrust, U, NEED, LOSS, rocket, limit, orbit, circ, RE, R0, PI};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X11_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
