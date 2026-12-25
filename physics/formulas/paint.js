/* 공식 지도 「전체」의 그리기(캔버스). 어디에 둘지는 whole.js 가 정하고, 어디를 볼지는 plane.js 가 정한다. 「전체」를 열 때만 불러온다.
   수식은 KaTeX 를 돌리지 않는다. build-glyphs.cjs 가 재어 둔 글자 자리(data/*.glyphs.json)를 KaTeX 글꼴로 찍는다.
   멀리서는 색 선과 동그라미만, 다가가면 이름, 더 다가가면 이름과 수식이 보인다(FULL, NAME). 분야 이름은 plane.js 가 DOM 으로 얹는다
   보는 자리 view = {x, y, k(위아래 배율), j(좌우 배율)}: 멀리서는 화면을 채우려고 두 배율이 다르다. 그래서 선의 굵기와 동그라미는 늘 화면 px 로 그린다
   겹(아래 → 위):  back  지도 전체를 작게 한 장. 아직 못 그린 곳에 비친다
                    tiles 512px 조각들. 한 번 그린 조각은 옮기고 늘이기만 하고(CSS transform), 새로 드러난 조각만 그린다. 배율이 멎으면 그 배율로 새 벌을 만든다
                    over  마우스를 올린 공식이 나온 길
   그래서 끌거나 확대하는 동안에는 거의 그리지 않는다 → 그래픽이 약해도 부드럽다. */
