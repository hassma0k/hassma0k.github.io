// A post links to a landing page with ?from=tiktok (or ig, fb, wa, ...). This puts that word on the page's App Store
// buttons, so App Store Connect can count the downloads of each channel. Nothing is stored and nothing is sent.
// (Wallwise and Fusecore have their own daily totals: count.js in their folders.)
(function () {
  var from = (new URLSearchParams(location.search).get('from') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
  if (!from) return;
  document.querySelectorAll('a[href^="https://apps.apple.com/"]').forEach(function (a) {
    var u = new URL(a.href);
    if (u.searchParams.has('action')) return;
    u.searchParams.set('ct', from);
    a.href = u.href;
  });
})();
