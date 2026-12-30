/* G2-05 정전기 차폐: 도체 겉면에 쏠리는 전하를 구해서 도체 속의 전기장이 0 이 되는 것을 보인다.
   브라우저(window.G2_05)와 Node 테스트(tests/G2-05-model.test.cjs)에서 같이 쓴다.
   1부 화면은 종이에 수직으로 길게 뻗은 물체의 단면(2차원)이다. 겉면을 짧은 조각으로 나누고, 겉면의 전위가 모두 같고
   전체 전하가 0 이 되도록 조각마다의 전하를 연립방정식으로 푼다(경계 요소법). 바깥 전기장은 위쪽으로 1.
   전하 λ 인 선의 전기장을 λ/r 로 적으므로 겉면 바로 밖의 전기장은 2π × (길이당 전하)이다.
   2부는 속 빈 금속 공: 넣은 전하 q nC, 20 cm 떨어진 곳의 전기장 225 N/C × (바깥 벽의 전하) */
(function (root) {
  'use strict';
  const {PI, hypot, log, atan2, cos, sin, abs, sqrt, max, round} = Math;
  const EPS = 8.85e-12, K = 9e9;
  /* 꼭짓점을 둥글게 이어 같은 간격의 점 n 개로 */
  function round2(P, r, n) {
    const L = P.length, pts = [];
    for (let i = 0; i < L; i++) {
      const a = P[(i + L - 1) % L], b = P[i], c = P[(i + 1) % L], u = hypot(a[0] - b[0], a[1] - b[1]), v = hypot(c[0] - b[0], c[1] - b[1]), k = Math.min(b[2] ?? r, u * .48, v * .48);
      const p = [b[0] + (a[0] - b[0]) * k / u, b[1] + (a[1] - b[1]) * k / u], q = [b[0] + (c[0] - b[0]) * k / v, b[1] + (c[1] - b[1]) * k / v];
      for (let j = 0; j <= 12; j++) { const t = j / 12, w = 1 - t; pts.push([w * w * p[0] + 2 * w * t * b[0] + t * t * q[0], w * w * p[1] + 2 * w * t * b[1] + t * t * q[1]]); }
    }
    const S = [0]; for (let i = 1; i <= pts.length; i++) { const a = pts[i - 1], b = pts[i % pts.length]; S.push(S[i - 1] + hypot(b[0] - a[0], b[1] - a[1])); }
    const T = S[S.length - 1]; let j = 0;
    return Array.from({length: n}, (_, i) => { const s = T * i / n; while (S[j + 1] < s) j++; const t = (s - S[j]) / (S[j + 1] - S[j] || 1), a = pts[j % pts.length], b = pts[(j + 1) % pts.length]; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; });
  }
  /* 연립방정식 */
  function gauss(A, b) {
    const n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i; for (let r = i + 1; r < n; r++) if (abs(A[r][i]) > abs(A[p][i])) p = r;
      [A[i], A[p]] = [A[p], A[i]]; [b[i], b[p]] = [b[p], b[i]];
      for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (!f) continue; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
    }
    for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * b[c]; b[i] = s / A[i][i]; }
    return b;
  }
  /* 고르게 대전된 선분(전하 1)이 만드는 전위와 전기장 */
  function seg(e, x, y) {
    const dx = x - e.x, dy = y - e.y, u = dx * e.tx + dy * e.ty, v = dx * e.nx + dy * e.ny, h = e.L / 2, a = u + h, b = u - h, r1 = a * a + v * v, r2 = b * b + v * v, th = atan2(a, v) - atan2(b, v);
    const Et = .5 * log(r1 / r2) / e.L, En = (abs(v) < 1e-12 ? 0 : (th > PI ? th - 2 * PI : th < -PI ? th + 2 * PI : th)) / e.L;
    return [Et * e.tx + En * e.nx, Et * e.ty + En * e.ny, -(.5 * (a * log(r1 || 1e-300) - b * log(r2 || 1e-300)) - e.L + v * (abs(v) < 1e-12 ? 0 : (th > PI ? th - 2 * PI : th < -PI ? th + 2 * PI : th))) / e.L];
  }
  const inPoly = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [p, q] = P[j]; if ((b > y) !== (q > y) && x < (p - a) * (y - b) / (q - b) + a) c = !c; } return c; };
  /* 떨어져 있는 도체 하나. ground 이면 y = 0 이 땅(반대 부호의 거울 전하) */
  function solid(P, ground) {
    const n = P.length, el = P.map((p, i) => { const q = P[(i + 1) % n], L = hypot(q[0] - p[0], q[1] - p[1]), tx = (q[0] - p[0]) / L, ty = (q[1] - p[1]) / L; return {x: (p[0] + q[0]) / 2, y: (p[1] + q[1]) / 2, L, tx, ty, nx: ty, ny: -tx}; });
    const im = el.map(e => ({...e, y: -e.y, ty: -e.ty, nx: -e.ty, ny: -e.tx})), A = [], b = [];
    for (let i = 0; i < n; i++) { A.push([...el.map((e, j) => seg(e, el[i].x, el[i].y)[2] - (ground ? seg(im[j], el[i].x, el[i].y)[2] : 0)), -1]); b.push(el[i].y); }
    A.push([...el.map(() => 1), 0]); b.push(0);
    const q = gauss(A, b).slice(0, n);
    const E = (x, y, f = 1) => { if (inPoly(P, x, y)) return [0, 1 - f]; let ex = 0, ey = 1; for (let i = 0; i < n; i++) { let v = seg(el[i], x, y); ex += f * q[i] * v[0]; ey += f * q[i] * v[1]; if (ground) { v = seg(im[i], x, y); ex -= f * q[i] * v[0]; ey -= f * q[i] * v[1]; } } return [ex, ey]; };
    return {P, el, q, sigma: q.map((v, i) => 2 * PI * v / el[i].L), E, inside: (x, y) => inPoly(P, x, y), raw: (x, y) => { let ex = 0, ey = 0; for (let i = 0; i < n; i++) { let v = seg(el[i], x, y); ex += q[i] * v[0]; ey += q[i] * v[1]; if (ground) { v = seg(im[i], x, y); ex -= q[i] * v[0]; ey -= q[i] * v[1]; } } return [ex, ey]; }};
  }
  /* 가는 쇠막대 여럿을 전선으로 이은 철망(단면은 점). a 막대의 반지름 */
  function mesh(P, a) {
    const n = P.length, A = P.map((p, i) => [...P.map((q, j) => (i === j ? -log(a) : -log(hypot(p[0] - q[0], p[1] - q[1])))), -1]), b = P.map(p => p[1]);
    A.push([...P.map(() => 1), 0]); b.push(0);
    const q = gauss(A, b).slice(0, n), E = (x, y, f = 1) => { let ex = 0, ey = 1; for (let i = 0; i < n; i++) { const dx = x - P[i][0], dy = y - P[i][1], r = max(a * a, dx * dx + dy * dy); ex += f * q[i] * dx / r; ey += f * q[i] * dy / r; } return [ex, ey]; };
    return {P, q, a, E, inside: () => false, hit: (x, y) => P.findIndex(p => hypot(x - p[0], y - p[1]) < a * 1.6)};
  }
  /* 전기력선: (x, y) 에서 dir 쪽으로 물체에 닿거나 상자를 벗어날 때까지 */
  function trace(E, x, y, dir, stop, pace = () => .06, max_ = 900) {
    const p = [[x, y]];
    for (let i = 0; i < max_; i++) {
      const step = pace(x, y), a = E(x, y), m = hypot(...a) || 1e-9, X = x + dir * step * .5 * a[0] / m, Y = y + dir * step * .5 * a[1] / m, b = E(X, Y), k = hypot(...b) || 1e-9, nx = x + dir * step * b[0] / k, ny = y + dir * step * b[1] / k, s = stop(nx, ny);
      x = nx; y = ny; p.push([x, y]); if (s) return {p, end: s};
    }
    return {p, end: 0};
  }
  /* 옆에서 본 승용차의 겉면 (m). 땅은 y = 0 */
  const CAR = round2([[-2.2, .32, .12], [2.12, .32, .12], [2.26, .5, .2], [2.16, .84, .16], [1.22, 1, .3], [.52, 1.46, .34], [-.86, 1.5, .4], [-1.6, 1.08, .3], [-2.2, 1.02, .16], [-2.28, .62, .3]], .2, 110);
  /* 지붕이 천인 차: 금속은 문짝 높이까지만 */
  const LOW = round2([[-2.2, .32, .12], [2.12, .32, .12], [2.26, .5, .2], [2.16, .84, .16], [1.22, 1, .2], [-1.5, 1.02, .2], [-2.2, 1.02, .16], [-2.28, .62, .3]], .2, 100);
  /* 한 변 2 인 상자, 가운데가 (0, 0) */
  const BOX = round2([[-1, -1], [1, -1], [1, 1], [-1, 1]], .16, 96);
  /* 상자 둘레에 쇠막대 n 개를 고르게 */
  const ROD = .035, rods = n => Array.from({length: n}, (_, i) => { const s = (i + .5) * 8 / n, k = Math.floor(s / 2), t = s % 2 - 1; return [[t, -1], [1, t], [-t, 1], [-1, -t]][k]; });
  /* 겉면을 따라가며 + 쪽(또는 − 쪽)의 전하를 같은 양씩 나눈 자리: 겉면의 번호(소수)로 돌려준다. at 이면 처음부터의 전하량 목록 */
  function split(o, sign, list) {
    const n = o.q.length, on = i => o.q[(i + n) % n] * sign > 0; let a = 0; while (on(a)) a++; while (!on(a)) a++;
    const out = []; let sum = 0, k = 0, i = a;
    for (; on(i) && k < list.length; i++) { const v = 2 * PI * abs(o.q[i % n]); while (k < list.length && list[k] <= sum + v) { out.push(i + (list[k] - sum) / v); k++; } sum += v; }
    return out;
  }
  const flux = o => 2 * PI * o.q.reduce((s, v) => s + max(0, v), 0);
  /* 겉면 번호 s 의 자리. d 만큼 바깥으로 */
  const spot = (o, s, d = 0) => { const n = o.P.length, k = ((s % n) + n) % n, i = Math.floor(k), f = k - i, e = o.el[i], a = o.P[i], b = o.P[(i + 1) % n]; return [a[0] + (b[0] - a[0]) * f + e.nx * d, a[1] + (b[1] - a[1]) * f + e.ny * d]; };
  let car, low, box, nets = {};
  const api = {
    EPS, K, CAR, LOW, BOX, ROD, solid, mesh, trace, inPoly, split, flux, spot, rods,
    car: () => car || (car = solid(CAR, true)), low: () => low || (low = solid(LOW, true)), box: () => box || (box = solid(BOX, false)), net: (n = 20) => nets[n] || (nets[n] = mesh(rods(n), ROD)),
    LEAK: .05,                                                                        // 살 20개인 철망의 가운데에 남는 몫. 성긴 철망(12개)은 .15
    left: (w, E) => E * (w === 0 ? 1 : w === 1 ? api.LEAK : 0),                       // 상자 속에 남은 전기장. w 0 종이, 1 철망, 2 금속
    sheet: E => EPS * E * 1e9,                                                        // 겉면 바로 밖의 전기장(V/m) → 1 m² 에 쏠린 전하(nC)
    inner: q => (q ? -q : 0), outer: (q, g, own = 0) => (g ? 0 : q + own), far: Q => K * Q * 1e-9 / .04,
    /* 반지름 1 인 원 속 d 만큼 치우친 전하에서 나온 선. w = ρe^{iφ} (치우치지 않았을 때의 자리)를 옮긴다 */
    bend: (d, r, f) => { const a = r * cos(f), b = r * sin(f), p = 1 + d * a, q = d * b, m = p * p + q * q; return [((a + d) * p + b * q) / m, (b * p - (a + d) * q) / m]; },
    wall: (d, f) => (1 - d * d) / (1 + d * d - 2 * d * cos(f)),                       // 안쪽 벽의 전하(고를 때 1)
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G2_05 = api;
})(typeof window !== 'undefined' ? window : globalThis);
