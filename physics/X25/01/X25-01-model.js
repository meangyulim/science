/* X25-01 복사압: 빛이 돛과 먼지를 미는 힘의 계산 모형. 브라우저(window.X25_01)와 Node 테스트(tests/X25-01-model.test.cjs)에서 같이 쓴다.
   돛은 SI 단위. 기운 각 th 는 빛의 방향과 돛의 수직선 사이의 각(°). R 은 거울처럼 되튕기는 몫, 나머지는 모두 흡수한다고 본다.
   먼지는 받은 빛을 모두 흡수하는 공으로 보고 반지름 a 는 μm, 밀도 d 는 g/cm³, 거리는 AU, 시간은 년으로 센다 */
(function (root) {
  'use strict';
  const {PI, sin, cos, sqrt} = Math, RAD = PI / 180;
  const C0 = 2.998e8, I0 = 1361, AU = 1.496e11, GM = 1.327e20, DAY = 86400, MASS = 5;
  const LUM = 4 * PI * AU * AU * I0;                              // 태양이 1초에 내는 빛 에너지 (W)
  const light = r => I0 / (r * r);                                // 태양에서 r AU 인 곳의 빛의 세기 (W/m²)
  const press = (I, R = 0) => (1 + R) * I / C0;                   // 수직으로 들어올 때의 압력 (Pa)
  /* 1 m² 돛이 받는 힘 [빛이 가는 쪽, 옆쪽] (N). 돛의 수직선은 (cos θ, sin θ) */
  function vec(th, R, I = I0) {
    const c = cos(th * RAD), s = sin(th * RAD), q = I / C0 * c;
    return [q * ((1 - R) + 2 * R * c * c), q * 2 * R * c * s];
  }
  const unit = (th, R, I) => Math.hypot(...vec(th, R, I));
  const force = (A, th, R, I) => A * unit(th, R, I);
  const gain = (F, m = MASS, t = DAY) => F / m * t;               // t 초 동안 붙는 속력
  /* 겉면의 전하 하나: 전기장이 E(t) = cos φ 일 때 속도는 전기장에 비례하고 자기장은 B = E/c.
     앞으로 미는 힘 qvB 는 전기장이 1초에 하는 일 qvE 를 c 로 나눈 값이라 언제나 + 다 */
  const sway = ph => ({E: cos(ph), B: cos(ph), v: cos(ph), y: sin(ph), F: cos(ph) ** 2});

  /* ── 먼지 ── */
  const BAL = 3 * LUM / (16 * PI * GM * C0) / 1e3 * 1e6;          // 밀도 1 g/cm³ 일 때 두 힘이 비기는 반지름 (μm)
  const beta = (a, d) => BAL / (a * d);                           // 빛이 미는 힘 ÷ 태양의 중력. 거리가 지워진다
  const G1 = GM / (AU * AU) * 1e3;                                // 1 AU 에서 태양 중력의 가속도 (mm/s²)
  const net = (r, b) => G1 * (1 - b) / (r * r);                   // 태양 쪽으로 남은 가속도 (mm/s²)
  const far = (r, b) => (b < .5 ? r / (1 - 2 * b) : Infinity);    // 원 궤도에서 놓았을 때 가장 멀리 가는 거리
  const MU = 4 * PI * PI;                                         // AU³/년²
  /* 처음 자리와 속도에서 T 년 동안의 길. 중력이 (1 − b) 배인 것과 같다. n + 1 점 [x, y] */
  function fly(x, y, u, v, b, T, n, sub = 12, stop = .03) {
    const k = MU * (1 - b), h = T / n / sub, out = [[x, y]];
    let dead = false;
    const acc = () => { const q = (x * x + y * y) ** 1.5; return [-k * x / q, -k * y / q]; };
    let a = acc();
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < sub && !dead; j++) {
        u += a[0] * h / 2; v += a[1] * h / 2; x += u * h; y += v * h;
        if (x * x + y * y < stop * stop) { dead = true; break; }
        a = acc(); u += a[0] * h / 2; v += a[1] * h / 2;
      }
      out.push([x, y]);
    }
    out.end = [x, y, u, v];
    return out;
  }
  /* 반지름 r 인 원 궤도의 맨 아래에서 오른쪽으로 가다가 놓인 알갱이 */
  const release = (r, b, T, n, sub) => fly(0, -r, sqrt(MU / r), 0, b, T, n, sub);
  /* 혜성: 근일점이 맨 아래인 길쭉한 궤도. 근일점을 t = 0 으로 하고 −D 일부터 D 일까지, 하루마다 */
  function comet(q = .6, e = .9, D = 70) {
    const v = sqrt(MU * (1 + e) / q), y = 1 / 365.25;
    const st = [[0, -q, v, 0]];
    let p = [0, -q, v, 0];
    for (let i = 0; i < D; i++) { p = fly(...p, 0, y, 1, 16).end; st.push(p); }
    const back = st.slice(1).map(([a, b, c, d]) => [-a, b, c, -d]).reverse();
    return [...back, ...st];                                       // st[i] 는 i − D 일
  }
  /* 혜성에서 every 일마다 놓인 알갱이의 길. L 일 동안, 하루마다. bs 는 β 의 줄이나 (i 번째 날) → β 의 줄 */
  function dust(C, bs, every = 2, L = 60) {
    const out = [], D = C.length;
    for (let i = 0; i < D - 1; i += every) for (const b of typeof bs === 'function' ? bs(i) : bs) out.push({b, i, p: fly(...C[i], b, Math.min(L, D - 1 - i) / 365.25, Math.min(L, D - 1 - i), 8)});
    return out;
  }
  const api = {C0, I0, AU, GM, DAY, MASS, LUM, light, press, vec, unit, force, gain, sway, BAL, beta, G1, net, far, MU, fly, release, comet, dust};
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.X25_01 = api;
})(typeof window !== 'undefined' ? window : globalThis);