(function (root) {
  'use strict';
  const U = 32;                               // 수식 1em 을 이 크기로 놓고 배율만 바꾼다(글꼴 지정 횟수를 줄인다)
  const KR = '"Noto Sans KR",system-ui,sans-serif', INK = '#23303b';
  const FULL = .72, NAME = 10;                 // 이 배율부터 수식까지, 이름이 이 크기(px)를 넘으면 이름을
  const TS = 512, MAX_TILES = 40;              // 조각 크기(css px)와 들고 있을 조각 수
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const mix = (a, t) => `rgb(${[1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * t + 255 * (1 - t))).join(',')})`;
  /** 배율 k 에서의 굵기: 멀어져도 천천히 가늘어진다 */
  const thin = k => Math.pow(Math.min(k, 1.15), .62);
  /** 이 배율에서 공식 d 의 무엇이 보이는가. 2 이름과 수식, 1 이름, 0 동그라미만 */
  const level = (d, k) => (k >= FULL ? 2 : d.big.fs * k >= NAME ? 1 : 0);

  function create(host) {
    const el = (tag, cls) => { const e = document.createElement(tag); e.className = cls; host.appendChild(e); return e; };
    const back = el('canvas', 'l-back'), bed = el('div', 'l-bed'), over = el('canvas', 'l-over');
    back.hidden = over.hidden = true;
    const items = new Map();
    let dpr = 1, W = 0, H = 0, ver = 0;       // ver = 장면 번호. 바뀌면 조각을 새로 그린다

    /** 수식의 글자 자리 파일 하나를 더한다 */
    function add(file) {
      const fonts = file.fonts.map(f => { const [st, fam] = f.split('|'); return [st, `"${fam}"${fam[0] === 'N' ? '' : ',serif'}`]; }), paths = file.paths.map(d => new Path2D(d)), memo = new Map();
      const font = (i, z) => { const k = i + '|' + z; let v = memo.get(k); if (!v) { v = `${fonts[i][0]}${(z * U).toFixed(2)}px ${fonts[i][1]}`; memo.set(k, v); } return v; };
      for (const id in file.items) {
        const it = file.items[id];
        items.set(id, {r: it.r, t: it.t.map(g => [font(g[0], g[1]), g[2] * U, g[3] * U, g[4]]), p: it.p.map(q => [paths[q[0]]].concat(q.slice(1)))});
      }
    }
    /** 쓰는 글꼴을 모두 부른다(수식 글꼴 + 이름에 나오는 한글) */
    function loadFonts(file, text) {
      const jobs = file.fonts.map(f => { const [st, fam] = f.split('|'); return document.fonts.load(`${st}20px "${fam}"`, fam[0] === 'N' ? text : 'x'); });
      jobs.push(document.fonts.load('600 20px "Noto Sans KR"', text));
      return Promise.all(jobs.map(j => j.catch(() => {}))).then(() => { ver++; });
    }
    function resize(w, h) {
      const q = Math.min(2, root.devicePixelRatio || 1); W = w; H = h;
      if (q !== dpr) { dpr = q; ver++; }
      over.hidden = true;
    }

    // ───────── 한 장면 ─────────
    /** 수식을 (x, y) 왼쪽 위에 1em = s 로. 좌표는 세계, K·X·Y 는 세계 → 화소 */
    function tex(c, it, x, y, s, color, K, X, Y) {
      const q = K * s / U, tx = X + x * K, ty = Y + y * K;
      c.setTransform(q, 0, 0, q, tx, ty);
      c.fillStyle = color; c.textAlign = 'left';
      let f = '';
      for (const g of it.t) { if (g[0] !== f) c.font = f = g[0]; c.fillText(g[3], g[1], g[2]); }
      const e = K * s;
      if (it.r.length) { c.setTransform(1, 0, 0, 1, 0, 0); for (const r of it.r) c.fillRect(tx + r[0] * e, ty + r[1] * e, r[2] * e, Math.max(r[3] * e, .7)); }
      for (const p of it.p) {
        c.save(); c.setTransform(e, 0, 0, e, tx, ty); c.beginPath(); c.rect(p[1], p[2], p[3], p[4]); c.clip();
        c.setTransform(e * p[5], 0, 0, e * p[6], tx + p[7] * e, ty + p[8] * e); c.fill(p[0]); c.restore();
      }
    }
    /** S = {bands: [{y, h, c}], lines: [{a, b, c, far, P: [[x, y]…], x0, x1, y0, y1}], cross: [{x, y, a, c, bg}], nodes: [{id, x, y, r, w, h, em, name, big, c, role}], bounds}. c = [진한 글자색, 선, 옅은, 가장 옅은]
        how.only = 그 공식들과 그 사이의 선만, how.mini = 작은 지도(선만) */
    function render(c, w, h, q, view, S, how) {
      const {x, y, k, j} = view, X = v => v * j + x, Y = v => v * k + y, x0 = -x / j, x1 = (w - x) / j, y0 = -y / k, y1 = (h - y) / k, only = how && how.only, mini = how && how.mini, t = thin(k), R = clamp(22 * t, 3, 24);
      c.setTransform(q, 0, 0, q, 0, 0);
      c.globalAlpha = 1;
      if (only) { c.fillStyle = 'rgba(255,255,255,.72)'; c.fillRect(0, 0, w, h); } else {
        c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
        for (const b of S.bands) if (b.y < y1 && b.y + b.h > y0) { c.fillStyle = b.c[3]; c.fillRect(0, Y(b.y), w, b.h * k); }
      }
      c.lineJoin = 'round'; c.lineCap = 'butt';
      /* 선: 다른 분야로 가는 긴 선을 먼저 옅고 가늘게, 그 위에 분야 안의 선 */
      const pad = 14 / Math.min(k, j);
      let W1 = mini ? 1 : Math.max(1.5, 7 * t), W2 = mini ? .7 : Math.max(1.1, 5 * t);
      for (const far of [true, false]) {
        c.lineWidth = far ? W2 : W1;
        for (const l of S.lines) {
          if (l.far !== far || (only && !(only.has(l.a) && only.has(l.b)))) continue;
          if (l.x0 > x1 + pad || l.x1 < x0 - pad || l.y0 > y1 + pad || l.y1 < y0 - pad) continue;
          const P = l.P, n = P.length - 1;
          c.beginPath(); c.moveTo(X(P[0][0]), Y(P[0][1]));
          for (let i = 1; i < n; i++) {
            const ax = X(P[i][0]), ay = Y(P[i][1]), bx = X(P[i + 1][0]), by = Y(P[i + 1][1]), l1 = Math.abs(ax - X(P[i - 1][0])) + Math.abs(ay - Y(P[i - 1][1])), l2 = Math.abs(bx - ax) + Math.abs(by - ay);
            c.arcTo(ax, ay, bx, by, Math.min(R, l1 / (i > 1 ? 2 : 1), l2 / (i < n - 1 ? 2 : 1)));
          }
          c.lineTo(X(P[n][0]), Y(P[n][1]));
          c.strokeStyle = far ? l.c.far : l.c[1]; c.stroke();
        }
      }
      if (mini) return;
      /* 두 선이 건너는 곳: 가로 선에 틈을 내어 어느 선이 이어지는지 보이게 */
      if (k > .2) for (const s of S.cross) {
        if (s.x < x0 - pad || s.x > x1 + pad || s.y < y0 - pad || s.y > y1 + pad || (only && !(only.has(s.a) && only.has(s.b)))) continue;
        const lw = s.far ? W2 : W1, g = Math.max(1.4, 3 * t), u = X(s.x), v = Y(s.y), hh = W1 / 2 + .5;
        c.fillStyle = only ? '#fff' : s.bg; c.fillRect(u - lw / 2 - g, v - hh, lw + 2 * g, 2 * hh);
        c.fillStyle = s.far ? s.c.far : s.c[1]; c.fillRect(u - lw / 2, v - hh - .5, lw, 2 * hh + 1);
      }
      /* 정거장 */
      const see = S.nodes.filter(d => (!only || only.has(d.id)) && d.x - 30 / j < x1 && d.x + Math.max(d.w, 260) + 10 / j > x0 && d.y - 30 / k < y1 && d.y + d.h + 60 > y0);
      for (const d of see) {
        const r = Math.max(d.role === 'applied' ? 1.7 : 2.4, d.r * t), b = r * (d.role === 'applied' ? .575 : .545);
        c.beginPath(); c.arc(X(d.x), Y(d.y), r - b / 2, 0, 7);
        c.fillStyle = d.role === 'basis' ? d.c[1] : '#fff'; c.fill();
        c.lineWidth = b; c.strokeStyle = d.c[1]; c.stroke();
      }
      /* 이름과 수식: 글자가 보이는 배율에서는 k 와 j 가 같다 */
      c.textAlign = 'left'; c.textBaseline = 'alphabetic';
      let font = '';
      const type = f => { if (f !== font) c.font = font = f; };
      for (const d of see) {
        const v = level(d, k);
        if (!v) continue;
        const lx = d.x - 11, top = d.y + d.r + 5;
        c.setTransform(q, 0, 0, q, 0, 0);
        if (v === 2) {
          const f = 15 * k;
          type(`600 ${f.toFixed(2)}px ${KR}`); c.fillStyle = INK;
          d.name.forEach((n, i) => c.fillText(n, X(lx), Y(top + i * 19) + f * .98));
          if (d.it) { tex(c, d.it, lx, top + d.name.length * 19 + 6, d.em, INK, k * q, x * q, y * q); font = ''; }
        } else {
          const f = Math.min(d.big.fs * k, 13.5), y0 = Y(d.y) + Math.max(2.4, d.r * t) + 3;
          type(`600 ${f.toFixed(2)}px ${KR}`); c.fillStyle = INK;
          d.big.name.forEach((n, i) => c.fillText(n, X(lx), y0 + f * (.98 + 1.22 * i)));
        }
      }
    }

    // ───────── 겹 ─────────
    let S = null, sets = [], pool = [], backV = null, backVer = -1, kSeen = 0, kAt = 0, last = 0;
    // 조각에 그림 넘기기: 뒤에서 그린 그림을 통째로 넘겨받는 캔버스(bitmaprenderer)를 쓴다.
    // 보통 2d 캔버스는 그래픽 가속이 없는 기기에서 옮기기만 해도 프레임마다 화소를 복사해 스무 배쯤 느리다. 못 쓰는 브라우저는 보통 캔버스로
    let ink = null;
    function inkOf() {
      if (ink) return ink;
      ink = {bmp: false};
      try {
        const o = new OffscreenCanvas(8, 8), a = o.getContext('2d', {alpha: false}), b = document.createElement('canvas').getContext('2d'), f = `600 20px ${KR}`, g = '20px KaTeX_Math';
        const same = [f, g].every(q => { a.font = b.font = q; return Math.abs(a.measureText('가속도 mgh').width - b.measureText('가속도 mgh').width) < .01; });
        if (same && o.transferToImageBitmap && root.ImageBitmapRenderingContext) ink = {bmp: true, o, c: a};
      } catch (e) {}
      return ink;
    }
    function onto(cv, w, h, draw) {
      const I = inkOf();
      if (!I.bmp) { size(cv, w, h); draw(cv.getContext('2d', {alpha: false})); return; }
      size(I.o, w, h); draw(I.c); size(cv, w, h);
      cv.getContext('bitmaprenderer', {alpha: false}).transferFromImageBitmap(I.o.transferToImageBitmap());
    }
    const size = (cv, w, h) => { if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
    const put = (e, v0, v) => { const f = v.k / v0.k, g = v.j / v0.j; e.style.transform = `translate3d(${v.x - v0.x * g}px,${v.y - v0.y * f}px,0) scale(${g},${f})`; };
    /** 장면을 바꾼다 */
    function scene(s) { S = s; ver++; while (sets.length) drop(sets.shift()); back.hidden = true; backVer = -1; }
    function newSet(v) { const e = document.createElement('div'); e.className = 'l-set'; bed.appendChild(e); const s = {k: v.k, j: v.j, ver, e, tiles: new Map()}; sets.push(s); while (sets.length > 3) drop(sets.shift()); return s; }
    function free(t) { t.cv.remove(); if (pool.length < 12) pool.push(t.cv); else t.cv.width = 0; }
    function drop(s) { for (const t of s.tiles.values()) free(t); s.tiles.clear(); s.e.remove(); }
    function tile(s, i, j) {
      const cv = pool.pop() || document.createElement('canvas'), n = Math.round((TS + 1) * dpr);
      cv.style.cssText = `left:${i * TS}px;top:${j * TS}px;width:${TS + 1}px;height:${TS + 1}px`;
      onto(cv, n, n, c => render(c, TS + 1, TS + 1, dpr, {x: -i * TS, y: -j * TS, k: s.k, j: s.j}, S));
      s.e.appendChild(cv); s.tiles.set(i + ',' + j, {cv, i, j});
    }
    /** 지도 전체 한 장(작게) */
    function drawBack() {
      const b = S.bounds, k = Math.min(.3, Math.sqrt(1.6e6 / (b.w * b.h)));
      backV = {x: -b.x * k, y: -b.y * k, k, j: k}; onto(back, Math.ceil(b.w * k), Math.ceil(b.h * k), c => render(c, b.w * k, b.h * k, 1, backV, S)); backVer = ver; back.hidden = false;
    }
    /** 한 프레임. view = 지금 보는 자리, o = {moving, aim(날아가는 곳)}. 그릴 것이 남았으면 true */
    function frame(view, o) {
      const now = performance.now(), dst = o.aim || view, gap = now - last; last = now;
      if (Math.abs(view.k / kSeen - 1) > 1e-4) { kSeen = view.k; kAt = now; }
      let top = sets[sets.length - 1];
      const calm = !!o.aim || now - kAt > 90;                 // 배율이 멎었거나 갈 곳을 안다
      if (!top || top.ver !== ver || (calm && Math.abs(dst.k / top.k - 1) > .002)) {
        if (top && !top.tiles.size) { drop(top); sets.pop(); }
        top = newSet(!top || calm ? dst : top.ver !== ver ? top : dst);
      }
      const same = Math.abs(view.k / top.k - 1) < .002, r = v => Math.round(v * dpr) / dpr;
      const snap = same ? {x: r(view.x), y: r(view.y), k: top.k, j: top.j} : view;
      for (const s of sets) put(s.e, {x: 0, y: 0, k: s.k, j: s.j}, snap);
      if (!back.hidden) put(back, backV, view);
      if (o.moving) over.hidden = true;
      let more = !calm, done = false;
      if (o.aim || same || calm) {
        const v = same && !o.aim ? view : dst, need = [], b = S.bounds, f = top.k;
        const col = pad => {
          const i0 = Math.floor((-v.x - pad) / TS), i1 = Math.floor((W - v.x + pad) / TS);      // 옆은 띠의 바탕이 화면 끝까지 이어지게
          const j0 = Math.max(Math.floor((b.y * f - 12) / TS), Math.floor((-v.y - pad) / TS)), j1 = Math.min(Math.floor(((b.y + b.h) * f + 12) / TS), Math.floor((H - v.y + pad) / TS));
          for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!top.tiles.has(i + ',' + j)) need.push([i, j]);
        };
        col(0); done = !need.length;
        const vis = need.length; if (done) col(TS * .5);
        const cx = (W / 2 - v.x) / TS - .5, cy = (H / 2 - v.y) / TS - .5; need.sort((p, q) => Math.hypot(p[0] - cx, p[1] - cy) - Math.hypot(q[0] - cx, q[1] - cy));
        const n = !vis || o.moving || (gap > 34 && gap < 400) ? 1 : 4;     // 움직이는 중이거나 기기가 벅차면 한 프레임에 하나씩
        for (const [i, j] of need.slice(0, n)) tile(top, i, j);
        more = more || need.length > n || (vis && need.length <= n);
        if (done) {
          while (sets.length > 1) drop(sets.shift());
          if (!o.moving && !need.length && backVer !== ver) { drawBack(); put(back, backV, view); }
          if (top.tiles.size > MAX_TILES) {
            const far = [...top.tiles.values()].sort((p, q) => Math.hypot(q.i - cx, q.j - cy) - Math.hypot(p.i - cx, p.j - cy));
            for (const t of far.slice(0, top.tiles.size - MAX_TILES)) { top.tiles.delete(t.i + ',' + t.j); free(t); }
          }
        }
      }
      return more;
    }
    /** 공식들 on 과 그 사이의 선만 남긴다(마우스를 올렸을 때). 없으면 지운다 */
    function hover(view, on) {
      over.hidden = !on; if (!on) return;
      size(over, Math.round(W * dpr), Math.round(H * dpr)); over.style.width = W + 'px'; over.style.height = H + 'px';
      const c = over.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, over.width, over.height);
      render(c, W, H, dpr, view, S, {only: on});
    }

    // ───────── 작은 지도 ─────────
    const mini = document.createElement('canvas');
    function miniBuild(w, h) { size(mini, Math.round(w * dpr), Math.round(h * dpr)); render(mini.getContext('2d'), w, h, dpr, {x: 0, y: 0, k: h / S.h, j: w / S.w}, S, {mini: true}); }
    /** 화면에 보이는 곳을 네모로 */
    function miniDraw(cv, view) {
      if (cv.width !== mini.width || cv.height !== mini.height) { cv.width = mini.width; cv.height = mini.height; cv.style.width = mini.width / dpr + 'px'; cv.style.height = mini.height / dpr + 'px'; }
      const c = cv.getContext('2d'), kx = cv.width / S.w, ky = cv.height / S.h; c.drawImage(mini, 0, 0);
      const l = clamp(-view.x / view.j * kx, 1, cv.width - 6), t = clamp(-view.y / view.k * ky, 1, cv.height - 6), r = clamp((W - view.x) / view.j * kx, l + 5, cv.width - 1), b = clamp((H - view.y) / view.k * ky, t + 5, cv.height - 1);
      c.strokeStyle = INK; c.lineWidth = 1.6 * dpr; c.fillStyle = 'rgba(35,48,59,.1)'; c.beginPath(); c.rect(l, t, r - l, b - t); c.fill(); c.stroke();
    }
    return {add, items, loadFonts, resize, scene, frame, hover, miniBuild, miniDraw};
  }
  root.FormulaPaint = {create, level, thin, mix, FULL};
})(self);
