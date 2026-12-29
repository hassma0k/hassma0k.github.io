/* H360: the readiness card in the hero. Three sliders move the score with the app's own rule
   (ReadinessEngine.swift, normal ranges, sleep need 7 h 30 m). Example numbers only.
   No storage, no network. Without this script the card stays a finished still. */
(function () {
  'use strict';
  var STILL = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var REST = [426, 8, -2], START = [300, -10, 3], NEED = 450;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var out = function (p) { return 1 - Math.pow(1 - p, 3); };
  var move = function (p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(2 - 2 * p, 3) / 2; };
  var dial = function (p) { var c = 1.1; return 1 + (c + 1) * Math.pow(p - 1, 3) + c * Math.pow(p - 1, 2); };

  /* the app's rule */
  function parts(v) {
    return [
      clamp(100 * (v[0] - 0.6 * NEED) / (0.4 * NEED), 0, 100),
      clamp(70 + 15 * Math.log(1 + v[1] / 100) / 0.12, 0, 100),
      clamp(70 - 15 * v[2] / 2.5, 0, 100)
    ];
  }
  function score(v) { var p = parts(v); return Math.round(0.3 * p[0] + 0.4 * p[1] + 0.3 * p[2]); }
  function band(s) { return s >= 85 ? 3 : s >= 70 ? 2 : s >= 50 ? 1 : 0; }
  window.h360Readiness = { score: score, band: band };

  var W = {
    en: {
      band: ['Low', 'Moderate', 'Good', 'Peak'], usual: 'at your usual',
      time: function (h, m) { return h + 'h ' + m + 'm'; },
      hrv: function (n) { return Math.abs(n) + '% ' + (n > 0 ? 'above' : 'below') + ' usual'; },
      hr: function (n) { return Math.abs(n) + ' bpm ' + (n > 0 ? 'above' : 'below') + ' usual'; },
      say: function (s, b) { return 'Readiness ' + s + ' of 100, ' + b; },
      btn: { pause: 'Pause', play: 'Play', again: 'Replay' }
    },
    ar: {
      band: ['منخفضة', 'متوسطة', 'جيدة', 'ممتازة'], usual: 'عند المعتاد',
      time: function (h, m) { return h + ' س ' + m + ' د'; },
      hrv: function (n) { return (n > 0 ? 'أعلى' : 'أقل') + ' من المعتاد بـ' + Math.abs(n) + '%'; },
      hr: function (n) { return (n > 0 ? 'أعلى' : 'أقل') + ' من المعتاد بـ' + Math.abs(n) + ' نبضة/د'; },
      say: function (s, b) { return 'الجاهزية ' + s + ' من 100، ' + b; },
      btn: { pause: 'إيقاف مؤقت', play: 'تشغيل', again: 'إعادة' }
    }
  };
  var glowed = false, taken = false;

  function card(el) {
    var w = W[el.getAttribute('lang')], $ = function (s) { return el.querySelector(s); };
    var arc = $('.rd-arc'), num = $('.rd-n'), word = $('.rd-band'), live = $('.vh'), btn = $('.rd-btn');
    var tips = [].slice.call(el.querySelectorAll('.rd-say p'));
    var rows = [].slice.call(el.querySelectorAll('.rd-s')).map(function (r) {
      var i = r.querySelector('input');
      return { box: r, input: i, val: r.querySelector('.rd-v'), step: i.step, min: +i.min, max: +i.max };
    });
    var v = REST.slice(), sweep = 1, was = -1;

    function text(i) {
      var n = Math.round(v[i]);
      if (i === 0) return w.time(Math.floor(n / 60), ('0' + n % 60).slice(-2));
      return n === 0 ? w.usual : i === 1 ? w.hrv(n) : w.hr(n);
    }
    function draw() {
      var whole = v.map(Math.round), s = score(whole), b = band(s), p = parts(whole), shown = Math.max(0, Math.round(s * sweep));
      arc.style.strokeDashoffset = 100 - clamp(s * sweep, 0, 100);
      arc.style.opacity = s * sweep < 0.5 ? 0 : 1;
      num.textContent = shown;
      el.dataset.tone = b > 1 ? 'good' : 'low';
      if (b !== was) {
        word.textContent = w.band[b];
        tips.forEach(function (t, i) { t.classList.toggle('is', i === b); t.setAttribute('aria-hidden', i !== b); });
        was = b;
      }
      rows.forEach(function (r, i) {
        r.box.style.setProperty('--p', (v[i] - r.min) / (r.max - r.min));
        r.box.dataset.tone = p[i] >= 70 ? 'good' : 'low';
        r.val.textContent = text(i);
        r.input.value = v[i];
        r.input.setAttribute('aria-valuetext', text(i));
      });
    }
    function announce() { live.textContent = w.say(score(v.map(Math.round)), w.band[was]) + '. ' + tips[was].textContent; }
    function free(yes) { rows.forEach(function (r) { r.input.step = yes ? 'any' : r.step; }); }

    /* the short scene: once, about 8 seconds */
    function drag(i, to) {
      return [function () { rows[i].box.classList.add('hand'); }, function (p) { v[i] = START[i] + (to - START[i]) * p; draw(); },
        function () { rows[i].box.classList.remove('hand'); }];
    }
    var cues = [
      { at: 0, d: 1200, e: dial, run: function (p) { sweep = p; draw(); } },
      { at: 2700, d: 1500, e: move, h: drag(0, REST[0]) },
      { at: 4700, d: 1200, e: move, h: drag(1, REST[1]) },
      { at: 6300, d: 1000, e: move, h: drag(2, REST[2]) }
    ];
    var t = 0, last = 0, raf = 0, seen = false, mode = STILL ? 'end' : 'wait', arm = 0;

    function set(m) {
      mode = m;
      var k = m === 'end' ? 'again' : m === 'pause' ? 'play' : 'pause';
      btn.dataset.i = k;
      btn.setAttribute('aria-label', w.btn[k]);
    }
    function first() { v = START.slice(); sweep = 0; t = 0; free(true); cues.forEach(function (c) { c.on = c.done = false; }); draw(); }
    function frame(now) {
      raf = 0;
      if (mode !== 'play' || !seen || document.hidden) return;
      t += last ? Math.min(60, now - last) : 0;
      last = now;
      cues.forEach(function (c) {
        if (c.done || t < c.at) return;
        var p = Math.min(1, (t - c.at) / c.d);
        if (!c.on) { c.on = true; if (c.h) c.h[0](); }
        (c.h ? c.h[1] : c.run)(p < 1 ? c.e(p) : 1);
        if (p >= 1 && (!c.h || t > c.at + c.d + 180)) { c.done = true; if (c.h) c.h[2](); }
      });
      if (cues.every(function (c) { return c.done; })) return rest();
      raf = requestAnimationFrame(frame);
    }
    function wake() { last = 0; if (mode === 'play' && seen && !document.hidden && !raf) raf = requestAnimationFrame(frame); }
    function rest() {
      v = REST.slice(); sweep = 1; free(false); draw(); set('end');
      el.classList.add('hint');
      if (!glowed) {
        glowed = true;
        var cta = el.closest('.hero').querySelector('.duo a');
        if (cta) { cta.classList.add('glow'); setTimeout(function () { cta.classList.remove('glow'); }, 900); }
      }
    }
    /* the visitor's hand always wins */
    function take() {
      el.classList.remove('hint');
      taken = true;
      if (mode === 'end') return;
      clearTimeout(arm);
      sweep = 1;
      v = v.map(Math.round);
      rows.forEach(function (r) { r.box.classList.remove('hand'); });
      free(false);
      set('end');
      draw();
    }

    rows.forEach(function (r, i) {
      r.input.addEventListener('pointerdown', take);
      r.input.addEventListener('keydown', function (e) { if (e.key !== 'Tab' && e.key !== 'Shift') take(); });
      r.input.addEventListener('input', function () { take(); v[i] = +r.input.value; draw(); });
      r.input.addEventListener('change', announce);
    });
    el.addEventListener('pointerdown', function (e) { if (!btn.contains(e.target)) take(); });
    btn.addEventListener('click', function () {
      el.classList.remove('hint');
      if (mode === 'end') { first(); set('play'); wake(); }
      else if (mode === 'pause') { set('play'); wake(); }
      else { clearTimeout(arm); if (mode === 'wait') first(); set('pause'); }
    });
    document.addEventListener('visibilitychange', wake);

    if (STILL || !('IntersectionObserver' in window)) { mode = 'end'; btn.hidden = true; free(false); draw(); }
    else {
      /* a card that only peeks over the edge keeps its finished picture; the scene opens when the ring is in view */
      var opened = false;
      set('wait'); draw();
      new IntersectionObserver(function (es) {
        var e = es[es.length - 1], r = e.intersectionRatio;
        seen = r > 0.1;
        clearTimeout(arm);
        if (mode !== 'wait') return wake();
        if (taken) { sweep = 1; v = REST.slice(); free(false); draw(); return set('end'); }
        if (!opened && (r >= 0.6 || !r)) { opened = true; first(); }
        if (r >= 0.6) arm = setTimeout(function () { if (!opened) first(); set('play'); wake(); }, 400);
      }, { threshold: [0, 0.1, 0.6, 0.9] }).observe($('.rd-top'));
    }
    el.classList.add('on');
  }
  [].forEach.call(document.querySelectorAll('.rd'), card);

  /* one more small touch: a light passes over the plate, then the calorie range appears */
  if (!STILL && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('go'); io.unobserve(e.target); } });
    }, { threshold: 0.45 });
    [].forEach.call(document.querySelectorAll('.plate'), function (p) { p.classList.add('arm'); io.observe(p); });
  }
})();
