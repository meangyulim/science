/* X16-03 부력과 배의 안정: 뜨는 덩어리와 기우는 배의 계산 모형. 브라우저(window.X16_03)와 Node 테스트(tests/X16-03-model.test.cjs)에서 같이 쓴다.
   g = 10 m/s². 덩어리는 한 변 10 cm(1 L), 밀도는 g/cm³, 힘은 N.
   배는 앞에서 자른 네모(높이 4 m)이고 길이 10 m, 배와 짐이 600 kN 씩 모두 1200 kN 이라 잠긴 넓이가 늘 12 m² 이다. 갑판은 막혀 있어 물이 들지 않는다 */
(function (root) {
  'use strict';
  const {sin, cos, tan, sqrt, max, min, abs, PI} = Math;
  const G = 10, LIQ = [1, 1.2, 13.6, .8] /* 물, 소금물, 수은, 등유 */;
  /* ── 덩어리 ── */
  const frac = (D, L) => min(1, D / L);                             // 떠 있을 때(가라앉으면 1) 잠긴 비율
  const buoy = (D, L) => 10 * L * frac(D, L);                       // 부력(N)
  const rest = (D, L) => max(0, 10 * D - buoy(D, L));               // 담갔을 때의 무게(N)
  /* 물속에서 위아래로 움직이는 덩어리. d 는 아랫면의 깊이(cm), v 는 아래쪽이 + 인 속력(cm/s). 함께 움직이는 액체를 절반만큼 더해 준다 */
  const acc = (D, L, d, v) => { const q = min(1, max(0, d / 10)); return (1000 * (D - L * q)) / (D + .5 * L * q) - (q ? 3.2 + 1.4 * min(1, L / D * .2) : 0) * v; };
  const step = (st, D, L, dt, floor = 1e9) => { const n = max(1, Math.ceil(dt / .002)), e = dt / n; for (let i = 0; i < n; i++) { st.v += acc(D, L, st.d, st.v) * e; st.d += st.v * e; if (st.d > floor) { st.d = floor; st.v = 0; } } return st; };
  const memo = {};
  /* 깊이 d0 에서 놓은 뒤 T 초 동안의 깊이. 간격은 .01 초 */
  const bob = (D, L, d0, floor, T = 3) => { const k = 'b' + [D, L, d0, floor, T]; if (!memo[k]) { const st = {d: d0, v: 0}, A = [d0]; for (let i = 0; i < T * 100; i++) A.push(step(st, D, L, .01, floor).d); memo[k] = A; } return memo[k]; };
  const at = (A, t) => { const x = min(A.length - 1, max(0, t * 100)), i = min(A.length - 2, Math.floor(x)); return A[i] + (A[i + 1] - A[i]) * (x - i); };
  /* ── 배 ── 배에 붙은 좌표: 바닥의 가운데가 (0, 0), 위쪽이 y. 오른쪽으로 th 만큼 기울면 물 위에서 잰 높이는 −x sin + y cos */
  const HULL = 4, AREA = 12, W = 1200, KH = 1;
  const clip = (P, s, c, lv) => { const R = []; P.forEach((p, i) => { const q = P[(i + 1) % P.length], a = -p[0] * s + p[1] * c - lv, b = -q[0] * s + q[1] * c - lv; if (a <= 0) R.push(p); if (a < 0 !== b < 0 && a !== b) { const k = a / (a - b); R.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } }); return R; };
  const prop = P => { let A = 0, x = 0, y = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], c = p[0] * q[1] - q[0] * p[1]; A += c; x += (p[0] + q[0]) * c; y += (p[1] + q[1]) * c; }); return {A: abs(A / 2), x: A ? x / (3 * A) : 0, y: A ? y / (3 * A) : 0}; };
  const box = b => [[-b / 2, 0], [b / 2, 0], [b / 2, HULL], [-b / 2, HULL]];
  /* 잠긴 넓이가 12 m² 가 되는 물의 높이 lv 를 찾는다. poly 잠긴 모양, B 부력의 중심(배에 붙은 좌표) */
  const sub = (b, th) => {
    const s = sin(th), c = cos(th), P = box(b), hs = P.map(p => -p[0] * s + p[1] * c).sort((p, q) => p - q), [h1, h2, h3, h4] = hs, w = HULL * b / max(1e-9, h3 - h1), A1 = w * (h2 - h1) / 2, A2 = w * (h3 - h2);
    /* 네모를 옆으로 자른 폭은 고르게 넓어지다가(h1~h2) 일정하고(h2~h3) 다시 좁아진다(h3~h4) */
    const lv = AREA < A1 ? h1 + sqrt(2 * AREA * (h2 - h1) / w) : AREA < A1 + A2 ? h2 + (AREA - A1) / w : h4 - sqrt(2 * max(0, HULL * b - AREA) * (h4 - h3) / w);
    const poly = clip(P, s, c, lv), q = prop(poly); return {lv, poly, A: q.A, B: [q.x, q.y]};
  };
  const draft = b => AREA / b;
  const kg = y => (KH + y) / 2;                                     // 배와 짐이 같은 무게라 무게중심은 그 한가운데
  const km = b => draft(b) / 2 + b * b / (12 * draft(b));           // 부력의 중심 T/2 와 거기서 M 까지 b²/12T
  const gm = (b, y) => km(b) - kg(y);
  /* 무게와 부력의 작용선 사이의 거리. + 이면 되세운다 */
  const arm = (b, y, th) => { const B = sub(b, th).B; return B[0] * cos(th) + (B[1] - kg(y)) * sin(th); };
  const wall = (b, y, th) => sin(th) * (gm(b, y) + b * b / (24 * draft(b)) * tan(th) ** 2);   // 갑판이 잠기기 전까지 정확한 식
  const edge = b => Math.atan((HULL - draft(b)) / (b / 2));         // 갑판의 모서리가 물에 닿는 각
  const energy = (b, y, th) => { const r = sub(b, th), s = sin(th), c = cos(th); return W * (kg(y) * c - (-r.B[0] * s + r.B[1] * c)); };
  /* 1° 마다 셈해 둔 표에서 읽는 작용선의 거리 */
  const table = b => { const k = 'g' + b; if (!memo[k]) memo[k] = Array.from({length: 182}, (_, i) => arm(b, -KH, i * PI / 180)); return memo[k]; };
  const quick = (b, y, th) => { const a = min(180, abs(th) * 180 / PI), T = table(b), i = Math.floor(a), v = T[i] + (T[i + 1] - T[i]) * (a - i) - kg(y) * sin(abs(th)); return th < 0 ? -v : v; };
  const gyr = (b, y) => .5 * ((b * b + HULL * HULL) / 12 + (kg(y) - KH) ** 2) + .5 * (13 / 12 + (y - kg(y)) ** 2);
  /* 각 th0 에서 놓은 배의 기운 각. 간격은 .02 초 */
  const roll = (b, y, th0, T = 24, om = 0, damp = .3) => { const k = 'r' + [b, y, th0, T, om, damp]; if (!memo[k]) { let a = th0, w = om; const kk = gyr(b, y), A = [a], e = .005; for (let i = 0; i < T * 50; i++) { for (let j = 0; j < 4; j++) { w += (-G * quick(b, y, a) / kk - damp * w) * e; a += w * e; if (abs(a) > PI) { a = PI * Math.sign(a); w = 0; } } A.push(a); } memo[k] = A; } return memo[k]; };
  const tilt = (A, t) => { const x = min(A.length - 1, max(0, t * 50)), i = min(A.length - 2, Math.floor(x)); return A[i] + (A[i + 1] - A[i]) * (x - i); };
  /* 둥근 배와 통나무: M 이 늘 둥근 몸의 중심이라 돌림힘이 sinθ 에 비례한다. k = g × (M 과 G 의 거리) ÷ (회전 반지름)² */
  const pend = (k, th0, T = 12, damp = .5) => { const n = 'p' + [k, th0, T, damp]; if (!memo[n]) { let a = th0, w = 0; const A = [a], e = .005; for (let i = 0; i < T * 50; i++) { for (let j = 0; j < 4; j++) { w += (-k * sin(a) - damp * w) * e; a += w * e; } A.push(a); } memo[n] = A; } return memo[n]; };
  const torque = (b, y, th) => W * arm(b, y, th);                   // kN·m
  const API = {G, LIQ, HULL, AREA, W, frac, buoy, rest, acc, step, bob, at, clip, prop, box, sub, draft, kg, km, gm, arm, wall, edge, energy, quick, gyr, roll, tilt, pend, torque};
  if (typeof module === 'object' && module.exports) module.exports = API; else root.X16_03 = API;
})(typeof window === 'object' ? window : globalThis);
