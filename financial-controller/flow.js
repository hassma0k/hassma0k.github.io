/* The journal-entry simulator card in the hero. The entries, accounts and formulas are the app's own cases
   (businessCases.json: lease-initial, asset-sale-gain-loss, impairment-cgu). The amounts are worked out here from
   example inputs. As in the app: the credit is on the left and the debit on the right in both languages; the value
   runs credit to debit in English, and the entry is read debit to credit in Arabic. Nothing is stored or sent. */
(function (root) {
  'use strict';
  var pv = function (r, n, p) { return r ? p * (1 - Math.pow(1 + r, -n)) / r : n * p; };
  var CASES = [
    function (v) { var a = pv(v.rate / 1200, v.term, v.payment); return { cr: [a], dr: [a] }; },
    function (v) { var a = Math.min(v.accDep, v.cost); return { cr: [v.cost, v.proceeds - (v.cost - a)], dr: [v.proceeds, a] }; },
    function (v) { var l = Math.max(v.carrying - Math.max(v.fvlcd, v.viu), 0), g = Math.min(v.goodwill, l); return { cr: l - g > 0 ? [g, l - g] : [g], dr: [l] }; }
  ];
  var INPUT = [
    { payment: 50000, term: 120, rate: 6 },
    { cost: 1000000, accDep: 600000, proceeds: 500000 },
    { carrying: 50000000, goodwill: 10000000, fvlcd: 38000000, viu: 42000000 }
  ];
  var entry = function (k) { return CASES[k](INPUT[k]); };
  root.controllerEntry = entry;

  var box = document.querySelector('.flow');
  if (!box) return;
  var T = JSON.parse(box.querySelector('script').textContent), RTL = document.documentElement.dir === 'rtl';
  var STILL = matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
  var $ = function (s) { return box.querySelector(s); }, all = function (s) { return [].slice.call(box.querySelectorAll(s)); };
  var chips = all('.pick button'), btn = $('.fbtn'), live = $('[role=status]'), svg = $('.pipe svg'), cols = { cr: $('.col.cr'), dr: $('.col.dr') };
  var swaps = all('[data-swap]'), effects = all('.effects > div');
  var H = 164, W = 54, GAP = 10, NS = 'http://www.w3.org/2000/svg';
  var money = function (v) { return T.money.replace('0', Math.round(v).toLocaleString('en-US')); };
  var clamp = function (v) { return Math.min(1, Math.max(0, v)); };
  var arrive = function (p) { return 1 - Math.pow(1 - p, 3); }, move = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2; };
  var DONE = 2700, HOLD = 4000;
  var k = 0, ms = DONE + 500, tiles = {}, flows = [];

  function build(i) {
    k = i;
    W = svg.clientWidth || W; H = svg.clientHeight || H; svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    var e = entry(i), total = e.dr.reduce(function (a, b) { return a + b; }, 0), y = {};
    ['cr', 'dr'].forEach(function (s) {
      cols[s].textContent = '';
      var h = (H - GAP * (e[s].length - 1)) / e[s].length, big = Math.max.apply(null, e.cr.concat(e.dr));
      y[s] = [];
      tiles[s] = e[s].map(function (v, j) {
        var d = document.createElement('div'), f = document.createElement('i'), n = document.createElement('span'), a = document.createElement('b');
        d.className = 'acc'; n.textContent = T.cases[i][s][j]; a.dir = RTL ? 'rtl' : 'ltr'; a.textContent = money(v);
        d.appendChild(f); d.appendChild(n); d.appendChild(a); cols[s].appendChild(d);
        y[s].push(j * (h + GAP) + h / 2);
        return { el: d, fill: f, amount: a, v: v, level: Math.max(0.16, v / big) };
      });
    });
    /* as in the app: credit c to debit d carries c x d / total */
    svg.textContent = ''; flows = [];
    e.cr.forEach(function (c, ci) {
      e.dr.forEach(function (d, di) {
        var share = c * d / total / total, a = [0, y.cr[ci]], b = [W, y.dr[di]], p = document.createElementNS(NS, 'path'), dot = document.createElementNS(NS, 'circle');
        if (RTL) { var x = a; a = b; b = x; }
        p.setAttribute('d', 'M' + a[0] + ' ' + a[1] + 'C' + W / 2 + ' ' + a[1] + ' ' + W / 2 + ' ' + b[1] + ' ' + b[0] + ' ' + b[1]);
        p.setAttribute('stroke-width', Math.max(3, 16 * share)); p.setAttribute('pathLength', 1);
        dot.setAttribute('r', 5);
        svg.appendChild(p); flows.push({ p: p, dot: dot });
      });
    });
    flows.forEach(function (f) { svg.appendChild(f.dot); f.len = f.p.getTotalLength(); });
    chips.forEach(function (c, j) { c.setAttribute('aria-pressed', j === i); });
    swaps.forEach(function (s) { [].forEach.call(s.children, function (c, j) { c.classList.toggle('on', j === i); c.setAttribute('aria-hidden', j !== i); }); });
  }

  function side(s, enter, fill) {
    tiles[s].forEach(function (t, j) {
      var p = arrive(clamp((ms - enter - j * 120) / 480)), q = move(clamp((ms - fill - j * 120) / 700));
      t.el.style.opacity = p;
      t.el.style.transform = p < 1 ? 'translateX(' + (1 - p) * (s === 'cr' ? -26 : 26) + 'px)' : 'none';
      t.fill.style.transform = 'scaleX(' + t.level * q + ')';
      t.amount.textContent = money(t.v * q);
    });
  }
  /* everything is a function of the time since the decision was picked */
  function draw() {
    var from = RTL ? 'dr' : 'cr', to = RTL ? 'cr' : 'dr';
    side(from, 0, 60); side(to, 420, 1000);
    flows.forEach(function (f, i) {
      f.p.style.strokeDashoffset = 1 - move(clamp((ms - 560) / 620));
      var d = clamp((ms - 760 - i * 90) / 850), pt = f.p.getPointAtLength(f.len * move(d));
      f.dot.setAttribute('cx', pt.x); f.dot.setAttribute('cy', pt.y); f.dot.style.opacity = d > 0 && d < 1 ? Math.min(1, d * 6, (1 - d) * 6) : 0;
    });
    effects.forEach(function (e, i) { var p = clamp((ms - 1700 - i * 200) / 480); e.style.opacity = 0.3 + 0.7 * p; e.classList.toggle('lit', p > 0 && ms < 2600 + i * 200); });
  }

  /* ---- plays the three decisions once, about 12 seconds, then rests on the lease */
  var auto = !STILL, mode = STILL ? 'end' : 'wait', raf = 0, last = 0, seen = false, arm = 0, glowed = false, opened = false;
  function put(m) { mode = m; var i = m === 'end' ? 'again' : m === 'pause' ? 'play' : 'pause'; btn.dataset.i = i; btn.setAttribute('aria-label', T.btn[i]); }
  function first() { auto = true; box.classList.remove('ask'); build(0); ms = 0; draw(); }
  function untap() { chips.forEach(function (c) { c.classList.remove('tap'); }); }
  function rest() {
    auto = false; untap(); put('end'); build(0); ms = DONE + 500; draw(); box.classList.add('ask');
    if (!glowed) { glowed = true; var c = document.querySelector('.hero .badge'); c.classList.add('glow'); setTimeout(function () { c.classList.remove('glow'); }, 900); }
  }
  function frame(now) {
    raf = 0;
    if (mode === 'pause' || mode === 'wait' || !seen || document.hidden) return;
    ms += last ? Math.min(60, now - last) : 0; last = now;
    if (auto && ms > HOLD - 500 && k < 2) chips[k + 1].classList.add('tap');
    if (auto && ms > HOLD) { if (k === 2) return rest(); untap(); build(k + 1); ms = 0; }
    draw();
    if (auto || ms < DONE + 500) raf = requestAnimationFrame(frame);
  }
  function wake() { last = 0; if (!raf) raf = requestAnimationFrame(frame); }
  chips.forEach(function (c, i) {
    c.addEventListener('click', function () {
      clearTimeout(arm); untap(); auto = false; box.classList.remove('ask'); put('end'); build(i);
      ms = STILL ? DONE + 500 : 0; draw();
      var t = T.cases[i], e = entry(i), say = function (s) { return T[s] + ': ' + e[s].map(function (v, j) { return t[s][j] + ' ' + money(v); }).join(RTL ? '، ' : ', '); };
      live.textContent = say('dr') + '. ' + say('cr') + '.';
      seen = true; if (!STILL) wake();
    });
  });
  btn.addEventListener('click', function () {
    if (mode === 'end') { first(); put('play'); wake(); }
    else if (mode === 'pause') { put('play'); wake(); }
    else { clearTimeout(arm); if (!opened) first(); opened = true; put('pause'); }
  });
  document.addEventListener('visibilitychange', wake);
  addEventListener('resize', function () { if (svg.clientWidth !== W || svg.clientHeight !== H) { build(k); draw(); } });
  build(0); ms = DONE + 500; draw();
  if (STILL) btn.hidden = true;
  else {
    put('wait');
    /* a card that only peeks over the edge keeps its finished picture; the scene opens when the entry is in view */
    new IntersectionObserver(function (es) {
      var e = es[es.length - 1], r = e.intersectionRatio;
      seen = r > 0.1;
      clearTimeout(arm);
      if (mode !== 'wait') return wake();
      if (!opened && (r >= 0.6 || !r)) { opened = true; first(); }
      if (r >= 0.6) arm = setTimeout(function () { if (!opened) first(); opened = true; put('play'); wake(); }, 400);
    }, { threshold: [0, 0.1, 0.6, 0.9] }).observe($('.leg'));
  }
  box.classList.add('ready');
})(window);
