/* Umumiy yordamchilar: elementlar yaratish, mavzu, xabarlar, rasm yuklash. */
(function () {
  "use strict";
  var S43 = (window.S43 = window.S43 || {});
  var THEME_KEY = "school43_theme";

  /* ───────── DOM yordamchisi (matn har doim xavfsiz qo'yiladi) ───────── */
  S43.el = function (tag, attrs) {
    var node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v === null || v === undefined || v === false) return;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k === "value") node.value = v;
        else if (k.slice(0, 2) === "on" && typeof v === "function") node.addEventListener(k.slice(2), v);
        else if (k === "dataset") Object.keys(v).forEach(function (d) { node.dataset[d] = v[d]; });
        else if (k === "style") node.style.cssText = v;
        else node.setAttribute(k, v === true ? "" : v);
      });
    }
    for (var i = 2; i < arguments.length; i++) append(node, arguments[i]);
    return node;
  };
  function append(node, child) {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) { child.forEach(function (c) { append(node, c); }); return; }
    node.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }

  /* ───────── Ikonkalar (statik SVG) ───────── */
  var ICONS = {
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M21 13.2A8.5 8.5 0 1 1 10.8 3a6.8 6.8 0 0 0 10.2 10.2z"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
    left: '<path d="M15 5l-7 7 7 7"/>',
    right: '<path d="M9 5l7 7-7 7"/>'
  };
  S43.icon = function (name) {
    var s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    s.setAttribute("viewBox", "0 0 24 24");
    s.setAttribute("fill", "none");
    s.setAttribute("stroke", "currentColor");
    s.setAttribute("stroke-width", "2");
    s.setAttribute("stroke-linecap", "round");
    s.setAttribute("stroke-linejoin", "round");
    s.setAttribute("aria-hidden", "true");
    s.innerHTML = ICONS[name] || "";
    return s;
  };

  /* Maktab belgisi (shield + ochiq kitob) */
  S43.EMBLEM = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M24 3l18 6v15c0 10-8 17-18 21C14 41 6 34 6 24V9z"/>' +
    '<path d="M13 21c4.5-2.6 8.5-2.6 11 0 2.5-2.6 6.5-2.6 11 0v10c-4.5-2.6-8.5-2.6-11 0-2.5-2.6-6.5-2.6-11 0z"/>' +
    '<path d="M24 21v10M24 9.5l1.4 2.8 3.1.4-2.2 2.2.5 3.1-2.8-1.5-2.8 1.5.5-3.1-2.2-2.2 3.1-.4z" stroke-width="1.6"/></svg>';

  /* ───────── Rasm o'rniga belgi ───────── */
  var PH = { news: "📰", teacher: "🎓", gallery: "🖼️", achievement: "🏆", school: "🏫", person: "👤" };
  S43.ph = function (kind) { return S43.el("div", { class: "ph", "aria-hidden": "true" }, PH[kind] || "🏫"); };

  S43.picture = function (src, alt, kind) {
    if (!src) return S43.ph(kind);
    var img = S43.el("img", { src: src, alt: alt || "", loading: "lazy", decoding: "async" });
    img.addEventListener("error", function () { if (img.parentNode) img.replaceWith(S43.ph(kind)); });
    return img;
  };

  S43.safeUrl = function (u) { return /^https?:\/\//i.test(u || "") ? u : ""; };

  var LOCALES = { uz: "uz-UZ", ru: "ru-RU", en: "en-GB" };
  var UZ_MONTHS = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul", "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  S43.fmtDate = function (iso) {
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d)) return iso || "";
    if (S43.lang() === "uz") return d.getDate() + "-" + UZ_MONTHS[d.getMonth()] + ", " + d.getFullYear();
    try { return d.toLocaleDateString(LOCALES[S43.lang()], { day: "numeric", month: "long", year: "numeric" }); }
    catch (e) { return iso; }
  };

  /* ───────── Xabarlar ───────── */
  S43.toast = function (msg, type) {
    var host = document.getElementById("toasts");
    if (!host) return;
    var node = S43.el("div", { class: "toast" + (type ? " toast--" + type : ""), role: "status" }, msg);
    host.appendChild(node);
    setTimeout(function () { node.remove(); }, 3600);
  };

  /* ───────── Mavzu (yorug' / qorong'u) ───────── */
  S43.theme = {
    get: function () { return document.documentElement.dataset.theme === "dark" ? "dark" : "light"; },
    set: function (mode) {
      document.documentElement.dataset.theme = mode;
      try { localStorage.setItem(THEME_KEY, mode); } catch (e) {}
      paintThemeButtons();
    },
    toggle: function () { S43.theme.set(S43.theme.get() === "dark" ? "light" : "dark"); }
  };
  function paintThemeButtons() {
    document.querySelectorAll("[data-theme-btn]").forEach(function (b) {
      b.replaceChildren(S43.icon(S43.theme.get() === "dark" ? "sun" : "moon"));
    });
  }

  /* Sarlavhadagi til va mavzu tugmalarini ulaydi */
  S43.bindChrome = function (root) {
    root = root || document;
    root.querySelectorAll(".lang__btn").forEach(function (b) {
      b.addEventListener("click", function () { S43.setLang(b.dataset.lang); });
    });
    root.querySelectorAll("[data-theme-btn]").forEach(function (b) {
      b.addEventListener("click", S43.theme.toggle);
    });
    paintThemeButtons();
    S43.applyI18n(root);
  };

  /* ───────── Qurilmadan rasm yuklash: kichraytirib, JPEG qilib saqlaydi ───────── */
  function readAsDataURL(file) {
    return new Promise(function (resolve, reject) {
      var r = new FileReader();
      r.onload = function () { resolve(r.result); };
      r.onerror = function () { reject(new Error("failed")); };
      r.readAsDataURL(file);
    });
  }

  S43.readImageFile = function (file) {
    if (!file || !/^image\//.test(file.type)) return Promise.reject(new Error("notImage"));
    if (file.type === "image/svg+xml" || file.type === "image/gif") {
      if (file.size > 300 * 1024) return Promise.reject(new Error("tooBig"));
      return readAsDataURL(file);
    }
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        URL.revokeObjectURL(url);
        var w = img.naturalWidth, h = img.naturalHeight;
        if (!w || !h) return reject(new Error("failed"));
        var scale = Math.min(1, 1280 / Math.max(w, h));
        var quality = 0.82, factor = 1, out = "";
        var canvas = document.createElement("canvas");
        var ctx = canvas.getContext("2d");
        do {
          canvas.width = Math.max(1, Math.round(w * scale * factor));
          canvas.height = Math.max(1, Math.round(h * scale * factor));
          ctx.fillStyle = "#fff";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          out = canvas.toDataURL("image/jpeg", quality);
          if (out.length <= 330000) break;
          if (quality > 0.6) quality -= 0.1; else factor *= 0.85;
        } while (factor > 0.3);
        out.length <= 330000 ? resolve(out) : reject(new Error("tooBig"));
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("failed")); };
      img.src = url;
    });
  };

  S43.kb = function (dataUrl) { return Math.max(1, Math.round((dataUrl.length * 0.75) / 1024)); };
})();
