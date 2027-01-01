/* 물리 실험실 실험 한 편의 틀.
   위에는 움직이는 장면(캔버스), 아래에는 노선: 바꾸는 값에서 변하는 값까지 이어진 선.
   실험마다 <ID>-scene.js 에 정거장(n), 선(l), 이해하는 순서(steps), 장면(draw)만 적는다. 쓰는 법은 kit/GUIDE.md
   첫 화면(physics/home.js)도 같은 장면과 노선을 줄여서 쓴다. */
(function () {
  'use strict';
  const {min, max, abs, round, PI, sin, cos, hypot, atan2} = Math;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wide = matchMedia('(min-width:1000px)');
  const C = {
    ink: '#23303b', soft: '#566472', mute: '#8b97a2', line: '#d5dde3',
    blue: '#2360c4', plum: '#a03a94', orange: '#d9640c', orangeT: '#b34f05', green: '#1f7f4c', red: '#c23a2b',
  };
  const FONT = '"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif';
  const NS = 'http://www.w3.org/2000/svg';
  const $ = i => document.getElementById(i);
  const el = (t, a = {}, h) => {
    const e = document.createElement(t);
    for (const k in a) e.setAttribute(k, a[k]);
    if (h != null) e.innerHTML = h;
    return e;
  };
  const clamp = (v, a, b) => max(a, min(b, v));
  const mix = (a, b, k) => a + (b - a) * k;
  const dpr = () => min(2, devicePixelRatio || 1);

  /* ── 펜: 장면을 그리는 도구 ── */
  const pen = {
    F: (px, w = 500) => `${w} ${px}px ${FONT}`,
    line(g, p, c, w = 2, dash) {
      g.beginPath();
      p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.strokeStyle = c;
      g.lineWidth = w;
      g.lineCap = dash ? 'butt' : 'round';
      g.lineJoin = 'round';
      g.setLineDash(dash || []);
      g.stroke();
      g.setLineDash([]);
    },
    area(g, p, c) {
      g.beginPath();
      p.forEach((q, i) => (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])));
      g.closePath();
      g.fillStyle = c;
      g.fill();
    },
    box(g, x, y, w, h, r, c) {
      g.beginPath();
      g.roundRect(x, y, w, h, r);
      g.fillStyle = c;
      g.fill();
    },
    dot(g, x, y, r, c) {
      g.beginPath();
      g.arc(x, y, r, 0, 7);
      g.fillStyle = c;
      g.fill();
    },
    /* o: al 맞춤, w 굵기, c 색, halo 흰 테두리 두께(0 이면 없음), hc 테두리 색 */
    text(g, t, x, y, px, o = {}) {
      g.font = pen.F(px, o.w);
      g.textAlign = o.al || 'center';
      g.textBaseline = 'middle';
      if (o.halo !== 0) {
        g.lineJoin = 'round';
        g.strokeStyle = o.hc || 'rgba(255,255,255,.92)';
        g.lineWidth = o.halo || 5;
        g.strokeText(t, x, y);
      }
      g.fillStyle = o.c || C.ink;
      g.fillText(t, x, y);
      return g.measureText(t).width;
    },
    wide(g, t, px, w = 600) { g.font = pen.F(px, w); return g.measureText(t).width; },
    /* 흰 바탕 글자표. o.W(화면 폭)를 주면 가장자리 밖으로 나가지 않는다 */
    chip(g, t, x, y, px, o = {}) {
      const w = pen.wide(g, t, px, o.w || 600) + px * 1.1, h = px * 1.75;
      let X = o.al === 'left' ? x : o.al === 'right' ? x - w : x - w / 2;
      if (o.W) X = clamp(X, 6, o.W - w - 6);
      g.save();
      g.shadowColor = 'rgba(30,50,70,.18)';
      g.shadowBlur = 6;
      g.shadowOffsetY = 1.5;
      pen.box(g, X, y - h / 2, w, h, h * .26, o.bg || '#fff');
      g.restore();
      g.textAlign = 'left';
      g.textBaseline = 'middle';
      g.fillStyle = o.c || C.ink;
      g.fillText(t, X + px * .55, y + .5);
      return {x: X, w, h};
    },
    arrow(g, x1, y1, x2, y2, c, w = 5) {
      const L = hypot(x2 - x1, y2 - y1);
      if (L < 3) return;
      const a = atan2(y2 - y1, x2 - x1), h = min(L, w * 3), q = h * .62;
      pen.line(g, [[x1, y1], [x2 - cos(a) * h * .8, y2 - sin(a) * h * .8]], c, w);
      pen.area(g, [[x2, y2], [x2 - cos(a) * h + sin(a) * q, y2 - sin(a) * h - cos(a) * q], [x2 - cos(a) * h - sin(a) * q, y2 - sin(a) * h + cos(a) * q]], c);
    },
    /* 길이를 재는 자: 양 끝에 짧은 금 */
    span(g, x1, y1, x2, y2, c, w = 2.5, k = 6) {
      const a = atan2(y2 - y1, x2 - x1), u = sin(a) * k, v = cos(a) * k;
      pen.line(g, [[x1, y1], [x2, y2]], c, w);
      pen.line(g, [[x1 - u, y1 + v], [x1 + u, y1 - v]], c, w);
      pen.line(g, [[x2 - u, y2 + v], [x2 + u, y2 - v]], c, w);
    },
    ball(g, x, y, r, c, a = 1) {
      g.save();
      g.globalAlpha *= a;
      const s = g.createRadialGradient(x - r * .38, y - r * .42, r * .08, x, y, r * 1.05);
      s.addColorStop(0, '#fff');
      s.addColorStop(.32, c);
      s.addColorStop(1, c);
      pen.dot(g, x, y, r, s);
      g.restore();
    },
    /* 위에서 아래로 색이 바뀌는 바탕 */
    fade(g, x, y, w, h, ...cs) {
      const s = g.createLinearGradient(0, y, 0, y + h);
      cs.forEach((c, i) => s.addColorStop(i / (cs.length - 1), c));
      g.fillStyle = s;
      g.fillRect(x, y, w, h);
    },
    /* 끌 수 있는 손잡이. dir: 'x' 좌우, 'y' 위아래, 각도(라디안)도 된다 */
    knob(g, x, y, c, dir, hot, r = 13) {
      const R = r + (hot ? 2.5 : 0);
      g.save();
      g.shadowColor = 'rgba(20,40,60,.3)';
      g.shadowBlur = 7;
      g.shadowOffsetY = 2;
      pen.dot(g, x, y, R, '#fff');
      g.restore();
      g.beginPath();
      g.arc(x, y, R - 1.5, 0, 7);
      g.strokeStyle = c;
      g.lineWidth = 3.5;
      g.stroke();
      const a = dir === 'y' ? PI / 2 : dir === 'x' ? 0 : dir;
      for (const z of [a, a + PI]) {
        g.save();
        g.translate(x, y);
        g.rotate(z);
        pen.area(g, [[r * .56, 0], [r * .16, -r * .32], [r * .16, r * .32]], c);
        g.restore();
      }
    },
  };

  /* ── 말: 숫자와 「몇 배」 ── */
  const num = (v, d = 0) => (abs(v) < .5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−');
  /* 끝이 0 이면 떼고 적는다: 10.0 → 10 */
  const trim = (v, d = 1) => (d ? num(v, d).replace(/\.?0+$/, '') : num(v));
  /* 처음의 몇 배인지 */
  const times = k => (k < .01 ? '거의 0' : abs(k - 1) < .005 ? '그대로' : abs(k - .5) < .004 ? '절반' : +k.toFixed(k < 9.95 ? 2 : 0) + '배');
  /* 제곱근 기호 */
  const rt = t => `<span class="rt"><span class="sr">루트 </span>${t}</span>`;
  const tint = (c, t) => `<i style="color:${c}">${t}</i>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
  /* √2 나 √(2mE) 의 근호는 한글 글꼴에서 떨어져 보이므로 줄이 이어진 근호로 바꾼다 */
  const roots = t => {
    for (let i = t.indexOf('√'); i >= 0; i = t.indexOf('√')) {
      let j = i + 1, k;
      if (t[j] === '(') {
        for (let d = 0; j < t.length; j++) if (t[j] === '(') d++; else if (t[j] === ')' && !--d) break;
        k = t.slice(i + 2, j++);
      } else {
        while (/[\d.]/.test(t[j] || '')) j++;
        k = t.slice(i + 1, j);
      }
      t = t.slice(0, i) + rt(k) + t.slice(j);
    }
    return t;
  };
  /* 10⁻¹⁵ 같은 지수와 V₀ 같은 아래 숫자는 글꼴마다 크기가 달라서 위·아래 첨자로 바꾼다. m/s² 은 그대로 둔다.
     sin 60° 와 30°로, 6 m 는 줄 끝에서 갈라지지 않게 붙인다. 막대가 움직이는 사이에 나오는 긴 소수는 줄인다 */
  const raise = t => roots(t.replace(/\d+\.\d{6,}/g, v => `${+(+v).toFixed(v < 1 ? 2 : 1)}`)).replace(/\b(sin|cos|tan) (?=[\dθ<])/g, '$1\u00a0').replace(/[°%](?=[가-힣])/g, '$&\u2060').replace(/[⁰¹²³⁴-⁹⁻⁺ⁿ]*[⁰⁴-⁹⁻⁺ⁿ][⁰¹²³⁴-⁹⁻⁺ⁿ]*/g, q => `<sup>${[...q].map(c => '0123456789−+n'['⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺ⁿ'.indexOf(c)]).join('')}</sup>`)
    .replace(/[₀-₉]+/g, q => `<sub>${[...q].map(c => '₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).join('')}</sub>`)
    .replace(/([\d⁰¹²³⁴-⁹]|<\/sup>) (?=(?:[pnμµmkMG]?(?:m|g|s|eV|J|V|A|W|T|N|Ω|C|F|H|Hz|L|Pa)|cm|초|K|°C|AU)(?![A-Za-z]))/g, '$1\u00a0').replace(/\(g = (?=\d)/g, '(g\u00a0=\u00a0');

  /* ── 실험 하나의 상태 ──
     m.s 지금 값, m.b 처음 값(회색), m.act 지금 바꾸는 값, m.ui 장면에서 켜 둔 것, m.mem 장면이 기억하는 것 */
  function mount(X, o = {}) {
    const m = {
      X, s: {...X.s, ...o.s}, b: {...X.b}, act: X.act, show: null, lit: null, ui: {}, t: 0, run: true,
      w: 0, h: 0, dirty: true, tw: null, hot: null, hold: null, mem: {},
    };
    m.val = (id, s = m.s) => { const n = X.n[id]; return n.i ? s[id] : n.f(s); };
    /* 이 정거장이 지금 바꾸는 값의 영향을 받는가 */
    m.dep = (id, a = m.act) => {
      if (id === a) return true;
      const n = X.n[id], A = X.n[a];
      if (n.i || !A) return false;
      const at = A.opts ? A.opts.map((_, i) => i) : [...Array(25)].map((_, i) => A.min + (A.max - A.min) * i / 24);
      const v = at.map(q => +n.f({...m.s, [a]: q}));
      return max(...v) - min(...v) > 1e-6 * max(1, abs(v[0]));
    };
    m.set = (v, act) => { Object.assign(m.s, v); if (act) m.act = act; m.tw = null; m.live = 2.5; m.dirty = true; };
    /* 부드럽게 바꾸기 */
    m.to = (v, ms = 650) => {
      m.live = 2.5;
      const a = {};
      for (const k in v) if (m.s[k] !== v[k]) a[k] = [m.s[k], v[k]];
      if (still || !ms) { Object.assign(m.s, v); m.dirty = true; return; }
      m.tw = {a, t: 0, ms};
    };
    m.tick = e => {
      if (m.tw) {
        const w = m.tw;
        w.t += e * 1000;
        const k = min(1, w.t / w.ms), q = k < .5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2;
        for (const i in w.a) {
          const [a, b] = w.a[i];
          m.s[i] = typeof b === 'number' && typeof a === 'number' && !(X.n[i] && X.n[i].opts) && k < 1 ? mix(a, b, q) : b;
        }
        if (k === 1) m.tw = null;
        m.dirty = true;
      }
      /* 움직임 줄이기를 켠 기기에서는 값을 바꾼 뒤 잠깐만 움직인다 */
      if (still) {
        m.live = max(0, (m.live ?? 2.5) - e);
        if (!m.live && !m.hold) e = 0;
      }
      if (m.run) m.t += e;
      if (X.tick) X.tick(m, e);
    };
    return m;
  }

  /* ── 장면 캔버스: 크기 맞추기와 끌기 ── */
  function Stage(cv, m, o = {}) {
    const X = m.X, g = cv.getContext('2d');
    const paint = () => {
      const q = dpr(), w = cv.clientWidth, h = cv.clientHeight;
      if (!w || !h) return;
      if (cv.width !== round(w * q) || cv.height !== round(h * q)) { cv.width = round(w * q); cv.height = round(h * q); }
      g.setTransform(q, 0, 0, q, 0, 0);
      m.w = w;
      m.h = h;
      m.q = q;
      m.small = w < 700;
      m.fs = m.small ? (w > 520 ? 15 : 13.5) : 16;
      /* 글에 가리지 않는 자리 */
      m.A = o.area ? o.area(w, h) : {x0: 0, y0: 0, x1: w, y1: h};
      X.draw(g, w, h, m);
    };
    const at = e => { const b = cv.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const near = (x, y) => {
      let r = null, d0 = 99;
      for (const k of X.knobs ? X.knobs(m) : []) {
        const d = k.w ? (abs(x - k.x) < k.w && abs(y - k.y) < k.h ? 0 : 99) : hypot(x - k.x, y - k.y);
        if (d < (k.r || 30) && d < d0) { d0 = d; r = k; }
      }
      return r;
    };
    cv.addEventListener('touchstart', e => { if (near(...at(e.touches[0]))) e.preventDefault(); }, {passive: false});
    cv.addEventListener('pointerdown', e => {
      const p = at(e), k = near(...p);
      if (!k) return;
      m.hold = k.id;
      m.off = [p[0] - k.x, p[1] - k.y];
      m.used = true;
      cv.setPointerCapture(e.pointerId);
      cv.style.cursor = 'grabbing';
      if (X.grab) X.grab(m, k.id, p);
      m.dirty = true;
    });
    cv.addEventListener('pointermove', e => {
      const p = at(e);
      if (m.hold) {
        if (X.pull) X.pull(m, m.hold, p[0] - m.off[0], p[1] - m.off[1]);
        m.dirty = true;
      } else {
        const k = near(...p);
        m.hot = k && k.id;
        cv.style.cursor = k ? 'grab' : '';
      }
    });
    for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, () => {
      if (!m.hold) return;
      const k = m.hold;
      m.hold = null;
      cv.style.cursor = '';
      if (X.drop) X.drop(m, k);
      m.dirty = true;
    });
    cv.addEventListener('pointerleave', () => { m.hot = null; });
    return paint;
  }

  /* ── 작은 그래프: 가로축은 언제나 지금 바꾸는 값 ── */
  function mini(cv, m, id) {
    const q = dpr(), w = cv.clientWidth, h = cv.clientHeight;
    if (!w) return;
    if (cv.width !== round(w * q) || cv.height !== round(h * q)) { cv.width = round(w * q); cv.height = round(h * q); }
    const g = cv.getContext('2d'), X = m.X, n = X.n[id], A = X.n[m.act];
    g.setTransform(q, 0, 0, q, 0, 0);
    g.clearRect(0, 0, w, h);
    /* 식이 길어서 자리가 거의 안 남으면 그리지 않는다 */
    if (w < 60) return;
    if (n.pic && n.pic(g, w, h, m) !== false) return;
    if (!A) return;
    const on = m.dep(id), c = on ? (n.col ? n.col(m.s) : n.c) : C.mute, P = {l: 7, r: 8, t: 8, b: 8}, W = w - P.l - P.r, H = h - P.t - P.b;
    const f = v => +n.f({...m.s, [m.act]: v});
    if (A.opts) {
      const v = A.opts.map((_, i) => f(i)), hi = max(...v.map(abs), 1e-9) * 1.04, bw = min(34, W / A.opts.length * .5), z = h - P.b - 14, names = A.short || A.opts, fit = names.every(t => pen.wide(g, t, 13) < W / v.length - 3);
      pen.line(g, [[P.l, z], [w - P.r, z]], C.line, 1.6);
      v.forEach((k, i) => {
        const x = P.l + W * (i + .5) / v.length, y = max(2, (z - P.t + 4) * max(0, k) / hi), me = i === m.s[m.act];
        pen.box(g, x - bw / 2, z - y, bw, y, 3, me ? c : '#cfd8df');
        if (fit) pen.text(g, names[i], x, h - 9, 13, {halo: 0, c: me ? C.ink : C.soft, w: me ? 600 : 400});
      });
      return;
    }
    const x0 = A.x0 ?? (A.max > 0 ? 0 : A.min), x1 = A.max, N = 60, v = [];
    for (let i = 0; i <= N; i++) { const a = x0 + (x1 - x0) * i / N; v.push([a, f(a)]); }
    const B = +n.f(m.b), vs = v.map(k => k[1]).filter(isFinite);
    const lo = n.lo ? n.lo(m.s) : min(0, ...vs) * 1.1, hi = n.hi ? n.hi(m.s) : max(...vs, B, lo + 1e-9) * 1.1;
    const x = a => P.l + W * (a - x0) / (x1 - x0), y = k => h - P.b - H * (clamp(k, lo, hi) - lo) / (hi - lo);
    if (n.under) n.under(g, x, y, w, h, m);
    pen.line(g, [[x(max(0, x0)), P.t - 3], [x(max(0, x0)), h - P.b]], C.line, 1.6);
    pen.line(g, [[P.l, y(0)], [w - P.r, y(0)]], C.line, 1.6);
    pen.line(g, v.filter(k => isFinite(k[1])).map(k => [x(k[0]), y(k[1])]), c, on ? 3 : 2.4);
    const a = m.s[m.act], Y = y(f(a));
    if (on) pen.line(g, [[x(a), Y], [x(a), y(0)]], c, 1.2, [3, 3]);
    if (m.act in m.b && (abs(m.b[m.act] - a) > 1e-9 || abs(B - f(a)) > 1e-9)) {
      pen.dot(g, x(m.b[m.act]), y(B), 4.2, '#fff');
      g.strokeStyle = '#7c8893';
      g.lineWidth = 2;
      g.stroke();
    }
    pen.dot(g, x(a), Y, 7, '#fff');
    pen.dot(g, x(a), Y, 5.2, c);
  }

  /* ── 노선: 정거장과 선 ──
     o.flat 은 첫 화면의 한 줄짜리, o.touch(id) 는 막대를 만졌을 때 */
  function Line(host, m, o = {}) {
    const X = m.X, N = {}, pre = o.pre || 'v', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('aria-hidden', 'true');
    host.innerHTML = '';
    host.style.setProperty('--cols', X.cols || '');
    host.append(svg);
    for (const id in X.n) {
      const n = X.n[id], [a, b] = n.at, half = b === .5, many = X.l.filter(k => k[0] === id).length > 1;
      const d = el('div', {
        class: `n ${n.i ? 'in' : 'out'}${half ? ' mid' : ''}${many ? ' fk' : ''}`,
        style: `--c:${n.t || n.c};--gc:${a + 1};--gr:${half ? '1/3' : b + 1};--nr:${a + 1};--nc:${half ? '1/3' : b + 1}`,
      });
      const inf = el('div', {class: 'if'});
      d.append(el('i', {class: 'st'}), inf);
      const slide = n.i && !n.opts;
      inf.append(el(slide ? 'label' : 'span', slide ? {class: 'nm', for: `${pre}-${id}`} : {class: 'nm', id: `${pre}-${id}-t`}, typeof n.n === 'function' ? n.n(m.s) : n.n));
      const v = el('div', {class: 'vl'}, n.opts ? '' : `<b></b><span>${n.u || ''}</span><em></em>`), ob = [];
      inf.append(v);
      let ip = null, mg = null, eq = null;
      const use = x => { if (o.touch) o.touch(id); m.set({[id]: x}, id); };
      if (n.opts) {
        const w = el('div', {class: n.opts.length > 2 && n.opts.join('').length > 6 ? 'sw lg' : 'sw', role: 'group', 'aria-labelledby': `${pre}-${id}-t`});
        n.opts.forEach((t, i) => {
          const k = el('button', {type: 'button'}, t);
          k.onclick = () => use(i);
          w.append(k);
          ob.push(k);
        });
        v.append(w);
      } else if (n.i) {
        const r = el('div', {class: 'rg'}, '<u></u>');
        ip = el('input', {type: 'range', id: `${pre}-${id}`, min: n.min, max: n.max, step: n.step});
        if (n.track) ip.style.setProperty('--tk', n.track);
        ip.oninput = () => use(+ip.value);
        r.append(ip);
        inf.append(r);
      } else if (!o.flat) {
        eq = el('p', {class: 'eq'});
        inf.append(eq);
        /* plain 정거장은 작은 그래프를 그리지 않는다 */
        if (!n.plain) { mg = el('canvas', {class: 'mg', 'aria-hidden': 'true'}); d.append(mg); }
      }
      host.append(d);
      N[id] = {d, nm: inf.firstChild, v: v.querySelector('b'), u: v.querySelector('span'), k: v.querySelector('em'), ip, mg, eq, ob, st: d.querySelector('.st'), n};
    }
    const L = X.l.map(([a, b, t, w]) => {
      const [p, f, x] = ['path', 'path', 'text'].map(k => document.createElementNS(NS, k));
      p.setAttribute('class', 'ln');
      f.setAttribute('class', 'fl');
      x.setAttribute('class', 'why');
      svg.append(p, f, x);
      return {a, b, t, w, p, f, x};
    });
    const layout = () => {
      const B = host.getBoundingClientRect();
      if (!B.width) return;
      svg.setAttribute('width', B.width);
      svg.setAttribute('height', B.height);
      svg.setAttribute('viewBox', `0 0 ${B.width} ${B.height}`);
      const W = o.flat || wide.matches;
      const at = id => { const r = N[id].st.getBoundingClientRect(); return [r.left - B.left + r.width / 2, r.top - B.top + r.height / 2]; };
      for (const k of L) {
        const [x1, y1] = at(k.a), [x2, y2] = at(k.b), head = X.n[k.a].at[1] === .5 || k.a === X.fork;
        let d, tx, ty;
        if (o.flat && abs(x1 - x2) > 2 && abs(y1 - y2) > 2) {
          /* 폰의 첫 화면: 아래로 내려간 뒤 옆으로. 글자와 막대를 가로지르지 않는다 */
          d = `M${x1} ${y1}V${y2}H${x2}`;
        } else if (W && !(o.flat && abs(x1 - x2) < 2)) {
          if (abs(y1 - y2) < 2) {
            d = `M${x1} ${y1}H${x2}`;
            tx = (x1 + x2) / 2;
          } else {
            const q = max(x1, x2 - (o.flat ? (head ? 96 : 120) : 88)), z = (x2 - q) * .55;
            d = `M${x1} ${y1}H${q}C${q + z} ${y1} ${x2 - z} ${y2} ${x2} ${y2}`;
            tx = (x1 + q) / 2;
          }
          ty = y1;
        } else if (abs(x1 - x2) < 2) {
          d = `M${x1} ${y1}V${y2}`;
        } else {
          const q = max(y1, y2 - 46);
          d = `M${x1} ${y1}V${q}C${x1} ${q + 38} ${x2} ${y2 - 38} ${x2} ${y2}`;
        }
        k.p.setAttribute('d', d);
        k.f.setAttribute('d', d);
        k.x.textContent = '';
        k.wide = W && !o.flat && k.t && abs(x2 - x1) > 150;
        if (k.wide) {
          if (typeof k.t === 'string') k.x.textContent = k.t;
          k.x.setAttribute('x', tx);
          k.x.setAttribute('y', ty - 13);
        }
      }
      /* 합쳐지는 노선이 작은 그래프 위를 지나가면 그 앞에서 그래프를 끝낸다 */
      for (const id in N) {
        const {d, mg} = N[id];
        if (!mg) continue;
        mg.style.width = '';
        const c = mg.getBoundingClientRect(), R = d.getBoundingClientRect(), top = c.top - B.top - 4, bot = c.bottom - B.top + 2, l = R.left - B.left + 60, r = R.right - B.left + 6;
        if (!c.width) continue;
        let e = r;
        for (const k of L) for (let i = 0, n = k.p.getTotalLength(); i <= n; i += 4) {
          const q = k.p.getPointAtLength(i);
          if (q.x > l && q.x < e && q.y > top && q.y < bot) e = q.x;
        }
        if (e < r) mg.style.width = `calc(100% - ${Math.ceil(R.right - B.left - e + 12)}px)`;
      }
    };
    /* 처음 값의 몇 배인지 적는 말 */
    const word = (n, id, x, y, see, same) => {
      if (!see || m.task || m.ui.nt || (same && !n.tag)) return '';
      if (n.i && !m.tags && abs(x - y) < 1e-9 && id !== m.act) return '';
      if (abs(x) < 1e-9 && abs(y) > 1e-9 && !n.tag) return '';
      if (n.tag) return n.tag(m.s, m.b);
      if (abs(y) < 1e-9) return abs(x) < 1e-9 ? '그대로' : '';
      if (!n.fmt && abs(x) < .5 * 10 ** -(n.d || 0) && abs(y) > abs(x)) return '거의 0';
      return x / y < 0 ? '' : times(x / y);
    };
    const put = (e, t) => {
      if (e.t === t) return;
      e.t = t;
      const h = raise(esc(t));
      if (h === t) e.textContent = t; else e.innerHTML = h;
    };
    const paint = () => {
      const S = m.show, lit = m.lit;
      const same = !Object.keys(X.n).some(k => X.n[k].i && abs(m.s[k] - m.b[k]) > 1e-9);
      for (const id in N) {
        const {d, nm, v, u, k, ip, mg, eq, ob, n} = N[id], see = !S || S.includes(id) || n.i, dep = m.dep(id), x = m.val(id), y = m.val(id, m.b);
        d.classList.toggle('q', !see);
        d.classList.toggle('dim', lit ? !lit.includes(id) : false);
        d.classList.toggle('on', !!(dep && see));
        d.classList.toggle('act', id === m.act);
        if (n.col) d.style.setProperty('--c', n.col(m.s));
        if (typeof n.n === 'function') put(nm, n.n(m.s));
        if (ob.length) ob.forEach((b, i) => b.setAttribute('aria-pressed', i === x));
        else {
          put(v, see ? (n.fmt ? n.fmt(x, m.s) : num(x, n.d || 0)) : '?');
          put(u, see ? (n.un ? n.un(m.s) : n.u || '') : '');
          u.classList.toggle('deg', u.textContent === '°');
          const r = word(n, id, x, y, see, same);
          put(k, r);
          k.className = r === '그대로' ? 'same' : r ? '' : 'no';
        }
        if (ip || ob.length) {
          const f = m.fix === 1 || !!(m.fix && m.fix.includes(id));
          if (ip) ip.disabled = f;
          ob.forEach(b => { b.disabled = f; });
          d.classList.toggle('fix', f);
        }
        if (ip) {
          if (document.activeElement !== ip || +ip.value !== x) ip.value = x;
          ip.previousSibling.style.left = `calc(13px + (100% - 26px)*${(m.b[id] - n.min) / (n.max - n.min)})`;
          ip.style.setProperty('--p', clamp((x - n.min) / (n.max - n.min), 0, 1));
          ip.setAttribute('aria-valuetext', `${n.fmt ? n.fmt(x, m.s) : num(x, n.d || 0)} ${n.un ? n.un(m.s) : n.u || ''}`);
        }
        if (eq) { const t = see && n.e ? n.e(m.s, m) : ''; if (eq.t !== t) { eq.t = t; eq.innerHTML = raise(t); } }
        if (mg) { if (see) mini(mg, m, id); mg.style.visibility = see ? '' : 'hidden'; }
      }
      let up = false;
      const vis = i => !S || S.includes(i) || X.n[i].i;
      for (const k of L) {
        const A = X.n[k.a], see = vis(k.a) && vis(k.b), q = X.flow && !A.opts, va = +m.val(k.a), vb = +m.val(k.b), on = see && (q ? abs(va) > .5 && abs(vb) > .5 : m.dep(k.a) && m.dep(k.b));
        const dim = lit && !(lit.includes(k.a) && lit.includes(k.b)), rk = see ? (dim ? 1 : on ? 3 : 2) : 0;
        if (rk !== k.rk) { k.rk = rk; up = true; }
        k.p.style.stroke = see ? (A.col ? A.col(m.s) : A.c) : '#dfe5ea';
        k.p.style.strokeOpacity = !see ? 1 : dim ? .16 : on ? 1 : .3;
        k.p.style.strokeWidth = k.w ? k.w(m.s) : 8;
        k.f.style.display = on && !dim ? '' : 'none';
        k.f.style.animationDirection = q && (A.i ? vb : va) < 0 ? 'reverse' : '';
        k.x.style.opacity = see && !dim ? 1 : .35;
        if (k.wide && typeof k.t === 'function') put(k.x, see ? k.t(m.s) : '');
      }
      /* 켜진 선이 꺼진 선 위에 오게 */
      if (up) [...L].sort((a, b) => a.rk - b.rk).forEach(k => svg.append(k.p, k.f, k.x));
    };
    const ro = new ResizeObserver(() => { layout(); m.dirty = true; });
    ro.observe(host);
    return {paint, layout, N, off() { ro.disconnect(); }};
  }

  /* ── 실험 모음: 장면 파일이 Flow.add('A1-08', {…}) 로 넣는다 ── */
  const lab = {};
  const add = (id, X) => { X.id = id; X.parts = X.parts || [X]; X.parts.forEach(p => { p.id = id; }); lab[id] = X; };

  /* ── 실험 페이지 ──
     o: {id, name, next:{href,name}, home, more:[{href,name}]} — 페이지마다 build_index.py 가 적는다 */
  function page(o) {
    const X = lab[o.id], parts = X.parts, box = $('lab'), one = parts.length < 2;
    const back = '<svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4 6.5 10l6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    box.className = 'x' + (one ? '' : ' many');
    box.innerHTML = `<header class="bar"><a class="bk" href="${o.home || '../../'}">${back}<span>실험 목록</span></a><strong>${esc(o.name)}</strong>`
      + (one ? '' : `<div class="pt" role="group" aria-label="볼 내용">${parts.map(p => `<button type="button">${p.k}</button>`).join('')}</div>`)
      + `<nav class="sp" id="sp" aria-label="이해하는 순서"></nav></header>
      <div class="say" id="say"><div><h1 id="sh"></h1><p id="st"></p><p id="hn" class="hn" role="status" hidden></p></div><div class="op" id="op"></div><p class="mo" id="mo" hidden></p>
      <div class="nav"><button type="button" class="nx" id="nx">다음</button><button type="button" class="pl" id="pv">이전</button><button type="button" class="pl" id="sk">바로 바꿔 보기</button></div></div>
      <div class="cv"><canvas id="cv" role="img"></canvas></div>
      <section class="ch" id="ch" aria-label="바꾸는 값에서 변하는 값까지"></section>`;
    try { if (window.self !== window.top) box.querySelector('.bk').hidden = true; } catch (e) { box.querySelector('.bk').hidden = true; }
    const tabs = [...box.querySelectorAll('.pt button')];
    const fill = (e, t) => {
      if (e.dataset.t === t) return;
      e.dataset.t = t;
      e.innerHTML = raise(t).replace(/(\d) ([×÷+−]) (?=\d)/g, '$1\u00a0$2\u00a0');
    };
    let k = 0, i = 0, j = 0, P, m, paint, line, st = null, done = false, say = ['', ''], hint = '', wait = 0;

    /* 노선 한 편을 연다 */
    const open = n => {
      if (line) line.off();
      k = n;
      P = parts[k];
      m = mount(P);
      const old = $('cv'), cv = old.cloneNode();
      old.replaceWith(cv);
      cv.setAttribute('aria-label', `${o.name}${one ? '' : ' ' + P.k} 장면. 같은 값을 아래 막대로도 바꿀 수 있어요.`);
      $('say').className = 'say ' + (P.say || 'l');
      paint = Stage(cv, m, {area});
      line = Line($('ch'), m, {touch: id => P.touch && P.touch(m, id)});
      tabs.forEach((b, q) => b.setAttribute('aria-pressed', q === k));
      $('sp').innerHTML = '';
      P.steps.forEach((s, q) => {
        const b = el('button', {type: 'button', 'data-no': `${q + 1}/${P.steps.length}`}, s.k);
        b.onclick = () => go(q);
        $('sp').append(b);
      });
    };
    /* 넓은 화면에서는 글 옆의 빈 자리에, 좁은 화면에서는 글 아래에 장면을 그린다 */
    const area = (w, h) => {
      if (!wide.matches) { m.say = null; return {x0: 0, y0: 8, x1: w, y1: h}; }
      const q = $('say'), r = P.say === 'r', s = getComputedStyle(q), a = parseFloat(s.paddingLeft), b = parseFloat(s.paddingRight);
      m.say = {x: q.offsetLeft + a, y: q.offsetTop + q.offsetHeight, w: q.offsetWidth - a - b};
      return {x0: r ? 0 : q.offsetLeft + q.offsetWidth, y0: 64, x1: w, y1: h, tx: r ? q.offsetLeft : 0};
    };
    const put = () => {
      fill($('sh'), typeof say[0] === 'function' ? say[0](m) : say[0] || '');
      fill($('st'), typeof say[1] === 'function' ? say[1](m) : say[1] || '');
      fill($('hn'), hint);
      $('hn').hidden = !hint;
    };
    const buttons = (list, f) => {
      const q = $('op');
      q.innerHTML = '';
      q.className = 'op' + (list && list.length > 3 ? ' two' : '');
      (list || []).forEach((t, n) => {
        const b = el('button', {type: 'button'}, raise(t));
        b.onclick = () => f(n, b);
        q.append(b);
      });
    };
    const lastStep = () => i === P.steps.length - 1 && (!P.steps[i].tasks || j === P.steps[i].tasks.length - 1);
    const nav = () => {
      const S = P.steps, end = lastStep(), ready = !(st.ask || st.btn || st.need) || done;
      $('pv').hidden = !i && !j;
      $('nx').hidden = !ready || (end && k === parts.length - 1 && !o.next);
      $('nx').textContent = end ? (k < parts.length - 1 ? `다음: ${parts[k + 1].nick || parts[k + 1].k}` : `다음 실험: ${o.next ? o.next.name : ''}`)
        : st.go || (S[i].tasks ? '다음 문제' : S[i + 1].tasks ? '문제 풀기' : '다음');
      $('sk').hidden = !(i === 0 && !done && S.some(s => s.free));
      [...$('sp').children].forEach((b, q) => { b.setAttribute('aria-current', q === i ? 'step' : 'false'); b.classList.toggle('past', q < i); });
      /* 바꿔 보기와 마지막 문제에서 공식 지도로 가는 길을 보여 준다 */
      const more = o.more && o.more.length && (S[i].free || (end && done));
      $('mo').hidden = !more;
      if (more) $('mo').innerHTML = '공식이 나오는 과정: ' + o.more.map(q => `<a href="${q.href}">${esc(q.name)}</a>`).join(' ');
    };
    const right = (yes, yp) => {
      done = true;
      hint = '';
      say = [yes, yp || ''];
      m.show = st.keep ? m.show : null;
      Object.assign(m.ui, st.after || {});
      if (st.then) st.then(m);
      if (end()) remember();
    };
    const end = () => lastStep() && k === parts.length - 1;
    const remember = () => { try { const d = JSON.parse(localStorage.getItem('physics.done') || '{}'); d[o.id] = 1; localStorage.setItem('physics.done', JSON.stringify(d)); } catch (e) { /* 저장을 막은 브라우저 */ } };

    /* 단계에 적지 않은 값은 처음부터 차례로 왔을 때의 값으로 맞춘다.
       막대를 만진 뒤 넘어가거나 앞 단계로 되돌아가도 글과 그림의 숫자가 어긋나지 않는다. 바꿔 보기는 그대로 둔다 */
    const due = (a, b) => {
      let v = {...P.s};
      for (let p = 0; p <= a; p++) for (const [q, t] of (P.steps[p].tasks || [P.steps[p]]).entries()) {
        v = {...v, ...t.s};
        if (p === a && q === b) return v;
        if (t.a) v = {...v, ...t.a.s};
      }
      return v;
    };
    /* 순서 옮기기: a 번째 단계, b 번째 문제 */
    const go = (a, b = 0, quiet) => {
      const S = P.steps, first = m.fresh !== false;
      m.fresh = false;
      i = clamp(a, 0, S.length - 1);
      j = b;
      const base = S[i];
      st = base.tasks ? {...base.tasks[j], task: 1} : base;
      done = false;
      hint = '';
      wait = 0;
      Object.assign(m, {
        b: {...P.b, ...st.b}, act: st.act || P.act, ui: {...st.ui}, show: st.show || null, lit: st.lit || null, fix: st.fix || 0,
        task: !!st.task, t: 0, run: true, hold: null, after: null, again: 0,
      });
      const v = {...st.s};
      if (!st.free) for (const [q, x] of Object.entries(due(i, j))) if (m.s[q] !== x) v[q] = x;
      if (Object.keys(v).length) m.to(v, first || st.task || st.jump || !i ? 0 : 650);
      say = [st.h, st.p];
      if (P.enter) P.enter(m, st);
      buttons(st.ask, choose);
      if (st.btn) doit();
      put();
      nav();
      m.dirty = true;
      if (!quiet) try { history.replaceState(null, '', i || j || k ? `#${one ? '' : k + 1 + '-'}${i + 1}` : location.pathname + location.search); } catch (e) { /* 파일로 열었을 때 */ }
    };
    /* 고르기: 문제면 맞고 틀림을, 예상이면 고른 답에 맞춘 말을 보여 준다 */
    const choose = (n, b) => {
      const ok = n === st.ok, all = [...$('op').children];
      if (st.task) {
        all.forEach(c => c.classList.remove('no'));
        if (ok) {
          b.classList.add('yes');
          all.forEach(c => { c.disabled = true; c.hidden = c !== b; });
          right(st.yes, st.yp);
        } else {
          b.classList.add('no');
          hint = st.why[n];
        }
      } else {
        done = true;
        buttons();
        say = [st.a.h, typeof st.a.p === 'string' ? st.a.p : st.a.p[n]];
        m.ui = {...st.a.ui};
        m.show = st.a.show || null;
        if (st.a.enter) st.a.enter(m);
        if (st.a.try) {
          buttons(st.a.try.map(t => t[0]), (q, e) => { m.set(st.a.try[q][1]); [...$('op').children].forEach(c => c.setAttribute('aria-pressed', c === e)); });
          $('op').className = 'op two tg';
          [...$('op').children].forEach((c, q) => c.setAttribute('aria-pressed', !q));
        }
        if (st.a.s) m.to(st.a.s);
        m.t = 0;
      }
      put();
      nav();
      m.dirty = true;
    };
    /* 해 보고 확인하는 문제. st.throw(m) 이 있으면 그만큼(초) 움직인 뒤에 판정한다 */
    const doit = () => {
      const q = el('button', {type: 'button', class: 'do'}, st.btn);
      const judge = () => {
        if (st.ok(m)) { q.hidden = true; right(st.yes, st.yp); } else hint = st.no(m);
        put();
        nav();
        m.dirty = true;
      };
      q.onclick = () => {
        if (!st.throw) return judge();
        m.ui.wait = 0;
        m.again = 0; /* 틀린 뒤 곧바로 다시 누르면 앞서 걸린 되돌리기를 지운다 */
        m.t = 0;
        q.disabled = true;
        wait = st.throw(m);
        m.after = () => { q.disabled = false; judge(); if (!done) m.again = 1.2; };
      };
      $('op').append(q);
    };
    tabs.forEach((b, q) => { b.onclick = () => { open(q); go(0); }; });
    $('pv').onclick = () => (j ? go(i, j - 1) : go(i - 1, P.steps[i - 1].tasks ? P.steps[i - 1].tasks.length - 1 : 0));
    $('sk').onclick = () => go(P.steps.findIndex(s => s.free));
    $('nx').onclick = () => {
      const S = P.steps;
      if (S[i].tasks && j < S[i].tasks.length - 1) go(i, j + 1);
      else if (i < S.length - 1) go(i + 1);
      else if (k < parts.length - 1) { open(k + 1); go(0); }
      else if (o.next) location.href = o.next.href;
      if (!wide.matches) scrollTo({top: 0, behavior: still ? 'auto' : 'smooth'});
    };
    const fromHash = () => {
      const h = /^#(?:(\d)-)?(\d+)$/.exec(location.hash) || [];
      open(clamp((+h[1] || 1) - 1, 0, parts.length - 1));
      go((+h[2] || 1) - 1, 0, 1);
    };
    addEventListener('hashchange', fromHash);
    fromHash();
    let last = 0;
    const frame = n => {
      const e = min(.05, (n - last) / 1000 || 0);
      last = n;
      m.tick(e);
      if (st.need && !done && !m.tw && st.need(m)) { // 건너오는 도중의 값으로 저절로 풀리지 않게, 움직임이 끝난 뒤에만 본다
        done = true;
        say = [st.a.h, st.a.p];
        m.ui = {...st.a.ui};
        m.show = st.a.show || null;
        nav();
        m.dirty = true;
      }
      if (wait > 0 && (wait -= e) <= 0) { const f = m.after; m.after = null; if (f) f(); }
      if (m.again > 0 && (m.again -= e) <= 0) { m.again = 0; m.ui.wait = 1; }
      put();
      paint();
      line.paint();
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    document.fonts.ready.then(() => { line.layout(); m.dirty = true; });
    Flow.now = {get m() { return m; }, get part() { return k; }, get i() { return i; }, get j() { return j; }, get done() { return done; }, get step() { return st; }, go, open};
  }

  const Flow = window.Flow = {C, pen, el, $, num, trim, times, tint, rt, esc, clamp, mix, mount, Stage, Line, still, wide, FONT, lab, add, page};
})();
