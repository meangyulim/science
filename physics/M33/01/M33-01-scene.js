/* M33-01 도플러 효과: ① 지나가는 구급차 ② 되돌아온 물결로 속도 재기.
   물결이 촘촘하고 성긴 차이는 눈에 보이게 부풀려 그리고(PUFF), 숫자는 M33-01-model.js 가 셈한 진짜 값을 쓴다.
   「소리 듣기」를 누르면 지금 값의 소리가 난다. 지나가는 구급차는 실제 시간 그대로다 */
(() => {
  'use strict';
  const {C, pen, num, trim, tint, clamp, mix, still} = Flow, M = window.M33_01;
  const {min, max, abs, floor, round, hypot, PI, sin, cos, sqrt} = Math, TAU = PI * 2;
  const CAR = C.orange, CART = C.orangeT, SIREN = C.plum, WAVE = '#1f69b4', EAR = C.green, SKIN = '#f0c8a4', PUFF = 4;
  const card = (g, x, y, w, h, r = 12) => { g.save(); g.shadowColor = 'rgba(20,60,95,.16)'; g.shadowBlur = 12; g.shadowOffsetY = 3; pen.box(g, x, y, w, h, r, 'rgba(255,255,255,.96)'); g.restore(); };
  const oval = (g, x, y, a, b, c) => { g.beginPath(); g.ellipse(x, y, a, b, 0, 0, 7); g.fillStyle = c; g.fill(); };
  const veil = (g, x0, h) => {
    if (!x0) return;
    const s = g.createLinearGradient(x0 - 80, 0, x0 + 10, 0);
    s.addColorStop(0, 'rgba(247,251,254,1)'); s.addColorStop(1, 'rgba(247,251,254,0)');
    g.fillStyle = '#f7fbfe'; g.fillRect(0, 0, x0 - 79, h); g.fillStyle = s; g.fillRect(x0 - 80, 0, 90, h);
  };

  /* ── 소리: 단추를 눌러야만 난다 ── */
  let AC = null, osc = null, gain = null, hiss = null, wind = null, on = false;
  const hush = () => { if (AC) for (const k of [gain, hiss]) k.gain.setTargetAtTime(0, AC.currentTime, .03); on = false; };
  const sing = (f, v) => { if (!on || !AC) return; osc.frequency.setTargetAtTime(f, AC.currentTime, .015); gain.gain.setTargetAtTime(clamp(v, 0, 1) * .09, AC.currentTime, .03); };
  /* 피가 지나가는 소리: 거른 잡음 */
  const swish = v => { if (!on || !AC) return; wind.frequency.setTargetAtTime(420 + 900 * v, AC.currentTime, .04); hiss.gain.setTargetAtTime(.02 + .22 * v, AC.currentTime, .04); };
  const toggle = () => {
    if (on) return hush();
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    if (!AC) {
      AC = new A(); osc = AC.createOscillator(); osc.type = 'triangle'; gain = AC.createGain(); gain.gain.value = 0; osc.connect(gain); gain.connect(AC.destination); osc.start();
      const b = AC.createBuffer(1, AC.sampleRate, AC.sampleRate), d = b.getChannelData(0), n = AC.createBufferSource(); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      wind = AC.createBiquadFilter(); wind.type = 'bandpass'; wind.Q.value = 1.2; hiss = AC.createGain(); hiss.gain.value = 0; n.buffer = b; n.loop = true; n.connect(wind); wind.connect(hiss); hiss.connect(AC.destination); n.start();
      document.addEventListener('visibilitychange', () => { if (document.hidden) hush(); });
    }
    AC.resume(); on = true;
  };
  const ear = m => ({x: m.w - (m.small ? 56 : 84), y: m.h - (m.small ? 17 : 30), w: m.small ? 50 : 66, h: m.small ? 16 : 20, id: 'snd'});
  const earDraw = (g, m) => { const k = ear(m); pen.chip(g, on ? '♪ 소리 끄기' : '♪ 소리 듣기', k.x, k.y, m.small ? 13 : 16, {c: '#fff', bg: on ? '#1f7a86' : m.hot === 'snd' ? '#3a4855' : C.ink}); };

  /* ── 그림 재료 ── */
  /* 위에서 본 구급차. q 는 달리는 쪽(1 오른쪽) */
  const carTop = (g, x, y, L, q, t) => {
    const H = L * .46;
    g.save(); g.translate(x, y); g.scale(q, 1);
    pen.box(g, -L / 2 + 2, -H / 2 + 4, L, H, H * .22, 'rgba(20,40,60,.22)');
    for (const u of [-.32, .3]) for (const v of [-1, 1]) pen.box(g, L * u - L * .07, v * H * .5 - H * .06, L * .14, H * .12, 2, '#2b3640');
    pen.box(g, -L / 2, -H / 2, L, H, H * .2, '#fdfefe'); g.strokeStyle = '#b8c4cf'; g.lineWidth = max(1, L * .012); g.beginPath(); g.roundRect(-L / 2, -H / 2, L, H, H * .2); g.stroke();
    pen.box(g, L * .26, -H * .4, L * .1, H * .8, H * .1, '#6f9cc4');
    for (const v of [-1, 1]) pen.box(g, -L * .47, v * H * .4 - H * .05, L * .7, H * .1, 1, '#e5552f');
    pen.box(g, -L * .24, -H * .2, L * .12, H * .4, 1, '#d8402f'); pen.box(g, -L * .18 - H * .2, -H * .1 * 1.25, H * .4, H * .25, 1, '#d8402f');
    const b = still || floor(t * 3) % 2; pen.box(g, L * .06, -H * .3, L * .09, H * .28, 2, b ? '#ff4b3a' : '#ffc1ba'); pen.box(g, L * .06, H * .02, L * .09, H * .28, 2, b ? '#b9d2ff' : '#3c78ff');
    g.restore();
  };
  /* 옆에서 본 구급차. (x, y) 는 바퀴 아래 가운데 */
  const carSide = (g, x, y, L, t) => {
    const k = L / 128, B = (a, b, w, h, r, c) => pen.box(g, x + a * k, y + b * k, w * k, h * k, r * k, c);
    oval(g, x, y + 1, 66 * k, 5 * k, 'rgba(20,40,60,.2)');
    g.beginPath(); g.moveTo(x - 62 * k, y - 10 * k); g.lineTo(x - 62 * k, y - 60 * k); g.quadraticCurveTo(x - 62 * k, y - 66 * k, x - 56 * k, y - 66 * k); g.lineTo(x + 24 * k, y - 66 * k); g.quadraticCurveTo(x + 34 * k, y - 66 * k, x + 40 * k, y - 56 * k); g.lineTo(x + 50 * k, y - 38 * k); g.quadraticCurveTo(x + 64 * k, y - 34 * k, x + 64 * k, y - 24 * k); g.lineTo(x + 64 * k, y - 10 * k); g.closePath();
    g.fillStyle = '#fdfefe'; g.fill(); g.strokeStyle = '#b4c0cb'; g.lineWidth = max(1, 1.4 * k); g.stroke();
    B(-62, -30, 126, 8, 0, '#e5552f'); B(-62, -19, 122, 3, 0, '#2f66c4');
    pen.area(g, [[x + 22 * k, y - 58 * k], [x + 33 * k, y - 58 * k], [x + 44 * k, y - 38 * k], [x + 22 * k, y - 38 * k]], '#8fb9dc'); B(-4, -58, 21, 18, 3, '#a9c9e4');
    B(-42, -58, 6, 20, 1, '#d8402f'); B(-49, -51, 20, 6, 1, '#d8402f');
    B(60, -26, 5, 7, 2, '#ffd66b');
    const b = still || floor(t * 3) % 2; B(4, -72, 13, 7, 3, b ? '#ff4b3a' : '#ffc1ba'); B(17, -72, 13, 7, 3, b ? '#b9d2ff' : '#3c78ff');
    for (const a of [-36, 38]) { pen.dot(g, x + a * k, y - 9 * k, 11 * k, '#2b3640'); pen.dot(g, x + a * k, y - 9 * k, 5 * k, '#cfd8df'); }
  };
  const manTop = (g, x, y, s, c, sel) => {
    if (sel) { pen.dot(g, x, y, 27 * s, 'rgba(47,143,91,.2)'); g.beginPath(); g.arc(x, y, 27 * s, 0, 7); g.strokeStyle = EAR; g.lineWidth = 2.4 * s + .6; g.stroke(); }
    oval(g, x + 2 * s, y + 4 * s, 20 * s, 10 * s, 'rgba(20,60,95,.2)'); oval(g, x, y, 19 * s, 9.5 * s, c);
    for (const z of [-1, 1]) oval(g, x + z * 9.6 * s, y - s, 3.2 * s, 4 * s, SKIN);
    pen.dot(g, x, y - s, 9.2 * s, '#4b3a30'); pen.dot(g, x - 3 * s, y - 4 * s, 3.2 * s, 'rgba(255,255,255,.18)');
  };
  const man = (g, x, y, s, c = '#5a9f78', q = -1) => {
    const L = (a, b, k, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], k, wd * s);
    L([-.08, .03], [-.05, .38], '#3b4a5c', .12); L([.08, .03], [.05, .38], '#3b4a5c', .12);
    pen.box(g, x - .15 * s, y - .7 * s, .3 * s, .38 * s, .08 * s, c); L([.1 * q, .64], [.2 * q, .74], c, .09); L([.2 * q, .74], [.13 * q, .84], SKIN, .07); L([-.1 * q, .64], [-.18 * q, .42], c, .09);
    pen.dot(g, x, y - .83 * s, .115 * s, SKIN); g.beginPath(); g.arc(x, y - .85 * s, .12 * s, PI, 0); g.fillStyle = '#4b3526'; g.fill();
  };

  /* ── 1. 위에서 본 물결 ── */
  const TT = m => 17 * (m.small ? 24 / 52 : 44 / 100);
  const plan = m => {
    const {w, h, A, small} = m, x0 = A.x0 + (small ? 4 : 10), x1 = w - (small ? 4 : 14), cy = A.y0 + (h - A.y0) * (small ? .5 : .5), lam = small ? 24 : 44, c = small ? 52 : 100, rh = small ? 44 : 88;
    return {x0, x1, cy, lam, c, rh, P: lam / c, X: k => mix(x0, x1, k), top: cy - rh / 2, bot: cy + rh / 2};
  };
  const spots = m => { const G = plan(m), y = G.top - (m.small ? 15 : 32), r = m.small ? 26 : 40; return [{id: 'p0', x: G.X(.93), y, r}, {id: 'p1', x: G.X(.07), y, r}]; };
  const above = (g, w, h, m, o = {}) => {
    const {s, small, fs} = m, G = plan(m), {x0, x1, cy, lam, c, rh, P, X, top, bot} = G, q = o.dir || 1, b = PUFF * s.v / M.V, T = TT(m), t = still ? T * .55 : m.t % T, fade = still ? 1 : clamp(min(t, T - t) / .3, 0, 1);
    pen.fade(g, 0, 0, w, h, '#eef2ea', '#f3f1e9');
    /* 잔디와 나무, 길 */
    for (const [k, v, r, cc] of [[.2, -1, 1, '#cfdfc0'], [.42, -1, .8, '#d8e5c9'], [.7, -1, 1.1, '#cbdcbd'], [.12, 1, .9, '#d3e1c4'], [.36, 1, 1.1, '#cfdfc0'], [.62, 1, .8, '#d8e5c9'], [.86, 1, 1, '#cbdcbd']]) { const R = (small ? 13 : 30) * r, y = v < 0 ? top - (h * .5 - rh / 2) * .72 : bot + (h * .5 - rh / 2) * .7; pen.dot(g, X(k) + 2, y + 4, R, 'rgba(60,80,50,.12)'); pen.dot(g, X(k), y, R, cc); pen.dot(g, X(k) - R * .25, y - R * .25, R * .55, 'rgba(255,255,255,.28)'); }
    pen.box(g, 0, top - (small ? 4 : 8), w, rh + (small ? 8 : 16), 0, '#dcd9d0'); pen.box(g, 0, top, w, rh, 0, '#c3c9d2');
    for (let x = 0; x < w; x += small ? 34 : 64) pen.box(g, x, cy - 1.5, small ? 18 : 34, small ? 2 : 3, 1, '#f4f6f8');
    /* 물결: P 초마다 하나씩, 그때 구급차가 있던 자리에서 퍼진다 */
    const at = te => X(.5) + q * b * c * (te - T / 2), R1 = hypot(w, h);
    g.save(); g.globalAlpha = fade; g.beginPath(); g.rect(0, 0, w, h); g.clip();
    for (let k = floor(t / P), n = 0; n < 60; k--, n++) {
      const te = k * P, r = c * (t - te); if (r > R1) break;
      g.beginPath(); g.arc(at(te), cy, r, 0, 7); g.strokeStyle = `rgba(31,105,180,${clamp(.72 - r / (small ? 520 : 1300), .2, .72)})`; g.lineWidth = small ? 1.8 : 3.2; g.stroke();
    }
    g.restore();
    const xs = at(t), L = small ? 46 : 92;
    /* 물결 사이의 간격: 한 쌍을 잠시 따라간다 */
    if (o.span) for (const d of o.span) {
      const Hd = small ? 2.2 : 2.3, j = still ? 1 : floor(t / Hd), t0 = j * Hd, e = t - t0, te = floor(t0 / P) * P - (still ? 2 : 1) * P, xa = at(te) + d * q * c * (t - te), xb = at(te - P) + d * q * c * (t - te + P), a = still ? 1 : clamp(min(e, Hd - e) / .25, 0, 1) * fade, mid = (xa + xb) / 2;
      if (mid < x0 + 10 || mid > x1 - 10) continue;
      const cc = d > 0 ? WAVE : '#0f8a94';
      g.save(); g.globalAlpha = a; for (const x of [xa, xb]) pen.line(g, [[x, cy - rh * .34], [x, cy + rh * .34]], cc, small ? 2 : 3); pen.line(g, [[xa, cy], [xb, cy]], '#fff', small ? 6 : 10); pen.span(g, xa, cy, xb, cy, cc, small ? 2.6 : 4, 0); g.restore();
      pen.chip(g, `${trim(M.lam(s.f, s.v, d) * 100, 1)} cm`, X(d * q > 0 ? (small ? .8 : .78) : (small ? .2 : .22)), bot + (small ? 17 : 32), small ? 14 : 19, {c: cc, W: w});
    }
    if (o.hide) { pen.dot(g, X(.5), cy, small ? 21 : 40, '#fff'); g.beginPath(); g.arc(X(.5), cy, small ? 21 : 40, 0, 7); g.strokeStyle = '#8b97a2'; g.lineWidth = 2; g.setLineDash([5, 5]); g.stroke(); g.setLineDash([]); pen.text(g, '?', X(.5), cy, small ? 24 : 42, {halo: 0, w: 600}); }
    else { g.save(); g.globalAlpha = fade; carTop(g, xs, cy, L, q, m.t); if (s.v && o.arrow !== 0) pen.arrow(g, xs - q * L * .3, bot + (small ? 6 : 14), xs - q * L * .3 + q * (small ? 30 : 60) * clamp(s.v / 20, .5, 1.7), bot + (small ? 6 : 14), CAR, small ? 3 : 5); g.restore(); }
    if (o.men) spots(m).forEach((k, i) => {
      const d = i ? -1 : 1, sel = o.pick && round(s.d) === i, z = small ? .62 : 1.2;
      manTop(g, k.x, k.y, z, i ? '#7d62ad' : '#d9674a', sel);
      if (o.hz && (o.hz === 2 || sel)) pen.chip(g, `${num(M.heard(s.f, s.v, d))} Hz`, k.x, k.y - (small ? 28 : 54), small ? 14 : 20, {c: EAR, W: w});
      else if (o.name) pen.chip(g, i ? '뒤' : '앞', k.x, k.y - (small ? 28 : 52), fs, {c: C.soft, W: w});
    });
    if (m.A.x0) { const f = g.createLinearGradient(0, 0, 0, m.A.y0 + 14); f.addColorStop(0, 'rgba(241,243,234,.95)'); f.addColorStop(.6, 'rgba(241,243,234,.8)'); f.addColorStop(1, 'rgba(241,243,234,0)'); g.fillStyle = f; g.fillRect(0, 0, w, m.A.y0 + 14); }
    if (s.v && !small && o.note !== 0) pen.text(g, '물결의 차이는 눈에 보이게 4배로 부풀렸어요', x1, m.A.y0 + 6, 14, {al: 'right', c: C.soft});
    if (s.v && small && o.note !== 0) pen.text(g, '차이를 4배로 부풀렸어요', w / 2, 10, 13, {c: C.soft});
  };

  /* ── 2. 길가에서: 지나가는 구급차와 들리는 높이 ── */
  const REACH = 60, OFF = 4, passT = m => 2 * REACH / max(5, m.s.v) + .8;
  const passNow = m => { const T = passT(m), t = (still ? T * .72 : m.t % T) - T / 2 + .1; return {t, ...M.pass(t, m.s.f, m.s.v, OFF)}; };
  const street = (g, w, h, m, o) => {
    const {s, small, A, fs} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 26), H = h - A.y0, two = o.loud, gy = A.y0 + H * (small ? (two ? .36 : .42) : two ? .39 : .5), X = v => mix(x0, x1, (v + REACH) / 2 / REACH), k = small ? .5 : 1, p = passNow(m), xc = s.v * p.t;
    pen.fade(g, 0, 0, w, gy, '#d9eafa', '#f6fafd'); pen.box(g, 0, gy, w, h - gy, 0, '#eef3f7');
    /* 건물과 나무 */
    const W = w - A.x0;
    [[.02, 66, 92, '#d3dcea'], [.13, 54, 66, '#e6dccd'], [.3, 80, 104, '#cfd9e9'], [.42, 50, 60, '#e9d9d2'], [.6, 70, 84, '#d8dfe9'], [.72, 60, 110, '#dcd6e6'], [.88, 80, 72, '#e6dccd']].forEach(([a, bw, bh, c], i) => { const x = A.x0 + W * a, q = small ? .55 : 1; pen.box(g, x, gy - bh * q - 12 * k, bw * q, bh * q, 2, c); for (let r = 0; r < 4; r++) for (let j = 0; j < 3; j++) if ((r + 1) * 20 * q < bh * q - 6) pen.box(g, x + (9 + j * (bw - 24) / 2.4) * q, gy - bh * q - 12 * k + (9 + r * 20) * q, 9 * q, 10 * q, 1, 'rgba(255,255,255,.7)'); });
    pen.box(g, 0, gy - 14 * k, w, 14 * k, 0, '#d5d2c8'); pen.box(g, 0, gy - 2 * k, w, 20 * k, 0, '#aeb6c1'); pen.box(g, 0, gy + 18 * k, w, 18 * k, 0, '#dcd9d0');
    const mx = X(0);
    carSide(g, X(xc), gy + 11 * k, small ? 62 : 118, m.t);
    man(g, mx, gy + 31 * k, small ? 40 : 76);
    /* 아래: 구급차의 자리마다 귀에 들린 높이 (·크기) */
    const y0 = gy + (small ? 22 : 44), pad = small ? 6 : 14, all = h - y0 - (small ? 5 : 14), hh = two ? (all - pad) / 2 : all, px = small ? 13 : 15;
    const strip = (y, ti, c, f, lo, hi, ref) => {
      card(g, x0 - (small ? 3 : 8), y, x1 - x0 + (small ? 6 : 16), hh, small ? 8 : 12);
      const Y = v => y + hh - (small ? 7 : 14) - (hh - (small ? 25 : 46)) * (v - lo) / (hi - lo);
      pen.text(g, ti, x0 + (small ? 4 : 8), y + (small ? 10 : 17), px, {al: 'left', halo: 0, c, w: 600});
      if (ref) { pen.line(g, [[x0 + 4, Y(ref)], [x1 - 4, Y(ref)]], '#aab5bf', 1.5, [6, 5]); }
      pen.line(g, [[mx, y + 4], [mx, y + hh - 4]], '#dbe2e8', 1.5);
      if (o.q) { pen.text(g, '?', mx, y + hh / 2 + 4, small ? 30 : 54, {halo: 6, c, w: 600}); return; }
      const pts = []; for (let i = 0; i <= 120; i++) { const t = (-REACH + 2 * REACH * i / 120) / max(5, s.v); if (t > p.t + 1e-9) break; pts.push([X(s.v * t), Y(f(M.pass(t, s.f, s.v, OFF)))]); }
      pts.push([X(clamp(xc, -REACH, REACH)), Y(f(p))]);
      if (pts.length > 1) pen.line(g, pts, c, small ? 3 : 5); pen.dot(g, ...pts.at(-1), small ? 4.5 : 7.5, c);
      return Y;
    };
    const F = M.heard(s.f, s.v, 1), B = M.heard(s.f, s.v, -1), Y = strip(y0, small ? '높이' : '들리는 높이', EAR, z => z.f, B - (F - B) * .16, F + (F - B) * .16, s.f);
    if (Y) {
      if (p.t > -1.6) pen.chip(g, `${num(F)} Hz`, X(-REACH * .55), Y(F) + (small ? 15 : 27), small ? 13 : 17, {c: EAR});
      if (p.t > 1) pen.chip(g, `${num(B)} Hz`, X(REACH * .5), Y(B) - (small ? 14 : 26), small ? 13 : 17, {c: EAR});
      if (!small) pen.text(g, `구급차에서 나는 ${num(s.f)} Hz`, x1 - 8, Y(s.f) - 13, 14, {al: 'right', c: C.soft});
    }
    if (two) strip(y0 + hh + pad, small ? '크기' : '들리는 크기', CART, z => z.loud, 0, 1.08);
  };

  /* ── 3. 귀에 닿는 물결 ── */
  const lanes = (g, w, h, m) => {
    const {s, small, A, fs} = m, x0 = A.x0 + (small ? 6 : 14), x1 = w - (small ? 6 : 20), top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 20), gap = small ? 7 : 16, hh = (H - gap) / 2, lam = small ? 40 : 76, c = small ? 34 : 64, b = PUFF * s.v / M.V, t = still ? 6 : m.t, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#e3eff9', '#f6fafd');
    [['앞에 선 사람', 1, WAVE], ['뒤에 선 사람', -1, '#0f8a94']].forEach(([n, d, cc], i) => {
      const y = top + i * (hh + gap), l = lam * (1 - d * b), ex = x1 - (small ? 44 : 92), ax = x0 + (small ? 6 : 14), wy = y + hh * .46;
      card(g, x0, y, x1 - x0, hh);
      pen.text(g, n, ax, y + (small ? 13 : 24), px, {al: 'left', halo: 0, w: 600, c: cc});
      /* 공기: 마루마다 빽빽한 띠 */
      g.save(); g.beginPath(); g.rect(ax, y, ex - ax, hh); g.clip();
      const off = (c * t) % l;
      for (let x = ax - l + off; x < ex + l; x += l) { const q = g.createLinearGradient(x - l / 2, 0, x + l / 2, 0); q.addColorStop(0, 'rgba(31,105,180,0)'); q.addColorStop(.5, d > 0 ? 'rgba(31,105,180,.5)' : 'rgba(15,138,148,.5)'); q.addColorStop(1, 'rgba(31,105,180,0)'); g.fillStyle = q; g.fillRect(x - l / 2, wy - hh * .17, l, hh * .34); pen.line(g, [[x, wy - hh * .17], [x, wy + hh * .17]], cc, small ? 2 : 3.4); }
      g.restore();
      const n0 = floor((c * t - (ex - ax) % l) / l), hit = 1 - clamp((((c * t - (ex - ax)) % l + l) % l) / c / .28, 0, 1);
      /* 귀 */
      const hx = ex + (small ? 24 : 46), r = small ? 15 : 30;
      pen.dot(g, hx, wy, r, SKIN); g.beginPath(); g.arc(hx, wy - r * .1, r * 1.04, PI * 1.02, PI * 1.98); g.fillStyle = '#4b3526'; g.fill(); oval(g, hx - r * .1, wy + r * .1, r * .3, r * .42, '#e2ad86'); oval(g, hx - r * .1, wy + r * .1, r * .16, r * .25, '#c98a63');
      if (hit > 0 && !still) { g.beginPath(); g.arc(ex, wy, (small ? 7 : 13) * (1.4 - hit * .5), 0, 7); g.strokeStyle = `rgba(47,143,91,${hit})`; g.lineWidth = small ? 3 : 5; g.stroke(); }
      pen.arrow(g, ax + (small ? 72 : 150), y + (small ? 13 : 24), ax + (small ? 104 : 214), y + (small ? 13 : 24), C.soft, small ? 2.4 : 4); if (!small || w > 380) pen.text(g, '340 m/s', ax + (small ? 110 : 224), y + (small ? 13 : 24), px, {al: 'left', halo: 0, c: C.soft});
      /* 닿은 때마다 점 하나: 두 줄의 시간 자가 같다 */
      const ty = y + hh * .8, u = small ? 26 : 50, len = ex - ax, span = len / u, base = max(0, t - span);
      pen.line(g, [[ax, ty], [ex, ty]], '#dbe3e9', small ? 1.5 : 2);
      g.save(); g.beginPath(); g.rect(ax, y, len, hh); g.clip(); for (let k = 0; k < span * c / l + 2; k++) { const at = t - (((c * t - (ex - ax)) % l + l) % l) / c - k * l / c, x = ax + (at - base) * u; if (at > 0 && x > ax - 5) pen.dot(g, x, ty, small ? 3.6 : 6, EAR); } g.restore();
      pen.chip(g, `1초에 ${num(M.heard(s.f, s.v, d))}번`, x1 - (small ? 8 : 16), y + hh * .8, small ? 13.5 : 18, {al: 'right', c: EAR});
    });
  };

  const side = s => (s.d < .5 ? 1 : -1);
  const pass = {
    k: '구급차', nick: '지나가는 구급차',
    s: {v: 20, f: 680, d: 0}, b: {v: 0, f: 680, d: 0}, act: 'v', cols: '1.1fr 1.15fr 1.2fr',
    n: {
      v: {i: 1, at: [0, 0], n: '구급차의 속력', u: 'm/s', min: 0, max: 40, step: 5, x0: 0, c: CAR, t: CART},
      f: {i: 1, at: [0, 1], n: '사이렌의 진동수', u: 'Hz', min: 400, max: 1000, step: 20, x0: 400, c: SIREN},
      l: {at: [1, .5], n: s => (side(s) > 0 ? '앞쪽 물결의 파장' : '뒤쪽 물결의 파장'), u: 'cm', d: 1, fmt: x => trim(x, 1), c: WAVE, f: s => M.lam(s.f, s.v, side(s)) * 100, lo: () => 0, e: s => `(340 ${side(s) > 0 ? '−' : '+'} ${tint(CART, num(s.v))}) ÷ ${tint(SIREN, num(s.f))}`},
      p: {at: [2, .5], n: s => (side(s) > 0 ? '앞에서 들리는 진동수' : '뒤에서 들리는 진동수'), u: 'Hz', c: EAR, f: s => M.heard(s.f, s.v, side(s)), lo: () => 300, e: s => `340 m/s ÷ ${tint(WAVE, trim(M.lam(s.f, s.v, side(s)) * 100, 1) + ' cm')}`},
    },
    l: [['v', 'l', s => (side(s) > 0 ? '쫓아가면 촘촘해져요' : '달아나면 성겨져요')], ['f', 'l'], ['l', 'p', '촘촘할수록 높은 소리']],
    touch(m) { if (m.ui.street) m.t = 0; },
    enter() { hush(); },
    tick(m) { if (!m.ui.snd) return; if (m.ui.street) { const p = passNow(m); sing(p.f, abs(p.t) < passT(m) / 2 - .1 ? .12 + .88 * p.loud : 0); } else sing(M.heard(m.s.f, m.s.v, side(m.s)), .7); },
    knobs: m => [...(m.ui.pick ? spots(m) : []), ...(m.ui.snd ? [ear(m)] : [])],
    drop(m, id) { if (id === 'snd') toggle(); else { m.s.d = +id[1]; m.b.d = m.s.d; m.dirty = true; } },
    steps: [
      {
        k: '예상', h: '구급차가 내 앞을 지나가요.<br>사이렌 소리는 어떻게 들릴까요?', p: '사이렌은 한 가지 높이로 계속 울려요. 구급차는 1초에 20 m씩 한결같이 달려요.',
        s: {v: 20, f: 680, d: 0}, show: [], fix: 1, ui: {street: 1, q: 1}, ask: ['다가올수록 점점 높아진다', '높게 들리다가 지나는 순간 낮아진다', '높이는 늘 같고 크기만 변한다'],
        a: {h: '줄곧 높다가 지나는 순간<br>뚝 낮아져요', show: [], ui: {street: 1, snd: 1}, p: ['높아지는 것 같지요. 그런데 다가오는 동안 높이는 한결같아요. 점점 변하는 것은 소리의 크기예요. 소리로도 들어 보세요.', '맞아요. 다가오는 동안 한결같이 높고, 지나는 순간 뚝 떨어져요. 소리로도 들어 보세요.', '크기도 변하지만 높이도 달라져요. 지나는 순간 뚝 떨어져요. 소리로도 들어 보세요.']},
        go: '왜 달라질까요?',
      },
      {
        k: '멈춤', h: '멈춘 구급차의 물결은<br>어느 쪽이나 50 cm 간격이에요', p: '사이렌이 한 번 떨 때마다 둥근 물결이 하나씩 퍼져요. 소리는 1초에 340 m를 가고 그동안 680번 떠니까 간격은 340 ÷ 680 = 0.5 m예요.',
        s: {v: 0, f: 680, d: 0}, b: {v: 0, f: 680, d: 0}, show: ['l'], lit: ['f', 'l'], fix: 1, ui: {top: 1, span: [1, -1]},
      },
      {
        k: '촘촘', h: '달리면 앞은 촘촘해지고<br>뒤는 성겨져요', p: '구급차가 자기가 낸 물결을 쫓아가며 다음 물결을 내보내요. 그래서 앞에서는 간격이 47 cm로 줄고, 뒤에서는 53 cm로 늘어요.',
        s: {v: 20, f: 680, d: 0}, show: ['l'], lit: ['v', 'l'], fix: 1, ui: {top: 1, span: [1, -1]},
      },
      {
        k: '귀', h: '촘촘한 물결은 귀에<br>더 자주 닿아요', p: '소리가 오는 빠르기는 어느 쪽이나 340 m/s예요. 그러니 촘촘할수록 1초에 더 많이 닿고, 더 높은 소리로 들려요. 이것이 <b>도플러 효과</b>예요.',
        s: {v: 20, f: 680, d: 0}, show: ['l', 'p'], lit: ['l', 'p'], fix: 1, ui: {ears: 1},
      },
      {
        k: '합치기', h: '앞에서는 723 Hz,<br>뒤에서는 642 Hz로 들려요', p: '사이렌은 680 Hz로 울리고 있어요. 앞에 선 사람에게는 더 높게, 뒤에 선 사람에게는 더 낮게 들려요.',
        s: {v: 20, f: 680, d: 0}, fix: 1, ui: {top: 1, men: 1, hz: 2, span: [1, -1]},
      },
      {
        k: '지나는 순간', h: '점점 커지는 것은<br>높이가 아니라 크기예요', p: '한결같이 다가오면 간격도 한결같아요. 그래서 높이는 그대로예요. 내 앞을 지나는 순간 촘촘한 물결이 성긴 물결로 바뀌면서 뚝 낮아져요.',
        s: {v: 20, f: 680, d: 0}, lit: ['l', 'p'], fix: 1, ui: {street: 1, loud: 1, snd: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => (s.v < 1 ? '멈춰 있으면 어디서나<br>원래 높이로 들려요' : `${side(s) > 0 ? '앞' : '뒤'}에 선 사람에게는<br>${num(M.heard(s.f, s.v, side(s)))} Hz로 들려요`), p: '한 사람을 눌러 듣는 자리를 바꾸고 속력도 바꿔 보세요. <b>f′ = f × 340 ÷ (340 ∓ v)</b>, 앞에서는 −, 뒤에서는 +예요.',
        s: {v: 30, f: 680, d: 0}, b: {v: 0, f: 680, d: 0}, ui: {top: 1, men: 1, hz: 2, pick: 1, snd: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '구급차 안에 탄 사람에게는<br>사이렌이 어떻게 들릴까요?', p: '구급차가 20 m/s로 달리고 있어요. 안에 탄 사람도 구급차와 함께 움직여요.',
            s: {v: 20, f: 680, d: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {top: 1}, after: {}, ask: ['더 높게 들린다', '더 낮게 들린다', '원래 높이로 들린다'], ok: 2,
            yes: '맞았어요. 원래 높이예요', yp: '사이렌과 귀가 함께 움직이니 둘 사이가 가까워지지도 멀어지지도 않아요. 도플러 효과는 소리를 내는 것과 듣는 사람 사이가 가까워지거나 멀어질 때 일어나요.',
            why: ['높게 들리는 것은 구급차가 다가오는 사람이에요.', '낮게 들리는 것은 구급차가 멀어지는 사람이에요.', ''],
          },
          {
            h: '구급차는 어느 쪽으로<br>달리고 있을까요?', p: '구급차를 가렸어요. 위에서 본 물결의 모양만 보고 맞혀 보세요.',
            s: {v: 30, f: 680, d: 0}, show: [], lit: [], keep: 1, fix: 1, ui: {top: 1, hide: 1, dir: -1}, after: {hide: 0}, ask: ['왼쪽으로 달린다', '오른쪽으로 달린다', '멈춰 있다'], ok: 0,
            yes: '맞았어요. 왼쪽이에요', yp: '물결이 촘촘한 쪽이 구급차가 달려가는 쪽이에요. 자기가 낸 물결을 쫓아가기 때문이에요.',
            why: ['', '오른쪽은 물결 사이가 넓어요. 쫓아가는 쪽일까요, 멀어지는 쪽일까요?', '멈춰 있다면 어느 쪽이나 간격이 똑같아야 해요.'],
          },
          {
            h: '640 Hz 사이렌이<br>680 Hz로 들리게 하세요', p: '구급차가 내게 다가오고 있어요. 속력을 정하고 들어 보세요.',
            s: {v: 5, f: 640, d: 0}, b: {v: 5, f: 640, d: 0}, act: 'v', show: ['l'], fix: ['f'], ui: {top: 1, span: [1], men: 1}, after: {hz: 2}, btn: '들어 보기',
            ok: m => m.s.v === 20, yes: '맞았어요. 20 m/s예요', yp: '앞쪽 물결의 파장은 (340 − 20) ÷ 640 = 0.5 m예요. 340 ÷ 0.5 = 680 Hz로 들려요.',
            no: ({s}) => `앞에서 ${num(M.heard(s.f, s.v, 1))} Hz로 들려요. ${s.v < 20 ? '더 빨리 쫓아가야 해요.' : '너무 촘촘해졌어요.'}`,
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.street) street(g, w, h, m, ui); else if (ui.ears) lanes(g, w, h, m); else above(g, w, h, m, ui);
      veil(g, A.x0, h);
      if (ui.snd) earDraw(g, m);
    },
  };

  /* ── 되돌아온 물결로 속도 재기 ── */
  const BALL = '#d9674a', OUT = C.blue, BACK = C.plum, SHOW = C.green, GHZ = [10, 24, 35], fr = s => GHZ[round(s.g)] * 1e9, ms = s => s.v / 3.6, DF = s => M.shift(fr(s), ms(s));
  const gun = (g, x, y, k, t, c = SHOW) => {
    /* 속도계: 왼쪽을 보는 통과 화면 */
    pen.line(g, [[x + 14 * k, y + 24 * k], [x - 10 * k, y + 92 * k]], '#5b6875', 5 * k); pen.line(g, [[x + 14 * k, y + 24 * k], [x + 40 * k, y + 92 * k]], '#5b6875', 5 * k); pen.line(g, [[x + 14 * k, y + 24 * k], [x + 16 * k, y + 92 * k]], '#76838f', 5 * k);
    pen.box(g, x - 26 * k, y - 21 * k, 22 * k, 42 * k, 5 * k, '#39434d'); pen.box(g, x - 30 * k, y - 17 * k, 6 * k, 34 * k, 3 * k, '#8fa3b5');
    pen.box(g, x - 8 * k, y - 27 * k, 84 * k, 54 * k, 7 * k, '#4b5865'); pen.box(g, x, y - 20 * k, 68 * k, 34 * k, 4 * k, '#132a22');
    pen.text(g, t, x + 34 * k, y - 4 * k, 25 * k, {halo: 0, c: '#7df0a8', w: 600}); if (k > .8) pen.text(g, 'km/h', x + 34 * k, y + 20 * k, 11 * k, {halo: 0, c: '#dfe6ec'});
  };
  const pitcher = (g, x, y, s) => {
    const L = (a, b, k, wd) => pen.line(g, [[x + a[0] * s, y - a[1] * s], [x + b[0] * s, y - b[1] * s]], k, wd * s);
    L([-.24, .02], [-.02, .36], '#f4f6f8', .13); L([.26, .02], [.06, .36], '#f4f6f8', .13); L([-.28, .01], [-.18, .01], '#2f3b46', .06); L([.24, .01], [.34, .01], '#2f3b46', .06);
    pen.box(g, x - .12 * s, y - .72 * s, .3 * s, .4 * s, .08 * s, '#3d74c2'); L([.14, .64], [.42, .7], '#3d74c2', .09); L([.42, .7], [.52, .62], SKIN, .07); L([-.06, .64], [-.24, .5], '#3d74c2', .09); pen.dot(g, x - .28 * s, y - .47 * s, .08 * s, '#9a5a2c');
    pen.dot(g, x + .06 * s, y - .83 * s, .11 * s, SKIN); g.beginPath(); g.arc(x + .06 * s, y - .85 * s, .12 * s, PI, 0); g.fillStyle = '#2a4f8f'; g.fill(); L([.1, .85], [.26, .85], '#2a4f8f', .04);
  };
  const ball = (g, x, y, r) => { pen.dot(g, x, y, r + max(1.2, r * .1), '#7d7466'); pen.ball(g, x, y, r, '#f6f1e2'); g.save(); g.beginPath(); g.arc(x, y, r, 0, 7); g.clip(); for (const q of [-1, 1]) { g.beginPath(); g.arc(x + q * r * 1.25, y, r * .85, 0, 7); g.strokeStyle = '#d2473a'; g.lineWidth = max(1, r * .14); g.stroke(); } g.restore(); };
  const field = (g, w, h, m) => {
    const {A, small} = m, yb = h - (small ? 26 : 62);
    pen.fade(g, 0, 0, w, yb, '#d3e7f8', '#f7fbfd'); pen.box(g, 0, yb - (small ? 34 : 84), w, small ? 34 : 84, 0, '#b9d3b2');
    for (let i = 0; i < 90; i++) { const x = A.x0 - 40 + (w - A.x0 + 40) * ((i * .6180339) % 1), y = yb - (small ? 34 : 84) - (small ? 5 : 10) - ((i * 7) % 4) * (small ? 7 : 14); pen.dot(g, x, y, small ? 2.6 : 5, ['#e8b7a4', '#b9cbe4', '#e9dcae', '#cfc2e0', '#c3dbc4'][i % 5]); }
    pen.box(g, 0, yb - (small ? 38 : 92), w, small ? 5 : 9, 0, '#8fb08c');
    pen.fade(g, 0, yb, w, h - yb, '#d9b98d', '#c9a473');
    return yb;
  };
  const radar = (g, w, h, m, o = {}) => {
    const {s, small, A, fs} = m, yb = field(g, w, h, m), k = small ? .52 : 1.05, x0 = A.x0 + (small ? 6 : 16), gx = w - (small ? 48 : 104), top = A.y0, cy = yb - (small ? 47 : 100), dir = o.away ? -1 : 1, c = small ? 74 : 150, P = small ? .22 : .2, b = dir * .3 * s.v / 144, T = 4.4, t = still ? 2.6 : m.t % T, xa = mix(x0, gx, small ? .3 : .28), xz = mix(x0, gx, small ? .74 : .76), xB = q => (o.side ? mix(x0, gx, .34) : (dir > 0 ? xa : xz) + b * c * q);
    const R = small ? 9 : 17, hw = small ? 25 : 54, yB = o.side ? q => mix(yb - 12, top + 20, q / T) : () => cy;
    if (!o.side && !o.away) pitcher(g, xa - (small ? 40 : 84), yb + (small ? 5 : 12), small ? 74 : 168);
    /* 쏜 전파는 위쪽 반, 되돌아온 전파는 아래쪽 반에 그린다 */
    const x1 = gx - 30 * k, arc = (x, up, cc, a, q) => { const d = small ? 5 : 12; g.beginPath(); if (up) { g.moveTo(x, cy - 3); g.quadraticCurveTo(x - q * d * .1, cy - hw * .6, x + q * d, cy - hw); } else { g.moveTo(x, cy + 3); g.quadraticCurveTo(x - q * d * .1, cy + hw * .6, x + q * d, cy + hw); } g.strokeStyle = cc; g.globalAlpha = a; g.lineWidth = small ? 2.4 : 4; g.lineCap = 'round'; g.stroke(); g.globalAlpha = 1; };
    for (let i = floor(t / P), n = 0; n < 80; i--, n++) {
      const te = i * P, xe = x1 - c * (t - te), tr = (x1 - xB(0) + c * te) / (c + b * c * (o.side ? 0 : 1)), xr = xB(tr) + c * (t - tr);   // tr: 공에 부딪친 때
      if (t < tr) { if (xe > x0) arc(xe, 1, OUT, .85, 1); } else if (o.back !== 0 && xr < x1) arc(xr, 0, BACK, .9, -1);
      if (xr > x1 + 40) break;
    }
    if (o.side) { pen.arrow(g, xB(0), yB(t) - R * 1.4, xB(0), yB(t) - R * 1.4 - (small ? 26 : 56), BALL, small ? 3 : 5); }
    else pen.arrow(g, xB(t) + dir * R * 1.4, cy, xB(t) + dir * (R * 1.4 + (small ? 26 : 56)), cy, BALL, small ? 3.4 : 6);
    ball(g, xB(t), yB(t), R);
    gun(g, gx, cy, k, o.q ? '?' : o.side ? '0' : num(s.v));
    if (o.lab !== 0) { const lx = mix(xB(t), x1, .5), z = small ? 13 : 16; pen.chip(g, '쏜 전파', small ? w * .56 : lx, cy - hw - (small ? 13 : 24), z, {c: OUT, W: w}); if (o.back !== 0) pen.chip(g, o.df ? `되돌아온 전파 +${round(DF(s)).toLocaleString('en-US')} Hz` : '되돌아온 전파', small ? w * .54 : lx, cy + hw + (small ? 11 : 24), z, {c: BACK, W: w}); }
    if (!small && o.back !== 0) pen.text(g, '물결의 차이는 아주 크게 부풀렸어요', w - 20, top + 6, 14, {al: 'right', c: C.soft});
  };
  /* 두 번 촘촘해지는 까닭 */
  const twice = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 6 : 16), x1 = w - (small ? 6 : 24), top = A.y0 + (small ? 2 : 10), H = h - top - (small ? 6 : 22), gap = small ? 6 : 14, hh = (H - gap * 2) / 3, b = .16, l0 = small ? 34 : 66, t = still ? 1.2 : m.t, px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#e6eefa', '#f8f6fc');
    [['속도계가 쏜 전파', 1, OUT, -1], [small ? '달려들며 받은 전파' : '공이 달려들며 받은 전파', 1 / (1 + b), '#6a55b5', -1], [small ? '달려가며 되돌린 전파' : '공이 달려가며 되돌려 보낸 전파', (1 - b) / (1 + b), BACK, 1]].forEach(([n, q, c, d], i) => {
      const y = top + i * (hh + gap), l = l0 * q, wy = y + hh * (small ? .64 : .62), xa = x0 + (small ? 12 : 26), xb = x1 - (small ? 12 : 26), am = hh * (small ? .2 : .2);
      card(g, x0, y, x1 - x0, hh); pen.text(g, n, xa, y + (small ? 14 : hh * .2), px, {al: 'left', halo: 0, w: 600, c});
      const f = x => wy - am * cos(TAU * ((x - xa) / l - d * t * .9)); pen.line(g, Array.from({length: 241}, (_, j) => { const x = mix(xa, xb, j / 240); return [x, f(x)]; }), c, small ? 2.4 : 4);
      if (i) pen.chip(g, i === 1 ? '한 번 촘촘' : '두 번 촘촘', x1 - (small ? 8 : 18), y + (small ? 14 : hh * .2), px, {al: 'right', c});
    });
  };
  /* 초음파로 피의 빠르기 */
  const beat = t => { const u = (t % 1) / 1; return u < .32 ? sin(PI * u / .32) ** 1.2 : .12 + .16 * max(0, sin(PI * (u - .4) / .5)); };
  const blood = (g, w, h, m) => {
    const {small, A} = m, top = A.y0 + (small ? 34 : 70), x0 = A.x0, W = w - x0, k = small ? .5 : 1, t = still ? .16 : m.t, v = beat(t);
    pen.fade(g, 0, 0, w, top, '#e9f1f8', '#f7fafc'); pen.fade(g, 0, top, w, h - top, '#f7d9c4', '#f0bfa6', '#e8ab93'); pen.box(g, 0, top, w, small ? 5 : 10, 0, '#efc3a4');
    /* 산처럼 휜 혈관: 왼쪽은 다가오고 오른쪽은 멀어진다 */
    const Yv = u => h - (h - top) * (.16 + .42 * sin(PI * clamp(u, 0, 1)) ** .9), X = u => x0 - 130 + (W + 200) * u, px = X(.5), R = small ? 17 : 36;
    const P = Array.from({length: 61}, (_, i) => [X(i / 60), Yv(i / 60)]);
    pen.line(g, P, '#c5685c', R * 2 + (small ? 6 : 12)); pen.line(g, P, '#f6c9c2', R * 2);
    g.save(); g.lineCap = 'butt'; for (const [a, b, c] of [[.27, .45, `rgba(214,52,40,${.45 + .5 * v})`], [.55, .73, `rgba(40,92,205,${.45 + .5 * v})`]]) pen.line(g, P.filter((_, i) => i / 60 >= a && i / 60 <= b), c, R * 1.8, [1e4]); g.restore();
    m.mem.go = still ? .3 : (m.mem.go || 0) + (m.mem.dt || 0) * (.02 + .13 * v);
    for (let i = 0; i < 30; i++) { const u = (i / 30 + m.mem.go) % 1, y = Yv(u) + ((i * 37) % 11 / 11 - .5) * R * 1.3, q = Math.atan2(Yv(u + .01) - Yv(u), X(.01) - X(0)); g.save(); g.translate(X(u), y); g.rotate(q); oval(g, 0, 0, 9 * k + 1, 5.4 * k + .8, '#b8261f'); oval(g, 0, 0, 5 * k, 2.6 * k, '#d9534a'); g.restore(); }
    /* 탐촉자와 초음파 */
    for (const q of [-1, 1]) for (let i = 0; i < 6; i++) { const u = (i / 6 + (still ? 0 : t * .5)) % 1, a = PI / 2 + q * .72, r = (small ? 12 : 26) + u * (small ? 62 : 150); g.beginPath(); g.arc(px, top, r, a - .2, a + .2); g.strokeStyle = `rgba(31,105,180,${.75 * (1 - u * .6)})`; g.lineWidth = small ? 1.8 : 3; g.stroke(); }
    pen.box(g, px - 30 * k, top - 30 * k, 60 * k, 32 * k, 7 * k, '#dfe6ee'); pen.box(g, px - 34 * k, top - 9 * k, 68 * k, 12 * k, 4 * k, '#7f93a8'); pen.box(g, px - 15 * k, top - 62 * k, 30 * k, 36 * k, 8 * k, '#f4f7fa'); g.strokeStyle = '#b4c0cb'; g.lineWidth = 1.4; g.beginPath(); g.roundRect(px - 15 * k, top - 62 * k, 30 * k, 36 * k, 8 * k); g.stroke();
    g.beginPath(); g.moveTo(px, top - 62 * k); g.bezierCurveTo(px, top - 88 * k, px + 60 * k, top - 84 * k, px + 120 * k, top - 58 * k); g.bezierCurveTo(px + 170 * k, top - 36 * k, px + 220 * k, top - 52 * k, w + 10, top - 30 * k); g.strokeStyle = '#8b97a2'; g.lineWidth = 6 * k; g.stroke();
    const f = small ? 13 : 16; pen.chip(g, small ? '다가오는 피' : '다가오는 피: 진동수가 높아져요', small ? w * .23 : X(.33), top + (small ? 21 : 44), f, {c: '#c22f24', W: w}); pen.chip(g, small ? '멀어지는 피' : '멀어지는 피: 낮아져요', small ? w * .77 : X(.71), top + (small ? 21 : 44), f, {c: '#2a5cc8', W: w});
    if (!small) pen.chip(g, '초음파', px - 46, top - 34, f, {al: 'right', c: WAVE});
  };
  /* 멀어지는 은하의 빛: 어두운 선이 붉은 쪽으로 */
  const HUE = [[90, 60, 190], [52, 92, 220], [30, 160, 215], [58, 178, 90], [240, 214, 60], [240, 140, 40], [214, 48, 40], [150, 20, 24]];
  const star = (g, w, h, m) => {
    const {small, A} = m, x0 = A.x0 + (small ? 8 : 20), x1 = w - (small ? 8 : 26), top = A.y0 + (small ? 2 : 12), H = h - top - (small ? 6 : 22), gap = small ? 8 : 18, hh = (H - gap) / 2, k = still ? 1 : clamp((m.t - .7) / 2.2, 0, 1), px = small ? 13 : 16;
    pen.fade(g, 0, 0, w, h, '#cdd6f2', '#eceafa');
    for (let i = 0; i < 50; i++) pen.dot(g, (i * 137.5 + 30) % w, (i * 71.3 + 9) % h, i % 4 ? 1.2 : 2.1, 'rgba(255,255,255,.9)');
    [['가까이 있는 별', 0], ['빠르게 멀어지는 은하', 1]].forEach(([n, far], i) => {
      const y = top + i * (hh + gap), sx = x0 + (small ? 76 : 190), ex = x1 - (small ? 10 : 24), by = y + hh * (small ? .4 : .36), bh = hh * (small ? .42 : .42), cx = x0 + (small ? 38 : 92), cy = y + hh * (small ? .6 : .58);
      card(g, x0, y, x1 - x0, hh); pen.text(g, n, small ? x0 + 10 : sx, y + (small ? 13 : hh * .18), px, {al: 'left', halo: 0, w: 600});
      if (far) { g.save(); g.translate(cx, cy); g.rotate(-.5); const s = g.createRadialGradient(0, 0, 0, 0, 0, small ? 28 : 66); s.addColorStop(0, '#fff2cf'); s.addColorStop(.3, 'rgba(240,170,150,.85)'); s.addColorStop(1, 'rgba(150,130,210,0)'); g.scale(1, .46); pen.dot(g, 0, 0, small ? 28 : 66, s); for (const q of [0, PI]) { g.beginPath(); for (let a = 0; a < 4.2; a += .2) { const r = (small ? 4 : 9) + a * (small ? 5.4 : 13), X = cos(a + q) * r, Y = sin(a + q) * r; a ? g.lineTo(X, Y) : g.moveTo(X, Y); } g.strokeStyle = 'rgba(140,110,190,.7)'; g.lineWidth = small ? 2.4 : 5; g.stroke(); } g.restore(); pen.arrow(g, cx - (small ? 8 : 20), cy + (small ? 25 : 58), cx + (small ? 24 : 52), cy + (small ? 25 : 58), BALL, small ? 2.6 : 5); }
      else { const s = g.createRadialGradient(cx, cy, 0, cx, cy, small ? 25 : 58); s.addColorStop(0, '#fff'); s.addColorStop(.3, '#ffe08a'); s.addColorStop(1, 'rgba(255,200,80,0)'); pen.dot(g, cx, cy, small ? 25 : 58, s); pen.dot(g, cx, cy, small ? 9 : 21, '#ffd35c'); }
      const s = g.createLinearGradient(sx, 0, ex, 0); HUE.forEach((c, j) => s.addColorStop(j / (HUE.length - 1), `rgb(${c})`)); pen.box(g, sx, by, ex - sx, bh, 4, s);
      for (const u of [.14, .33, .4, .7]) { const X = v => mix(sx, ex, v), a = X(u), b = X(u + (far ? .11 * (1 + u * .5) * k : 0)); if (far) pen.line(g, [[a, by], [a, by + bh]], 'rgba(255,255,255,.55)', small ? 1.4 : 2, [4, 4]); pen.line(g, [[b, by], [b, by + bh]], '#1b1522', small ? 2.6 : 5); }
      if (far && k > .9) pen.text(g, '붉은 쪽으로 옮겨 갔어요', ex, by + bh + hh * (small ? .1 : .11), px, {al: 'right', halo: 0, w: 600, c: '#b8322a'});
      else if (!far && !small) { pen.text(g, '높은 진동수', sx, by + bh + hh * .11, 15, {al: 'left', halo: 0, c: C.soft}); pen.text(g, '낮은 진동수', ex, by + bh + hh * .11, 15, {al: 'right', halo: 0, c: C.soft}); }
    });
  };

  const meter = {
    k: '속도 재기', nick: '되돌아온 물결',
    s: {v: 144, g: 1}, b: {v: 144, g: 1}, act: 'v', cols: '1.1fr 1.2fr 1.1fr',
    n: {
      v: {i: 1, at: [0, 0], n: '공의 속력', u: 'km/h', min: 36, max: 162, step: 18, x0: 0, c: BALL, t: '#b5482d'},
      g: {i: 1, at: [0, 1], n: '쏜 전파의 진동수 (GHz)', opts: ['10', '24', '35'], c: OUT},
      d: {at: [1, .5], n: '되돌아온 진동수의 차이', u: 'Hz', c: BACK, fmt: x => round(x).toLocaleString('en-US'), f: DF, lo: () => 0, hi: s => M.shift(fr(s), 45) * 1.1, e: s => `2 × ${tint('#b5482d', trim(ms(s), 1) + ' m/s')} × ${tint(OUT, GHZ[round(s.g)] + '0억')} ÷ 3억`},
      w: {at: [2, .5], n: '화면에 뜨는 속력', u: 'km/h', c: SHOW, f: s => M.speed(DF(s), fr(s)) * 3.6, lo: () => 0, e: s => `차이 ${tint(BACK, round(DF(s)).toLocaleString('en-US') + ' Hz')}로 셈해요`},
    },
    l: [['v', 'd', '달려들수록 더 촘촘해요'], ['g', 'd'], ['d', 'w', '거꾸로 셈해요']],
    enter(m) { hush(); m.mem.go = 0; m.mem.dt = 0; },
    tick(m, e) { m.mem.dt = e; if (m.ui.blood) swish(beat(m.t)); },
    knobs: m => (m.ui.snd ? [ear(m)] : []),
    drop(m, id) { if (id === 'snd') toggle(); },
    steps: [
      {
        k: '예상', h: '속도계는 날아오는 공에<br>전파를 쏘아요. 무엇을 볼까요?', p: '전파도 물결이에요. 공에 부딪친 전파는 속도계로 되돌아와요.',
        s: {v: 144, g: 1}, show: [], fix: 1, ui: {ball: 1, back: 0, q: 1}, ask: ['되돌아온 전파의 진동수', '되돌아온 전파의 세기', '되돌아온 전파의 빠르기'],
        a: {h: '되돌아온 전파는<br>더 촘촘해져 있어요', show: [], ui: {ball: 1}, p: ['맞아요. 공이 달려오면서 되돌려 보낸 물결은 쏜 물결보다 촘촘해요. 진동수가 높아진 거예요.', '세기는 공의 크기나 거리에 따라서도 달라져요. 속력을 알려 주는 것은 물결의 간격이에요.', '전파의 빠르기는 언제나 1초에 30만 km예요. 달라지는 것은 물결의 간격이에요.']},
      },
      {
        k: '두 번', h: '공에 부딪치면<br>두 번 촘촘해져요', p: '달려들며 물결을 받으니 한 번, 달려가며 되돌려 보내니 또 한 번이에요. 그래서 진동수의 차이가 2배로 나요.',
        s: {v: 144, g: 1}, show: ['d'], lit: ['v', 'd'], fix: 1, ui: {two: 1},
      },
      {
        k: '속력', h: '6,400 Hz 차이가 나면<br>시속 144 km예요', p: '쏜 전파는 1초에 240억 번 떨어요. 그 가운데 6,400번이 늘어난 것을 속도계가 알아채고 공의 속력으로 바꾸어 보여 줘요.',
        s: {v: 144, g: 1}, fix: 1, ui: {ball: 1, df: 1},
      },
      {
        k: '피', h: '초음파로 피가 흐르는<br>빠르기를 재요', p: '피 속의 적혈구가 초음파를 되돌려 보내요. 병원에서는 흔히 다가오는 피를 빨강, 멀어지는 피를 파랑으로 칠해 보여 줘요. 심장이 뛸 때마다 빨라져요.',
        s: {v: 144, g: 1}, show: [], lit: [], fix: 1, ui: {blood: 1, snd: 1},
      },
      {
        k: '별빛', h: '멀어지는 은하의 빛은<br>붉은 쪽으로 옮겨 가요', p: '빛도 물결이라 멀어지면 진동수가 낮아져요. 별빛 속 어두운 선이 얼마나 옮겨 갔는지 보면 은하가 다가오는지 멀어지는지 알 수 있어요.',
        s: {v: 144, g: 1}, show: [], lit: [], fix: 1, ui: {star: 1},
      },
      {
        k: '바꿔 보기', free: 1, h: ({s}) => `시속 ${num(s.v)} km인 공은<br>${round(DF(s)).toLocaleString('en-US')} Hz 높여서 되돌려요`, p: '공의 속력과 전파의 진동수를 바꿔 보세요. 어떤 전파를 써도 화면에는 같은 속력이 떠요.',
        s: {v: 90, g: 1}, b: {v: 144, g: 1}, ui: {ball: 1, df: 1},
      },
      {
        k: '문제', tasks: [
          {
            h: '타자가 친 공이 멀어져요.<br>되돌아온 전파는 어떨까요?', p: '속도계는 그대로 두고, 공이 속도계에서 멀어지는 쪽으로 날아가요.',
            s: {v: 144, g: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {ball: 1, away: 1, back: 0, q: 1}, after: {back: 1, q: 0}, ask: ['진동수가 높아진다', '진동수가 낮아진다', '그대로 돌아온다'], ok: 1,
            yes: '맞았어요. 진동수가 낮아져요', yp: '공이 달아나며 되돌려 보내니 물결이 성겨져요. 낮아진 만큼으로도 속력을 똑같이 셈할 수 있어요.',
            why: ['높아지는 것은 공이 다가올 때예요.', '', '움직이는 공에 부딪친 물결은 간격이 달라져요.'],
          },
          {
            h: '차이가 4,000 Hz가 되는<br>공의 속력을 찾아보세요', p: '24 GHz 전파로 재고 있어요. 144 km/h에서는 6,400 Hz였어요.',
            s: {v: 144, g: 1}, b: {v: 144, g: 1}, show: [], fix: ['g'], ui: {ball: 1, q: 1}, after: {q: 0, df: 1}, btn: '재어 보기',
            ok: m => m.s.v === 90, yes: '맞았어요. 시속 90 km예요', yp: '차이는 속력에 비례해요. 6,400 Hz가 4,000 Hz로 ⅝가 됐으니 144 km/h의 ⅝인 90 km/h예요.',
            no: ({s}) => `차이가 ${round(DF(s)).toLocaleString('en-US')} Hz예요. ${s.v > 90 ? '더 느려야 해요.' : '더 빨라야 해요.'}`,
          },
          {
            h: '공이 위로 똑바로 솟으면<br>속도계에는 얼마가 뜰까요?', p: '타자가 친 공이 시속 144 km로 솟았어요. 속도계에 다가오지도 멀어지지도 않아요.',
            s: {v: 144, g: 1}, show: [], lit: [], keep: 1, fix: 1, ui: {ball: 1, side: 1, back: 0, q: 1}, after: {back: 1, q: 0}, ask: ['144보다 크게 나온다', '144가 그대로 나온다', '거의 0이 나온다'], ok: 2,
            yes: '맞았어요. 거의 0이에요', yp: '가까워지거나 멀어지는 만큼만 간격이 달라져요. 그래서 야구장에서는 속도계를 포수 뒤처럼 공이 날아오는 방향에 두어요.',
            why: ['물결이 더 촘촘해지려면 공이 속도계 쪽으로 다가와야 해요.', '속도계는 공이 얼마나 다가오는지만 알 수 있어요.', ''],
          },
        ],
      },
    ],
    draw(g, w, h, m) {
      const {ui, A} = m;
      if (ui.two) twice(g, w, h, m); else if (ui.blood) blood(g, w, h, m); else if (ui.star) star(g, w, h, m); else radar(g, w, h, m, ui);
      veil(g, A.x0, h);
      if (ui.snd) earDraw(g, m);
    },
  };
  Flow.add('M33-01', {parts: [pass, meter]});
})();
