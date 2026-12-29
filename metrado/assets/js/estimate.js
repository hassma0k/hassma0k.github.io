/* The estimate calculator on /es/estimados/. Nothing is stored and nothing is sent. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var form = $('estimate');
  if (!form) return;
  var DOOR = 21, WINDOW = 12;
  var NAMES = { paint: 'Interior painting', drywall: 'Drywall', floor: 'Flooring' };
  var num = function (id) { var s = $(id).value.trim().replace(/[$\s]/g, ''); if (/^\d+,\d{1,2}$/.test(s)) s = s.replace(',', '.'); s = s.replace(/,/g, ''); return s === '' ? NaN : Number(s); };
  var ft = function (v) { return (Math.round(v * 100) / 100).toLocaleString('en-US'); };
  var usd = function (v) { return '$' + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };
  var cents = function (area, price) { return Math.round((area * price + 1e-9) * 100) / 100; };
  var trade = function () { return form.querySelector('input[name=trade]:checked').value; };

  function estimate(v) {
    var lines = [];
    if (v.trade === 'floor') lines.push(['Floor', v.l * v.w]);
    else {
      var off = v.doors * DOOR + v.windows * WINDOW;
      lines.push(['Walls', (v.l + v.w) * 2 * v.h - off, off]);
      if (v.ceiling) lines.push(['Ceiling', v.l * v.w]);
    }
    var rows = lines.map(function (x) { return { label: x[0], area: x[1], off: x[2] || 0, amount: cents(x[1], v.price) }; });
    return { rows: rows, total: rows.reduce(function (a, r) { return a + r.amount; }, 0) };
  }
  function read() {
    var v = { trade: trade(), l: num('len'), w: num('wid'), h: num('hei'), price: num('price'), ceiling: $('ceiling').checked, doors: num('doors') || 0, windows: num('windows') || 0 };
    var need = v.trade === 'floor' ? [v.l, v.w, v.price] : [v.l, v.w, v.h, v.price];
    if (!need.every(function (x) { return x > 0 && x < 10000; }) || v.doors < 0 || v.windows < 0) return null;
    var e = estimate(v);
    return e.rows.every(function (r) { return r.area > 0; }) ? { v: v, e: e } : null;
  }
  function size(v) { return ft(v.l) + ' × ' + ft(v.w) + ' ft' + (v.trade === 'floor' ? '' : ', ' + ft(v.h) + ' ft walls'); }
  function rowText(r, v) { return ft(r.area) + ' sq ft × ' + usd(v.price); }
  function message(d) {
    return ['Estimate: ' + NAMES[d.v.trade], 'Room: ' + size(d.v)]
      .concat(d.e.rows.map(function (r) { return r.label + ': ' + rowText(r, d.v) + ' = ' + usd(r.amount); }))
      .concat(['Total: ' + usd(d.e.total)]).join('\n');
  }
  function put(id, s) { $(id).textContent = s; }
  function draw() {
    var floor = trade() === 'floor', d = read();
    form.querySelectorAll('[data-walls]').forEach(function (n) { n.hidden = floor; });
    $('bad').hidden = !!d; $('paper').hidden = !d;
    form.querySelectorAll('[data-send]').forEach(function (b) { b.disabled = !d; });
    if (!d) return;
    put('p-job', NAMES[d.v.trade]); put('p-size', size(d.v)); put('p-total', usd(d.e.total));
    var box = $('p-rows'); box.textContent = '';
    d.e.rows.forEach(function (r) {
      var li = document.createElement('li'), a = document.createElement('span'), b = document.createElement('small'), c = document.createElement('b');
      a.textContent = r.label; b.textContent = rowText(r, d.v) + (r.off ? ' (' + ft(r.off) + ' sq ft of openings taken off)' : ''); c.textContent = usd(r.amount);
      a.appendChild(b); li.appendChild(a); li.appendChild(c); box.appendChild(li);
    });
  }
  window.metradoEstimate = estimate;
  window.metradoMessage = function () { var d = read(); return d && message(d); };
  form.addEventListener('input', draw);
  form.addEventListener('change', draw);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  $('sms').addEventListener('click', function () { location.href = 'sms:?&body=' + encodeURIComponent(message(read())); });
  $('wa').addEventListener('click', function () { window.open('https://wa.me/?text=' + encodeURIComponent(message(read())), '_blank', 'noopener'); });
  $('copy').addEventListener('click', function () {
    var b = this, done = function () { b.textContent = b.dataset.done; setTimeout(function () { b.textContent = b.dataset.label; }, 1800); };
    navigator.clipboard.writeText(message(read())).then(done, function () {});
  });
  draw();
})();
