/* Metrado quote viewer (/p/#1.<payload>): the client's page. It is the business's document, so its name and
   colour come first and Metrado stays in the footer.
   Payload v1: "1." + base64url(deflateRaw(UTF-8 JSON)). Decoded in the browser with the bundled MIT inflate
   (fflate, see assets/js/fflate-inflate.js). Nothing is sent anywhere. Every value is untrusted: it is only ever
   written with textContent or encodeURIComponent, never as HTML. No cookies, no storage.
   ES5 on purpose, so it runs in older in-app browsers.

   Options and extras (Metrado 1.2): up to three options (`sel` = shown first, `rec` = "Recommended") and optional
   extras (`x`) the client ticks, none pre-ticked. The live "Total with extras" and the deposit that follows the
   choice add integer minor units (`m`, digit strings) and format the sum with the document's own money pattern
   (`mf`), so the page's number reads exactly like the document's. Without those fields the page shows the
   document's own strings, as before.

   Metrado 1.7 (all optional; every older link reads exactly as before, scripts/fixtures/old-links.json):
   `biz.c` = the business's colour, "#RRGGBB" and nothing else; `terms` = whole lines (replaces `termsSummary`);
   `tm: 1` = some lines were left out, the page says where the rest is; `options[i].f` = the option's full name, used
   wherever the option stands on its own, while `name` stays the short name on the option cards. */
