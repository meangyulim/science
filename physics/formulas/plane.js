/* 공식 지도 「전체」: 모든 과목을 하나로 이은 노선도를 끌고 키우며 돌아다니는 곳. 「전체」를 열 때만 불러온다.
   배치 whole.json(whole.js) · 그리기 paint.js · 여기는 카메라(끌기 · 휠 · 두 손가락 · 단추 · 작은 지도)와 고르기만 맡는다. 공식을 누르면 on.open(id) 를 부른다.
   view = {x, y, k, j}: 화면 x = 세계 x × j + x, 화면 y = 세계 y × k + y. 가까이서는 j = k 이고, 멀어질수록 화면을 채우도록 j 만 천천히 준다(글자가 없어 찌그러져 보이지 않는다) */
(function (root) {
  'use strict';
  const FW = root.FormulaWhole, FP = root.FormulaPaint, $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, narrow = matchMedia('(max-width: 760px)'), touchy = matchMedia('(pointer: coarse)').matches;
  const K_MAX = 2, K1 = .36, READ = () => (narrow.matches ? .84 : 1);       // K1 부터 j = k. READ = 읽기 좋은 배율

  function create(on) {
  const map = $('map'), layers = $('layers'), miniEl = $('mini'), names = $('bands');
  const P = FP.create(layers);
  let D = null, IX = null, S = null, area = {w: 1, h: 1}, cam = {k0: .1, A: 1, left: 0}, live = false, hov = null, hovDrawn = null, labels = [];
  const view = {x: 0, y: 0, k: 1, j: 1};

  /** 데이터와 배치를 받아 장면을 만든다. hues[색] = [진한 글자색, 선, 옅은, 가장 옅은] */
  function data(d, ix, J, hues) {
    D = d; IX = ix;
    for (const k in hues) if (!hues[k].far) hues[k].far = FP.mix(hues[k][1], .6);
    const L = FW.unpack(D, J), hue = f => hues[FW.hueOf(f)], fOf = id => IX.byId.get(id).field, bands = L.bands.map(b => ({...b, c: hue(b.id), name: D.fields.find(f => f.id === b.id).name})), bgAt = y => (bands.find(b => y >= b.y && y <= b.y + b.h) || {c: ['', '', '', '#fff']}).c[3];
    S = {
      L, w: L.w, h: L.h, bands, bounds: {x: 0, y: 0, w: L.w, h: L.h},
      nodes: D.nodes.map(n => ({id: n.id, role: n.role, c: hue(n.field), it: P.items.get(n.id), ...L.at[n.id]})),
      lines: L.lines.map(l => { const Q = FW.points(L, l), X = Q.map(p => p[0]), Y = Q.map(p => p[1]); return {a: l.a, b: l.b, far: l.far, c: hue(fOf(l.a)), P: Q, x0: Math.min(...X), x1: Math.max(...X), y0: Math.min(...Y), y1: Math.max(...Y)}; }),
      cross: FW.crossings(L).map(q => ({...q, c: hue(fOf(q.a)), bg: bgAt(q.y)})),
    };
    names.replaceChildren(...bands.map(b => { const e = document.createElement('button'); e.type = 'button'; e.dataset.f = b.id; e.textContent = b.name; e.style.cssText = `--d:${b.c[0]};--l:${b.c[3]}`; return e; }));
    labels = [...names.children];
    P.scene(S);
    measure();
  }

  // ───────── 보는 자리 ─────────
  /** 화면 크기에 따라: 모두 보이는 배율 k0, 그때 j 가 k 의 몇 배인지 A. 왼쪽에는 분야 이름이 놓일 자리를 둔다 */
  function measure() {
    area = {w: map.clientWidth, h: map.clientHeight};
    if (!S) return;
    const left = narrow.matches ? 134 : 178, foot = narrow.matches ? 68 : 0, k0 = Math.max(.02, (area.h - 16 - foot) / S.h);      // 폰에서는 아래 단추 줄을 비워 둔다
    cam = {k0, left, foot, A: clamp((area.w - left - (narrow.matches ? 14 : 84)) / S.w / k0, .7, Math.pow(K1 / k0, .92))};
    if (!miniEl.hidden) buildMini();
  }
  const jOf = k => (k >= K1 ? k : k * Math.pow(cam.A, clamp(Math.log(K1 / k) / Math.log(K1 / cam.k0), 0, 1)));
  /** 지도를 잃어버리지 않게: 위아래는 지도 끝까지, 왼쪽은 분야 이름의 자리까지 */
  function hold(v) {
    v.k = clamp(v.k, cam.k0, K_MAX);
    v.j = jOf(v.k);
    const f = clamp(Math.log(K1 / v.k) / Math.log(K1 / cam.k0), 0, 1), L = 16 + (cam.left - 16) * f, w = S.w * v.j, h = S.h * v.k;
    v.x = w + L + 14 <= area.w ? L : clamp(v.x, area.w - 14 - w, L);
    v.y = h + 16 + cam.foot <= area.h + 1 ? (area.h - cam.foot - h) / 2 : clamp(v.y, area.h - 70 - h, 8);
    return v;
  }
  /** 세계의 점 (x, y) 를 화면의 (sx, sy) 에 두는 자리 */
  const seat = (x, y, k, sx, sy) => { const q = {k: clamp(k, cam.k0, K_MAX)}; q.j = jOf(q.k); q.x = sx - x * q.j; q.y = sy - y * q.k; return hold(q); };
  const near = (id, k) => { const a = S.L.at[id]; return seat(a.x + a.w / 2, a.y + a.h / 2, Math.max(k || 0, READ()), area.w / 2, area.h * .42); };
  const whole = () => hold({x: 0, y: 0, k: cam.k0});
  /** 분야의 첫머리: 그 띠에서 가장 왼쪽에 있는 공식부터 읽게 */
  function bandAt(id) {
    const b = S.bands.find(q => q.id === id), N = S.nodes.filter(n => IX.byId.get(n.id).field === id), x = Math.min(...N.map(n => n.x));
    return seat(x - 30, b.y, READ(), 0, 10);
  }
  function unitAt(code) {
    const N = S.nodes.filter(n => IX.byId.get(n.id).unit === code);
    if (!N.length) return first();
    const x = N.map(n => n.x).sort((a, b) => a - b)[0], a = N.filter(n => n.x === x).sort((p, q) => p.y - q.y)[0];
    return near(a.id);
  }
  const first = () => bandAt(S.bands[0].id);
  const middle = () => [(area.w / 2 - view.x) / view.j, (area.h / 2 - view.y) / view.k];

  // ───────── 그리기 순서 ─────────
  let raf = 0, movingT = 0, moving = false, aim = null;
  function redraw() { if (!raf) raf = requestAnimationFrame(paint); }
  /** 움직이는 중이라고 알린다. 멈추고 0.11초 뒤부터 남은 조각과 작은 전체 그림을 마저 그린다 */
  function touch() { moving = true; clearTimeout(movingT); movingT = setTimeout(() => { moving = false; redraw(); }, 110); redraw(); }
  function paint() {
    raf = 0;
    if (!S || !live) return;
    if (P.frame(view, {moving, aim})) redraw();
    const h = moving ? null : hov;
    if (h !== hovDrawn) { hovDrawn = h; P.hover(view, h && trail(h)); }
    bandNames();
    if (pinned) { const a = S.L.at[pinned]; $('pin').style.transform = `translate3d(${(a.x * view.j + view.x).toFixed(1)}px,${(a.y * view.k + view.y).toFixed(1)}px,0)`; }
    if (!miniEl.hidden) P.miniDraw(miniEl, view);
    const far = view.k < cam.k0 * 1.05;
    if (far !== map.classList.contains('far')) { map.classList.toggle('far', far); $('zfit').lastElementChild.textContent = far ? '가까이 보기' : '모두 보기'; tellHint(); }
    on.moved();
  }
  /** 분야 이름: 띠의 왼쪽 위에 놓이고, 띠를 지나는 동안 화면 위 끝에 붙어 있다. 멀리서는 작게, 띠의 가운데에 */
  function bandNames() {
    const f = clamp(Math.log(view.k / cam.k0) / Math.log(.7 / cam.k0), 0, 1), fs = narrow.matches ? 12.5 + 6.5 * f : 16 + 7 * f, lh = fs * 1.5;
    S.bands.forEach((b, i) => {
      const y0 = b.y * view.k + view.y, h = b.h * view.k, y1 = y0 + h, e = labels[i], off = Math.min((h - lh) / 2, 10);
      const show = y1 > lh * .7 && y0 < area.h;
      if (e.hidden === show) e.hidden = !show;
      if (!show) return;
      e.style.fontSize = fs.toFixed(1) + 'px';
      e.classList.toggle('up', y0 < -off);
      e.style.transform = `translate3d(8px,${Math.min(Math.max(y0 + off, 8), y1 - lh - 4).toFixed(1)}px,0)`;
    });
  }
  /** 보던 공식이 어디인지 잠깐 알려 준다 */
  let pinned = null, pinT = 0;
  function pin(id) {
    pinned = S.L.at[id] ? id : null;
    clearTimeout(pinT);
    $('pin').hidden = !pinned;
    if (!pinned) return;
    $('pin').style.setProperty('--c', S.nodes.find(d => d.id === id).c[1]);
    pinT = setTimeout(() => { pinned = null; $('pin').hidden = true; }, 3200);
  }
  /** 그 공식이 나온 길(출발점까지)과 바로 이어지는 공식 */
  function trail(id) {
    const up = new Set([id]);
    for (const k of up) for (const l of S.lines) if (l.b === k) up.add(l.a);
    if (up.size === 1) for (const l of S.lines) if (l.a === id) up.add(l.b);
    return up;
  }

  // ───────── 카메라 ─────────
  const ease = p => (p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
  let fly = 0;
  function stop() { cancelAnimationFrame(fly); fly = 0; aim = null; }
  /** t 로 날아간다. 멀리 옮겨 갈 때는 잠깐 물러났다가 다가간다 */
  function flyTo(t, ms) {
    stop();
    if (reduce || ms === 0) { Object.assign(view, t); redraw(); return; }
    const a = {...view}, c = v => [(area.w / 2 - v.x) / v.j, (area.h / 2 - v.y) / v.k], p = c(a), q = c(t), l0 = Math.log(a.k), l1 = Math.log(t.k), dist = Math.hypot((q[0] - p[0]) * Math.max(a.j, t.j), (q[1] - p[1]) * Math.max(a.k, t.k)) / Math.max(area.w, area.h);
    const same = Math.abs(l1 - l0) < .3, hump = same && dist > 1 ? Math.min(1.3, Math.log(dist) + .3) : 0, dur = ms || clamp(420 + 160 * Math.abs(l1 - l0) + 300 * hump, 450, 1100), t0 = performance.now();
    if (!hump) aim = t;
    const step = now => {
      const u = clamp((now - t0) / dur, 0, 1), e = ease(u), k = Math.exp(l0 + (l1 - l0) * e - hump * Math.sin(Math.PI * e)), j = jOf(k);
      /* 배율이 바뀌면 화면에서 고르게 움직이도록 가운데를 옮기는 빠르기도 맞춘다 */
      const g = same ? e : (1 / k - 1 / a.k) / (1 / t.k - 1 / a.k);
      if (u < 1) Object.assign(view, {k, j, x: area.w / 2 - (p[0] + (q[0] - p[0]) * g) * j, y: area.h / 2 - (p[1] + (q[1] - p[1]) * g) * k}); else Object.assign(view, t);
      touch();
      fly = u < 1 ? requestAnimationFrame(step) : 0;
      if (!fly) aim = null;
    };
    fly = requestAnimationFrame(step);
  }
  function zoomAt(f, sx, sy) { const x = (sx - view.x) / view.j, y = (sy - view.y) / view.k; Object.assign(view, seat(x, y, view.k * f, sx, sy)); touch(); }
  function pan(dx, dy) { view.x += dx; view.y += dy; hold(view); touch(); }

  // ───────── 손 · 마우스 · 글쇠 ─────────
  const pts = new Map();
  let drag = null, pinch = null, moved = false, vel = [];
  const at = e => { const r = map.getBoundingClientRect(); return {x: e.clientX - r.left, y: e.clientY - r.top}; };
  /** 누른 곳의 공식. 글자표나 동그라미에서 14 px 안 */
  function hit(p) {
    let best = null, bd = 14;
    for (const d of S.nodes) {
      const x = d.x * view.j + view.x, y = d.y * view.k + view.y, r = Math.max(4, d.r * FP.thin(view.k)), v = FP.level(d, view.k), w = v ? Math.max(d.w * view.j, 60) : 0, h = v ? d.h * view.k + 8 : 0;
      const dx = Math.max(x - r - p.x, 0, p.x - x - Math.max(r, w)), dy = Math.max(y - r - p.y, 0, p.y - y - r - h), q = Math.hypot(dx, dy);
      if (q < bd) { bd = q; best = d; }
    }
    return best;
  }
  layers.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    stop();
    const p = at(e);
    pts.set(e.pointerId, p);
    vel = []; hov = null;
    if (pts.size === 1) { moved = false; drag = {...p, id: e.pointerId}; }
    else if (pts.size === 2) { const [a, b] = [...pts.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pinch = {d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), k: view.k, x: (mx - view.x) / view.j, y: (my - view.y) / view.k}; drag = null; }
  });
  layers.addEventListener('pointermove', e => {
    const p = at(e);
    if (!pts.has(e.pointerId)) { if (e.pointerType === 'mouse' && S) hover(p); return; }
    pts.set(e.pointerId, p);
    if (pinch && pts.size >= 2) {
      const [a, b] = [...pts.values()];
      Object.assign(view, seat(pinch.x, pinch.y, pinch.k * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2));
      moved = true; gone(); touch();
    } else if (drag && e.pointerId === drag.id) {
      const dx = p.x - drag.x, dy = p.y - drag.y;
      if (!moved) { if (Math.hypot(dx, dy) < 6) return; moved = true; layers.classList.add('drag'); try { layers.setPointerCapture(e.pointerId); } catch (_) { /* 이미 뗀 손가락 */ } gone(); }
      drag.x = p.x; drag.y = p.y; vel.push([performance.now(), dx, dy]); if (vel.length > 8) vel.shift(); pan(dx, dy);
    }
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return;
    if (pts.size < 2) pinch = null;
    if (pts.size === 1) { const [[id, p]] = [...pts.entries()]; drag = {x: p.x, y: p.y, id}; vel = []; return; }
    if (pts.size) return;
    drag = null; layers.classList.remove('drag');
    if (moved) glide();
  };
  layers.addEventListener('pointerup', up);
  layers.addEventListener('pointercancel', up);
  layers.addEventListener('pointerleave', () => hover(null));
  /** 누르기: 이름이 보이는 공식이면 그 길을 열고, 아직 멀면 그곳으로 다가간다 */
  layers.addEventListener('click', e => {
    if (moved) { moved = false; return; }
    const p = at(e), d = hit(p);
    gone();
    if (d && FP.level(d, view.k)) on.open(d.id);
    else if (d && view.k > K1) flyTo(near(d.id));
    else if (view.k < .5) flyTo(seat((p.x - view.x) / view.j, (p.y - view.y) / view.k, READ(), area.w / 2, area.h / 2));
  });
  layers.addEventListener('dblclick', e => { const p = at(e); if (!hit(p)) zoomAt(1.6, p.x, p.y); });
  /** 손을 뗀 뒤 미끄러지기 */
  function glide() {
    const now = performance.now(), r = vel.filter(v => now - v[0] < 90);
    if (reduce || r.length < 2) return;
    const dt = Math.max(16, now - r[0][0]);
    let vx = r.reduce((a, v) => a + v[1], 0) / dt, vy = r.reduce((a, v) => a + v[2], 0) / dt, last = now;
    if (Math.hypot(vx, vy) < .15) return;
    const step = t => { const q = Math.min(40, t - last), f = Math.exp(-q / 320); last = t; pan(vx * q, vy * q); vx *= f; vy *= f; fly = Math.hypot(vx, vy) > .02 ? requestAnimationFrame(step) : 0; };
    fly = requestAnimationFrame(step);
  }
  function hover(p) {
    const d = p && hit(p), id = d && FP.level(d, view.k) ? d.id : null;
    layers.style.cursor = d ? 'pointer' : '';
    if (id !== hov) { hov = id; redraw(); }
  }
  layers.addEventListener('wheel', e => {
    e.preventDefault(); stop(); gone(); hov = null;
    const u = e.deltaMode === 1 ? 18 : e.deltaMode === 2 ? 400 : 1, p = at(e);
    if (e.ctrlKey || e.metaKey) zoomAt(Math.exp(-clamp(e.deltaY * u, -120, 120) * (Math.abs(e.deltaY * u) < 40 ? .012 : .004)), p.x, p.y);
    else if (e.shiftKey && !e.deltaX) pan(-e.deltaY * u, 0); else pan(-e.deltaX * u, -e.deltaY * u);
  }, {passive: false});
  for (const t of ['gesturestart', 'gesturechange']) map.addEventListener(t, e => e.preventDefault());   // 사파리가 화면 전체를 키우지 않게
  const middleZoom = f => { if (!S) return; stop(); gone(); const c = middle(); flyTo(seat(c[0], c[1], view.k * f, area.w / 2, area.h / 2), 260); };
  /** 모두 보기 ↔ 보던 곳을 가까이 */
  let was = null;
  const overview = () => { if (!S) return; gone(); if (map.classList.contains('far')) flyTo(was ? seat(was[0], was[1], READ(), area.w / 2, area.h / 2) : first()); else { was = middle(); flyTo(whole()); } };
  layers.addEventListener('keydown', e => {
    const q = {ArrowLeft: [110, 0], ArrowRight: [-110, 0], ArrowUp: [0, 110], ArrowDown: [0, -110], PageDown: [0, -.85 * area.h], PageUp: [0, .85 * area.h]}[e.key];
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (q) { stop(); gone(); pan(...q); } else if (e.key === '+' || e.key === '=') middleZoom(1.4); else if (e.key === '-') middleZoom(1 / 1.4); else if (e.key === '0') overview(); else return;
    e.preventDefault();
  });
  $('zin').addEventListener('click', () => middleZoom(1.5));
  $('zout').addEventListener('click', () => middleZoom(1 / 1.5));
  $('zfit').addEventListener('click', overview);
  names.addEventListener('click', e => { const b = e.target.closest('[data-f]'); if (b) { gone(); flyTo(bandAt(b.dataset.f)); } });
  /* 이름 단추 위에서 끌거나 휠을 굴려도 지도가 움직이게 */
  names.addEventListener('wheel', e => { e.preventDefault(); stop(); pan(-e.deltaX, -e.deltaY); }, {passive: false});

  // ───────── 작은 지도: 누르거나 끌면 그리로 ─────────
  let miniDown = false;
  const buildMini = () => P.miniBuild(...(narrow.matches ? [84, 118] : [150, 176]));
  const miniGo = e => { const r = miniEl.getBoundingClientRect(); stop(); Object.assign(view, seat((e.clientX - r.left - 5) / (r.width - 10) * S.w, (e.clientY - r.top - 5) / (r.height - 10) * S.h, Math.max(view.k, .5), area.w / 2, area.h / 2)); touch(); };
  miniEl.addEventListener('pointerdown', e => { miniDown = true; miniEl.setPointerCapture(e.pointerId); gone(); miniGo(e); });
  miniEl.addEventListener('pointermove', e => { if (miniDown) miniGo(e); });
  for (const t of ['pointerup', 'pointercancel']) miniEl.addEventListener(t, () => { miniDown = false; });

  // ───────── 한 줄 안내: 처음 움직이면 사라진다 ─────────
  let used = false, hintT = 0;
  const gone = () => { if (!used) { used = true; $('hint').classList.add('gone'); } };
  function tellHint() { $('hint').textContent = map.classList.contains('far') ? '보고 싶은 곳을 누르면 가까이 가요' : touchy ? '끌면 옆으로 이어진 공식이 더 나와요' : '끌면 이어진 공식이 더 나와요. Ctrl 키를 누르고 휠을 굴리면 커지거나 작아져요'; }

  // ───────── 바깥에서 부르는 것 ─────────
  new ResizeObserver(() => {
    if (!live || !map.clientWidth || !S) return;
    if (map.clientWidth === area.w && map.clientHeight === area.h) return;
    const c = middle(), far = map.classList.contains('far');
    P.resize(map.clientWidth, map.clientHeight);
    measure();
    Object.assign(view, far ? whole() : seat(c[0], c[1], view.k, area.w / 2, area.h / 2));
    touch();
  }).observe(map);
  /** 보인다. to = {c 가운데와 배율, u 단원 · 분야, near 가운데에 둘 공식, fresh 처음 여는 것}. 아무것도 없으면 보던 자리 그대로 */
  let opened = false;
  function show(to) {
    live = true;
    P.resize(map.clientWidth, map.clientHeight);
    measure();
    miniEl.hidden = false;
    buildMini();
    hov = hovDrawn = null;
    tellHint();
    stop();
    const go = to.c ? seat(to.c[0], to.c[1], to.c[2], area.w / 2, area.h / 2) : to.near && S.L.at[to.near] ? near(to.near, view.k) : D.fields.some(f => f.id === to.u) ? bandAt(to.u) : to.u && IX.unitOf.has(to.u) ? unitAt(to.u) : null;
    if (go) Object.assign(view, go);
    else if (!opened && !reduce) { Object.assign(view, whole()); setTimeout(() => { if (live && !used) flyTo(first(), 1500); }, 700); }      // 처음에는 전체를 잠깐 보여 주고 첫머리로 다가간다
    else Object.assign(view, opened ? hold(view) : first());
    opened = true;
    if (!hintT) hintT = setTimeout(() => $('hint').classList.add('gone'), 9000);
    pin(to.pin);
    redraw();
  }
  const hide = () => { live = false; stop(); };
  /** 화면 가운데에 가장 가까운 공식(배치가 달라질 때 그 자리를 지키려고) */
  const center = () => { if (!S) return null; const [x, y] = middle(); return S.nodes.reduce((b, d) => { const q = Math.hypot(d.x - x, d.y - y); return !b || q < b[0] ? [q, d.id] : b; }, null)[1]; };
  /** 주소에 적을 자리: 가운데와 배율 */
  const place = () => { if (!S) return ''; const [x, y] = middle(); return `c=${Math.round(x)},${Math.round(y)},${view.k.toFixed(3)}`; };
  return {P, data, show, hide, place, center, view, flyTo, whole, seat, near, redraw, S: () => S, area: () => area, busy: () => !!fly || moving};
  }
  root.FormulaPlane = {create};
})(self);
