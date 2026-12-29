// The live conversation in the hero. Texts and numbers are in the page (scripts/site-demo.mjs).
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var room = $('room'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!room || !room.animate || !window.IntersectionObserver) return;
  var D = JSON.parse($('room-d').textContent), cap = $('room-cap'), ctl = $('room-ctl'), finger = $('room-f');
  var list = room.querySelector('.ans'), res = room.querySelector('.res');
  var ans = [].slice.call(list.children), says = [].slice.call(res.children), meters = [].slice.call(room.querySelectorAll('.mt'));
  var sign = function (v) { return v > 0 ? '+' + v : v < 0 ? '\u2212' + -v : '0'; };

  /** Shows the three meters as they stand after answer i (-1: before any answer). */
  function set(i) {
    var m = i < 0 ? D.start : D.after[i];
    meters.forEach(function (e, n) {
      var k = e.dataset.k, v = m[k], d = v - D.start[k], em = e.querySelector('em');
      e.className = 'mt ' + (k === 'headroom' ? (v < 0 ? 'neg' : v <= 1 ? 'mid' : 'pos') : v > 0 ? 'pos' : v < 0 ? 'neg' : 'nil');
      e.style.setProperty('--v', v / D.top);
      e.querySelector('b').textContent = sign(v);
      em.textContent = i < 0 || !d ? '' : d > 0 ? '\u25B2' + d : '\u25BC' + -d;
      em.className = d < 0 ? 'dn' : '';
      if (em.textContent && !still) em.animate([{ opacity: 0, transform: d > 0 ? 'translateY(8px)' : 'translateY(-8px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: n * 120, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.2,1)' });
    });
    ans.forEach(function (b, n) { b.className = i < 0 ? '' : n === i ? 'on' : 'off'; if (i < 0) b.removeAttribute('aria-pressed'); else b.setAttribute('aria-pressed', n === i); });
    says.forEach(function (p) { p.classList.toggle('on', +p.dataset.i === i); });
  }
  function clear() { set(-1); cap.textContent = ''; }
  function pick(i) { list.classList.remove('in'); set(i); }

  /* the short show: once, only while it is on screen, and never again after the first touch */
  var line = [
    [0, function () { clear(); list.classList.add('in'); }],
    [1900, function () { point(ans[0]); }],
    [2700, function () { press(); pick(0); }],
    [3500, function () { finger.classList.remove('show'); }],
    [6000, function () { cap.textContent = D.again; }],
    [8000, end]
  ];
  var clock = 0, at = 0, last = 0, playing = false, paused = false, seen = false, mine = false, started = false, glowed = false, wait = 0;
  function point(o) {
    var a = room.getBoundingClientRect(), b = o.getBoundingClientRect();
    finger.style.transform = 'translate(' + (b.left - a.left + b.width / 2) + 'px,' + (b.top - a.top + b.height * 0.6) + 'px)';
    finger.classList.add('show');
  }
  function press() { finger.animate([{ scale: 1 }, { scale: 0.7 }, { scale: 1 }], { duration: 260, pseudoElement: '::before' }); }
  function mode(m) { ctl.className = m; ctl.setAttribute('aria-label', D[m]); ctl.title = D[m]; }
  function frame(now) {
    if (!playing) return;
    if (seen && !paused && !document.hidden) {
      clock += Math.min(now - last, 100);
      while (playing && at < line.length && clock >= line[at][0]) line[at++][1]();
    }
    last = now;
    requestAnimationFrame(frame);
  }
  function play() {
    clock = at = 0; paused = false; playing = started = true;
    res.setAttribute('aria-live', 'off'); room.classList.remove('invite');
    mode('pause'); last = performance.now(); requestAnimationFrame(frame);
  }
  function end() {
    playing = false; mode('replay'); room.classList.add('invite');
    var b = document.querySelector('.hero .btns a');
    if (!glowed && b) { glowed = true; b.animate([{ boxShadow: '0 0 0 0 rgba(201,172,114,0)' }, { boxShadow: '0 0 0 6px rgba(201,172,114,.45)' }, { boxShadow: '0 0 0 9px rgba(201,172,114,0)' }], { duration: 600, easing: 'ease-out' }); }
  }
  function take() {
    playing = false; mine = true; mode('reset'); res.setAttribute('aria-live', 'polite');
    finger.classList.remove('show'); room.classList.remove('invite');
  }
  ans.forEach(function (b, i) { b.addEventListener('click', function () { take(); pick(i); cap.textContent = D.again; }); });
  ctl.addEventListener('click', function () {
    if (playing) { paused = !paused; mode(paused ? 'play' : 'pause'); }
    else if (mine || still) { take(); clear(); }
    else play();
  });
  if (still) return;
  mode('pause');
  new IntersectionObserver(function (es) {
    seen = es[es.length - 1].intersectionRatio >= 0.45;
    clearTimeout(wait);
    if (seen && !started && !mine) wait = setTimeout(function () { if (!mine) play(); }, 400);
  }, { threshold: [0, 0.45] }).observe(room);

  /* further down: the pages come out from behind the phone, once */
  var docs = document.querySelector('.docs.four');
  if (docs && docs.getBoundingClientRect().top > innerHeight) {
    docs.classList.add('wait');
    new IntersectionObserver(function (es, o) {
      if (!es[0].isIntersecting) return;
      o.disconnect(); docs.classList.add('go'); docs.classList.remove('wait');
    }, { threshold: 0.25 }).observe(docs);
  }
})();