(function (root) {
  'use strict';

  var MAX_INPUT = 6000;   // characters of payload we will even try to read
  var MAX_STR = 400;
  var LANGS = { en: 'ltr', es: 'ltr', ar: 'rtl' };

  // ---------- pure functions (also exercised by scripts/payload-test.mjs) ----------
  function b64urlToBytes(s) {
    s = s.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function str(x, max) {
    if (typeof x === 'number' && isFinite(x)) x = String(x);
    if (typeof x !== 'string') return '';
    return x.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').slice(0, max || MAX_STR);
  }

  // A pay link is only ever shown as a link when it is a plain https address: no spaces, quotes, angle brackets or backslashes.
  function safePayUrl(x) {
    var u = str(x, 1000).replace(/^\s+|\s+$/g, '');
    return /^https:\/\/[^\s\/$.?#<>"'`\\][^\s<>"'`\\]*$/i.test(u) && u.length <= 1000 ? u : '';
  }

  // The pay link's host name (shown under the button), e.g. "paypal.me".
  function payHost(u) {
    var m = /^https:\/\/([^\/?#:]+)/i.exec(u);
    return m ? m[1].toLowerCase() : '';
  }

  // The button's label: the deposit with its amount when there is a deposit and the amount is known for what the
  // client chose (one option, or the live deposit of the option and extras picked); "Pay now" without a deposit.
  // labels = { dep: 'Pay the deposit · {amount}', depPlain: 'Pay the deposit', now: 'Pay now' }.
  function payAction(data, labels, sel, ticked) {
    if (!data.pay) return null;
    if (data.deposit || data.depositAmount) {
      var live = liveTotals(data, sel || 0, ticked || []);
      var amount = live && live.deposit ? live.deposit : data.options.length === 1 && !(ticked && ticked.length) ? data.depositAmount : '';
      var label = amount ? fill(labels.dep, { amount: amount }) : labels.depPlain;
      return { href: data.pay, label: label, kind: 'deposit' };
    }
    return { href: data.pay, label: labels.now, kind: 'now' };
  }

  // ---------- live sums (integers only: minor units as safe integers, never fractions of a unit) ----------
  var DIGITS_RE = /^\d{1,15}$/;
  function minorOf(x) { return typeof x === 'string' && DIGITS_RE.test(x) ? parseInt(x, 10) : null; }

  // The document's money pattern: { p: '${n}' (symbol already in), d: '.', g: ',', mg: 1|2, s: 2, a: 0|1 }.
  function moneyFormat(o) {
    if (!o || typeof o !== 'object') return null;
    var p = str(o.p, 40), d = str(o.d, 3), g = str(o.g, 3);
    if (p.indexOf('{n}') < 0 || (o.mg !== 1 && o.mg !== 2) || [0, 1, 2, 3, 4].indexOf(o.s) < 0 || (o.a !== 0 && o.a !== 1)) return null;
    return { p: p, d: d, g: g, mg: o.mg, s: o.s, a: o.a };
  }

  // A non-negative integer amount of minor units in the document's pattern (the same rule as the app's formatter).
  function formatMinor(minor, mf) {
    var digits = String(minor);
    while (digits.length <= mf.s) digits = '0' + digits;
    var int = mf.s ? digits.slice(0, digits.length - mf.s) : digits;
    var frac = mf.s ? digits.slice(digits.length - mf.s) : '';
    if (int.length >= 3 + mf.mg) {
      var parts = [];
      for (var end = int.length; end > 0; end -= 3) parts.unshift(int.slice(Math.max(0, end - 3), end));
      int = parts.join(mf.g);
    }
    var n = int + (mf.s ? mf.d + frac : '');
    if (mf.a) n = n.replace(/[0-9]/g, function (c) { return String.fromCharCode(0x0660 + Number(c)); });
    return mf.p.replace('{n}', n);
  }

  // What the client is accepting: the option plus the extras ticked, and the deposit that follows it (a percentage
  // deposit only; HALF_UP to the minor unit, as the app rounds it). Null when the payload has no sums to add.
  function liveTotals(data, sel, ticked) {
    var op = data.options[sel] || data.options[0];
    if (!data.mf || !op || op.m === null) return null;
    var total = op.m;
    var names = [];
    for (var i = 0; i < ticked.length; i++) {
      var x = data.extras[ticked[i]];
      if (!x || x.m === null) return null;
      total += x.m;
      names.push(x.label);
    }
    if (!isFinite(total) || total > 9007199254740991) return null;
    var deposit = '';
    if (data.dp !== null && total * data.dp <= 9007199254740991) deposit = formatMinor(Math.floor((total * data.dp + 5000) / 10000), data.mf);
    return { minor: total, total: formatMinor(total, data.mf), withExtras: ticked.length > 0, names: names, deposit: deposit };
  }

  // ---------- the business's colour ----------
  var DEFAULT_COLOR = '#0B4F6C';
  var HEX_RE = /^#[0-9A-Fa-f]{6}$/;

  function rgbOf(hex) { return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)]; }
  function hexOf(rgb) { return '#' + rgb.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function luminance(hex) {
    var c = rgbOf(hex).map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }
  function contrast(a, b) {
    var x = luminance(a), y = luminance(b);
    return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
  }

  // How the page may use a business colour. `strong`: white text reads on it (4.5:1), so it can fill the header
  // and the buttons. Otherwise it is only the rule at the top and the page keeps its dark text. `onDark` is the same
  // hue lightened until it reads (4.5:1) on the dark theme's paper. Anything but "#RRGGBB" is the default colour.
  function brandTheme(c) {
    var hex = typeof c === 'string' && HEX_RE.test(c) ? c.toUpperCase() : DEFAULT_COLOR;
    var rgb = rgbOf(hex);
    var onDark = hex;
    for (var t = 1; t <= 20 && contrast(onDark, '#181C1F') < 4.5; t++) onDark = hexOf(rgb.map(function (v) { return v + ((255 - v) * t) / 20; }));
    // a near-black has no hue to keep: a grey button would read as switched off, so it becomes the page's own white
    var o = rgbOf(onDark);
    if (Math.max(o[0], o[1], o[2]) - Math.min(o[0], o[1], o[2]) < 24) onDark = '#F4F2ED';
    return { color: hex, strong: contrast(hex, '#FFFFFF') >= 4.5, onDark: onDark };
  }

  function normalize(o, fallbackLang) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return null;
    var biz = o.biz && typeof o.biz === 'object' ? o.biz : {};
    var doc = o.doc && typeof o.doc === 'object' ? o.doc : {};
    var client = o.client && typeof o.client === 'object' ? o.client : {};
    if (!Array.isArray(o.options) || !o.options.length) return null;
    var lang = LANGS.hasOwnProperty(o.lang) ? o.lang : (fallbackLang || 'en');
    var dir = o.dir === 'rtl' || o.dir === 'ltr' ? o.dir : LANGS[lang];
    var options = [];
    for (var i = 0; i < o.options.length && i < 6; i++) {
      var op = o.options[i];
      if (!op || typeof op !== 'object' || !Array.isArray(op.lines)) return null;
      var lines = [];
      for (var j = 0; j < op.lines.length && j < 80; j++) {
        var l = op.lines[j] || {};
        lines.push({ label: str(l.label), qty: str(l.qty), amount: str(l.amount, 60) });
      }
      var t = op.tax;
      if (t && typeof t === 'object') t = { label: str(t.label, 60), amount: str(t.amount, 60) };
      else t = str(t, 60) ? { label: '', amount: str(t, 60) } : null;
      var opt = { name: str(op.name, 120), lines: lines, subtotal: str(op.subtotal, 60), tax: t, total: str(op.total, 60), m: minorOf(op.m) };
      var full = str(op.f, 240).replace(/^\s+|\s+$/g, '');
      if (full) opt.f = full;
      options.push(opt);
    }
    var extras = [];
    if (Array.isArray(o.x)) {
      for (var k = 0; k < o.x.length && k < 20; k++) {
        var x = o.x[k];
        if (!x || typeof x !== 'object' || !str(x.label)) continue;
        extras.push({ label: str(x.label), qty: str(x.qty), amount: str(x.amount, 60), m: minorOf(x.m) });
      }
    }
    var terms = [];
    if (Array.isArray(o.terms)) {
      for (var n = 0; n < o.terms.length && terms.length < 40; n++) {
        var line = str(o.terms[n], 600).replace(/^\s+|\s+$/g, '');
        if (line) terms.push(line);
      }
    }
    var idx = function (v) { return typeof v === 'number' && v >= 0 && v < options.length && Math.floor(v) === v ? v : -1; };
    var dp = typeof o.dp === 'number' && o.dp >= 0 && o.dp <= 10000 && Math.floor(o.dp) === o.dp ? o.dp : null;
    var dep = o.deposit;
    if (dep && typeof dep === 'object') dep = str(dep.label, 60) ? str(dep.label, 60) + ': ' + str(dep.amount, 60) : str(dep.amount, 60);
    return {
      v: 1, lang: lang, dir: dir,
      biz: { name: str(biz.name, 120), phone: str(biz.phone, 40), whatsapp: str(biz.whatsapp, 40), email: str(biz.email, 120), tierLine: str(biz.tierLine, 200).replace(/^\s+|\s+$/g, ''), c: typeof biz.c === 'string' && HEX_RE.test(biz.c) ? biz.c.toUpperCase() : '' },
      doc: { number: str(doc.number, 60), date: str(doc.date, 60), validUntil: str(doc.validUntil, 60), verifyId: str(doc.verifyId, 64) },
      client: { name: str(client.name, 120) },
      title: str(o.title, 160),
      options: options,
      deposit: str(dep, 160),
      depositAmount: str(o.depositAmount, 60),
      pay: safePayUrl(o.pay),
      termsSummary: str(o.termsSummary, 1200),
      terms: terms,
      tm: o.tm === 1 ? 1 : 0,
      sel: Math.max(0, idx(o.sel)),
      rec: options.length > 1 ? idx(o.rec) : -1,
      extras: extras,
      mf: moneyFormat(o.mf),
      dp: dp,
      // mw:0 = the sender hides the "Made with Metrado" footer (Pro). Absent or anything else = shown.
      mw: o.mw === 0 ? 0 : 1
    };
  }

  // Returns { ok: true, data } or { ok: false, reason: 'empty' | 'bad' | 'new' }.
  function decodePayload(hash, fallbackLang) {
    var h = String(hash || '').replace(/^#/, '');
    if (!h) return { ok: false, reason: 'empty' };
    var m = /^(\d{1,3})\.([A-Za-z0-9_-]+)$/.exec(h);
    if (!m || m[2].length > MAX_INPUT) return { ok: false, reason: 'bad' };
    if (m[1] !== '1') return { ok: false, reason: 'new' };
    try {
      var inf = root.MetradoInflate;
      var json = inf.str(inf.inflate(b64urlToBytes(m[2])));
      var data = normalize(JSON.parse(json), fallbackLang);
      if (!data || !data.biz.name) return { ok: false, reason: 'bad' };
      return { ok: true, data: data };
    } catch (e) {
      return { ok: false, reason: 'bad' };
    }
  }

  // An option's name where it stands on its own: "Walls + ceiling + doors", not "All of that + doors".
  function fullName(op) { return op.f || op.name; }

  // The terms to print: whole lines (1.7), or the one text of an older link. `more` = the rest is in the PDF: the
  // sender said so (`tm`), or an older text was cut (it does not end with a full stop).
  function termsOf(data) {
    if (data.terms.length || data.tm) return { lines: data.terms, more: data.tm === 1 };
    if (!data.termsSummary) return null;
    return { lines: [data.termsSummary], more: !/\.\s*$/.test(data.termsSummary) };
  }

  // One or two letters for the business: two initials, or one in Arabic (two joined letters would read as a word).
  function initialsOf(name) {
    var words = String(name || '').replace(/^\s+|\s+$/g, '').split(/\s+/);
    var first = function (w) { var m = /^(?:[\uD800-\uDBFF][\uDC00-\uDFFF]|[^\uD800-\uDFFF])/.exec(w); return m ? m[0] : ''; };
    var a = first(words[0]);
    if (/[\u0600-\u06FF]/.test(a)) return a;
    return (a + first(words[1] || '')).toUpperCase() || 'M';
  }

  function phoneDigits(p) {
    var d = String(p || '').replace(/[^0-9]/g, '');
    if (d.indexOf('00') === 0) d = d.slice(2);
    return d.length >= 7 && d.length <= 15 ? d : '';
  }
  function phoneDial(p) {
    var d = phoneDigits(p);
    return d ? '+' + d : '';
  }
  function emailOk(e) { return /^[^\s@<>"'`]+@[^\s@<>"'`]+\.[^\s@<>"'`]+$/.test(e || ''); }

  function fill(tpl, vars) {
    return String(tpl).replace(/\{(\w+)\}/g, function (_, k) { return vars.hasOwnProperty(k) ? vars[k] : ''; });
  }

  // msgs = { en: { t, dep, name, ext }, es: {...}, ar: {...} }. The message is written in the quote's language.
  // `ticked` = indexes of the extras the client ticked: the message names them and gives the total with them.
  function acceptMessage(data, optionIndex, clientName, msgs, ticked) {
    var m = msgs[data.lang] || msgs.en;
    var op = data.options[optionIndex] || data.options[0];
    var picked = [];
    var list = ticked || [];
    for (var i = 0; i < list.length; i++) if (data.extras && data.extras[list[i]]) picked.push(list[i]);
    var live = liveTotals(data, optionIndex, picked);
    var names = picked.map(function (j) { return data.extras[j].label + ' ' + data.extras[j].amount; });
    var dep = data.deposit && live && live.deposit && (picked.length || data.options.length > 1) ? data.deposit + ' (' + live.deposit + ')' : data.deposit;
    return fill(m.t, {
      biz: data.biz.name,
      number: data.doc.number,
      title: data.title ? ' (' + data.title + ')' : '',
      option: fullName(op),
      // With extras the total is the total with them; a page without sums lists the extras and keeps the option total.
      total: live && picked.length ? live.total : op.total,
      extras: names.length && m.ext ? ' ' + fill(m.ext, { v: names.join(', ') }) : '',
      deposit: dep ? ' ' + fill(m.dep, { v: dep }) : '',
      name: clientName ? ' ' + fill(m.name, { v: clientName }) : '',
      code: data.doc.verifyId
    }).replace(/ {2,}/g, ' ');
  }

  function acceptLinks(data, optionIndex, clientName, msgs, subject, ticked) {
    var text = acceptMessage(data, optionIndex, clientName, msgs, ticked);
    var enc = encodeURIComponent;
    var out = { wa: '', sms: '', mail: '', text: text };
    var wa = phoneDigits(data.biz.whatsapp);
    if (wa) out.wa = 'https://wa.me/' + wa + '?text=' + enc(text);
    var sms = phoneDial(data.biz.phone || data.biz.whatsapp);
    if (sms) out.sms = 'sms:' + sms + '?&body=' + enc(text);
    if (emailOk(data.biz.email)) out.mail = 'mailto:' + data.biz.email + '?subject=' + enc(fill(subject, { number: data.doc.number })) + '&body=' + enc(text);
    return out;
  }

  // The lines under the business name, in order. A line that is empty or missing is left out entirely: no row, no separator.
  function brandLines(biz) {
    var contact = [biz.phone || biz.whatsapp, biz.email].filter(Boolean).join(' · ');
    var out = [];
    if (biz.tierLine) out.push({ cls: 'doc-contact', text: biz.tierLine });
    if (contact) out.push({ cls: 'doc-contact num', text: contact });
    return out;
  }

  root.MetradoViewer = { brandTheme: brandTheme, contrast: contrast, termsOf: termsOf, initialsOf: initialsOf, brandLines: brandLines, payAction: payAction, payHost: payHost, safePayUrl: safePayUrl, decodePayload: decodePayload, normalize: normalize, acceptMessage: acceptMessage, acceptLinks: acceptLinks, phoneDigits: phoneDigits, formatMinor: formatMinor, liveTotals: liveTotals };

  // ---------- DOM (browser only) ----------
  if (typeof document === 'undefined') return;

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) if (attrs.hasOwnProperty(k) && attrs[k] !== null && attrs[k] !== undefined) {
      if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]);
    }
    if (kids) for (var i = 0; i < kids.length; i++) if (kids[i]) n.appendChild(kids[i]);
    return n;
  }
  function tx(tag, cls, text) { return el(tag, { 'class': cls, text: text }); }

  function keepHash() {
    var links = document.querySelectorAll('a[data-keep-hash]');
    for (var i = 0; i < links.length; i++) links[i].href = links[i].getAttribute('href').split('#')[0] + location.hash;
  }

  function init() {
    var rootEl = document.getElementById('viewer-root');
    if (!rootEl) return;
    keepHash();
    var I = JSON.parse(document.getElementById('i18n').textContent);
    var pageLang = document.documentElement.getAttribute('lang') || 'en';

    function show() {
      var r = decodePayload(location.hash, pageLang);
      if (r.reason === 'empty') return; // keep the static empty state
      while (rootEl.firstChild) rootEl.removeChild(rootEl.firstChild);
      document.title = r.ok ? (r.data.title || I.title) + ' · ' + r.data.biz.name : I.title + ' · Metrado';
      if (!r.ok) {
        rootEl.appendChild(el('div', { 'class': 'wrap-doc msg-box' }, [
          tx('h1', '', I.errorTitle),
          tx('p', '', r.reason === 'new' ? I.errorTooNew : I.errorBody),
          el('p', null, [el('a', { href: I.verifyUrl, text: I.howToCheck })])
        ]));
        return;
      }
      render(r.data);
    }

    function hideAll(selector) {
      var list = document.querySelectorAll(selector);
      for (var i = 0; i < list.length; i++) list[i].hidden = true;
    }

    // Colours go in as custom properties; the stylesheet decides where they are used in each theme.
    function paintBrand(doc, c) {
      var th = brandTheme(c);
      doc.className += th.strong ? ' brand-strong' : ' brand-pale';
      doc.style.setProperty('--biz', th.color);
      doc.style.setProperty('--biz-dark', th.onDark);
      if (!th.strong) return;
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      for (var i = 0; i < metas.length; i++) metas[i].setAttribute('content', th.color);
    }

    // The safety sentence. It stands directly under Accept and directly above Pay, at body size, and is never collapsed.
    function safety() { return el('p', { 'class': 'safety', dir: 'auto', text: I.safety }); }
    function sec(cls, title, kids) { return el('section', { 'class': 'doc-sec' + (cls ? ' ' + cls : '') }, [title ? tx('h2', '', title) : null].concat(kids || [])); }

    function render(d) {
      hideAll('[data-tool-bar]'); // the page belongs to the business: no Metrado bar above it
      if (d.mw === 0) hideAll('[data-made-promo]');
      // The option the quote shows (Better by default), and the extras ticked: none until the client ticks one.
      var sel = d.sel;
      var ticked = [];
      var many = d.options.length > 1;

      var doc = el('div', { 'class': 'doc', lang: d.lang, dir: d.dir });
      paintBrand(doc, d.biz.c);
      if (d.doc.verifyId === 'SAMPLE') doc.appendChild(el('p', { 'class': 'sample-note', dir: 'auto', text: I.sampleBanner }));

      // 1. the business
      doc.appendChild(el('header', { 'class': 'doc-head' }, [
        el('span', { 'class': 'doc-logo', 'aria-hidden': 'true', text: initialsOf(d.biz.name) }),
        el('div', { 'class': 'doc-biz' }, [tx('p', 'doc-co', d.biz.name)].concat(brandLines(d.biz).map(function (l) {
          return el('p', { 'class': l.cls }, [el('bdi', { dir: 'auto', text: l.text })]);
        })))
      ]));

      // 2. the job, who it is for, and the total of what is chosen now
      var meta = el('dl', { 'class': 'doc-meta' });
      function metaRow(label, value) {
        if (value) meta.appendChild(el('div', null, [tx('dt', '', label), el('dd', null, [el('bdi', { text: value })])]));
      }
      metaRow(I.preparedFor, d.client.name);
      metaRow(I.number, d.doc.number);
      metaRow(I.date, d.doc.date);
      metaRow(I.validUntil, d.doc.validUntil);
      var bigTotal = tx('p', 'doc-total num', '');
      var bigWhat = tx('p', 'doc-total-what', '');
      doc.appendChild(el('section', { 'class': 'doc-sec doc-job' }, [
        tx('h1', 'doc-title', (d.title || I.title).replace(/ · /g, '\u00A0· ')), // a line never starts with the dot
        meta,
        el('div', { 'class': 'doc-sum', 'aria-live': 'polite' }, [tx('p', 'doc-total-k', I.total), bigTotal, bigWhat])
      ]));

      // 3. options
      if (many) {
        var fs = el('fieldset', { 'class': 'options' });
        fs.appendChild(tx('legend', 'visually-hidden', I.options));
        d.options.forEach(function (op, i) {
          var id = 'opt-' + i;
          var inp = el('input', { type: 'radio', name: 'option', id: id, value: String(i) });
          if (i === sel) inp.checked = true;
          inp.addEventListener('change', function () { sel = i; paint(); });
          // "Recommended" is a word as well as the highlight (colour is never the only signal).
          fs.appendChild(el('div', { 'class': 'option' }, [inp, el('label', { 'for': id }, [
            el('span', { 'class': 'opt-what' }, [
              tx('span', 'opt-name', op.name || (I.option + ' ' + (i + 1))),
              i === d.rec ? tx('span', 'opt-rec', I.recommended) : null
            ]),
            tx('span', 'opt-total num', op.total)
          ])]));
        });
        doc.appendChild(sec('', I.options, [fs]));
      }

      // 4. sizes and lines
      var detail = el('section', { 'class': 'doc-sec' });
      doc.appendChild(detail);

      // optional extras: tick boxes, never pre-ticked; each says what it adds
      if (d.extras.length) {
        var efs = el('fieldset', { 'class': 'extras' });
        efs.appendChild(tx('legend', 'visually-hidden', I.extrasTitle));
        d.extras.forEach(function (x, i) {
          var id = 'extra-' + i;
          var box = el('input', { type: 'checkbox', id: id, value: String(i) });
          box.addEventListener('change', function () {
            ticked = [];
            var all = efs.querySelectorAll('input[type=checkbox]');
            for (var j = 0; j < all.length; j++) if (all[j].checked) ticked.push(j);
            paint();
          });
          efs.appendChild(el('div', { 'class': 'extra' }, [box, el('label', { 'for': id }, [
            el('span', { 'class': 'extra-name' }, [tx('span', '', x.label), x.qty ? tx('small', 'line-qty num', x.qty) : null]),
            tx('span', 'extra-amt num', x.amount)
          ])]));
        });
        doc.appendChild(sec('', I.extrasTitle, [tx('p', 'hint', I.extrasHint), efs]));
      }

      // 5. accept
      var chosen = el('p', { 'class': 'doc-intro' });
      var nameInp = el('input', { type: 'text', id: 'client-name', autocomplete: 'name', maxlength: '80' });
      nameInp.value = d.client.name;
      var bWa = el('a', { 'class': 'btn btn-brand btn-block', rel: 'noopener', text: I.viaWhatsapp });
      var bSms = el('a', { 'class': 'btn btn-brand btn-block', text: I.viaSms });
      var bMail = el('a', { 'class': 'btn btn-brand btn-block', text: I.viaEmail });
      var none = tx('p', 'hint', I.noContact);
      var help = tx('p', 'hint', I.acceptHelp);
      doc.appendChild(sec('accept', I.acceptTitle, [
        chosen,
        el('div', { 'class': 'field' }, [el('label', { 'for': 'client-name', text: I.yourName }), nameInp]),
        help,
        el('div', { 'class': 'accept-btns' }, [bWa, bSms, bMail]),
        none,
        safety()
      ]));

      // 6. only now the money: a real https link that opens the business's own payment page
      var payLabels = { dep: I.payDeposit, depPlain: I.payDepositPlain, now: I.payNow };
      var pa = payAction(d, payLabels, sel, ticked);
      var payBtn = null;
      if (pa && safePayUrl(pa.href)) {
        payBtn = el('a', { 'class': 'btn btn-line btn-block pay-btn', href: pa.href, rel: 'noopener noreferrer', target: '_blank', text: pa.label });
        doc.appendChild(sec('pay-box', pa.kind === 'deposit' ? I.deposit : I.payTitle, [
          safety(),
          payBtn,
          // the destination's address, so a client always sees where the button goes
          el('p', { 'class': 'hint', dir: 'auto', text: I.payNote }),
          el('p', { 'class': 'pay-host' }, [el('bdi', { dir: 'ltr', text: payHost(pa.href) })])
        ]));
      }

      // 7. terms
      var terms = termsOf(d);
      if (terms) {
        var kids = [];
        if (terms.lines.length > 1) kids.push(el('ul', { 'class': 'doc-terms' }, terms.lines.map(function (t) { return tx('li', '', t); })));
        else if (terms.lines.length) kids.push(tx('p', 'doc-terms', terms.lines[0]));
        if (terms.more) kids.push(tx('p', 'doc-terms-more', I.termsInPdf));
        doc.appendChild(sec('', I.terms, kids));
      }

      // 8. a quiet foot: which document this is and how to check it
      doc.appendChild(el('div', { 'class': 'doc-foot' }, [
        d.doc.verifyId ? el('p', null, [tx('span', '', I.checkCode + ' '), el('bdi', { 'class': 'num', text: d.doc.verifyId })]) : null,
        el('p', null, [el('a', { href: I.verifyUrl + (d.doc.verifyId ? '#' + encodeURIComponent(d.doc.verifyId) : ''), text: I.howToCheck })])
      ]));

      function paint() {
        var op = d.options[sel];
        var live = liveTotals(d, sel, ticked);
        var total = live && ticked.length ? live.total : op.total;
        var names = ticked.map(function (j) { return d.extras[j].label; });
        bigTotal.textContent = total;
        bigTotal.className = 'doc-total num' + (total.replace(/[\u200E\u200F\u061C]/g, '').length > 13 ? ' doc-total-long' : '');
        // under the total: what it is for, when there is a choice
        bigWhat.textContent = many || names.length ? [many ? fullName(op) || (I.option + ' ' + (sel + 1)) : ''].concat(live ? names : []).filter(Boolean).join(' + ') : '';
        bigWhat.hidden = !bigWhat.textContent;

        while (detail.firstChild) detail.removeChild(detail.firstChild);
        detail.appendChild(tx('h2', '', fullName(op) || I.option));
        var tbody = el('tbody');
        var priced = false;
        op.lines.forEach(function (l) {
          if (l.amount) priced = true;
          tbody.appendChild(el('tr', null, [
            el('td', null, [tx('span', 'line-label', l.label), l.qty ? tx('small', 'line-qty num', l.qty) : null]),
            tx('td', 'amt num', l.amount)
          ]));
        });
        var tfoot = el('tfoot');
        function foot(label, value, cls) { if (value) tfoot.appendChild(el('tr', { 'class': cls || null }, [el('th', { scope: 'row', text: label }), tx('td', 'amt num', value)])); }
        if (op.subtotal && op.subtotal !== op.total) foot(I.subtotal, op.subtotal);
        if (op.tax) foot(op.tax.label || I.tax, op.tax.amount);
        foot(I.total, op.total, ticked.length ? null : 'tot');
        // the extras ticked, then the total with them
        ticked.forEach(function (j) { foot(d.extras[j].label, d.extras[j].amount); });
        if (ticked.length && live) foot(I.totalWithExtras, live.total, 'tot');
        var depMoney = live && live.deposit ? live.deposit : !many && !ticked.length ? d.depositAmount : '';
        foot(I.deposit, d.deposit && depMoney && d.deposit !== depMoney ? d.deposit + ' · ' + depMoney : d.deposit);
        var head = priced ? el('thead', null, [el('tr', null, [el('th', { scope: 'col', text: I.item }), el('th', { scope: 'col', 'class': 'amt', text: I.amount })])]) : null;
        detail.appendChild(el('table', { 'class': 'doc-table' }, [head, tbody, tfoot]));

        while (chosen.firstChild) chosen.removeChild(chosen.firstChild);
        chosen.appendChild(tx('span', '', I.acceptedOption + ': '));
        // without sums (a damaged link) the extras are listed after the option's own total, never as part of it
        var summed = live && names.length ? ' + ' + names.join(', ') : '';
        var after = !live && names.length ? ' + ' + ticked.map(function (j) { return d.extras[j].label + ' ' + d.extras[j].amount; }).join(', ') : '';
        // one option: the job says more than "Scope of work"
        chosen.appendChild(tx('bdi', '', ((many ? fullName(op) : d.title || fullName(op)) || I.option) + summed));
        chosen.appendChild(tx('span', '', ' '));
        chosen.appendChild(tx('strong', 'doc-intro-total num', total));
        if (after) chosen.appendChild(tx('bdi', '', after));
        if (payBtn) payBtn.textContent = payAction(d, payLabels, sel, ticked).label;
        links();
      }

      function links() {
        var L = acceptLinks(d, sel, nameInp.value.replace(/^\s+|\s+$/g, ''), I.msgs, I.emailSubject, ticked);
        var first = true;
        // the first way that works is the button; the others are there, but quieter
        function set(b, href) {
          b.hidden = !href;
          if (!href) { b.removeAttribute('href'); return; }
          b.setAttribute('href', href);
          b.className = 'btn btn-block ' + (first ? 'btn-brand' : 'btn-line');
          first = false;
        }
        set(bWa, L.wa); set(bSms, L.sms); set(bMail, L.mail);
        none.hidden = !first;
        help.hidden = first;
      }
      nameInp.addEventListener('input', links);

      rootEl.appendChild(doc);
      paint();
    }

    show();
    window.addEventListener('hashchange', function () { location.reload(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})(typeof window !== 'undefined' ? window : globalThis);
