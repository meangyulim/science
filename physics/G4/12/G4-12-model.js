/* G4-12 기본 입자와 표준 모형. 브라우저(window.G4_12)와 Node 테스트(tests/G4-12-model.test.cjs)에서 같이 쓴다.
   1. 쿼크 조립: 위 쿼크 +⅔, 아래 쿼크 −⅓. 전하의 합이 정수인 묶음(쿼크가 3의 배수)만 홀로 있을 수 있다. 질량은 MeV/c²(PDG 2024).
   2. 검출기: 안쪽 2 m 에만 2 T 자기장이 있는 꾸민 검출기. 휘는 반지름 R = p/(0.3B) (p GeV/c, B T, R m, 전하의 크기 1).
      자기장은 화면에서 나오는 쪽이 +. 좌표는 오른쪽이 x, 위가 y. */
(function (root) {
  'use strict';
  const {sin, cos, abs, hypot, sqrt, PI, atan2} = Math;
  /* ── 1 ── */
  const third = (u, d) => 2 * u - d;                                   // 전하의 합을 ⅓ 단위로
  const whole = (u, d) => third(u, d) % 3 === 0;
  const MU = 2.16, MD = 4.70;
  const quarks = (u, d) => MU * u + MD * d;
  const MADE = {'2,1': ['양성자', 938.27], '1,2': ['중성자', 939.57], '3,0': ['델타 입자', 1232], '0,3': ['델타 입자', 1232], '3,3': ['중수소핵', 1875.61]};
  const made = (u, d) => MADE[`${u},${d}`] || null;
  const share = (u, d) => { const x = made(u, d); return x ? quarks(u, d) / x[1] : 0; };
  const STRING = 900;                                                  // 쿼크를 잇는 끈을 1 fm 늘리는 데 드는 에너지(MeV)
  const body = (kg, z = .55) => kg * (z * share(2, 1) + (1 - z) * share(1, 2));   // 몸무게 가운데 쿼크의 질량(양성자가 핵자의 55%)
  const DELTA = 6.582e-22 / 117;                                       // 델타 입자의 수명(초) = ħ/너비 117 MeV
  /* ── 2 ── */
  const B0 = 2, TRK = 2, EC = [2.08, 2.55], HC = [2.62, 3.5], MU2 = [3.72, 4.5];
  const KIND = [
    {n: '전자', q: -1, f: 1, end: 2.3}, {n: '양전자', q: 1, f: 1, end: 2.3}, {n: '광자', q: 0, f: 1, end: 2.3},
    {n: '양성자', q: 1, f: 2, end: 3.05}, {n: '뮤온', q: -1, f: 1, end: 4.9}, {n: '중성미자', q: 0, f: 0, end: 4.9},
  ];
  const radius = (p, B = B0) => p / (.3 * abs(B));
  /* 힘 = q v × B. B 가 화면에서 나오는 쪽(+z)일 때 v = (vx, vy) 가 받는 힘의 방향 */
  const force = (q, vx, vy, B) => [q * vy * B, -q * vx * B];
  const bend = (q, p, B = B0) => (q ? -Math.sign(q * B) / radius(p, B) : 0);   // 굽은 정도(1/m). + 는 시계 반대 방향
  /* 가운데에서 phi 방향으로 떠난 입자의 자취. 추적기 안에서는 원호, 밖에서는 곧게. s 는 지나온 길이(m) */
  function track(q, p, phi, B = B0) {
    const k = bend(q, p, B), at = s => (k ? [sin(k * s) / k, (1 - cos(k * s)) / k] : [s, 0]);
    let s1 = 0; while (hypot(...at(s1)) < TRK && s1 < 9) s1 += .005;
    const e = at(s1), a = k * s1, c = cos(phi), n = sin(phi), turn = ([x, y]) => [x * c - y * n, x * n + y * c];
    const pos = s => turn(s <= s1 ? at(s) : [e[0] + cos(a) * (s - s1), e[1] + sin(a) * (s - s1)]);
    const upto = r => { let s = 0; while (hypot(...pos(s)) < r && s < 20) s += .01; return s; };
    return {k, s1, pos, upto, out: phi + a};
  }
  const lost = list => [-list.reduce((a, [p, f]) => a + p * cos(f), 0), -list.reduce((a, [p, f]) => a + p * sin(f), 0)];   // 모자란 운동량
  const pair = (E1, E2, deg) => sqrt(2 * E1 * E2 * (1 - cos(deg * PI / 180)));   // 광자 둘로 되돌려 셈한 질량(GeV/c²)
  const api = {third, whole, MU, MD, quarks, made, share, STRING, body, DELTA, B0, TRK, EC, HC, MU2, KIND, radius, force, bend, track, lost, pair};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.G4_12 = api;
})(typeof window !== 'undefined' ? window : globalThis);
