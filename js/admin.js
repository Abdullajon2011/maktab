/* Admin panel: kirish, bo'limlarni tahrirlash, rasm yuklash, zaxira nusxa. */
(function () {
  "use strict";
  var S43 = window.S43, el = S43.el, t = S43.t, pick = S43.pick;
  var app = document.getElementById("app");

  var LANGS = ["uz", "ru", "en"];
  var view = { tab: "general", editing: null, formLang: "uz", draft: null };
  var activeForm = null; // til almashganda yozilgan matn yo'qolmasligi uchun

  /* ───────── Bo'limlar sxemasi ───────── */
  var GENERAL = [
    { legend: "a.g.school", fields: [
      { k: "schoolShort", type: "text", ml: true, req: true },
      { k: "schoolName", type: "text", ml: true, req: true },
      { k: "slogan", type: "text", ml: true },
      { k: "heroImage", type: "image" }
    ] },
    { legend: "a.g.about", fields: [
      { k: "aboutText", type: "textarea", ml: true },
      { k: "mission", type: "textarea", ml: true },
      { k: "aboutImage", type: "image" }
    ] },
    { legend: "a.g.director", fields: [
      { k: "directorName", type: "text" },
      { k: "directorMsg", type: "textarea", ml: true },
      { k: "directorImage", type: "image" }
    ] },
    { legend: "a.g.stats", fields: [1, 2, 3].reduce(function (acc, n) {
      acc.push({ k: "stat" + n + "Value", lk: "f.statValue", n: n, type: "text" });
      acc.push({ k: "stat" + n + "Label", lk: "f.statLabel", n: n, type: "text", ml: true });
      return acc;
    }, []) },
    { legend: "a.g.contact", fields: [
      { k: "address", type: "text", ml: true },
      { k: "phone", type: "tel" },
      { k: "email", type: "email" },
      { k: "hours", type: "text", ml: true },
      { k: "mapQuery", type: "text" },
      { k: "telegram", type: "url" },
      { k: "instagram", type: "url" },
      { k: "facebook", type: "url" }
    ] }
  ];

  var COLS = {
    news: {
      kind: "news",
      fields: [
        { k: "title", type: "text", ml: true, req: true },
        { k: "date", type: "date", req: true },
        { k: "text", type: "textarea", ml: true, req: true },
        { k: "image", type: "image" }
      ],
      title: function (i) { return pick(i, "title"); },
      sub: function (i) { return S43.fmtDate(i.date); },
      image: function (i) { return i.image; },
      defaults: function () { return { date: today() }; }
    },
    teachers: {
      kind: "teacher",
      fields: [
        { k: "name", type: "text", req: true },
        { k: "subject", type: "text", ml: true, req: true },
        { k: "experience", type: "number" },
        { k: "image", type: "image" }
      ],
      title: function (i) { return i.name; },
      sub: function (i) { return pick(i, "subject"); },
      image: function (i) { return i.image; }
    },
    gallery: {
      kind: "gallery",
      fields: [
        { k: "image", type: "image", req: true },
        { k: "caption", type: "text", ml: true }
      ],
      title: function (i) { return pick(i, "caption") || "#" + i.id; },
      sub: function () { return ""; },
      image: function (i) { return i.image; }
    },
    achievements: {
      kind: "achievement",
      fields: [
        { k: "year", type: "text", req: true },
        { k: "title", type: "text", ml: true, req: true },
        { k: "text", type: "textarea", ml: true },
        { k: "image", type: "image" }
      ],
      title: function (i) { return pick(i, "title"); },
      sub: function (i) { return i.year; },
      image: function (i) { return i.image; }
    },
    schedule: {
      kind: null,
      fields: [
        { k: "period", type: "text", ml: true, req: true },
        { k: "time", type: "text", req: true }
      ],
      title: function (i) { return pick(i, "period"); },
      sub: function (i) { return i.time; },
      image: null
    }
  };

  var TABS = ["general", "news", "teachers", "gallery", "achievements", "schedule", "security", "data"];

  function today() {
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function labelFor(f) { var b = t(f.lk || "f." + f.k); return f.n ? b + " " + f.n : b; }
  var uid = 0;
  var nextId = function () { return "fld" + (++uid); };

  /* ───────── Rasm maydoni: havola / yo'l / qurilmadan fayl ───────── */
  function imageField(initial) {
    var val = initial || "";
    var urlInput = el("input", { class: "input", type: "text", placeholder: t("a.img.url"), autocomplete: "off", "aria-label": t("a.img.url") });
    var fileInput = el("input", { type: "file", accept: "image/*", hidden: true });
    var preview = el("div", { class: "imgfield__preview" });
    var info = el("p", { class: "imgfield__hint" });
    var drop;

    function paintPreview() {
      preview.replaceChildren();
      if (!val) { preview.textContent = t("a.img.none"); return; }
      var img = el("img", { src: val, alt: "" });
      img.addEventListener("error", function () { preview.replaceChildren(t("a.img.broken")); });
      preview.appendChild(img);
    }
    function paint() {
      var isData = val.indexOf("data:") === 0;
      urlInput.value = isData ? "" : val;
      info.textContent = isData ? t("a.img.fromDevice", { kb: S43.kb(val) }) : t("a.img.drop");
      paintPreview();
    }
    function take(file) {
      S43.readImageFile(file).then(function (data) { val = data; paint(); }).catch(function (e) {
        var map = { notImage: "a.img.notImage", tooBig: "a.img.tooBig" };
        S43.toast(t(map[e.message] || "a.img.failed"), "err");
      });
    }

    urlInput.addEventListener("input", function () { val = urlInput.value.trim(); info.textContent = t("a.img.drop"); paintPreview(); });
    fileInput.addEventListener("change", function () { if (fileInput.files[0]) take(fileInput.files[0]); fileInput.value = ""; });

    drop = el("div", { class: "imgfield__drop" },
      preview,
      el("div", { class: "imgfield__side" },
        urlInput,
        el("div", { class: "actions" },
          el("button", { class: "btn btn--outline btn--small", type: "button", onclick: function () { fileInput.click(); } }, t("a.img.pick")),
          el("button", { class: "btn btn--outline btn--small", type: "button", onclick: function () { val = ""; paint(); } }, t("a.img.clear"))),
        info));
    ["dragenter", "dragover"].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add("is-over"); });
    });
    ["dragleave", "drop"].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove("is-over"); });
    });
    drop.addEventListener("drop", function (e) {
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (f) take(f);
    });

    paint();
    return { node: el("div", { class: "imgfield" }, drop, fileInput), get: function () { return val; } };
  }

  /* ───────── Forma yasovchi ───────── */
  function buildForm(groups, values) {
    values = values || {};
    var ctls = {};     // nom -> { get, setError }
    var reqNames = []; // majburiy maydonlar (nom, ml?)
    var anyMl = groups.some(function (g) { return g.fields.some(function (f) { return f.ml; }); });
    var form = el("form", { class: "form", novalidate: true, dataset: { active: view.formLang } });
    var tabs;

    function makeControl(f, name) {
      if (f.type === "image") return imageField(values[name]);
      var isArea = f.type === "textarea";
      var input = el(isArea ? "textarea" : "input", {
        class: "input", id: nextId(), value: values[name] === undefined ? "" : values[name],
        type: isArea ? null : f.type, rows: isArea ? 5 : null, min: f.type === "number" ? 0 : null,
        autocomplete: "off"
      });
      return { node: input, get: function () { return input.value.trim(); }, input: input };
    }

    function addField(parent, f, name, label, lang) {
      var ctl = makeControl(f, name);
      var err = el("p", { class: "field__err", hidden: true });
      var isImage = f.type === "image";
      var req = f.req && (!f.ml || lang === "uz");
      var labelNode = el(isImage ? "span" : "label", { class: "field__label", for: ctl.input ? ctl.input.id : null }, label, req ? el("span", { class: "field__req", "aria-hidden": "true" }, " *") : null);
      var wrap = el("div", { class: "field" + (f.ml ? " ml" : ""), dataset: f.ml ? { l: lang } : null }, labelNode, ctl.node, err);
      ctl.setError = function (msg) {
        err.textContent = msg || ""; err.hidden = !msg;
        if (ctl.input) ctl.input.classList.toggle("has-error", !!msg);
      };
      ctl.wrap = wrap;
      ctls[name] = ctl;
      if (req) reqNames.push(name);
      parent.appendChild(wrap);
    }

    if (anyMl) {
      tabs = el("div", { class: "lang-tabs", role: "tablist" }, LANGS.map(function (l) {
        return el("button", { type: "button", class: l === view.formLang ? "is-active" : "", dataset: { l: l }, onclick: function () { setActive(l); } }, l.toUpperCase());
      }));
      form.appendChild(el("div", null, tabs, el("p", { class: "panel__note", style: "margin:.5rem 0 0" }, t("a.langHint"))));
    }

    groups.forEach(function (g) {
      var holder = g.legend ? el("fieldset", { class: "fieldset" }, el("legend", null, t(g.legend))) : el("div", { class: "form" });
      g.fields.forEach(function (f) {
        if (f.ml) LANGS.forEach(function (l) { addField(holder, f, f.k + "_" + l, labelFor(f) + " (" + l.toUpperCase() + ")", l); });
        else addField(holder, f, f.k, labelFor(f), null);
      });
      form.appendChild(holder);
    });

    function setActive(l) {
      view.formLang = l;
      form.dataset.active = l;
      if (tabs) tabs.querySelectorAll("button").forEach(function (b) { b.classList.toggle("is-active", b.dataset.l === l); });
    }

    var api = {
      node: form,
      collect: function () {
        var out = {};
        Object.keys(ctls).forEach(function (n) { out[n] = ctls[n].get(); });
        return out;
      },
      validate: function () {
        var first = null;
        Object.keys(ctls).forEach(function (n) { ctls[n].setError(""); });
        reqNames.forEach(function (n) {
          if (!ctls[n].get()) {
            ctls[n].setError(t("a.fieldRequired"));
            if (!first) first = n;
          }
        });
        if (first) {
          if (/_uz$/.test(first)) setActive("uz");
          var c = ctls[first];
          if (c.input) c.input.focus(); else if (c.wrap.scrollIntoView) c.wrap.scrollIntoView({ block: "center" });
        }
        return !first;
      }
    };
    activeForm = api;
    return api;
  }

  function takeDraft(base) {
    var v = Object.assign({}, base, view.draft || {});
    view.draft = null;
    return v;
  }

  function saveFailed() { S43.toast(t("a.storageFull"), "err"); }

  /* ───────── Kirish oynasi ───────── */
  function renderLogin() {
    activeForm = null;
    var login = el("input", { class: "input", id: "lgLogin", type: "text", autocomplete: "username", autofocus: true });
    var pass = el("input", { class: "input", id: "lgPass", type: "password", autocomplete: "current-password" });
    var err = el("p", { class: "field__err", hidden: true, role: "alert" });

    var form = el("form", { class: "login__form", novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      var l = login.value.trim();
      if (!l || !pass.value) { err.textContent = t("a.required"); err.hidden = false; return; }
      var r = S43.auth.login(l, pass.value);
      if (r.ok) { render(); return; }
      err.textContent = r.reason === "locked" ? t("a.locked", { s: r.wait }) : t("a.wrong");
      err.hidden = false;
      pass.value = "";
      pass.focus();
    } },
      el("div", { class: "field" }, el("label", { class: "field__label", for: "lgLogin" }, t("a.login")), login),
      el("div", { class: "field" }, el("label", { class: "field__label", for: "lgPass" }, t("a.password")), pass),
      err,
      el("button", { class: "btn btn--solid", type: "submit" }, t("a.signin")),
      el("a", { href: "index.html", class: "link-btn", style: "text-align:center" }, t("a.backToSite")));

    app.replaceChildren(el("div", { class: "login" },
      chromeTools("login__tools"),
      el("div", { class: "login__card" },
        el("div", { class: "login__board" }, el("h1", null, t("a.title")), el("p", null, t("a.sub"))),
        form)));
    S43.bindChrome(app);
  }

  function chromeTools(cls) {
    return el("div", { class: cls },
      el("div", { class: "lang", role: "group", "aria-label": t("ui.lang") },
        LANGS.map(function (l) { return el("button", { class: "lang__btn", type: "button", dataset: { lang: l }, "aria-pressed": "false" }, l.toUpperCase()); })),
      el("button", { class: "icon-btn", type: "button", "data-theme-btn": "", "aria-label": t("ui.theme") }));
  }

  /* ───────── Asosiy maket ───────── */
  function renderShell() {
    var content = el("div", { id: "content" });
    var nav = el("nav", { class: "adm__nav", "aria-label": t("a.title") }, TABS.map(function (tab) {
      return el("button", { type: "button", class: tab === view.tab ? "is-active" : "", onclick: function () { go(tab); } }, t("a.tab." + tab));
    }));

    app.replaceChildren(el("div", { class: "adm" },
      el("aside", { class: "adm__side" },
        el("div", { class: "adm__brand" }, emblem(), "Admin"),
        nav,
        el("div", { class: "adm__foot" }, el("a", { class: "btn btn--ghost-chalk btn--small", href: "index.html" }, t("a.backToSite")))),
      el("div", { class: "adm__main" },
        el("div", { class: "adm__top" },
          el("h1", null, t("a.tab." + view.tab)),
          el("div", { class: "adm__tools" },
            chromeTools("adm__tools"),
            el("button", { class: "btn btn--outline btn--small", type: "button", onclick: function () { S43.auth.logout(); view.editing = null; render(); } }, t("a.signout")))),
        content)));
    S43.bindChrome(app);

    activeForm = null;
    if (view.tab === "general") renderGeneral(content);
    else if (COLS[view.tab]) renderCollection(content, view.tab);
    else if (view.tab === "security") renderSecurity(content);
    else renderData(content);
  }

  function emblem() {
    var s = el("span");
    s.innerHTML = S43.EMBLEM;
    return s.firstChild;
  }

  function go(tab) {
    view.tab = tab; view.editing = null; view.draft = null;
    renderShell();
    window.scrollTo(0, 0);
  }

  /* ───────── Umumiy sozlamalar ───────── */
  function renderGeneral(box) {
    var form = buildForm(GENERAL, takeDraft(S43.db.get().settings));
    form.node.appendChild(el("div", { class: "actions" }, el("button", { class: "btn btn--solid", type: "submit" }, t("a.save"))));
    form.node.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.validate()) { S43.toast(t("a.uzRequired"), "err"); return; }
      var r = S43.db.saveSettings(form.collect());
      if (r.ok) S43.toast(t("a.saved"), "ok"); else saveFailed();
    });
    box.appendChild(el("div", { class: "panel" }, form.node));
  }

  /* ───────── Ro'yxatli bo'limlar (yangilik, o'qituvchi, ...) ───────── */
  function renderCollection(box, name) {
    if (view.editing !== null) { renderItemForm(box, name); return; }
    var cfg = COLS[name];
    var items = S43.db.get()[name];

    var list = el("div", { class: "list" });
    if (!items.length) list.appendChild(el("p", { class: "empty" }, t("a.empty")));
    items.forEach(function (item, idx) {
      var thumb = el("div", { class: "list__thumb" }, cfg.image ? S43.picture(cfg.image(item), "", cfg.kind) : S43.ph("school"));
      var actions = el("div", { class: "list__actions" },
        iconAct("▲", t("a.up"), idx === 0, function () { move(name, item.id, -1); }),
        iconAct("▼", t("a.down"), idx === items.length - 1, function () { move(name, item.id, 1); }),
        el("button", { class: "btn btn--outline btn--small", type: "button", onclick: function () { view.editing = item.id; view.draft = null; renderShell(); } }, t("a.edit")),
        el("button", { class: "btn btn--danger btn--small", type: "button", onclick: function () { remove(name, item.id); } }, t("a.delete")));
      list.appendChild(el("div", { class: "list__row" }, thumb,
        el("div", null, el("p", { class: "list__title" }, cfg.title(item) || "—"), el("p", { class: "list__sub" }, cfg.sub(item))),
        actions));
    });

    box.appendChild(el("div", { class: "panel" },
      el("div", { class: "panel__head" },
        el("h2", null, t("a.tab." + name)),
        el("button", { class: "btn btn--solid btn--small", type: "button", onclick: function () { view.editing = "new"; view.draft = null; renderShell(); } }, "+ " + t("a.add"))),
      list));
  }

  function iconAct(symbol, label, disabled, fn) {
    return el("button", { class: "btn btn--outline btn--small", type: "button", title: label, "aria-label": label, disabled: disabled, onclick: fn }, symbol);
  }

  function move(name, id, dir) {
    var r = S43.db.move(name, id, dir);
    if (!r.ok) return saveFailed();
    renderShell();
  }

  function remove(name, id) {
    if (!window.confirm(t("a.confirmDelete"))) return;
    var r = S43.db.remove(name, id);
    if (!r.ok) return saveFailed();
    S43.toast(t("a.deleted"), "ok");
    renderShell();
  }

  function renderItemForm(box, name) {
    var cfg = COLS[name];
    var isNew = view.editing === "new";
    var existing = isNew ? null : S43.db.get()[name].filter(function (x) { return x.id === view.editing; })[0];
    if (!isNew && !existing) { view.editing = null; renderShell(); return; }

    var base = isNew ? (cfg.defaults ? cfg.defaults() : {}) : existing;
    var form = buildForm([{ fields: cfg.fields }], takeDraft(base));
    var close = function () { view.editing = null; view.draft = null; renderShell(); };

    form.node.appendChild(el("div", { class: "actions" },
      el("button", { class: "btn btn--solid", type: "submit" }, t("a.save")),
      el("button", { class: "btn btn--outline", type: "button", onclick: close }, t("a.cancel"))));
    form.node.addEventListener("submit", function (e) {
      e.preventDefault();
      if (!form.validate()) { S43.toast(t("a.uzRequired"), "err"); return; }
      var values = form.collect();
      var r = isNew ? S43.db.add(name, values) : S43.db.update(name, existing.id, Object.assign({}, existing, values));
      if (!r.ok) return saveFailed();
      S43.toast(t(isNew ? "a.added" : "a.saved"), "ok");
      close();
    });

    box.appendChild(el("div", { class: "panel" },
      el("div", { class: "panel__head" }, el("h2", null, t(isNew ? "a.newItem" : "a.editItem"))),
      form.node));
  }

  /* ───────── Login va parol ───────── */
  function renderSecurity(box) {
    var cur = el("input", { class: "input", id: "scCur", type: "password", autocomplete: "current-password" });
    var nl = el("input", { class: "input", id: "scLogin", type: "text", autocomplete: "username", value: S43.auth.loginName() });
    var np = el("input", { class: "input", id: "scNew", type: "password", autocomplete: "new-password" });
    var rp = el("input", { class: "input", id: "scRep", type: "password", autocomplete: "new-password" });
    var errs = {};
    function field(id, label, input) {
      errs[id] = el("p", { class: "field__err", hidden: true });
      return el("div", { class: "field" }, el("label", { class: "field__label", for: id }, label), input, errs[id]);
    }
    function show(id, msg) { errs[id].textContent = msg || ""; errs[id].hidden = !msg; }

    var form = el("form", { class: "form", novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      ["scCur", "scNew", "scRep"].forEach(function (id) { show(id, ""); });
      var login = nl.value.trim() || S43.auth.loginName();
      if (np.value.length < 8) return show("scNew", t("a.sec.min"));
      if (np.value !== rp.value) return show("scRep", t("a.sec.mismatch"));
      var r = S43.auth.change(cur.value, login, np.value);
      if (!r.ok) return r.error === "wrongCurrent" ? show("scCur", t("a.sec.wrongCurrent")) : saveFailed();
      cur.value = np.value = rp.value = "";
      S43.toast(t("a.sec.done"), "ok");
    } },
      field("scCur", t("a.sec.current"), cur),
      field("scLogin", t("a.sec.newLogin"), nl),
      field("scNew", t("a.sec.newPass"), np),
      field("scRep", t("a.sec.repeat"), rp),
      el("div", { class: "actions" }, el("button", { class: "btn btn--solid", type: "submit" }, t("a.save"))));

    box.appendChild(el("div", { class: "panel" },
      el("div", { class: "panel__head" }, el("h2", null, t("a.sec.title"))),
      form,
      el("p", { class: "panel__note", style: "margin-top:1rem" }, t("a.sec.note"))));
  }

  /* ───────── Zaxira nusxa va xotira ───────── */
  function fmtSize(chars) { return chars > 1e6 ? (chars / 1e6).toFixed(1) + " MB" : Math.max(1, Math.round(chars / 1e3)) + " KB"; }

  function renderData(box) {
    var u = S43.db.usage();
    var pct = Math.min(100, Math.round((u.used / u.max) * 100));
    var fileInput = el("input", { type: "file", accept: "application/json,.json", hidden: true });
    fileInput.addEventListener("change", function () {
      var f = fileInput.files[0]; fileInput.value = "";
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        if (!window.confirm(t("a.data.importConfirm"))) return;
        var r = S43.db.importJson(String(reader.result));
        if (r.ok) { S43.toast(t("a.data.importOk"), "ok"); renderShell(); }
        else if (r.error === "storage") saveFailed();
        else S43.toast(t("a.data.importBad"), "err");
      };
      reader.readAsText(f);
    });

    box.appendChild(el("div", { class: "panel" },
      el("div", { class: "panel__head" }, el("h2", null, t("a.data.title"))),
      el("p", { class: "panel__note" }, t("a.data.note")),
      el("p", { style: "margin-bottom:.4rem" }, t("a.data.usage", { used: fmtSize(u.used), max: fmtSize(u.max) })),
      el("div", { class: "usage", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": "100", "aria-valuenow": String(pct) }, el("div", { class: "usage__bar", style: "--w:" + pct + "%" })),
      el("div", { class: "actions", style: "margin-top:1.25rem" },
        el("button", { class: "btn btn--solid", type: "button", onclick: exportBackup }, t("a.data.export")),
        el("button", { class: "btn btn--outline", type: "button", onclick: function () { fileInput.click(); } }, t("a.data.import")),
        el("button", { class: "btn btn--danger", type: "button", onclick: function () {
          if (!window.confirm(t("a.data.resetConfirm"))) return;
          var r = S43.db.reset();
          if (r.ok) { S43.toast(t("a.data.resetDone"), "ok"); renderShell(); } else saveFailed();
        } }, t("a.data.reset"))),
      fileInput));
  }

  function exportBackup() {
    var blob = new Blob([S43.db.exportJson()], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var a = el("a", { href: url, download: "maktab43-zaxira-" + today() + ".json" });
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  /* ───────── Ishga tushirish ───────── */
  function render() {
    if (S43.auth.isLoggedIn()) renderShell(); else renderLogin();
  }

  document.addEventListener("langchange", function () {
    if (activeForm) view.draft = activeForm.collect(); // yozilgan matn saqlanib qoladi
    render();
  });

  document.addEventListener("DOMContentLoaded", render);
})();
