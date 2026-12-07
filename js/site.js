/* Ommaviy sayt: ma'lumotlarni S43.db dan olib chizadi. */
(function () {
  "use strict";
  var S43 = window.S43, el = S43.el, t = S43.t, pick = S43.pick;
  var $ = function (id) { return document.getElementById(id); };

  var state = { showAllNews: false, lightboxIndex: 0, lastFocus: null };
  var NEWS_PREVIEW = 3;

  /* ───────── Doskadagi chizma ───────── */
  var CHALK_ART = (function () {
    var i = 0;
    var p = function (d, extra) { return '<path class="draw" pathLength="1" style="--i:' + (i++) + '" d="' + d + '"' + (extra || "") + "/>"; };
    var c = function (cx, cy, r) { return '<circle class="draw" pathLength="1" style="--i:' + (i++) + '" cx="' + cx + '" cy="' + cy + '" r="' + r + '"/>'; };
    return '<svg viewBox="0 0 420 300" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      p("M10 270H410") + p("M60 270V150H360V270") + p("M150 150V92H270V150") + p("M138 92L210 40L282 92Z") +
      p("M210 40V12") + p("M210 12H240L231 20L240 28H210") + c(210, 70, 12) + p("M210 70V62M210 70L216 73") +
      p("M190 270V208Q210 190 230 208V270") + p("M210 199V270") + p("M176 262H244") +
      p("M78 176h26v34H78zM112 176h26v34h-26z") + p("M282 176h26v34h-26zM316 176h26v34h-26z") +
      p("M165 108h22v26h-22zM233 108h22v26h-22z") +
      p("M30 270V238") + c(30, 218, 20) + p("M392 270V238") + c(392, 218, 20) +
      c(360, 52, 13) + p("M360 26V18M360 78V86M334 52H326M386 52H394M342 34L336 28M378 34L384 28M342 70L336 76M378 70L384 76") +
      "</svg>";
  })();

  /* ───────── Modal ───────── */
  function openModal(content, light) {
    var modal = $("modal");
    state.lastFocus = document.activeElement;
    modal.classList.toggle("modal--light", !!light);
    $("modalBody").replaceChildren(content);
    modal.hidden = false;
    document.body.style.overflow = "hidden";
    $("modalPanel").focus();
  }
  function closeModal() {
    var modal = $("modal");
    if (modal.hidden) return;
    modal.hidden = true;
    $("modalBody").replaceChildren();
    document.body.style.overflow = "";
    if (state.lastFocus && state.lastFocus.focus) state.lastFocus.focus();
  }

  /* ───────── Bo'limlarni chizish ───────── */
  function paragraphs(text) {
    return String(text || "").split(/\n\s*\n/).filter(Boolean).map(function (p) { return el("p", null, p); });
  }

  function renderBrand(s) {
    var short = pick(s, "schoolShort");
    $("brandName").textContent = short;
    document.title = short + " | " + t("brand.city");
  }

  function renderHero(s) {
    $("heroName").textContent = pick(s, "schoolName");
    $("heroShort").textContent = pick(s, "schoolShort");
    $("heroSlogan").textContent = pick(s, "slogan");

    var art = $("heroArt");
    if (s.heroImage) {
      var img = el("img", { src: s.heroImage, alt: pick(s, "schoolShort") });
      img.addEventListener("error", function () { art.innerHTML = CHALK_ART; });
      art.replaceChildren(el("div", { class: "pin-photo" }, img));
    } else {
      art.innerHTML = CHALK_ART;
    }

    var stats = [1, 2, 3].filter(function (n) { return s["stat" + n + "Value"]; }).map(function (n) {
      return el("li", null, el("strong", null, s["stat" + n + "Value"]), el("span", null, pick(s, "stat" + n + "Label")));
    });
    $("heroStats").replaceChildren.apply($("heroStats"), stats);
    $("heroStats").hidden = !stats.length;
  }

  function renderAbout(s) {
    var about = $("aboutText");
    about.replaceChildren.apply(about, paragraphs(pick(s, "aboutText")));
    var mission = pick(s, "mission");
    $("missionBox").hidden = !mission;
    var m = $("missionText");
    m.replaceChildren.apply(m, paragraphs(mission));

    $("aboutPhoto").hidden = !s.aboutImage;
    if (s.aboutImage) $("aboutPhoto").replaceChildren(el("div", { class: "media", style: "height:100%" }, S43.picture(s.aboutImage, pick(s, "schoolShort"), "school")));

    var box = $("director");
    var msg = pick(s, "directorMsg");
    box.hidden = !(msg || s.directorName);
    if (!box.hidden) {
      box.replaceChildren(
        el("figure", { class: "letter__portrait media" }, S43.picture(s.directorImage, s.directorName, "person")),
        el("div", null,
          el("h3", { class: "visually-hidden" }, t("about.director")),
          msg ? el("blockquote", { class: "letter__quote" }, msg) : null,
          el("p", { class: "letter__name" }, s.directorName),
          el("p", { class: "letter__role" }, t("about.directorRole")))
      );
    }
  }

  function renderNews(list) {
    var sorted = list.slice().sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var shown = state.showAllNews ? sorted : sorted.slice(0, NEWS_PREVIEW);
    var box = $("newsList");
    if (!sorted.length) { box.replaceChildren(el("p", { class: "empty" }, t("ui.empty"))); }
    else {
      box.replaceChildren.apply(box, shown.map(function (n) {
        var open = function () { openArticle(n); };
        return el("article", { class: "news-card" },
          el("div", { class: "news-card__media media" }, S43.picture(n.image, pick(n, "title"), "news")),
          el("div", { class: "news-card__body" },
            el("p", { class: "news-card__date" }, el("time", { datetime: n.date }, S43.fmtDate(n.date))),
            el("h3", { class: "news-card__title" }, pick(n, "title")),
            el("p", { class: "news-card__text" }, pick(n, "text")),
            el("button", { class: "link-btn news-card__open", type: "button", onclick: open }, t("news.more"))));
      }));
    }
    var toggle = $("newsToggle");
    toggle.hidden = sorted.length <= NEWS_PREVIEW;
    toggle.textContent = state.showAllNews ? t("news.less") : t("news.all");
  }

  function openArticle(n) {
    openModal(el("article", { class: "article" },
      el("div", { class: "article__media media" }, S43.picture(n.image, pick(n, "title"), "news")),
      el("div", { class: "article__body" },
        el("p", { class: "article__date" }, S43.fmtDate(n.date)),
        el("h3", { id: "modalTitle" }, pick(n, "title")),
        el("p", null, pick(n, "text")))), false);
  }

  function renderTeachers(list) {
    var box = $("teacherList");
    if (!list.length) { box.replaceChildren(el("p", { class: "empty" }, t("ui.empty"))); return; }
    box.replaceChildren.apply(box, list.map(function (x) {
      return el("article", { class: "teacher" },
        el("div", { class: "teacher__photo media" }, S43.picture(x.image, x.name, "teacher")),
        el("div", { class: "teacher__body" },
          el("h3", { class: "teacher__name" }, x.name),
          el("p", { class: "teacher__subject" }, pick(x, "subject")),
          x.experience ? el("p", { class: "teacher__exp" }, t("teachers.exp", { n: x.experience })) : null));
    }));
  }

  function renderGallery(list) {
    var box = $("galleryList");
    if (!list.length) { box.replaceChildren(el("p", { class: "empty" }, t("ui.empty"))); return; }
    box.replaceChildren.apply(box, list.map(function (g, i) {
      var cap = pick(g, "caption");
      return el("button", { class: "gallery__item", type: "button", "aria-label": cap || t("gallery.title"), onclick: function () { openLightbox(i); } },
        S43.picture(g.image, cap, "gallery"),
        cap ? el("span", { class: "gallery__cap" }, cap) : null);
    }));
  }

  function openLightbox(i) {
    var list = S43.db.get().gallery;
    if (!list.length) return;
    state.lightboxIndex = (i + list.length) % list.length;
    var g = list[state.lightboxIndex];
    var cap = pick(g, "caption");
    var node = el("div", { class: "lightbox" },
      el("figure", null,
        g.image ? el("img", { src: g.image, alt: cap }) : el("div", { class: "ph", style: "min-height:50vh;border-radius:10px" }, "🖼️"),
        cap ? el("figcaption", null, cap) : null),
      list.length > 1 ? el("button", { class: "icon-btn lightbox__nav lightbox__nav--prev", type: "button", "aria-label": t("ui.prev"), onclick: function () { openLightbox(state.lightboxIndex - 1); } }, S43.icon("left")) : null,
      list.length > 1 ? el("button", { class: "icon-btn lightbox__nav lightbox__nav--next", type: "button", "aria-label": t("ui.next"), onclick: function () { openLightbox(state.lightboxIndex + 1); } }, S43.icon("right")) : null);
    var wasOpen = !$("modal").hidden;
    var prevFocus = state.lastFocus;
    openModal(node, true);
    if (wasOpen) state.lastFocus = prevFocus;
  }

  function renderAchievements(list) {
    var box = $("achvList");
    if (!list.length) { box.replaceChildren(el("p", { class: "empty" }, t("ui.empty"))); return; }
    var sorted = list.slice().sort(function (a, b) { return String(b.year).localeCompare(String(a.year)); });
    box.replaceChildren.apply(box, sorted.map(function (a) {
      return el("article", { class: "timeline__item" },
        el("div", null,
          el("p", { class: "timeline__year" }, a.year),
          el("h3", { class: "timeline__title" }, pick(a, "title")),
          el("p", { class: "timeline__text" }, pick(a, "text"))),
        a.image ? el("div", { class: "timeline__img media" }, S43.picture(a.image, pick(a, "title"), "achievement")) : null);
    }));
  }

  /* Qo'ng'iroq jadvali: hozirgi dars ajratib ko'rsatiladi (dushanba–shanba) */
  function currentMinutes() {
    var d = new Date();
    return d.getDay() === 0 ? -1 : d.getHours() * 60 + d.getMinutes();
  }
  function isNow(time, minutes) {
    var m = /(\d{1,2}):(\d{2})\s*[–—-]\s*(\d{1,2}):(\d{2})/.exec(time || "");
    if (!m || minutes < 0) return false;
    return minutes >= +m[1] * 60 + +m[2] && minutes < +m[3] * 60 + +m[4];
  }
  function renderSchedule(list) {
    var body = $("bellsBody");
    $("bellsTable").hidden = !list.length;
    $("bellsEmpty").hidden = !!list.length;
    var now = currentMinutes();
    body.replaceChildren.apply(body, list.map(function (r) {
      var active = isNow(r.time, now);
      return el("tr", { class: active ? "is-now" : null },
        el("td", null, pick(r, "period"), active ? el("span", { class: "bells__now" }, t("schedule.now")) : null),
        el("td", null, r.time));
    }));
  }

  function renderContact(s) {
    var rows = [];
    var addr = pick(s, "address"), hours = pick(s, "hours");
    var digits = String(s.phone || "").replace(/[^\d+]/g, "");
    if (addr) rows.push([t("contact.address"), addr]);
    if (s.phone) rows.push([t("contact.phone"), el("a", { href: "tel:" + digits }, s.phone)]);
    if (s.email) rows.push([t("contact.email"), el("a", { href: "mailto:" + s.email }, s.email)]);
    if (hours) rows.push([t("contact.hours"), hours]);
    var list = $("contactList");
    list.replaceChildren.apply(list, rows.map(function (r) { return el("div", null, el("dt", null, r[0]), el("dd", null, r[1])); }));

    var social = [["Telegram", s.telegram], ["Instagram", s.instagram], ["Facebook", s.facebook]]
      .filter(function (x) { return S43.safeUrl(x[1]); })
      .map(function (x) { return el("a", { class: "btn btn--outline btn--small", href: S43.safeUrl(x[1]), target: "_blank", rel: "noopener noreferrer" }, x[0]); });
    var box = $("socialList");
    box.replaceChildren.apply(box, social);

    var q = s.mapQuery || addr || "Angren";
    var src = "https://maps.google.com/maps?q=" + encodeURIComponent(q) + "&hl=" + S43.lang() + "&z=15&output=embed";
    var map = $("mapFrame");
    if (map.getAttribute("src") !== src) map.setAttribute("src", src);
    $("mapLink").setAttribute("href", "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(q));
  }

  function renderFooter(s) {
    $("footerRights").textContent = t("footer.rights", { year: new Date().getFullYear(), name: pick(s, "schoolName") });
  }

  function render() {
    var db = S43.db.get();
    S43.applyI18n();
    renderBrand(db.settings);
    renderHero(db.settings);
    renderAbout(db.settings);
    renderNews(db.news);
    renderTeachers(db.teachers);
    renderGallery(db.gallery);
    renderAchievements(db.achievements);
    renderSchedule(db.schedule);
    renderContact(db.settings);
    renderFooter(db.settings);
  }

  /* ───────── Sahifa harakatlari ───────── */
  function setupNav() {
    var nav = $("nav"), btn = $("menuBtn");
    var setOpen = function (open) {
      nav.classList.toggle("is-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.replaceChildren(S43.icon(open ? "close" : "menu"));
    };
    setOpen(false);
    btn.addEventListener("click", function () { setOpen(!nav.classList.contains("is-open")); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) setOpen(false); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setOpen(false); });
    window.addEventListener("resize", function () { if (window.innerWidth >= 1200) setOpen(false); });

    // Qaysi bo'limdaligini ko'rsatish
    var links = {};
    nav.querySelectorAll("a[href^='#']").forEach(function (a) { links[a.getAttribute("href").slice(1)] = a; });
    if ("IntersectionObserver" in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (!en.isIntersecting) return;
          Object.keys(links).forEach(function (id) { links[id].classList.toggle("is-active", id === en.target.id); });
        });
      }, { rootMargin: "-45% 0px -50% 0px" });
      Object.keys(links).forEach(function (id) { var s = $(id); if (s) io.observe(s); });
    }

    var top = $("toTop");
    top.appendChild(S43.icon("up"));
    window.addEventListener("scroll", function () { top.classList.toggle("is-visible", window.scrollY > 700); }, { passive: true });
    top.addEventListener("click", function () { window.scrollTo({ top: 0 }); });
  }

  function setupModal() {
    $("modal").addEventListener("click", function (e) { if (e.target.closest("[data-close]")) closeModal(); });
    $("modalClose").appendChild(S43.icon("close"));
    document.addEventListener("keydown", function (e) {
      if ($("modal").hidden) return;
      if (e.key === "Escape") closeModal();
      if ($("modal").classList.contains("modal--light")) {
        if (e.key === "ArrowLeft") openLightbox(state.lightboxIndex - 1);
        if (e.key === "ArrowRight") openLightbox(state.lightboxIndex + 1);
      }
    });
  }

  document.addEventListener("DOMContentLoaded", function () {
    $("brandMark").innerHTML = S43.EMBLEM;
    S43.bindChrome();
    setupNav();
    setupModal();
    $("newsToggle").addEventListener("click", function () { state.showAllNews = !state.showAllNews; renderNews(S43.db.get().news); });
    render();

    document.addEventListener("langchange", render);
    window.addEventListener("storage", function (e) {
      if (e.key === "school43_data_v1") { S43.db.reload(); render(); }
    });
    setInterval(function () { renderSchedule(S43.db.get().schedule); }, 60000);
  });
})();
