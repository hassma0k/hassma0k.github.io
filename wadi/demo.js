// Wadi Kings, the live board in the hero. Made by scripts/wadi-demo.tsx; the numbers below come from the game's own engine.
// Tap an enemy: the bubble shows the result. Tap again: the rider strikes and gets exactly that.
(function () {
  var F = {"you":10,"foes":{"archer":{"hp":9,"dmg":9,"counter":0,"kills":true},"rider":{"hp":10,"dmg":6,"counter":2,"kills":false},"spear":{"hp":10,"dmg":5,"counter":3,"kills":false}},"food":[4,2,0,0]};
  var $ = function (id) { return document.getElementById(id); };
  var box = $('demo');
  if (!box || !box.animate) return;
  var T = JSON.parse($('demo-text').textContent);
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var world = $('demo-world'), bubble = $('demo-bubble'), say = $('demo-say'), more = $('demo-more'), ctl = $('demo-ctl'), finger = $('demo-finger');
  var U = {};
  [].forEach.call(world.querySelectorAll('[data-u]'), function (el) { U[el.dataset.u] = el; });
  var hp = {}, open = null, struck = false, mine = false, fx = [];

  function later(ms, f) { fx.push(setTimeout(f, still ? 0 : ms)); }
  function caption(t) { if (say.textContent !== t) say.textContent = t; }
  function health(k, n, cut) {
    var max = k === 'you' ? F.you : F.foes[k].hp;
    hp[k] = n;
    U[k].querySelector('em').textContent = n;
    var bar = U[k].querySelector('i');
    bar.style.setProperty('--hp', n / max);
    bar.style.setProperty('--cut', (cut || 0) / max); // the part that will be lost
    bar.className = n / max > 0.5 ? '' : n / max > 0.25 ? 'mid' : 'low';
  }
  function close() {
    open = null;
    box.classList.remove('open', 'bad', 'done');
    for (var k in U) { U[k].classList.remove('on'); health(k, hp[k]); }
    more.textContent = '';
  }
  function fresh() {
    fx.forEach(clearTimeout); fx = [];
    struck = false;
    health('you', F.you);
    for (var k in F.foes) { health(k, F.foes[k].hp); U[k].classList.remove('gone'); }
    close();
    caption(T.start);
  }
  function preview(k) {
    if (struck) fresh();
    close();
    var p = F.foes[k];
    open = k;
    $('demo-deal').textContent = p.dmg;
    $('demo-take').textContent = p.counter;
    $('demo-falls').hidden = !p.kills;
    bubble.style.setProperty('--col', U[k].style.getPropertyValue('--x'));
    box.classList.toggle('bad', p.counter > 0);
    box.classList.add('open');
    U[k].classList.add('on');
    health(k, hp[k], p.dmg);
    health('you', hp.you, p.counter);
    caption(T.again);
    more.textContent = T.names[k] + '. ' + T.deal + ' ' + p.dmg + (p.kills ? ', ' + T.falls : '') + '. ' + T.take + ' ' + p.counter + '.';
  }
  function minus(k, n) {
    if (still || !n) return;
    var s = document.createElement('span');
    s.className = 'minus';
    s.textContent = '-' + n;
    s.setAttribute('aria-hidden', 'true');
    U[k].appendChild(s);
    setTimeout(function () { s.remove(); }, 1100);
  }
  function nudge(k, dx, dy, ms) {
    if (!still) U[k].querySelector('img').animate([{ transform: 'none' }, { transform: 'translate(' + dx + '%,' + dy + '%)', easing: 'cubic-bezier(.4,0,.2,1)' }, { transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
  }
  function strike(k) {
    var p = F.foes[k], me = U.you, it = U[k];
    var dx = (it.style.getPropertyValue('--x') - me.style.getPropertyValue('--x')) * 40, dy = (it.style.getPropertyValue('--y') - me.style.getPropertyValue('--y')) * 40;
    struck = true;
    nudge('you', dx, dy, 220);
    later(110, function () {
      it.classList.add('hit');
      setTimeout(function () { it.classList.remove('hit'); }, 200);
      minus(k, p.dmg);
      health(k, hp[k] - p.dmg);
      if (p.kills) it.classList.add('gone');
    });
    if (p.counter) later(430, function () {
      nudge(k, -dx, -dy, 220);
      later(110, function () { minus('you', p.counter); health('you', hp.you - p.counter); });
    });
    later(p.counter ? 900 : 500, function () { box.classList.add('done'); caption(T.done); });
    more.textContent = '';
  }
  function tap(k) { if (open === k && !struck) strike(k); else preview(k); }

  /* ---------- the short show: plays once, stops off screen, and ends for good at the first touch ---------- */
  var line = [
    [300, function () { fresh(); }],
    [900, function () { point('archer'); }],
    [1600, function () { press(); preview('archer'); }],
    [3300, function () { point('spear'); }],
    [3900, function () { press(); preview('spear'); }],
    [5700, function () { point('archer'); }],
    [6300, function () { press(); preview('archer'); }],
    [7500, function () { press(); strike('archer'); }],
    [8100, function () { finger.classList.remove('show'); }],
    [11000, function () { fresh(); end(); }],
  ];
  var clock = 0, step = 0, playing = false, paused = false, seen = false, last = 0, glowed = false;
  function point(k) {
    finger.style.setProperty('--x', U[k].style.getPropertyValue('--x'));
    finger.style.setProperty('--y', U[k].style.getPropertyValue('--y'));
    finger.classList.add('show');
  }
  function press() { finger.animate([{ scale: 1 }, { scale: 0.7 }, { scale: 1 }], { duration: 260, pseudoElement: '::before' }); }
  function mode(m) { ctl.className = 'demo-ctl ' + m; ctl.setAttribute('aria-label', T[m]); ctl.title = T[m]; }
  function frame(now) {
    if (!playing) return;
    if (seen && !paused && !document.hidden) {
      clock += Math.min(now - last, 100);
      while (playing && step < line.length && clock >= line[step][0]) line[step++][1]();
    }
    last = now;
    if (playing) requestAnimationFrame(frame);
  }
  function play() {
    clock = 0; step = 0; paused = false; playing = true; mine = false;
    say.parentNode.setAttribute('aria-live', 'off');
    mode('pause');
    last = performance.now();
    requestAnimationFrame(frame);
  }
  function end() {
    playing = false;
    mode('replay');
    box.classList.add('invite');
    if (!glowed) {
      glowed = true;
      var b = document.querySelector('#cta a');
      if (b) b.animate([{ boxShadow: '0 0 0 0 rgba(255,255,255,0)' }, { boxShadow: '0 0 0 6px rgba(255,255,255,.65)' }, { boxShadow: '0 0 0 9px rgba(255,255,255,0)' }], { duration: 600, easing: 'ease-out' });
    }
  }
  function take() { // the visitor plays from here on
    playing = false;
    if (!mine) { mine = true; mode('reset'); say.parentNode.setAttribute('aria-live', 'polite'); }
    finger.classList.remove('show');
    box.classList.remove('invite');
  }

  for (var k in F.foes) (function (k) { U[k].addEventListener('click', function () { var was = mine || !playing; take(); if (!was) fresh(); tap(k); }); })(k);
  world.addEventListener('click', function (e) { if (!e.target.closest('button')) { take(); fresh(); } });
  ctl.addEventListener('click', function () {
    if (playing) { paused = !paused; mode(paused ? 'play' : 'pause'); box.classList.toggle('hold', paused); }
    else if (mine || still) { take(); fresh(); }
    else { box.classList.remove('invite'); play(); }
  });

  // The page shows the finished preview until the board has been in view for a moment.
  health('you', F.you);
  for (var q in F.foes) health(q, F.foes[q].hp);
  preview('archer');
  open = null; // the first tap always shows a result, it never strikes
  if (still) { caption(T.start); mode('reset'); return; }
  mode('pause');
  var waiting = 0, started = false;
  new IntersectionObserver(function (es) {
    seen = es[es.length - 1].intersectionRatio >= 0.5;
    clearTimeout(waiting);
    if (seen && !started) waiting = setTimeout(function () { if (!started && !mine) { started = true; play(); } }, 400);
  }, { threshold: [0, 0.5] }).observe(box);

  /* ---------- "gold and food": three turns of an army that eats more than it grows ---------- */
  var strip = $('food');
  if (strip && !still) strip.classList.add('run'), $('food-n').textContent = F.food[0], new IntersectionObserver(function (es, o) {
    if (!es[0].isIntersecting) return;
    o.disconnect();
    var n = $('food-n'), i = 0;
    var show = function () {
      n.textContent = F.food[i];
      n.animate([{ transform: 'translateY(-35%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 180, easing: 'ease-out' });
      strip.classList.toggle('left', i === F.food.length - 1);
      if (++i < F.food.length) setTimeout(show, 900);
    };
    show();
  }, { threshold: 0.9 }).observe(strip);
})();
