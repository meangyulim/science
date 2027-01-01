/* X23-01 나란한 전류 사이의 힘: ① 두 도선 ② 여러 도선의 계산 모형. 브라우저(window.X23_01)와 Node 테스트(tests/X23-01-model.test.cjs)에서 같이 쓴다.
   전류 A(위로 또는 화면 밖으로 흐르면 +), 거리 cm, 자기장 μT, 힘은 도선 1 m 마다 mN. 도선은 끝없이 길고 가늘다고 본다.
   μ₀/2π = 2 × 10⁻⁷ T·m/A → B(μT) = 20 I/d, F/L(mN/m) = 0.02 I₁I₂/d */
(function (root) {
  'use strict';
  const {PI, sqrt, hypot, log, abs, cos, sin, max, min, exp} = Math;
  const MU0 = 4e-7 * PI;
  const field = (I, d) => 20 * I / d;                               // 도선 하나가 d cm 떨어진 곳에 만드는 자기장(μT)
  const pull = (I1, I2, d) => 0.02 * I1 * I2 / d;                   // 1 m 마다 받는 힘(mN). + 는 당기고 − 는 민다
  /* (x, y) 에 놓인 도선 I 가 둘레의 도선들 W = [{I, x, y}] 에게서 받는 힘. 좌표 cm, 힘 mN/m */
  const from = (I, x, y, w) => { const a = w.x - x, b = w.y - y, q = a * a + b * b || 1e-9, k = 0.02 * I * w.I / q; return [k * a, k * b]; };
  const net = (I, x, y, W) => W.reduce((s, w) => { const f = from(I, x, y, w); return [s[0] + f[0], s[1] + f[1]]; }, [0, 0]);
  /* 도선들이 만드는 자기장(μT). 전류가 화면 밖으로 나오면 시계 반대 방향으로 돈다 */
  const B = (W, x, y) => W.reduce((s, w) => { const a = x - w.x, b = y - w.y, q = a * a + b * b || 1e-9, k = 20 * w.I / q; return [s[0] - k * b, s[1] + k * a]; }, [0, 0]);
  /* 자기력선은 이 값이 같은 곳을 이은 선이다(벡터 퍼텐셜). 단위 A */
  const psi = (W, x, y) => W.reduce((s, w) => s - w.I * log(max(hypot(x - w.x, y - w.y), .02)), 0);
  /* 같은 값을 잇는 짧은 선분들. 가로 세로 [−X, X] × [−Y, Y] 를 h 간격으로 */
  function contours(W, X, Y, h, step) {
    const nx = Math.round(2 * X / h), ny = Math.round(2 * Y / h), hx = 2 * X / nx, hy = 2 * Y / ny, v = [], out = [];
    for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) v.push(psi(W, -X + i * hx, -Y + j * hy));
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const a = v[j * (nx + 1) + i], b = v[j * (nx + 1) + i + 1], c = v[(j + 1) * (nx + 1) + i + 1], d = v[(j + 1) * (nx + 1) + i], lo = min(a, b, c, d), hi = max(a, b, c, d), x = -X + i * hx, y = -Y + j * hy;
      for (let n = Math.ceil(lo / step); n * step <= hi; n++) {
        const L = n * step, p = [], e = (u, w, x1, y1, x2, y2) => { if ((u < L) !== (w < L)) { const k = (L - u) / (w - u); p.push(x1 + (x2 - x1) * k, y1 + (y2 - y1) * k); } };
        e(a, b, x, y, x + hx, y); e(b, c, x + hx, y, x + hx, y + hy); e(c, d, x + hx, y + hy, x, y + hy); e(d, a, x, y + hy, x, y);
        if (p.length === 4) out.push(p); else if (p.length === 8) out.push(p.slice(0, 4), p.slice(4));
      }
    }
    return out;
  }
  /* 네모꼴: 한 변 d, 나(오른쪽 위)는 10 A. 이웃 둘 In, 맞은편 Io. 가운데로 향하면 + */
  const ME = 10;
  const near1 = (In, d) => pull(ME, In, d), nearSum = (In, d) => sqrt(2) * near1(In, d), far = (Io, d) => pull(ME, Io, sqrt(2) * d), corner = (In, Io, d) => nearSum(In, d) + far(Io, d);
  /* 한 줄: 왼쪽 도선 I1 은 x = 0, 오른쪽 I2 는 x = D. 그 줄 위 x 에 있는 10 A 도선이 받는 힘(오른쪽이 +) */
  const line = (I1, I2, D, x) => net(ME, x, 0, [{I: I1, x: 0, y: 0}, {I: I2, x: D, y: 0}])[0];
  const rest = (I1, I2, D) => I1 * D / (I1 + I2);
  /* 가운데 도선을 x0 에서 가만히 놓으면. 1 m 의 질량 lam(g), 시간 초. 도선에 닿으면(0.7 cm) 멈춘다 */
  function slide(I1, I2, D, x0, lam = 20, dt = .002, T = 6) {
    const P = [x0]; let x = x0, v = 0;
    const a = q => line(I1, I2, D, q) / lam * 100;                 // mN/m ÷ g/m = m/s² → cm/s²
    for (let t = 0; t < T; t += dt) {
      const k1 = a(x), k2 = a(x + v * dt / 2), x2 = x + v * dt + k1 * dt * dt / 2, k3 = a(x2);
      v += (k1 + 4 * k2 + k3) * dt / 6; x = x2;
      if (x < .7 || x > D - .7) { x = x < .7 ? .7 : D - .7; P.push(x); break; }
      P.push(x);
    }
    return {P, dt, T: (P.length - 1) * dt};
  }
  /* 바닥 도선 I1 위에 거꾸로 흐르는 I2 도선(1 m 에 lam g)이 떠 있는 높이(cm) */
  const G = 10, hover = (I1, I2, lam) => 0.02 * I1 * I2 / (lam * G);  // g/m × m/s² = mN/m
  /* 높이 y0 에서 놓은 뒤의 움직임. 공기 저항 c(1/s) 조금. y cm */
  function bob(I1, I2, lam, y0, c = 2.2, dt = .0005, T = 2) {
    const P = [y0]; let y = y0, v = 0;
    const a = (q, u) => (0.02 * I1 * I2 / q / lam - G) * 100 - c * u;
    for (let i = 0; i < T / dt; i++) {
      const k1 = v, l1 = a(y, v), k2 = v + l1 * dt / 2, l2 = a(y + k1 * dt / 2, k2), k3 = v + l2 * dt / 2, l3 = a(y + k2 * dt / 2, k3), k4 = v + l3 * dt, l4 = a(y + k3 * dt, k4);
      y += (k1 + 2 * k2 + 2 * k3 + k4) * dt / 6; v += (l1 + 2 * l2 + 2 * l3 + l4) * dt / 6; P.push(y);
    }
    return {P, dt, T};
  }
  /* 나란히 나는 두 전자 줄기: 자기력이 전기력의 몇 배인가 */
  const beam = v => v * v;                                          // v 는 빛의 속력의 몇 배
  /* 속이 빈 관에 전류 I(A) 가 흐를 때 반지름 a(m) 인 벽을 안으로 조이는 압력(Pa) */
  const squeeze = (I, a) => (MU0 * I / (2 * PI * a)) ** 2 / (2 * MU0);
  /* 같은 쪽 전류 여러 가닥이 모이는 모습: 서로 1/r 로 당기고 닿으면 밀린다. 길이는 가닥의 지름, 시간은 만든 단위 */
  function bundle(P0, frames = 90, per = 12) {
    const P = P0.map(p => [...p]), V = P.map(() => [0, 0]), out = [P.map(p => [...p])], dt = .02;
    for (let f = 0; f < frames; f++) {
      for (let s = 0; s < per; s++) {
        const A = P.map(() => [0, 0]);
        for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
          const a = P[j][0] - P[i][0], b = P[j][1] - P[i][1], r = max(.2, hypot(a, b)), k = (.16 / r - (r < 1 ? 60 * (1 - r) : 0)) / r;
          A[i][0] += k * a; A[i][1] += k * b; A[j][0] -= k * a; A[j][1] -= k * b;
        }
        for (let i = 0; i < P.length; i++) for (const c of [0, 1]) { V[i][c] = (V[i][c] + A[i][c] * dt) * exp(-1.1 * dt); P[i][c] += V[i][c] * dt; }
      }
      out.push(P.map(p => [...p]));
    }
    return out;
  }
  const api = {MU0, ME, G, field, pull, from, net, B, psi, contours, near1, nearSum, far, corner, line, rest, slide, hover, bob, beam, squeeze, bundle};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X23_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
