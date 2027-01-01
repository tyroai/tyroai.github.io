# Ana uygulama (tyro ai): demo sözleşmesi

`src/**`, `public/**` ve kökteki `index.html` üretilir (`npm run sync`). Değişiklik `demo/overlay`'e (dosyanın tamamı)
ya da `scripts/sync.config.mjs`'teki yamaya (birkaç satır) yazılır. Yama çıpası yorumsuz metinde de tutmalı.

## Ad ve dil

- Uygulama "tyro ai", kısa yerde "tyro". "TYRO" yalnız küredeki yapay zekâ. "AI Çözümler" bölüm adı olarak kalır.
- Ürünler ayrı yazılır: tyro Forecast, tyro Ticket. Asistanlar da: tyro Office, tyro Sales. Eşleşme boşluktan ve
  büyük-küçük harften bağımsız (`src/lib/agentName.js`), `demo_tyro…` kimlikleri değişmez.
- Sekme başlığı `Sayfa · tyro ai` (`overlay/src/hooks/usePageTitle.js`).
- Ünlem ve uzun tire yok, "yapay zekâ" şapkalı, para `₺2,3 Mn`. Sözlükler `sync.config.mjs › plainTr` ile düzelir.
- Talep sisteminin gerçek adı metinde, kodda ve adreslerde geçmez; eşleşmesi yalnız bakımcıda (`sync.private.mjs`).

## Tek kaynaklar

| Ne | Nerede |
| --- | --- |
| Kişi: unvan, telefon, şehir, işe giriş, yönetici | `packages/tyro-world/src/roster.js` → `demo/org.js` |
| Yüz | `packages/tyro-world/src/faces.js`; fotoğrafı olmayan addan çizilir (`demo/mock/graph.js`) |
| Ofis ve tesis adresi | `packages/tyro-world/src/offices.js` |
| Grup, şirketler, kuruluş ve tesis sayıları | `packages/tyro-world/src/companies.js` (`GROUP`) |
| İzin bakiyesi | `demo/mock/hr.js › allowanceRow`; Self Servis de asistanın cevabı da buradan |
| Uygulama adı, adresi, ipucu | `tyro-brand/tyroApps.js`; kart metni de buradan (`demo/catalog.js`) |

## Zaman

- Veri setleri 12 Kasım 2026'da yazılmış gibi durur; `demo/datasets/tarihle.js` ay, gün, hafta ve çeyrek adlarını
  açılış gününe taşır. Sete sabit ay adı yazmak serbest, tarih hesabı yazılmaz.
- Gün her zaman iş günüdür: cumartesi de olsa "iyi hafta sonları" denmez, çünkü toplantılar bugüne bağlanır.
- Hava aya göre: `demo/mock/external.js › seasonal`. Setin `weather.diff` alanı şehrin bu eğriden farkıdır.

## AI Çözümler vitrini

`overlay/src/features/dashboard/vitrin`. Yedi kart değil, tek kâğıtta ince çizgiyle ayrılmış yedi ışıklı pencere.
Her pencere uygulamanın ışığını, yazı logosunu ve enstrümanından bir çizimi taşır; küre hepsinde "şimdi"dir.
Uyurken kare hesabı yapılmaz. Üzerine gelince (dokunmatikte ekranın ortasına gelince) uyanır, tıklanınca geçiş
penceredeki küreden başlar. Küçük hâli `VitrinSerit` Yenilikler'de: kayıttaki `apps: [...]` alanı onu çizer.

## Açılış

- `demo/vite/bootScreen.mjs`: ilk boyamada temanın zemini ve sakin küre; `demo/entry.jsx › leaveBootScreen` içerik
  görününce kaldırır. Başka tyro uygulamasından gelindiyse geçiş perdesi küreyi taşır, bu ekran çizilmez.
  Küre `#root`'un kardeşidir: `index.html`'deki kurtarma kodu `#root`'un boş kalmasına bakar.
- `demo/vite/bundles.mjs`: açılış birkaç pakette. Kümeler yalnız geriye doğru bağlanır; yeni bir küme eklenirse bu
  sıra bozulmamalı. `demo/entry.jsx` üst düzeyde beklediği için hiçbir pakete girmez.
- Bir açılış modülünün yolu kaynakta değişirse derleme "bundles: açılış modülü bulunamadı" diye durur.

## Hareket ve odak

- Küre içi yavaş döngüler `demo/calmOrbs.js` ile saniyede dokuz kez, tek vuruşta ilerler; göz kırpma gerçek hızında.
  Ekran 25 saniye dokunulmazsa ya da küre görünmüyorsa durur. Maskota yeni bir yavaş döngü eklenirse adı `LOOP`
  listesine yazılır; kareleri tarayıcıdan okunur.
- Klavye halkası `overlay/src/styles/focus.css`: gölgeyle değil çerçeveyle çizilir.
- Bildirim alt uygulamalarla aynı hap: geniş ekranda üst ortada, telefonda alt çubuğun üstünde
  (`overlay/src/components/common/DataRefreshToast.jsx`, `styles/toasts.css`). Sohbetin yazı kutusunu örtmez
  (`overlay/src/hooks/useToastAvoid.js`).

## Denetim

`node scripts/check-dataset.mjs <set>` · `node scripts/leak-scan.mjs` ·
`npx vite build --outDir <depo dışı klasör>`
