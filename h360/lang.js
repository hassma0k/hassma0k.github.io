/* H360 landing page: Arabic / English switch and the phone download bar.
   No cookies, no storage, no network. The language lives only in the URL (?lang=ar|en);
   without it the browser language decides. Other parameters (such as ?src=) are left alone.
   Without JavaScript both languages are shown, Arabic first. */
(function () {
  var html = document.documentElement;
  html.classList.add("js");
  if (/Android/i.test(navigator.userAgent)) html.classList.add("is-android");

  function pick() {
    if (html.getAttribute("data-fixed")) return html.getAttribute("data-fixed");
    var m = /[?&]lang=(ar|en)(?:&|$)/.exec(location.search);
    if (m) return m[1];
    var langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ""];
    for (var i = 0; i < langs.length; i++) {
      var l = String(langs[i] || "").toLowerCase();
      if (l.indexOf("ar") === 0) return "ar";
      if (l.indexOf("en") === 0) return "en";
    }
    return "en";
  }

  function apply(lang) {
    html.setAttribute("data-lang", lang);
    html.setAttribute("lang", lang);
    html.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    var t = html.getAttribute("data-title-" + lang);
    if (t) document.title = t;
    var desc = document.querySelector('meta[name="description"]');
    var d = html.getAttribute("data-desc-" + lang);
    if (desc && d) desc.setAttribute("content", d);
    var btn = document.getElementById("lang-toggle");
    if (btn) {
      btn.textContent = lang === "ar" ? "English" : "العربية";
      btn.setAttribute("lang", lang === "ar" ? "en" : "ar");
      btn.setAttribute("aria-label", lang === "ar" ? "Switch to English" : "التبديل إلى العربية");
    }
  }

  function urlFor(lang) {
    var parts = location.search.replace(/^\?/, "").split("&").filter(function (p) {
      return p && p.split("=")[0] !== "lang";
    });
    parts.unshift("lang=" + lang);
    return location.pathname + "?" + parts.join("&") + location.hash;
  }

  var current = pick();
  apply(current); // before first paint, so the page never flashes the other language

  document.addEventListener("DOMContentLoaded", function () {
    apply(current);
    var btn = document.getElementById("lang-toggle");
    if (btn) {
      btn.addEventListener("click", function () {
        current = current === "ar" ? "en" : "ar";
        apply(current);
        if (window.history && history.replaceState) history.replaceState(null, "", urlFor(current));
        watch();
      });
    }
    watch();
  });

  /* Phone download bar: appears once the hero button has scrolled away,
     and steps aside while the last download button or the footer is on screen. */
  var io = null;
  function watch() {
    var bar = document.getElementById("getbar");
    if (!bar || !("IntersectionObserver" in window)) return;
    if (io) io.disconnect();
    var seen = {};
    var targets = [].slice.call(document.querySelectorAll(".l-" + current + " [data-cta], footer"));
    io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { seen[targets.indexOf(e.target)] = e.isIntersecting; });
      var any = false;
      for (var k in seen) if (seen[k]) any = true;
      var show = !any && window.scrollY > 120;
      bar.classList.toggle("on", show);
      if (show) bar.removeAttribute("inert"); else bar.setAttribute("inert", "");
    });
    targets.forEach(function (t) { io.observe(t); });
  }
})();
