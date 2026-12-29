/* The room in the hero: drag the corner and the price follows. Same sums as estimate.js (area x rate, to the cent).
   Example rates, the same as in the app screens on this page. Nothing is stored and nothing is sent. */
(function (root) {
  'use strict';
  var cents = function (size, rate) { return Math.round((size * rate + 1e-9) * 100) / 100; };
  var fixed = function (v) { return Math.round(v * 100) / 100; };
  var group = function (v, d) { return v.toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: 2 }); };
  /* option 0 = walls + ceiling, 1 = the same + trim, 2 = the same + trim + door */
  function sums(d, l, w, option) {
    var rows = [[(l + w) * 2 * d.high, d.rates[0]], [l * w, d.rates[1]], [(l + w) * 2, d.rates[2]], [1, d.rates[3]]].map(function (r, i) {
      return { size: fixed(r[0]), rate: r[1], amount: cents(r[0], r[1]), on: i < 2 + option };
    });
    return { rows: rows, total: fixed(rows.reduce(function (a, r) { return a + (r.on ? r.amount : 0); }, 0)) };
  }
  var cash = function (d, v) { return d.money.replace('0', group(v, 2)); };
  var sizeText = function (d, r, i) { return group(r.size) + (i === 3 ? '' : ' ' + (i === 2 ? d.unit : d.unit + '²')); };
  root.metradoDemo = { sums: sums, cash: cash, sizeText: sizeText };
  if (typeof document === 'undefined') return;

  var box = document.getElementById('demo');
  if (!box) return;
  var D = JSON.parse(document.getElementById('demo-data').textContent);
  var STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
  var $ = function (s) { return box.querySelector(s); }, all = function (s) { return [].slice.call(box.querySelectorAll(s)); };
  var svg = $('svg'), walls = $('.dm-walls'), floor = $('.dm-floor'), grid = $('.dm-grid'), door = $('.dm-door'), gap = $('.dm-gap'), win = $('.dm-win');
  var top = $('.dm-top'), side = $('.dm-side'), topT = $('.dm-top-t'), sideT = $('.dm-side-t'), name = $('.dm-name'), high = $('.dm-high');
  var bead = $('.dm-bead'), total = $('.dm-total'), pill = $('.dm-pill'), live = $('[role=status]'), btn = $('.dm-btn');
  var rows = all('.dm-rows li'), chips = all('.dm-chips button'), ranges = all('input');
  var lines = [].slice.call(document.querySelectorAll('.hero h1 span')), head = document.querySelector('.hero h1');
  var OX = 50, OY = 32, S = D.scale;
  var st = { l: D.rest[0], w: D.rest[1], o: 1, draw: 1, shown: null };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var snap = function (v) { return Math.round(v / D.step) * D.step; };
  var ease = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2; };
  var arrive = function (p) { return 1 - Math.pow(1 - p, 3); };
  var set = function (e, o) { for (var k in o) e.setAttribute(k, typeof o[k] === 'number' ? Math.round(o[k] * 100) / 100 : o[k]); };

  /* draw: 0..1 the first wall, 1..2 the second wall, 2..3 the room closes (3 = finished) */
  function paint() {
    var l = fixed(snap(st.l)), w = fixed(snap(st.w)), pw = st.l * S, ph = st.w * S, q = st.draw;
    var x2 = OX + pw, y2 = OY + ph, a = clamp(q, 0, 1), b = clamp(q - 1, 0, 1), c = clamp(q - 2, 0, 1);
    var e = sums(D, l, w, st.o);
    set(walls, { d: 'M' + OX + ' ' + OY + 'h' + (pw * a) + (b ? 'v' + (ph * b) : '') + (c ? 'h' + (-pw * c) + 'v' + (-ph * c) + (c === 1 ? 'z' : '') : '') });
    set(floor, { x: OX, y: OY, width: pw, height: ph }); set(grid, { x: OX, y: OY, width: pw, height: ph });
    floor.style.opacity = grid.style.opacity = door.style.opacity = win.style.opacity = gap.style.opacity = name.style.opacity = c;
    high.style.opacity = pw < 118 ? 0 : c;
    var dw = D.door * S, dx = OX + pw * 0.5 - dw / 2;
    set(gap, { x: dx, y: y2 - 3, width: dw, height: 6 });
    set(door, { d: 'M' + dx + ' ' + y2 + 'v' + -dw + 'a' + dw + ' ' + dw + ' 0 0 1 ' + dw + ' ' + dw });
    set(win, { x: OX + pw * 0.5 - dw / 2, y: OY - 1.5, width: dw, height: 3 });
    set(top, { d: 'M' + OX + ' 12v8m0-4h' + (pw * a) + 'm0-4v8' });
    set(side, { d: 'M33 ' + OY + 'h8m-4 0v' + (ph * b) + 'm-4 0h8' }); side.style.opacity = sideT.style.opacity = b ? 1 : 0;
    set(topT, { x: OX + pw * a / 2 }); set(sideT, { y: OY + ph * b / 2 + 4 });
    topT.textContent = group(fixed(snap(st.l * a))) + ' ' + D.unit;
    sideT.textContent = group(fixed(snap(st.w * b))) + ' ' + D.unit;
    set(name, { x: OX + pw / 2, y: OY + ph / 2 - (pw < 118 ? 5 : 6) }); set(high, { x: OX + pw / 2, y: OY + ph / 2 + 12 });
    bead.style.left = (OX + pw * a) / 3.4 + '%'; bead.style.top = (OY + 8 + ph * b) / 2.1 + '%';
    rows.forEach(function (li, i) {
      var r = e.rows[i];
      li.classList.toggle('off', !r.on);
      li.children[1].firstChild.textContent = sizeText(D, r, i) + ' × ' + cash(D, r.rate);
      li.children[2].firstChild.textContent = cash(D, r.amount);
    });
    chips.forEach(function (b2, i) { b2.setAttribute('aria-pressed', i === st.o); });
    total.textContent = cash(D, st.shown === null ? e.total : st.shown);
    [l, w].forEach(function (v, i) { ranges[i].value = v; ranges[i].setAttribute('aria-valuetext', group(v) + ' ' + D.unit); });
    return e.total;
  }
  function say() { live.textContent = D.total + ' ' + cash(D, paint()); }
  function stamp(k) { pill.dataset.k = k || ''; pill.lastElementChild.textContent = k ? D[k] : D.sent; }
  function light(i) { head.classList.toggle('lit', i >= 0); lines.forEach(function (s, j) { s.classList.toggle('on', j === i); }); }

  /* the total rolls to its new figure; dragging changes it at once */
  var roll = 0;
  function choose(o) {
    cancelAnimationFrame(roll);
    var from = sums(D, snap(st.l), snap(st.w), st.o).total, to = sums(D, snap(st.l), snap(st.w), o).total, t0 = 0;
    st.o = o;
    if (STILL) { st.shown = null; return paint(); }
    roll = requestAnimationFrame(function go(now) {
      t0 = t0 || now;
      var p = Math.min(1, (now - t0) / 480);
      st.shown = p < 1 ? Math.round((from + (to - from) * arrive(p)) * 100) / 100 : null;
      paint();
      if (p < 1) roll = requestAnimationFrame(go);
    });
  }

  /* ---- the short scene: once, about 9 seconds */
  var tap = function (el) { return [function () { el.classList.add('tap'); }, function () { el.classList.remove('tap'); }]; };
  var A = D.first, B = D.rest;
  var cues = [
    { at: 0, d: 1000, run: function (p) { st.draw = p; paint(); }, on: function () { light(0); } },
    { at: 1050, d: 850, run: function (p) { st.draw = 1 + p; paint(); } },
    { at: 1950, d: 450, run: function (p) { st.draw = 2 + p; paint(); } },
    { at: 2500, d: 800, run: function (p) { st.shown = p < 1 ? Math.round(sums(D, A[0], A[1], 0).total * p * 100) / 100 : null; paint(); }, on: function () { light(1); box.classList.remove('blank'); } },
    { at: 3500, d: 250, on: function () { bead.classList.add('tap'); } },
    { at: 3700, d: 1500, run: function (p) { st.l = A[0] + (B[0] - A[0]) * p; st.w = A[1] + (B[1] - A[1]) * p; paint(); } },
    { at: 5350, d: 250, on: function () { bead.classList.remove('tap'); } },
    { at: 5650, d: 550, on: tap(chips[1])[0], off: function () { tap(chips[1])[1](); choose(1); } },
    { at: 7000, d: 1100, on: function () { light(2); stamp('sent'); } },
    { at: 8100, d: 900, on: function () { stamp('paid'); } }
  ];
  var mode = STILL ? 'end' : 'wait', t = 0, last = 0, raf = 0, seen = false, arm = 0, glowed = false;
  function put(m) { mode = m; var k = m === 'end' ? 'again' : m === 'pause' ? 'play' : 'pause'; btn.dataset.i = k; btn.setAttribute('aria-label', D.btn[k]); }
  function first() {
    t = 0; st.l = A[0]; st.w = A[1]; st.o = 0; st.draw = 0; st.shown = 0; stamp(''); box.classList.add('blank'); box.classList.remove('ask');
    cues.forEach(function (c) { c.a = c.z = false; }); paint();
  }
  function clean() { [bead].concat(chips).forEach(function (e) { e.classList.remove('tap'); }); light(-1); box.classList.remove('blank'); st.draw = 3; st.shown = null; }
  function frame(now) {
    raf = 0;
    if (mode !== 'play' || !seen || document.hidden) return;
    t += last ? Math.min(60, now - last) : 0; last = now;
    cues.forEach(function (c) {
      if (c.z || t < c.at) return;
      if (!c.a) { c.a = true; if (c.on) c.on(); }
      var p = Math.min(1, (t - c.at) / c.d);
      if (c.run) c.run(p < 1 ? ease(p) : 1);
      if (p >= 1) { c.z = true; if (c.off) c.off(); }
    });
    if (cues[cues.length - 1].z) return rest();
    raf = requestAnimationFrame(frame);
  }
  function wake() { last = 0; if (mode === 'play' && seen && !document.hidden && !raf) raf = requestAnimationFrame(frame); }
  function rest() {
    clean(); st.l = B[0]; st.w = B[1]; st.o = 1; paint(); stamp('paid'); put('end'); box.classList.add('ask');
    if (!glowed) { glowed = true; var c = document.querySelector('.hero .btn-store'); c.classList.add('glow'); setTimeout(function () { c.classList.remove('glow'); }, 900); }
  }
  /* the visitor's hand always wins */
  function take() {
    box.classList.remove('ask'); stamp('');
    if (mode === 'end') return;
    clearTimeout(arm); clean(); put('end'); paint();
  }

  function dragTo(e) {
    var r = svg.getBoundingClientRect(), k = 340 / r.width;
    st.l = clamp(((e.clientX - grab[0] - r.left) * k - OX) / S, D.min, D.max[0]);
    st.w = clamp(((e.clientY - grab[1] - r.top) * k - 8 - OY) / S, D.min, D.max[1]);
    paint();
  }
  var grab = null;
  bead.addEventListener('pointerdown', function (e) {
    take(); cancelAnimationFrame(roll); st.shown = null;
    var r = bead.getBoundingClientRect(); grab = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2];
    bead.setPointerCapture(e.pointerId); bead.classList.add('held'); e.preventDefault();
  });
  bead.addEventListener('pointermove', function (e) { if (grab) dragTo(e); });
  ['pointerup', 'pointercancel'].forEach(function (n) { bead.addEventListener(n, function () { if (!grab) return; grab = null; bead.classList.remove('held'); st.l = snap(st.l); st.w = snap(st.w); say(); }); });
  ranges.forEach(function (r, i) {
    r.addEventListener('keydown', function (e) { if (e.key !== 'Tab' && e.key !== 'Shift') take(); });
    r.addEventListener('input', function () { take(); st.shown = null; st[i ? 'w' : 'l'] = +r.value; paint(); });
    r.addEventListener('change', say);
  });
  chips.forEach(function (c, i) { c.addEventListener('click', function () { take(); choose(i); live.textContent = c.textContent + ': ' + D.total + ' ' + cash(D, sums(D, snap(st.l), snap(st.w), i).total); }); });
  box.addEventListener('pointerdown', function (e) { if (!btn.contains(e.target)) take(); });
  btn.addEventListener('click', function () {
    if (mode === 'end') { cancelAnimationFrame(roll); first(); put('play'); wake(); }
    else if (mode === 'pause') { put('play'); wake(); }
    else { clearTimeout(arm); put('pause'); light(-1); }
  });
  document.addEventListener('visibilitychange', wake);

  if (STILL) { st.draw = 3; btn.hidden = true; paint(); stamp('paid'); }
  else {
    /* a card that only peeks over the edge keeps its finished picture; the scene opens when the room is in view */
    var opened = false;
    put('wait'); st.draw = 3; paint();
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1], r = e.intersectionRatio;
      seen = r > 0.1;
      clearTimeout(arm);
      if (mode === 'wait') {
        if (!opened && (r >= 0.55 || !r)) { opened = true; first(); }
        if (r >= 0.55) arm = setTimeout(function () { if (!opened) first(); put('play'); wake(); }, 400);
      } else wake();
    }, { threshold: [0, 0.1, 0.55, 0.9] }).observe($('.dm-room'));
    var sign = document.querySelector('.sign');
    if (sign) { sign.classList.add('arm'); new IntersectionObserver(function (es, o) { if (es[es.length - 1].isIntersecting) { sign.classList.add('go'); o.disconnect(); } }, { threshold: 1 }).observe(sign); }
  }
  box.classList.add('ready');
})(typeof window === 'undefined' ? globalThis : window);
