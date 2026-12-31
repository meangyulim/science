/* X13-03 은하의 회전 속력: 안쪽에 든 질량만 당긴다. 브라우저(window.X13_03)와 Node 테스트(tests/X13-03-model.test.cjs)에서 같이 쓴다.
   ① 지구: 반지름 6370 km, 지표의 중력 가속도 9.8 m/s². kind 0 = 속까지 고른 밀도, 1 = 핵(반지름 3480 km, 질량 32.5%)과 맨틀 두 겹
   ② 나선 은하 NGC 3198: 거리 r 은 만 광년, 질량은 억(10⁸) 태양질량, 속력은 km/s. 원반도 공처럼 셈한 어림이다.
      보이는 질량 = 별 190억(원반의 크기 3.14 kpc) + 기체 145억, 보이지 않는 질량 = 가운데가 뭉툭한 공(핵 반지름 3 kpc 의 유사 등온 구) */
(function (root) {
  'use strict';
  const {PI, sqrt, exp, atan, sin, cos, hypot, min, max, floor, round} = Math;
  /* ── ① ── */
  const R = 6370, G0 = 9.8, CORE = 3480, CM = .325;
  const inside = (r, kind) => { const x = r / R, c = CORE / R; if (!kind) return x ** 3; return r <= CORE ? CM * (r / CORE) ** 3 : CM + (1 - CM) * (x ** 3 - c ** 3) / (1 - c ** 3); };   // 지구 질량의 몇 배
  const grav = (r, kind) => (r <= 0 ? 0 : r >= R ? G0 * (R / r) ** 2 : G0 * inside(r, kind) / (r / R) ** 2);
  const OM = sqrt(G0 / (R * 1000)), LOOP = 2 * PI / OM;          // 고른 지구의 터널을 오가는 시간(초) = 지표를 스치는 위성의 주기
  /* 터널에 놓은 캡슐: 중심에서 잰 자리(km)와 시간(초). 적분은 한 번만 하고 담아 둔다 */
  let kept = {}, count = 0;
  function fall(kind, r0 = R) {
    const id = kind + '|' + (r0 = max(1, round(r0))); if (kept[id]) return kept[id]; if (++count > 60) { kept = {}; count = 1; }
    const P = [[0, r0, 0]], h = 4; let x = r0, v = 0, t = 0; const a = q => -Math.sign(q) * grav(Math.abs(q), kind) / 1000;
    while (t < 9e3) { const k1 = a(x), x2 = x + v * h / 2, v2 = v + k1 * h / 2, k2 = a(x2), x3 = x + v2 * h / 2, v3 = v + k2 * h / 2, k3 = a(x3), x4 = x + v3 * h, v4 = v + k3 * h, k4 = a(x4); x += h * (v + 2 * v2 + 2 * v3 + v4) / 6; const w = v; v += h * (k1 + 2 * k2 + 2 * k3 + k4) / 6; t += h; P.push([t, x, v]); if (w < 0 && v >= 0) { t -= h * v / (v - w); break; } }
    return (kept[id] = {T: 2 * t, one: t, at(s) { s = ((s % (2 * t)) + 2 * t) % (2 * t); if (s > t) s = 2 * t - s; const i = min(P.length - 2, floor(s / h)), k = s / h - i; return P[i][1] + (P[i + 1][1] - P[i][1]) * k; }, P});
  }
  /* 껍질(반지름 1) 안의 자리 (p, 0) 에서 th 쪽 벽까지의 거리와 그 벽의 기울기 */
  const reach = (p, th) => -p * cos(th) + sqrt(1 - (p * sin(th)) ** 2);
  /* 껍질 전체가 안(또는 밖)의 한 점을 당기는 힘을 띠로 나눠 더한다(G = M = 1) */
  function shell(p, n = 4000) { let F = 0; for (let i = 0; i < n; i++) { const a = PI * (i + .5) / n, dx = cos(a) - p, s = sin(a), d = hypot(dx, s); F += dx / d ** 3 * s / 2 * PI / n; } return F; }

  /* ── ② ── */
  const KPC = .326156, GK = 4.30091e-6 * 1e8 * KPC;              // 1 kpc = 0.326 만 광년. v² = GK·M/r (M 억 태양질량, r 만 광년, v km/s)
  const disk = (r, M, h) => M * (1 - (1 + r / h) * exp(-r / h));
  const STAR = {M: 190, h: 3.14 * KPC}, GAS = {M: 145, h: 9 * KPC}, RC = 3 * KPC;
  const seen = r => disk(r, STAR.M, STAR.h) + disk(r, GAS.M, GAS.h);
  const halo = (r, D) => D * (r - RC * atan(r / RC)) / (10 - RC * atan(10 / RC));   // D: 10만 광년 안에 든 보이지 않는 질량
  const vOf = (M, r) => sqrt(GK * max(0, M) / r), need = (v, r) => v * v * r / GK;
  const speed = (r, D) => vOf(seen(r) + halo(r, D), r);
  const FIT = 1300;
  /* 관측값 [kpc, km/s, 오차]: Lelli 등(2016) SPARC, NGC 3198 */
  const OBS = [[1.28, 58.5, 15], [2.24, 82, 8], [3.21, 100, 5], [4.17, 117, 5], [5.15, 132, 4], [6.1, 140, 3], [7.06, 146, 2], [9.04, 148, 3], [11.04, 155, 2], [14.05, 157, 2], [18.13, 153, 2], [22.12, 153, 2], [26.1, 149, 2], [30.08, 146, 2], [34.06, 148, 2], [38.19, 149, 2], [42.17, 150, 3]].map(([r, v, e]) => [r * KPC, v, e]);
  const miss = D => sqrt(OBS.reduce((a, [r, v]) => a + (speed(r, D) - v) ** 2, 0) / OBS.length);   // 곡선과 관측 점의 평균 차이(km/s)
  /* 보이는 질량만 있을 때 r0 에서 옆으로 v0 로 가던 별의 길. 시간 단위는 만 광년 ÷ (km/s) */
  function flee(r0, v0, D, T, n = 1200) {
    let s = [r0, 0, 0, v0]; const f = ([x, y, vx, vy]) => { const r = hypot(x, y), a = -GK * (seen(r) + halo(r, D)) / r ** 3; return [vx, vy, a * x, a * y]; }, add = (p, q, k) => p.map((v, i) => v + q[i] * k), P = [s], dt = T / n;
    for (let i = 0; i < n; i++) { const a = f(s), b = f(add(s, a, dt / 2)), c = f(add(s, b, dt / 2)), d = f(add(s, c, dt)); s = s.map((v, j) => v + dt * (a[j] + 2 * b[j] + 2 * c[j] + d[j]) / 6); P.push(s); }
    return P;
  }
  const SPIN = 1e8 / 299792.458 / 1e4;                            // v/r (km/s ÷ 만 광년) → 1억 년에 도는 각(라디안)
  const api = {SPIN, R, G0, CORE, CM, inside, grav, OM, LOOP, fall, reach, shell, GK, seen, halo, vOf, need, speed, FIT, OBS, miss, flee};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X13_03 = api;
})(typeof window !== 'undefined' ? window : globalThis);
