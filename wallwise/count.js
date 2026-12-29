// Adds 1 to a daily total: a visit, a tap on the App Store button or a tap on the demo button, from itch.io or from elsewhere.
// Sends only the page's language, "itch" or "other", and which of the three it was. No cookie, no id, nothing kept in the browser.
(function () {
  if (location.hostname !== 'hassma0k.github.io' || navigator.doNotTrack === '1' || navigator.globalPrivacyControl || navigator.webdriver) return;
  var page = document.documentElement.lang === 'ar' ? 'ar' : 'en';
  var itch = /[?&]from=itch/.test(location.search) || /^https:\/\/([a-z0-9-]+\.)*itch\.(io|zone)\//.test(document.referrer);
  function hit(event) {
    fetch('https://znskogxiaywthbthbdmd.supabase.co/rest/v1/rpc/ag_site_hit', {
      method: 'POST', keepalive: true, referrerPolicy: 'no-referrer', headers: { apikey: 'sb_publishable_ohz5-cGqJgAdSXpe3CRCnw_6Ws2iQ_U', 'content-type': 'application/json' },
      body: JSON.stringify({ p_page: page, p_source: itch ? 'itch' : 'other', p_event: event }),
    }).catch(function () {});
  }
  hit('visit');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.hostname === 'apps.apple.com') hit('store');
    else if (a.hostname === 'hassma0k.itch.io') hit('demo');
  });
})();
