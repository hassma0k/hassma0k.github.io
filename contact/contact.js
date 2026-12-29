/* One contact form for all apps. Sends a message to our own private list; it can never read it. */
(function () {
  "use strict";
  var URL_ = "https://znskogxiaywthbthbdmd.supabase.co/rest/v1/rpc/contact_send";
  var KEY = "sb_publishable_ohz5-cGqJgAdSXpe3CRCnw_6Ws2iQ_U"; // public by design: may only add a message
  var APPS = [["arena99", "Arena 99 · ساحة 99"], ["baseera", "Baseera · بصيرة"], ["cfo", "CFO Game"], ["chalets", "Chalets · شاليهات"],
    ["fair-value", "Fair Value"], ["financial-controller", "Financial Controller"], ["fitt", "Fitt CV"], ["fusecore", "Fusecore"],
    ["fussilat", "Fussilat · فصّلت"], ["h360", "H360"], ["horizon", "Horizon of Power"], ["metrado", "Metrado"], ["mizan", "Mizan POS · ميزان"],
    ["padelzone", "Padel Zone · بادل زون"], ["qalam", "Qalam & Qamar · قلم وقمر"], ["sawagi", "Sawagi · سواقي"], ["sharaka", "Sharaka"],
    ["sirat", "Sirat"], ["vowkeepers", "Vowkeepers"], ["wadi-kings", "Wadi Kings"], ["wallwise", "Wallwise"]];
  var TOPICS = ["support", "purchase", "privacy", "delete", "idea", "other"];
  var T = {
    en: { n: "English", title: "Contact", intro: "Send a message about any Hassma0k app or website. It goes straight to the developer.", app: "App", otherApp: "Another app or website", topic: "What is it about?",
      topics: ["Help with a problem", "A purchase", "Privacy question", "Delete my data", "An idea", "Something else"], message: "Your message", email: "Your email", hint: "Optional. We only use it to answer you.", hintNeed: "Needed for this request, so we can check it and answer you.",
      send: "Send", sending: "Sending…", ok: "Sent. Thank you.", empty: "Please write a message.", badmail: "Please write a valid email address.", busy: "Too many messages right now. Please try again in an hour.", fail: "Not sent. Please check your connection and try again.",
      privacy: "We keep only what you write here, in our own database (hosted by Supabase in Germany). We delete it after 12 months at the latest. Please do not send passwords or card numbers." },
    ar: { n: "العربية", title: "التواصل", intro: "أرسل رسالة عن أي تطبيق أو موقع من Hassma0k. تصل مباشرة إلى المطوّر.", app: "التطبيق", otherApp: "تطبيق أو موقع آخر", topic: "ما موضوع رسالتك؟",
      topics: ["مساعدة في مشكلة", "عملية شراء", "سؤال عن الخصوصية", "حذف بياناتي", "فكرة", "شيء آخر"], message: "رسالتك", email: "بريدك الإلكتروني", hint: "اختياري. نستخدمه للرد عليك فقط.", hintNeed: "مطلوب لهذا الطلب حتى نتحقق منه ونرد عليك.",
      send: "إرسال", sending: "جارٍ الإرسال…", ok: "تم الإرسال. شكرًا لك.", empty: "اكتب رسالتك أولًا.", badmail: "اكتب بريدًا إلكترونيًا صحيحًا.", busy: "الرسائل كثيرة الآن. حاول مرة أخرى بعد ساعة.", fail: "لم تُرسل الرسالة. تحقق من الاتصال وحاول مرة أخرى.",
      privacy: "نحفظ ما تكتبه هنا فقط، في قاعدة بياناتنا الخاصة (تستضيفها Supabase في ألمانيا). ونحذفه خلال 12 شهرًا على الأكثر. لا ترسل كلمات مرور أو أرقام بطاقات." },
    es: { n: "Español", title: "Contacto", intro: "Envía un mensaje sobre cualquier app o sitio web de Hassma0k. Llega directamente al desarrollador.", app: "App", otherApp: "Otra app o sitio web", topic: "¿De qué se trata?",
      topics: ["Ayuda con un problema", "Una compra", "Pregunta de privacidad", "Borrar mis datos", "Una idea", "Otra cosa"], message: "Tu mensaje", email: "Tu correo", hint: "Opcional. Solo lo usamos para responderte.", hintNeed: "Necesario para esta solicitud, para comprobarla y responderte.",
      send: "Enviar", sending: "Enviando…", ok: "Enviado. Gracias.", empty: "Escribe un mensaje.", badmail: "Escribe un correo válido.", busy: "Hay demasiados mensajes ahora. Inténtalo de nuevo en una hora.", fail: "No se envió. Revisa tu conexión e inténtalo de nuevo.",
      privacy: "Solo guardamos lo que escribes aquí, en nuestra propia base de datos (alojada por Supabase en Alemania). Lo borramos en un plazo máximo de 12 meses. No envíes contraseñas ni números de tarjeta." },
    fr: { n: "Français", title: "Contact", intro: "Envoyez un message au sujet d'une app ou d'un site Hassma0k. Il arrive directement au développeur.", app: "App", otherApp: "Autre app ou site web", topic: "De quoi s'agit-il ?",
      topics: ["Aide pour un problème", "Un achat", "Question sur la confidentialité", "Supprimer mes données", "Une idée", "Autre chose"], message: "Votre message", email: "Votre e-mail", hint: "Facultatif. Il sert uniquement à vous répondre.", hintNeed: "Nécessaire pour cette demande, afin de la vérifier et de vous répondre.",
      send: "Envoyer", sending: "Envoi…", ok: "Envoyé. Merci.", empty: "Écrivez un message.", badmail: "Écrivez une adresse e-mail valide.", busy: "Trop de messages en ce moment. Réessayez dans une heure.", fail: "Non envoyé. Vérifiez votre connexion et réessayez.",
      privacy: "Nous gardons seulement ce que vous écrivez ici, dans notre propre base de données (hébergée par Supabase en Allemagne). Nous le supprimons au plus tard après 12 mois. N'envoyez ni mot de passe ni numéro de carte." },
    id: { n: "Indonesia", title: "Kontak", intro: "Kirim pesan tentang aplikasi atau situs web Hassma0k mana pun. Pesan langsung sampai ke pengembang.", app: "Aplikasi", otherApp: "Aplikasi atau situs web lain", topic: "Tentang apa?",
      topics: ["Bantuan untuk masalah", "Pembelian", "Pertanyaan privasi", "Hapus data saya", "Ide", "Hal lain"], message: "Pesan Anda", email: "Email Anda", hint: "Opsional. Hanya dipakai untuk membalas Anda.", hintNeed: "Diperlukan untuk permintaan ini, agar kami bisa memeriksa dan membalas.",
      send: "Kirim", sending: "Mengirim…", ok: "Terkirim. Terima kasih.", empty: "Tulis pesan Anda.", badmail: "Tulis alamat email yang benar.", busy: "Terlalu banyak pesan saat ini. Coba lagi satu jam lagi.", fail: "Tidak terkirim. Periksa koneksi Anda dan coba lagi.",
      privacy: "Kami hanya menyimpan yang Anda tulis di sini, di basis data kami sendiri (di-hosting oleh Supabase di Jerman). Kami menghapusnya paling lambat setelah 12 bulan. Jangan kirim kata sandi atau nomor kartu." },
    hi: { n: "हिन्दी", title: "संपर्क", intro: "Hassma0k के किसी भी ऐप या वेबसाइट के बारे में संदेश भेजिए। यह सीधे डेवलपर तक पहुँचता है।", app: "ऐप", otherApp: "दूसरा ऐप या वेबसाइट", topic: "यह किस बारे में है?",
      topics: ["किसी समस्या में मदद", "ख़रीदारी", "निजता से जुड़ा सवाल", "मेरा डेटा हटाएँ", "सुझाव", "कुछ और"], message: "आपका संदेश", email: "आपका ईमेल", hint: "ज़रूरी नहीं। हम इसे केवल जवाब देने के लिए इस्तेमाल करते हैं।", hintNeed: "इस अनुरोध के लिए ज़रूरी है, ताकि हम जाँचकर जवाब दे सकें।",
      send: "भेजें", sending: "भेजा जा रहा है…", ok: "भेज दिया गया। धन्यवाद।", empty: "कृपया संदेश लिखिए।", badmail: "कृपया सही ईमेल पता लिखिए।", busy: "अभी बहुत सारे संदेश हैं। एक घंटे बाद फिर कोशिश कीजिए।", fail: "नहीं भेजा गया। कनेक्शन जाँचकर फिर कोशिश कीजिए।",
      privacy: "हम केवल वही रखते हैं जो आप यहाँ लिखते हैं, अपने ही डेटाबेस में (Supabase द्वारा जर्मनी में होस्ट)। इसे अधिकतम 12 महीने बाद हटा देते हैं। पासवर्ड या कार्ड नंबर न भेजें।" },
    tr: { n: "Türkçe", title: "İletişim", intro: "Herhangi bir Hassma0k uygulaması veya web sitesi hakkında mesaj gönderin. Doğrudan geliştiriciye ulaşır.", app: "Uygulama", otherApp: "Başka uygulama veya web sitesi", topic: "Konu nedir?",
      topics: ["Bir sorun için yardım", "Satın alma", "Gizlilik sorusu", "Verilerimi sil", "Bir fikir", "Başka bir şey"], message: "Mesajınız", email: "E-posta adresiniz", hint: "İsteğe bağlı. Yalnızca size yanıt vermek için kullanırız.", hintNeed: "Talebinizi kontrol edip yanıtlayabilmemiz için gereklidir.",
      send: "Gönder", sending: "Gönderiliyor…", ok: "Gönderildi. Teşekkürler.", empty: "Lütfen bir mesaj yazın.", badmail: "Lütfen geçerli bir e-posta adresi yazın.", busy: "Şu anda çok fazla mesaj var. Bir saat sonra tekrar deneyin.", fail: "Gönderilemedi. Bağlantınızı kontrol edip tekrar deneyin.",
      privacy: "Yalnızca burada yazdıklarınızı kendi veritabanımızda saklarız (Supabase tarafından Almanya'da barındırılır). En geç 12 ay sonra sileriz. Lütfen şifre veya kart numarası göndermeyin." },
    ru: { n: "Русский", title: "Связь", intro: "Отправьте сообщение о любом приложении или сайте Hassma0k. Оно придёт прямо разработчику.", app: "Приложение", otherApp: "Другое приложение или сайт", topic: "О чём сообщение?",
      topics: ["Помощь с проблемой", "Покупка", "Вопрос о конфиденциальности", "Удалить мои данные", "Идея", "Другое"], message: "Ваше сообщение", email: "Ваша эл. почта", hint: "Необязательно. Нужна только для ответа вам.", hintNeed: "Нужна для этого запроса, чтобы проверить его и ответить вам.",
      send: "Отправить", sending: "Отправляем…", ok: "Отправлено. Спасибо.", empty: "Напишите сообщение.", badmail: "Укажите правильный адрес эл. почты.", busy: "Сейчас слишком много сообщений. Попробуйте через час.", fail: "Не отправлено. Проверьте соединение и попробуйте снова.",
      privacy: "Мы храним только то, что вы здесь напишете, в собственной базе данных (хостинг Supabase в Германии). Удаляем не позднее чем через 12 месяцев. Не отправляйте пароли и номера карт." }
  };
  var q = new URLSearchParams(location.search), $ = function (id) { return document.getElementById(id); };
  var lang = (q.get("lang") || "").slice(0, 2).toLowerCase();
  if (!T[lang]) { lang = (navigator.language || "en").slice(0, 2).toLowerCase(); }
  if (!T[lang]) { lang = "en"; }
  var x = T[lang], wantApp = q.get("app") || "", wantTopic = q.get("topic") || "support";
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  document.title = x.title + " · Hassma0k";
  ["title", "intro", "app", "topic", "message", "email", "send", "privacy"].forEach(function (k) { $("t-" + k).textContent = x[k]; });
  APPS.concat([["other", x.otherApp]]).forEach(function (a) { $("app").add(new Option(a[1], a[0])); });
  $("app").value = APPS.some(function (a) { return a[0] === wantApp; }) ? wantApp : "other";
  TOPICS.forEach(function (t, i) { $("topic").add(new Option(x.topics[i], t)); });
  $("topic").value = TOPICS.indexOf(wantTopic) < 0 ? "support" : wantTopic;
  Object.keys(T).forEach(function (l) {
    var a = document.createElement("a"), p = new URLSearchParams(location.search);
    p.set("lang", l); a.href = "?" + p.toString(); a.textContent = T[l].n; a.lang = l;
    if (l === lang) { a.setAttribute("aria-current", "true"); }
    $("langs").appendChild(a);
  });
  var pre = location.hash.indexOf("#m=") === 0 ? location.hash.slice(3) : "";
  try { $("message").value = decodeURIComponent(pre).slice(0, 5000); } catch (e) { /* bad link: leave the box empty */ }
  var need = function () { return $("topic").value === "privacy" || $("topic").value === "delete"; };
  var hint = function () { $("t-emailhint").textContent = need() ? x.hintNeed : x.hint; $("email").required = need(); };
  $("topic").addEventListener("change", hint); hint();
  var say = function (cls, text) { $("status").className = cls; $("status").textContent = text; };
  $("f").addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = $("message").value.trim(), mail = $("email").value.trim();
    if ($("website").value) { say("ok", x.ok); return; }
    if (!msg) { say("bad", x.empty); $("message").focus(); return; }
    if ((mail || need()) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) { say("bad", x.badmail); $("email").focus(); return; }
    var b = $("t-send"); b.disabled = true; say("", x.sending);
    fetch(URL_, { method: "POST", referrerPolicy: "no-referrer", headers: { "Content-Type": "application/json", "Accept": "application/json", "apikey": KEY },
      body: JSON.stringify({ p: { app: $("app").value, topic: $("topic").value, message: msg, email: mail, lang: lang } }) })
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d === "ok") { say("ok", x.ok); $("message").value = ""; }
        else { say("bad", d === "busy" ? x.busy : d === "invalid" ? x.badmail : x.fail); }
      })
      .catch(function () { say("bad", x.fail); })
      .then(function () { b.disabled = false; });
  });
})();
