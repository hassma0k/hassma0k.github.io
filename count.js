// Adds 1 to a daily total: a visit, or a tap on the App Store, Android, free demo, Mizan download or WhatsApp button, and which site the visitor came from.
// Sends only the game, the page's language, the site name and which of these it was. No cookie, no id, nothing kept in the browser.
(function () {
  if (location.hostname !== 'hassma0k.github.io' || navigator.doNotTrack === '1' || navigator.globalPrivacyControl || navigator.webdriver) return;
  var site = location.pathname.split('/')[1].replace('mizan-download', 'mizan'), page = document.documentElement.lang;
  var from = (/[?&]from=([a-z]+)/.exec(location.search) || [])[1] || '';
  var ref = '';
  try { ref = new URL(document.referrer).hostname; } catch (e) {}
  if (ref === location.hostname && !from) from = 'other';
  var names = { itch: /(^|\.)itch\.(io|zone)$/, indiedb: /(^|\.)(indiedb|moddb)\.com$/, igdb: /(^|\.)igdb\.com$/, reddit: /(^|\.)reddit\.com$/,
    instagram: /(^|\.)instagram\.com$/, tiktok: /(^|\.)tiktok\.com$/, youtube: /(^|\.)(youtube\.com|youtu\.be)$/,
    linkedin: /(^|\.)(linkedin\.com|lnkd\.in)$/, snapchat: /(^|\.)snapchat\.com$/, whatsapp: /(^|\.)(whatsapp\.com|wa\.me)$/, search: /(^|\.)(google|bing|duckduckgo|yandex)\.[a-z.]+$/, friends: /^$/ };
  var source = from in names ? from : from === 'ig' ? 'instagram' : from === 'wa' ? 'whatsapp' : 'other';
  if (!from) for (var k in names) if (ref && names[k].test(ref)) source = k;
  function hit(event) {
    fetch('https://znskogxiaywthbthbdmd.supabase.co/rest/v1/rpc/site_hit', {
      method: 'POST', keepalive: true, referrerPolicy: 'no-referrer', headers: { apikey: 'sb_publishable_ohz5-cGqJgAdSXpe3CRCnw_6Ws2iQ_U', 'content-type': 'application/json' },
      body: JSON.stringify({ p_site: site, p_page: page, p_source: source, p_event: event }),
    }).catch(function () {});
  }
  hit('visit');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (a.hostname === 'apps.apple.com') hit('store');
    else if (/\/MizanPOS-Setup\.exe$/.test(a.pathname)) hit('windows');
    else if (a.hostname === 'wa.me') hit('whatsapp');
    else if (a.hostname === 'play.google.com' || a.hostname === 'groups.google.com' || (/android/.test(a.pathname) && a.hostname === location.hostname)) hit('android');
    else if (a.hostname === 'hassma0k.itch.io' || /\/play\/?$/.test(a.pathname)) hit('demo');
  });
})();
