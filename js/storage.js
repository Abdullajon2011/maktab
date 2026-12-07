/* Ma'lumotlar qatlami: hozircha localStorage.
   Keyin Supabase / Firebase ulanganda faqat shu fayl (S43.db va S43.auth) almashtiriladi. */
(function () {
  "use strict";
  var S43 = (window.S43 = window.S43 || {});

  var DATA_KEY = "school43_data_v1";
  var AUTH_KEY = "school43_auth_v1";
  var SESSION_KEY = "school43_admin_session";
  var FAIL_KEY = "school43_login_fails";
  var MAX_CHARS = 5000000; // brauzerlar uchun taxminiy chegara

  // Boshlang'ich login: admin. Parol kodda ochiq yozilmaydi, faqat uning xeshi turadi.
  var DEFAULT_AUTH = { login: "admin", salt: "59a288af7f60c287bd0b5312", hash: "99c1cafd1e133ad966571668b425024a4b8531fbdfe2c4209a5bd32e9a5bda55" };

  /* ───────── SHA-256 (sof JS, har qanday muhitda bir xil ishlaydi) ───────── */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256(text) {
    var bytes = Array.prototype.slice.call(new TextEncoder().encode(text));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while (bytes.length % 64 !== 56) bytes.push(0);
    for (var s = 56; s >= 0; s -= 8) bytes.push(s >= 32 ? 0 : (bitLen >>> s) & 0xff);
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Array(64);
    var rotr = function (x, n) { return (x >>> n) | (x << (32 - n)); };
    for (var off = 0; off < bytes.length; off += 64) {
      for (var i = 0; i < 16; i++) {
        w[i] = (bytes[off + i * 4] << 24) | (bytes[off + i * 4 + 1] << 16) | (bytes[off + i * 4 + 2] << 8) | bytes[off + i * 4 + 3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = h[0], b = h[1], c = h[2], d = h[3], e = h[4], f = h[5], g = h[6], hh = h[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (hh + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        hh = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h[0] = (h[0] + a) | 0; h[1] = (h[1] + b) | 0; h[2] = (h[2] + c) | 0; h[3] = (h[3] + d) | 0;
      h[4] = (h[4] + e) | 0; h[5] = (h[5] + f) | 0; h[6] = (h[6] + g) | 0; h[7] = (h[7] + hh) | 0;
    }
    return h.map(function (x) { return ("00000000" + (x >>> 0).toString(16)).slice(-8); }).join("");
  }
  S43.sha256 = sha256;

  /* ───────── Namuna ma'lumotlar ───────── */
  function ml(uz, ru, en) { return { uz: uz, ru: ru, en: en }; }
  function put(obj, field, v) { obj[field + "_uz"] = v.uz; obj[field + "_ru"] = v.ru; obj[field + "_en"] = v.en; }
  function make(fields, id) {
    var o = { id: id };
    Object.keys(fields).forEach(function (k) {
      var v = fields[k];
      if (v && typeof v === "object" && "uz" in v) put(o, k, v); else o[k] = v;
    });
    return o;
  }

  function seed() {
    var s = { image: "" };
    var settings = {};
    put(settings, "schoolShort", ml("43-maktab", "Школа №43", "School No. 43"));
    put(settings, "schoolName", ml("Angren shahridagi 43-umumiy o‘rta ta’lim maktabi", "Общеобразовательная школа №43 города Ангрен", "General Secondary School No. 43, Angren"));
    put(settings, "slogan", ml("Bilim — kelajak poydevori.", "Знания — фундамент будущего.", "Knowledge is the foundation of the future."));
    settings.heroImage = "";
    put(settings, "aboutText", ml(
      "Maktabimiz o‘quvchilarga mustahkam bilim berish, ularni vatanparvar, mehnatsevar va o‘z fikriga ega shaxs qilib tarbiyalashga e’tibor qaratadi. Bu yerda har bir bola e’tibor va g‘amxo‘rlik ostida o‘qiydi.\n\nDarslar zamonaviy usullarda o‘tiladi, to‘garaklar va sport seksiyalari o‘quvchilarning qiziqish va iste’dodini rivojlantirishga yordam beradi.",
      "Наша школа стремится дать ученикам прочные знания и воспитать патриотичных, трудолюбивых людей со своим мнением. Каждый ребёнок здесь окружён вниманием и заботой.\n\nУроки проходят по современным методикам, а кружки и спортивные секции помогают развивать интересы и таланты школьников.",
      "Our school aims to give students solid knowledge and to raise patriotic, hard-working people with minds of their own. Every child here learns in an atmosphere of attention and care.\n\nLessons use modern methods, and clubs and sports sections help students develop their interests and talents."));
    put(settings, "mission", ml(
      "Sifatli ta’lim berish, o‘quvchilarda o‘qishga ishtiyoq uyg‘otish, sog‘lom va xavfsiz muhit yaratish hamda ota-onalar bilan hamkorlikda ishlash.",
      "Давать качественное образование, пробуждать интерес к учёбе, создавать здоровую и безопасную среду и работать в сотрудничестве с родителями.",
      "To provide quality education, awaken a love of learning, create a healthy and safe environment, and work together with parents."));
    settings.aboutImage = "";
    settings.directorName = "Direktor F.I.Sh.";
    put(settings, "directorMsg", ml(
      "Aziz o‘quvchilar, hurmatli ota-onalar va hamkasblar! Sizni maktabimiz saytida ko‘rib turganimdan xursandman. Bu yerda maktab hayoti, yangiliklar va yutuqlarimiz bilan tanishishingiz mumkin.",
      "Дорогие ученики, уважаемые родители и коллеги! Рад видеть вас на сайте нашей школы. Здесь вы можете узнать о школьной жизни, новостях и наших достижениях.",
      "Dear students, parents and colleagues! I am glad to welcome you to our school website, where you can learn about school life, news and our achievements."));
    settings.directorImage = "";
    settings.stat1Value = "1 200"; put(settings, "stat1Label", ml("O‘quvchi", "учеников", "students"));
    settings.stat2Value = "75"; put(settings, "stat2Label", ml("O‘qituvchi", "учителей", "teachers"));
    settings.stat3Value = "40"; put(settings, "stat3Label", ml("sinf", "классов", "classes"));
    put(settings, "address", ml("Angren shahri", "город Ангрен", "Angren city"));
    settings.phone = "+998 00 000 00 00";
    settings.email = "maktab43@example.uz";
    put(settings, "hours", ml("Dushanba–Shanba, 08:00–17:00", "Понедельник–суббота, 08:00–17:00", "Monday–Saturday, 08:00–17:00"));
    settings.mapQuery = "Angren 43-maktab";
    settings.telegram = "";
    settings.instagram = "";
    settings.facebook = "";

    return {
      settings: settings,
      news: [
        make({ title: ml("Bilimlar kuni nishonlandi", "Отметили День знаний", "Knowledge Day celebrated"), date: "2026-09-01", image: s.image,
          text: ml("1-sentabr kuni maktabimizda yangi o‘quv yilining ochilishi munosabati bilan tantanali yig‘in bo‘ldi. Birinchi sinf o‘quvchilari qo‘ng‘iroq jaranglatdi.", "1 сентября в школе прошла торжественная линейка по случаю начала нового учебного года. Первоклассники дали первый звонок.", "On 1 September our school held a ceremony to open the new school year. First-graders rang the first bell.") }, 1),
        make({ title: ml("O‘qituvchi va murabbiylar kuni", "День учителей и наставников", "Teachers’ Day"), date: "2026-10-01", image: s.image,
          text: ml("1-oktabr kuni ustozlarimizni bayram bilan tabrikladik. O‘quvchilar tayyorlagan konsert dasturi va tabriklar ustozlarga katta quvonch bag‘ishladi.", "1 октября мы поздравили наших учителей с праздником. Концерт и поздравления учеников порадовали педагогов.", "On 1 October we congratulated our teachers. The concert and greetings prepared by students brought them great joy.") }, 2),
        make({ title: ml("Konstitutsiya kuniga tayyorgarlik", "Подготовка ко Дню Конституции", "Preparing for Constitution Day"), date: "2026-12-03", image: s.image,
          text: ml("8-dekabr — Konstitutsiya kuni arafasida sinflarda ochiq darslar va tanlovlar o‘tkazilmoqda. Barcha o‘quvchilar faol qatnashmoqda.", "В преддверии 8 декабря — Дня Конституции — в классах проходят открытые уроки и конкурсы. Активно участвуют все ученики.", "Ahead of Constitution Day on 8 December, open lessons and contests are held in classes. All students are taking part.") }, 3)
      ],
      teachers: [
        make({ name: "Dilnoza Rahimova", subject: ml("Ona tili va adabiyot", "Родной язык и литература", "Native language and literature"), experience: "14", image: s.image }, 1),
        make({ name: "Bobur Karimov", subject: ml("Matematika", "Математика", "Mathematics"), experience: "9", image: s.image }, 2),
        make({ name: "Malika Yusupova", subject: ml("Ingliz tili", "Английский язык", "English"), experience: "11", image: s.image }, 3),
        make({ name: "Sardor Tursunov", subject: ml("Informatika", "Информатика", "Computer science"), experience: "6", image: s.image }, 4)
      ],
      gallery: [
        make({ image: s.image, caption: ml("Maktab binosi", "Здание школы", "School building") }, 1),
        make({ image: s.image, caption: ml("Bilimlar kuni", "День знаний", "Knowledge Day") }, 2),
        make({ image: s.image, caption: ml("Sport musobaqasi", "Спортивные соревнования", "Sports contest") }, 3),
        make({ image: s.image, caption: ml("Kutubxona", "Библиотека", "Library") }, 4),
        make({ image: s.image, caption: ml("Informatika xonasi", "Кабинет информатики", "Computer lab") }, 5),
        make({ image: s.image, caption: ml("Bitiruv kechasi", "Выпускной вечер", "Graduation evening") }, 6)
      ],
      achievements: [
        make({ year: "2026", title: ml("Tuman fan olimpiadasi g‘oliblari", "Победители районной олимпиады", "District subject olympiad winners"), text: ml("Matematika va ona tili fanlari bo‘yicha o‘quvchilarimiz yuqori o‘rinlarni egalladi.", "Наши ученики заняли призовые места по математике и родному языку.", "Our students took top places in mathematics and native language."), image: s.image }, 1),
        make({ year: "2025", title: ml("Sport musobaqalarida sovrinli o‘rinlar", "Призовые места в спортивных соревнованиях", "Prize places in sports contests"), text: ml("Futbol va yengil atletika bo‘yicha maktab jamoalari shahar bellashuvida muvaffaqiyatli qatnashdi.", "Школьные команды успешно выступили в городских соревнованиях по футболу и лёгкой атлетике.", "School teams performed well in city contests in football and athletics."), image: s.image }, 2),
        make({ year: "2024", title: ml("Eng yaxshi sinf xonasi ko‘rik-tanlovi", "Конкурс на лучший классный кабинет", "Best classroom contest"), text: ml("Sinf rahbarlari va o‘quvchilarning birgalikdagi mehnati yuqori baholandi.", "Совместный труд классных руководителей и учеников получил высокую оценку.", "The joint work of class teachers and students was highly rated."), image: s.image }, 3)
      ],
      schedule: [
        make({ period: ml("1-dars", "1 урок", "Lesson 1"), time: "08:00 – 08:45" }, 1),
        make({ period: ml("2-dars", "2 урок", "Lesson 2"), time: "08:55 – 09:40" }, 2),
        make({ period: ml("3-dars", "3 урок", "Lesson 3"), time: "09:50 – 10:35" }, 3),
        make({ period: ml("4-dars", "4 урок", "Lesson 4"), time: "10:50 – 11:35" }, 4),
        make({ period: ml("5-dars", "5 урок", "Lesson 5"), time: "11:45 – 12:30" }, 5),
        make({ period: ml("6-dars", "6 урок", "Lesson 6"), time: "12:40 – 13:25" }, 6)
      ]
    };
  }

  var COLLECTIONS = ["news", "teachers", "gallery", "achievements", "schedule"];

  function normalize(raw) {
    var base = seed();
    var out = { settings: Object.assign({}, base.settings, (raw && raw.settings) || {}) };
    COLLECTIONS.forEach(function (c) { out[c] = raw && Array.isArray(raw[c]) ? raw[c] : base[c]; });
    return out;
  }

  /* ───────── Ma'lumotlar ombori ───────── */
  var cache = null;

  function load() {
    try {
      var raw = localStorage.getItem(DATA_KEY);
      if (raw) return normalize(JSON.parse(raw));
    } catch (e) { /* buzilgan ma'lumot: namunaga qaytamiz */ }
    return normalize(null);
  }

  function persist(data) {
    try {
      localStorage.setItem(DATA_KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  function commit(mutator) {
    var draft = JSON.parse(JSON.stringify(S43.db.get()));
    var result = mutator(draft);
    if (!persist(draft)) return { ok: false, error: "storage" };
    cache = draft;
    return { ok: true, value: result };
  }

  function nextId(list) {
    return list.reduce(function (m, x) { return Math.max(m, Number(x.id) || 0); }, 0) + 1;
  }

  S43.db = {
    get: function () { if (!cache) cache = load(); return cache; },
    reload: function () { cache = load(); return cache; },
    saveSettings: function (values) {
      return commit(function (d) { d.settings = Object.assign(d.settings, values); });
    },
    add: function (col, item) {
      return commit(function (d) { item.id = nextId(d[col]); d[col].push(item); return item; });
    },
    update: function (col, id, item) {
      return commit(function (d) {
        var i = d[col].findIndex(function (x) { return x.id === id; });
        if (i === -1) return null;
        item.id = id; d[col][i] = item; return item;
      });
    },
    remove: function (col, id) {
      return commit(function (d) { d[col] = d[col].filter(function (x) { return x.id !== id; }); });
    },
    move: function (col, id, dir) {
      return commit(function (d) {
        var i = d[col].findIndex(function (x) { return x.id === id; });
        var j = i + dir;
        if (i === -1 || j < 0 || j >= d[col].length) return;
        var t = d[col][i]; d[col][i] = d[col][j]; d[col][j] = t;
      });
    },
    reset: function () {
      var fresh = normalize(null);
      if (!persist(fresh)) return { ok: false, error: "storage" };
      cache = fresh; return { ok: true };
    },
    exportJson: function () {
      return JSON.stringify({ app: "school43", version: 1, data: S43.db.get() }, null, 2);
    },
    importJson: function (text) {
      var parsed;
      try { parsed = JSON.parse(text); } catch (e) { return { ok: false, error: "invalid" }; }
      var data = parsed && parsed.app === "school43" ? parsed.data : null;
      if (!data || typeof data.settings !== "object" || !COLLECTIONS.every(function (c) { return Array.isArray(data[c]); })) {
        return { ok: false, error: "invalid" };
      }
      var merged = normalize(data);
      if (!persist(merged)) return { ok: false, error: "storage" };
      cache = merged; return { ok: true };
    },
    usage: function () {
      var raw = ""; try { raw = localStorage.getItem(DATA_KEY) || ""; } catch (e) {}
      return { used: raw.length, max: MAX_CHARS };
    }
  };

  /* ───────── Admin kirishi ───────── */
  function readAuth() {
    try {
      var a = JSON.parse(localStorage.getItem(AUTH_KEY));
      if (a && a.login && a.salt && a.hash) return a;
    } catch (e) {}
    return DEFAULT_AUTH;
  }

  function readFails() {
    try { return JSON.parse(sessionStorage.getItem(FAIL_KEY)) || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; }
  }
  function writeFails(f) { try { sessionStorage.setItem(FAIL_KEY, JSON.stringify(f)); } catch (e) {} }

  S43.auth = {
    loginName: function () { return readAuth().login; },
    isLoggedIn: function () { try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) { return false; } },
    logout: function () { try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {} },
    login: function (login, password) {
      var f = readFails();
      var now = Date.now();
      if (f.until > now) return { ok: false, reason: "locked", wait: Math.ceil((f.until - now) / 1000) };
      var a = readAuth();
      if (login === a.login && sha256(a.salt + password) === a.hash) {
        writeFails({ n: 0, until: 0 });
        try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) {}
        return { ok: true };
      }
      f.n += 1;
      if (f.n >= 5) { f.until = now + 30000; f.n = 0; }
      writeFails(f);
      return { ok: false, reason: "wrong" };
    },
    change: function (current, newLogin, newPass) {
      var a = readAuth();
      if (sha256(a.salt + current) !== a.hash) return { ok: false, error: "wrongCurrent" };
      var salt = Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(12)), function (b) { return ("0" + b.toString(16)).slice(-2); }).join("");
      var next = { login: newLogin, salt: salt, hash: sha256(salt + newPass) };
      try { localStorage.setItem(AUTH_KEY, JSON.stringify(next)); } catch (e) { return { ok: false, error: "storage" }; }
      return { ok: true };
    }
  };
})();
