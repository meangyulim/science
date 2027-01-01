/* X21-02 영상 전하: 접지한 넓은 금속판 · 직각으로 만난 두 판 · 접지한 금속 공 앞의 점전하. 브라우저(window.X21_02)와 Node 테스트(tests/X21-02-model.test.cjs)에서 같이 쓴다.
   단위: 전하 nC, 길이 cm, 힘 mN, 전위 kV, 일 μJ. k = 9 × 10⁹ N·m²/C²
   힘(mN) = 0.09 q₁q₂/r², 전위(kV) = 0.9 q/r, 일(μJ) = 0.9 q₁q₂/r */
(function (root) {
  'use strict';
  const {sqrt, hypot, PI, cos, sin, abs, max, min} = Math;
  const KF = .09, KV = .9;
  const force = (q1, q2, r) => KF * q1 * q2 / r ** 2;                     // + 면 밀고 − 면 당긴다
  const volt = (cs, x, y) => cs.reduce((s, c) => s + KV * c.q / max(1e-6, hypot(x - c.x, y - c.y)), 0);
  /* 전기장의 방향과 크기(상수는 빼고 q/r²) */
  const field = (cs, x, y) => { let a = 0, b = 0; for (const c of cs) { const dx = x - c.x, dy = y - c.y, r = max(1e-6, hypot(dx, dy)), e = c.q / r ** 3; a += e * dx; b += e * dy; } return [a, b]; };

  /* ── 판 ── 판은 x = 0, 전하는 (d, 0). 영상은 (−d, 0) 에 −q */
  const plane = (q, d) => [{q, x: d, y: 0}, {q: -q, x: -d, y: 0}];
  const pull = (q, d) => KF * q * q / (2 * d) ** 2;
  const sigma = (q, d, r) => -q * d / (2 * PI * (r * r + d * d) ** 1.5);   // 판에 모인 전하의 밀도 nC/cm²
  const within = (q, d, r) => -q * (1 - d / sqrt(r * r + d * d));          // 반지름 r 안에 모인 전하
  const rings = (q, d, R, n) => { let s = 0; for (let i = 0; i < n; i++) { const r = R * (i + .5) / n; s += sigma(q, d, r) * 2 * PI * r * R / n; } return s; };
  const part = d => sqrt(3) * d;                                            // 절반이 들어 있는 반지름
  const peel = (q, d) => KV * q * q / (4 * d);                              // 판에서 아주 멀리 떼어 내는 일
  const split = (q, r) => KV * q * q / r;                                   // 거리 r 인 두 전하 ±q 를 떼어 내는 일
  /* ── 직각으로 만난 두 판 ── 전하는 (a, a) */
  const corner = (q, a) => [{q, x: a, y: a}, {q: -q, x: -a, y: a}, {q: -q, x: a, y: -a}, {q, x: -a, y: -a}];
  const net = (cs, i = 0) => { const c = cs[i], f = cs.filter((_, j) => j !== i).map(o => { const dx = c.x - o.x, dy = c.y - o.y, r = hypot(dx, dy), F = force(c.q, o.q, r); return [F * dx / r, F * dy / r]; }); return {each: f, x: f.reduce((s, v) => s + v[0], 0), y: f.reduce((s, v) => s + v[1], 0)}; };
  /* ── 접지한 공 ── 가운데가 원점, 전하는 (a, 0) */
  const spot = (a, R) => R * R / a, image = (q, a, R) => -q * R / a;
  const ball = (q, a, R, free) => [{q, x: a, y: 0}, {q: image(q, a, R), x: spot(a, R), y: 0}, ...(free ? [{q: -image(q, a, R), x: 0, y: 0}] : [])];
  const grip = (q, a, R, free) => KF * q * abs(image(q, a, R)) * (1 / (a - spot(a, R)) ** 2 - (free ? 1 / a ** 2 : 0));
  const skin = (q, a, R, th) => -q * (a * a - R * R) / (4 * PI * R * (a * a + R * R - 2 * a * R * cos(th)) ** 1.5);      // 공 겉면의 밀도. th 는 전하 쪽에서 잰 각

  /* ── 전기력선 ── (x, y) 에서 s 쪽(+1 전기장 쪽)으로. end(x, y) 가 참이면 멈춘다 */
  const trace = (cs, x, y, s, end, big = 40, n = 700) => {
    const P = [[x, y]], dir = (x, y) => { const [a, b] = field(cs, x, y), e = hypot(a, b) || 1; return [s * a / e, s * b / e]; };
    for (let i = 0; i < n; i++) {
      let near = 99; for (const c of cs) near = min(near, hypot(x - c.x, y - c.y)); const h = min(.55, max(.06, near * .13)), [a, b] = dir(x, y), [c, d] = dir(x + a * h / 2, y + b * h / 2), X = x + c * h, Y = y + d * h;
      if (end && end(X, Y)) { let u = 0, v = 1; for (let k = 0; k < 14; k++) { const m = (u + v) / 2; if (end(x + c * h * m, y + d * h * m)) v = m; else u = m; } P.push([x + c * h * v, y + d * h * v]); P.hit = 1; return P; }
      x = X; y = Y; P.push([x, y]); if (abs(x) > big || abs(y) > big) return P; if (i > 4 && cs.some(c => c.q * s < 0 && hypot(x - c.x, y - c.y) < .12)) { P.hit = 1; return P; }
    }
    return P;
  };
  /* 전하에서 고르게(같은 입체각마다 하나) 나오는 선 2N 개의 처음 방향. 축은 −x 쪽 */
  const fan = N => { const L = []; for (const u of [1, -1]) for (let k = 0; k < N; k++) { const c = 1 - (2 * k + 1) / N; L.push([-c, u * sqrt(1 - c * c)]); } return L; };
  /* ── 놓은 전하 ── x″ = −c/x² (c 는 힘 ÷ 질량을 화면에 맞춘 값). 1초에 60번, 판에 닿으면 멈춘다 */
  const fall = (f, x0, stop, T = 6) => { const P = [x0], h = 1 / 960; let x = x0, v = 0; for (let i = 1; i <= T * 960; i++) { if (x > stop) { v -= f(x) * h; x = max(stop, x + v * h); } if (i % 16 === 0) P.push(x); } return P; };
  const api = {KF, KV, force, volt, field, plane, pull, sigma, within, rings, part, peel, split, corner, net, spot, image, ball, grip, skin, trace, fan, fall};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X21_02 = api;
})(typeof window !== 'undefined' ? window : globalThis);
