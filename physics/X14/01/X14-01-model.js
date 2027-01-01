/* X14-01 평형점 근처의 진동: 모양이 다른 골짜기 속의 흔들림(룽게-쿠타)과 정확한 주기, 처음 조건으로 정한 진폭과 위상 */
(root => {
  'use strict';
  const {PI, sin, cos, exp, sqrt, hypot, atan2, abs, min, max, floor, round} = Math;
  /* ── ① 골짜기: x (m), U (J). K 는 바닥의 굽은 정도 U″ (N/m) ── */
  const morse = (D, a) => ({U: x => D * (1 - exp(-a * x)) ** 2, F: x => -2 * D * a * (1 - exp(-a * x)) * exp(-a * x), K: 2 * D * a * a, D, a});
  const VALLEY = [
    morse(2, 1),                                                                     // 0 분자 꼴: 깊이 2 J
    {U: x => 1 - cos(x), F: x => -sin(x), K: 1},                                     // 1 물결 꼴
    {U: x => 4.5 * x * x + 1.5 * x ** 4, F: x => -9 * x - 6 * x ** 3, K: 9},         // 2 좁은 골: 벽이 점점 가팔라진다
    morse(4, sqrt(.5)),                                                              // 3 0번보다 2배 깊지만 바닥의 굽은 정도는 같다
    {U: x => x ** 4, F: x => -4 * x ** 3, K: 0},                                     // 4 바닥이 평평한 골짜기
    {U: x => (2 * x + x * x) ** 2, F: x => -4 * (2 * x + x * x) * (1 + x), K: 8},    // 5 U = x⁴ − 2x² 의 오른쪽 골짜기(바닥 x = 1 에서 잰 자리)
  ];
  const U = (q, x) => VALLEY[q].U(x), F = (q, x) => VALLEY[q].F(x), curv = q => VALLEY[q].K;
  const small = (q, m) => 2 * PI * sqrt(m / curv(q));
  /* 오른쪽으로 A 만큼 끌었다가 가만히 놓은 흔들림. 질량 1 kg 으로 반 바퀴를 풀어 두고 되짚는다. 질량 m 이면 시간이 √m 배 */
  let kept = {}, count = 0;
  function swing(q, A) {
    A = max(.005, round(A * 200) / 200); const id = q + '|' + A; if (kept[id]) return kept[id]; if (++count > 500) { kept = {}; count = 1; }
    const f = VALLEY[q].F, h = (curv(q) ? 1 / sqrt(curv(q)) : 1 / A) / 60, X = [A], V = [0]; let x = A, v = 0, t = 0;
    for (let i = 0; i < 4000; i++) {
      const k1 = f(x), v2 = v + k1 * h / 2, k2 = f(x + v * h / 2), v3 = v + k2 * h / 2, k3 = f(x + v2 * h / 2), v4 = v + k3 * h, k4 = f(x + v3 * h), w = v;
      x += h * (v + 2 * v2 + 2 * v3 + v4) / 6; v += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; t += h; X.push(x); V.push(v); if (w < 0 && v >= 0) { t -= h * v / (v - w); break; }
    }
    const T = 2 * t, at = s => { s = ((s % T) + T) % T; if (s > t) s = T - s; const i = min(X.length - 2, floor(s / h)), k = s / h - i; return X[i] + (X[i + 1] - X[i]) * k; };
    return (kept[id] = {T, at, left: X[X.length - 1], X, V});
  }
  const where = (q, m, A, t) => swing(q, A).at(t / sqrt(m));
  /* 풀이로 구한 정확한 주기: 분자 꼴은 T₀/√(1−E/D), 물결 꼴은 산술기하평균, 4차항이 있는 골은 적분 */
  const agm = (a, b) => { for (let i = 0; i < 40; i++) [a, b] = [(a + b) / 2, sqrt(a * b)]; return a; };
  const quart = (K, c, m, A, n = 400) => { let s = 0; for (let i = 0; i < n; i++) { const a = PI / 2 * (i + .5) / n; s += 1 / sqrt(K / 2 + c * A * A * (1 + sin(a) ** 2)); } return 4 * sqrt(m / 2) * s * PI / 2 / n; };
  const period = (q, m, A) => {
    const v = VALLEY[q]; if (v.D) return small(q, m) / sqrt(1 - U(q, A) / v.D); if (q === 1) return small(1, m) / agm(1, cos(A / 2));
    return q === 2 ? quart(9, 1.5, m, A) : q === 4 ? quart(0, 1, m, A) : swing(q, A).T * sqrt(m);
  };
  const ratio = (q, A) => (A < .002 ? 1 : period(q, 1, A) / small(q, 1));
  /* 돋보기 네모의 끝(±a)에서 포물선과 벌어진 정도 */
  const bend = (q, a) => max(...[a, -a].map(x => abs(U(q, x) / (curv(q) * x * x / 2) - 1)));

  /* ── ② 처음 조건: x₀ (cm), v₀ (cm/s), ω (rad/s). x = A cos(ωt + φ) ── */
  const amp = (x, v, w) => hypot(x, v / w), phase = (x, v, w) => atan2(-v / w, x), pos = (x, v, w, t) => amp(x, v, w) * cos(w * t + phase(x, v, w)), vel = (x, v, w, t) => -w * amp(x, v, w) * sin(w * t + phase(x, v, w));

  const api = {U, F, curv, small, swing, where, period, ratio, bend, amp, phase, pos, vel, VALLEY};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X14_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
