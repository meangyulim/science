/* X15-02 라그랑주 방정식: 미끄러지는 쐐기와 도는 고리의 계산 모형. 브라우저(window.X15_02)와 Node 테스트(tests/X15-02-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s·N·J, g = 10 m/s². 마찰은 없다고 본다(고리의 구슬만 자리를 잡도록 아주 작은 저항 c 를 넣을 수 있다)
   ① L = ½(M + m)Ẋ² + ½mq̇² + mẊq̇cosθ + mgq sinθ. X 는 쐐기의 자리(오른쪽이 +), q 는 빗면을 따라 오른쪽 아래로 내려온 거리
   ② L = ½mR²θ̇² + ½m(ωR sinθ)² + mgR cosθ. θ 는 맨 아래에서 잰 각 */
(function (root) {
  'use strict';
  const G = 10, {sin, cos, sqrt, PI, acos, abs} = Math, RAD = PI / 180;

  /* ── ① 쐐기 ── */
  const MB = 1, WAY = 1.2 / cos(30 * RAD);                         // 토막 1 kg, 빗면을 따라 내려오는 거리(30° 에서 가로 1.2 m)
  const pull = th => G * sin(th);                                   // 고정한 빗면에서의 가속도
  const back = (th, M, m = MB) => m * G * sin(th) * cos(th) / (M + m * sin(th) ** 2);   // 쐐기가 물러나는 가속도(크기)
  const down = (th, M, m = MB) => G * sin(th) * (M + m) / (M + m * sin(th) ** 2);       // 빗면을 따라 내려오는 가속도
  const press = (th, M, m = MB) => m * G * cos(th) * M / (M + m * sin(th) ** 2);        // 나중에 구하는 수직항력
  /* q 만큼 내려왔을 때의 속도와 에너지. mix 는 두 좌표가 섞인 항 */
  function slide(th, M, q, m = MB) {
    const t = sqrt(2 * q / down(th, M, m)), qd = down(th, M, m) * t, Xd = -back(th, M, m) * t, vx = Xd + qd * cos(th), vy = -qd * sin(th);
    return {t, qd, Xd, vx, vy, v: sqrt(vx * vx + vy * vy), X: -back(th, M, m) * t * t / 2, own: m * qd * qd / 2, ride: m * Xd * Xd / 2, mix: m * qd * Xd * cos(th), block: m * (vx * vx + vy * vy) / 2, wedge: M * Xd * Xd / 2, lost: m * G * q * sin(th)};
  }
  const shift = (th, M, q, m = MB) => m * q * cos(th) / (M + m);      // 쐐기가 물러난 거리(질량중심이 가로로 움직이지 않는다)

  /* ── ② 고리 ── */
  const edge = R => sqrt(G / R);                                     // 맨 아래가 봉우리로 바뀌는 각속도
  const seat = (w, R) => { const c = G / (w * w * R); return c < 1 ? acos(c) : 0; };
  const depth = (w, R) => Math.min(R, G / (w * w));                   // 고리의 중심에서 구슬까지의 깊이
  const rate = (w, R) => { const a = seat(w, R); return a > 0 ? w * sin(a) : sqrt(Math.max(0, G / R - w * w)); };   // 작은 떨림의 각진동수
  const lift = (a, R, m = .1) => m * G * R * (1 - cos(a));            // 높이의 몫
  const spin = (a, w, R, m = .1) => m * (w * R * sin(a)) ** 2 / 2;    // 도는 몫
  const veff = (a, w, R, m = .1) => lift(a, R, m) - spin(a, w, R, m);
  const acc = (a, v, w, R, c = 0) => sin(a) * (w * w * cos(a) - G / R) - c * v;
  function step(a, v, w, R, c, h) {
    const k1 = [v, acc(a, v, w, R, c)], k2 = [v + h / 2 * k1[1], acc(a + h / 2 * k1[0], v + h / 2 * k1[1], w, R, c)], k3 = [v + h / 2 * k2[1], acc(a + h / 2 * k2[0], v + h / 2 * k2[1], w, R, c)], k4 = [v + h * k3[1], acc(a + h * k3[0], v + h * k3[1], w, R, c)];
    return [a + h / 6 * (k1[0] + 2 * k2[0] + 2 * k3[0] + k4[0]), v + h / 6 * (k1[1] + 2 * k2[1] + 2 * k3[1] + k4[1])];
  }
  /* a0 에서 놓은 구슬의 기록. at(t) 로 그때의 각과 각속도 */
  function run(a0, w, R, T, c = 0, v0 = 0, h = .002) {
    const n = Math.ceil(T / h), A = new Float64Array(n + 1), V = new Float64Array(n + 1); let a = a0, v = v0; A[0] = a; V[0] = v;
    for (let i = 1; i <= n; i++) { [a, v] = step(a, v, w, R, c, h); A[i] = a; V[i] = v; }
    return {A, V, h, at(t) { const u = Math.max(0, Math.min(n, t / h)), i = Math.min(n - 1, Math.floor(u)), k = u - i; return {a: A[i] + (A[i + 1] - A[i]) * k, v: V[i] + (V[i + 1] - V[i]) * k}; }};
  }
  /* 도는 고리에서 그대로인 양: ½mR²θ̇² + 유효 퍼텐셜 */
  const kept = (a, v, w, R, m = .1) => m * R * R * v * v / 2 + veff(a, w, R, m);
  const api = {G, RAD, MB, WAY, pull, back, down, press, slide, shift, edge, seat, depth, rate, lift, spin, veff, acc, step, run, kept};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X15_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
