/* M15-02 우주선의 발사: 운동량 보존과 단 분리의 계산 모형. 브라우저(window.M15_02)와 Node 테스트(tests/M15-02-model.test.cjs)에서 같이 쓴다.
   고시에서 정량 계산은 다루지 않으므로 화면에는 「몇 배」와 「궤도에 필요한 속력의 몇 %」만 보여 준다 */
(function (root) {
  'use strict';
  /* ① 내뿜기. q 1초에 내뿜는 가스, u 가스의 빠르기 (처음을 1 로) */
  const push = (q, u) => q * u;                                               // 1초에 뒤로 나가는 운동량 = 미는 힘
  /* 처음 질량 1 가운데 t초 동안 q·t·W 만큼 내뿜는다 */
  const W = .03;
  const mass = (q, t) => Math.max(.2, 1 - W * q * t);
  const speed = (q, u, t) => u * Math.log(1 / mass(q, t));                     // 조금씩 내뿜은 것을 모두 더한 값
  /* 얼음판 위의 수레: 전체 M, 공 하나 m 을 (수레에 대해) u 로 n 번 던진 뒤의 속도. 매번 운동량 보존 */
  function throws(M, m, u, n) { let v = 0, left = M; const list = [0]; for (let i = 0; i < n; i++) { left -= m; v += m * u / (left + m); list.push(v); } return list; }

  /* ② 단 분리. 전체 200, 위성 2, 빈 통은 추진제의 8%, 분출 속력 3 km/s, 중력과 공기 때문에 잃는 속력 1.7 km/s. 궤도에 필요한 속력 7.5 km/s.
     모든 단의 (남은 무게 비율)이 같게 나눈다 */
  const ALL = 200, LOAD = 2, SHELL = .08, U = 3, LOSS = 1.7, NEED = 7.5;
  function rocket(n) {
    const p = Math.pow(LOAD / ALL, 1 / n), stages = []; let m = ALL, v = 0;
    for (let i = 0; i < n; i++) {
      const up = m * p, own = m - up, shell = own * SHELL, fuel = own - shell, end = m - fuel, dv = U * Math.log(m / end);
      stages.push({m, up, shell, fuel, end, dv, v0: v, v1: v + dv}); v += dv; m = up;
    }
    return {stages, v: v - LOSS, shell: stages[n - 1].shell, k: (v - LOSS) / NEED, ok: v - LOSS >= NEED};
  }
  const reach = (n, side) => (side && rocket(n).ok ? 1 : 0);
  const api = {W, push, mass, speed, throws, ALL, LOAD, SHELL, U, LOSS, NEED, rocket, reach};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.M15_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
