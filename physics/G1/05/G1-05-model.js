/* G1-05 평면에서 일어나는 충돌: 빗맞은 두 공(탄성 충돌)과 직각으로 달려와 붙는 두 자동차. 브라우저(window.G1_05)와 Node 테스트(tests/G1-05-model.test.cjs)에서 같이 쓴다.
   달려온 쪽은 +x 로 v, 맞는 쪽은 멈춰 있다. 회전과 마찰은 없다고 본다.
   k 는 빗맞은 정도: 두 중심이 옆으로 어긋난 거리 ÷ 지름 = sin θ. 맞는 순간의 힘은 두 중심을 잇는 선(진행 방향과 θ) 위에만 있다. 맞은 쪽은 +y 로 비껴 나간다 */
(function (root) {
  'use strict';
  const {sin, cos, sqrt, atan2, hypot, PI} = Math;
  const TARGET = 2, V0 = 6;                       // 둘째 내용: 멈춰 있는 퍽 2 kg, 달려오는 속력 6 m/s
  const theta = k => Math.asin(Math.max(0, Math.min(1, k)));
  /* 질량이 같을 때: 선 방향 몫(v cos θ)은 모두 넘겨주고, 수직인 몫(v sin θ)은 그대로 가진다 */
  const hit = (v, k) => { const t = theta(k), a = v * cos(t), b = v * sin(t); return {t, given: a, kept: b, p2: [a * cos(t), a * sin(t)], p1: [b * sin(t), -b * cos(t)]}; };
  /* 질량이 다를 때. V 질량중심의 속도, u 질량중심에서 본 달려온 쪽의 빠르기, chi 질량중심에서 본 방향이 돌아간 각 */
  function gen(m1, k, v = V0, m2 = TARGET) {
    const t = theta(k), V = m1 * v / (m1 + m2), u = v - V, chi = PI - 2 * t;
    const p1 = [V + u * cos(chi), -u * sin(chi)], p2 = [V - V * cos(chi), V * sin(chi)];
    const a1 = -atan2(p1[1], p1[0]), a2 = t;
    return {t, V, u, chi, p1, p2, v1: hypot(...p1), v2: hypot(...p2), a1, a2, ang: a1 + a2};
  }
  /* 직각으로 달려와 붙는 충돌: 앞의 것은 +x, 뒤의 것은 +y */
  function stick(m1, v1, m2, v2) {
    const px = m1 * v1, py = m2 * v2, p = hypot(px, py), v = p / (m1 + m2), before = (m1 * v1 * v1 + m2 * v2 * v2) / 2;
    return {px, py, p, v, a: atan2(py, px), before, after: (m1 + m2) * v * v / 2};
  }
  const api = {TARGET, V0, theta, hit, gen, stick};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G1_05 = api;
})(typeof window !== 'undefined' ? window : globalThis);
