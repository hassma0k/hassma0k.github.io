// Plays the film of one turn (turn.mp4, made by scripts/turn-film.mjs from the real game) while it is on screen, and lays the
// step names, the forecast card and the finger over it in the language of the page. All times are seconds of the film.
(function () {
  var root = document.getElementById('turn');
  if (!root) return;
  var $ = function (s) { return root.querySelector(s); };
  var T = JSON.parse(root.dataset.text), video = $('video'), screen = $('.screen'), hand = $('.hand'), card = $('.fc'), hit = $('.hit'), take = $('.take');
  var say = $('.say'), num = $('.num'), btn = $('button'), dots = root.querySelectorAll('.dots i');
  var STEPS = [0, 2.1, 3.7, 5.95, 7.4], CARD = [3.95, 6.15], TAKE = [9.0, 9.75];
  // where the finger taps: a spot on the map in % of the picture, or a button of the overlay
  var TAPS = [[1, 23.2, 48], [2.5, 50, 50], [3.9, 63.4, 48], [6.1, hit], [7.7, 43, 62], [8.5, 63.4, 48], [9.6, take]];
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches || (navigator.connection && navigator.connection.saveData);
  var wanted = !still, visible = false, raf = 0, shown = 2;

  function spot(tap) {
    var w = screen.clientWidth, h = screen.clientHeight;
    if (typeof tap[1] === 'number') return [tap[1] * w / 100, tap[2] * h / 100];
    var a = screen.getBoundingClientRect(), b = tap[1].getBoundingClientRect();
    return [b.left - a.left + b.width * 0.62, b.top - a.top + b.height * 0.6];
  }
  function draw() {
    var t = video.currentTime, step = 0, i;
    while (step < 4 && t >= STEPS[step + 1]) step++;
    if (step !== shown) {
      shown = step;
      say.textContent = T.steps[step]; num.textContent = step + 1;
      for (i = 0; i < 5; i++) dots[i].classList.toggle('now', i === step);
    }
    video.style.opacity = Math.min(1, 0.3 + t * 2.4, 0.3 + (video.duration - t) * 2.4 || 1); // a soft restart
    card.classList.toggle('on', t >= CARD[0] && t < CARD[1]);
    take.classList.toggle('on', t >= TAKE[0] && t < TAKE[1]);
    var k = 0;
    while (k < TAPS.length - 1 && t > TAPS[k][0] + 0.25) k++;
    var tap = TAPS[k], to = spot(tap), from = k ? spot(TAPS[k - 1]) : [to[0] + 40, to[1] + 60];
    var start = Math.max(k ? TAPS[k - 1][0] + 0.25 : 0.2, tap[0] - 0.75), p = Math.min(1, Math.max(0, (t - start) / (tap[0] - 0.12 - start)));
    p = p * p * (3 - 2 * p);
    var down = Math.abs(t - tap[0]) < 0.13, end = TAPS[TAPS.length - 1][0];
    hand.style.transform = 'translate(' + (from[0] + (to[0] - from[0]) * p).toFixed(1) + 'px,' + (from[1] + (to[1] - from[1]) * p).toFixed(1) + 'px) scale(' + (down ? 0.86 : 1) + ')';
    var away = Math.max(4.5 - t, t - 5.3) * 4; // the finger leaves while the forecast is read
    hand.style.opacity = Math.max(0, Math.min(1, (t - 0.3) * 4, (end + 0.5 - t) * 4, away));
    hit.classList.toggle('down', down && tap[1] === hit);
    take.classList.toggle('down', down && tap[1] === take);
  }
  function loop() { draw(); raf = requestAnimationFrame(loop); }
  function label() { btn.classList.toggle('paused', !wanted); btn.setAttribute('aria-label', wanted ? T.pause : T.play); }
  function sync() {
    label();
    if (wanted && visible && !document.hidden) {
      var p = video.play();
      if (p) p.catch(function (e) { if (e.name === 'NotAllowedError') { wanted = false; label(); } }); // Low Power Mode: the play button stays
    } else video.pause();
  }
  video.controls = false;
  video.muted = true;
  btn.hidden = false;
  video.addEventListener('playing', function () { if (!raf) loop(); });
  video.addEventListener('pause', function () { cancelAnimationFrame(raf); raf = 0; });
  btn.addEventListener('click', function () { wanted = !wanted; sync(); });
  document.addEventListener('visibilitychange', sync);
  if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; sync(); }, { threshold: 0.35 }).observe(screen);
  else label();
})();
