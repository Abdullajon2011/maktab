# 43-maktab sayti (Angren)

Oddiy HTML + SCSS + JavaScript. Server va o'rnatish shart emas: `index.html` ni brauzerda oching.

## Imkoniyatlar
- Uch til: o'zbekcha (asosiy), ruscha, inglizcha. Tanlov saqlanadi.
- Yorug' / qorong'u rejim (tizim sozlamasiga ham moslashadi).
- Telefon, planshet va kompyuterga moslashgan.
- Admin panel (`admin.html`), ma'lumotlar brauzer localStorage ida saqlanadi.
- Rasm: havola (`https://...`), fayl yo'li (`images/foto.jpg`) yoki qurilmadan fayl tanlash/tashlash.
  Qurilmadan tanlangan rasm avtomatik kichraytirilib (taxminan 250 KB gacha) saqlanadi.

## Admin panel
Saytning pastidagi "Admin panel" havolasi yoki `admin.html`.

- Login: `admin`
- Parol: `EWApXtVvGX3R`

Kirgach, "Login va parol" bo'limida ularni darhol almashtiring.

Bo'limlar: Umumiy (nom, shior, maktab haqida, direktor, ko'rsatkichlar, aloqa), Yangiliklar,
O'qituvchilar, Galereya, Yutuqlar, Qo'ng'iroq jadvali, Login va parol, Zaxira nusxa.
Matnlar uch tilda kiritiladi; ruscha/inglizcha bo'sh qolsa, o'zbekcha ko'rsatiladi.

> Muhim: localStorage har bir brauzerda alohida. Admin kiritgan o'zgarishlar faqat shu brauzerda
> ko'rinadi, boshqa tashrif buyuruvchilar namuna ma'lumotlarni ko'radi. Boshqa qurilmaga ko'chirish uchun
> "Zaxira nusxa" bo'limidan faylni yuklab oling va u yerda tiklang. Parol tekshiruvi ham brauzerda
> bo'ladi (kodda faqat xeshi turadi), shuning uchun u haqiqiy himoya emas. Supabase/Firebase ulanganda
> hal bo'ladi: faqat `js/storage.js` (`S43.db` va `S43.auth`) almashtiriladi.

## Namuna ma'lumotlar
Saytdagi barcha matnlar, ismlar, raqamlar (1 200 o'quvchi, 75 o'qituvchi, telefon, pochta va h.k.) NAMUNA.
Ularni admin paneldan haqiqiy ma'lumotlarga almashtiring. "Zaxira nusxa" bo'limida namunaga qaytarish tugmasi bor.

## SCSS
Manba: `scss/`, natija: `css/style.css`.
```bash
npm install
npm run sass          # bir marta
npm run sass:watch    # o'zgarishlarni kuzatib turadi
```
VS Code da "Live Sass Compiler" kengaytmasi ham bo'ladi (kirish fayli `scss/main.scss`, chiqish `css/style.css`).

## Tuzilma
```
index.html, admin.html
css/style.css            ← scss dan yig'ilgan
scss/                    ← _variables, _mixins, _theme, _base, _layout, _components, _sections, _motion, _admin, main
js/i18n.js               ← uch tildagi matnlar
js/storage.js            ← ma'lumotlar ombori va admin kirishi (localStorage)
js/common.js             ← yordamchilar, mavzu, rasm yuklash
js/site.js, js/admin.js
images/                  ← o'z rasmlaringiz uchun
```
