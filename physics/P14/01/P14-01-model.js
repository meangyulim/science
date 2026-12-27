/* P14-01 역학적 에너지 보존: 마찰 없는 롤러코스터의 계산 모형. 브라우저(window.P14_01)와 Node 테스트(tests/P14-01-model.test.cjs)에서 같이 쓴다.
   단위 m·kg·s·J, g = 10 m/s². 높이 y 는 땅이 0.
   어느 자리에서나 운동 에너지 + 위치 에너지가 같다: ½mv² + mgy = mgH + ½mv₀² */
(function (root) {
  'use strict';
  const G = 10, X0 = 5, XA = 35, XB = 65, XC = 92, XE = 104;   // 승강장 끝, 첫 골짜기, 둘째 언덕 꼭대기, 둘째 골짜기, 끝 (m)

  const drop = (H, h) => Math.max(0, H - h);                    // 출발한 높이에서 내려온 높이
  const potential = (m, y) => m * G * y;
  const kinetic = (m, v) => m * v * v / 2;
  const speed = (H, y, v0 = 0) => Math.sqrt(Math.max(0, v0 * v0 + 2 * G * (H - y)));   // 질량이 지워진다
  const reach = (H, v0 = 0) => H + v0 * v0 / (2 * G);           // 멈추지 않고 닿을 수 있는 가장 높은 곳

  /* 레일의 높이: 꼭대기와 골짜기 사이를 코사인으로 잇는다. a 는 첫 골짜기의 높이 */
  const wave = (a, b, u) => a + (b - a) * (1 - Math.cos(Math.PI * u)) / 2;
  function yAt(x, H, h, a = 0) {
    if (x <= X0) return H;
    if (x < XA) return wave(H, a, (x - X0) / (XA - X0));
    if (x < XB) return wave(a, h, (x - XA) / (XB - XA));
    if (x < XC) return wave(h, 0, (x - XB) / (XC - XB));
    return 0;
  }
  /* 첫 비탈에서 높이가 y 인 자리 */
  const xDown = (H, y, a = 0) => X0 + (XA - X0) * Math.acos(Math.max(-1, Math.min(1, 1 - 2 * (y - H) / (a - H)))) / Math.PI;

  /* 시간표: 살짝 밀어 출발한 열차가 레일의 어디에 있는지. 언덕을 못 넘으면 되돌아온다(back = 1) */
  function ride(H, h, v0 = 0, a = 0) {
    const t = [0], x = [0], top = reach(H, v0), dx = .1;
    let T = 0, back = 0;
    for (let i = 1; i * dx <= XE + 1e-9; i++) {
      const p = i * dx, y = yAt(p, H, h, a), q = yAt(p - dx, H, h, a);
      if (p > XA && y >= top - 1e-6) { back = 1; break; }
      const v = Math.max(2.6, (speed(H, y, v0) + speed(H, q, v0)) / 2);   // 맨 위에서는 살짝 민 빠르기
      T += Math.hypot(dx, y - q) / v;
      t.push(T);
      x.push(p);
    }
    return {t, x, T, back, H, h, v0, a};
  }
  /* 출발하고 u 초 뒤. dir 은 가는 쪽 */
  function posAt(R, u) {
    let dir = 1;
    if (R.back) { u %= 2 * R.T; if (u > R.T) { u = 2 * R.T - u; dir = -1; } }
    u = Math.max(0, Math.min(R.T, u));
    let i = 0, j = R.t.length - 1;
    while (j - i > 1) { const k = (i + j) >> 1; if (R.t[k] <= u) i = k; else j = k; }
    const f = R.t[j] > R.t[i] ? (u - R.t[i]) / (R.t[j] - R.t[i]) : 0, x = R.x[i] + (R.x[j] - R.x[i]) * f, y = yAt(x, R.H, R.h, R.a);
    return {x, y, v: speed(R.H, y, R.v0), dir};
  }
  const timeTo = (R, p) => { const i = R.x.findIndex(x => x >= p - 1e-9); return i < 0 ? R.T : R.t[i]; };

  const api = {G, X0, XA, XB, XC, XE, drop, potential, kinetic, speed, reach, yAt, xDown, ride, posAt, timeTo};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.P14_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
