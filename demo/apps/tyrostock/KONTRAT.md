# tyro Stock sözleşmesi

`apps/tyrostock/**` üretilir, elle değişmez: `npm run sync:app -- tyrostock`. Ekranlar ve düzen kaynaktan gelir; bu klasör onu aileye katar.

| Dosya | Ne yapar |
|---|---|
| `patches.mjs` | Kaynağın metnindeki değişiklikler. Çıpa tutmazsa sync durur, sessizce eski hâle dönmez. |
| `overlay/src/lib/theme.js` | `getTheme`, `setTheme`, `useTheme`, `onTheme`, `solid(renk)` |
| `overlay/src/lib/tones.js` | Seçilen paletin açık ve koyu tonları |
| `overlay/src/lib/nightMap.js` | Koyu harita altlığı |
| `overlay/src/lib/keys.js` | `keys("K")` → Mac'te `⌘K`, ötekilerde `Ctrl K` |
| `overlay/src/styles/family.css` | Ortak masa, kâğıt, kabuk ölçüleri ve koyu tema. Son yüklenir. |
| `vite.config.mjs` | İlk boyama ve uygulamanın kendi önbelleği |

## Tema
- Anahtar bütün tyro uygulamalarında ortak: `localStorage["tyro-theme"]` = `dark` ya da `light`, sayfada `html[data-ty-theme]`. Kişi menüsünden ve Profilim › Görünüm'den değişir; başka sekmede ya da uygulamada değişen seçim yerinde işlenir.
- İlk boyamayı `vite.config.mjs` sayfanın başına koyduğu satırla yapar; kod gelmeden zemin doğru renktedir.
- Renkler: `patches.mjs › nameColors` kaynağın stilindeki her düz rengi `var(--d-ad, kaynağın rengi)` yapar. Açık temada ad tanımsızdır, kaynağın rengi aynen kalır. Koyu değerler yalnız `family.css`'te. **Kaynağa yeni bir renk gelirse sync "adı olmayan renk" diyerek durur:** rengi `patches.mjs`'teki listeye ekle.
- Yaş (`--age-0…6`), risk (`--band-0…3`), tesis türü (`--site-*`) ve yoğunluk (`--dens-0…4`) renkleri kodda da `var(--ad, #açık)` yazılır. Harita değişken okuyamaz: rengi `solid()` çözer.
- Kâğıt her zaman açıktır: koyu takım `@media screen` içinde, PDF penceresinde adlar tanımsız.
- Harita tema değişince aynı yerden yeniden kurulur; kara `#1a1a21`, deniz `#0c0f13`.

## Harita adları
Yer adı işaretin altında durur; sığmazsa üstüne, sağına, soluna geçer (`declutter`, `data-at`). Başka işareti kapatmaz, haritanın kenarında içeri kayar (`--dx`), büyük stok önce yer seçer. Hiçbir yere sığmayan ad gizlenir, üstüne gelince görünür; listede zaten yazar.

## Renk
Varsayılan palet markanın yeşili (`stock`): açıkta `#0d8a6a`, yazıda `#0a6f55`, koyuda `#35c397` ve `#57d6ae`. Öteki paletler koyuda kendiliğinden açılır (`tones.js`, kart üstünde okunana kadar beyaza çekilir). Seçim `tyrostock.prefs.v2`'de; v1'deki sütun, sayfa ve kenar çubuğu tercihleri taşınır, eski varsayılan (Aurora) seçim sayılmaz.

## Sayı ve ad
- Kitin dili: en çok bir ondalık, gereksiz `,0` yok, 100 ve üstünde ondalık yok. `32,8 bin ton`, `950 ton`, `$22 Mn`, `$200 bin`, `%4`.
- Dar sütunun tepesinde birim kısalır (`barTon` → `9,3 bin`); birim panelin başlığında, tamamı ipucunda. Ürün haritasının dar karesinde yalnız "ton", dar başlığında pay düşer: rakam hiçbir yerde yarım kesilmez.
- Kişiler `packages/tyro-world/src/people.js`'ten: Ömer Gümüş (Zeynep Acar, Kaan Özdemir, Derya Çelik), Tuna Erdoğan (Umut Keskin, Sinem Varol, Ferit Gökçe), Mert Aksoy (Seda Önal, Tülin Erez). Ekranda yalnız ad yazar; `KM-1`, `US-11` gibi kodlar ERP sütunlarında kalır ve **değişmez**, çünkü rakamlar koddan türer.
- Saklanan satırlar sürümlü (`tyrostock.v12.*`). Kadro ya da veri değişirse `scripts/apps.config.mjs › tyrostock`'taki sürümü artır; önceki sürümler açılışta silinir.

## Veri setleri

Yedi set ana uygulamayla ortaktır (`@tyro/world/datasets.js`, `?set=` ya da `demo-dataset`). Seçici başlığın sağ ucunda, telefonda hesap menüsündedir (`overlay/src/components/SetSeat.jsx`).

- Sektörlerin malzemesi `overlay/src/demoSets.js`'tedir. Ana setin verisi üretim dosyalarındaki `MAIN_*` sabitleridir ve sektör eklenince değişmez.
- `SECTOR` ana sette `null`, sektörde ürün, tesis, ambar, ambalaj, sarf, numune, emanet mal, satıcı ve mevsimi taşır. Şirket ve tesis kodları bütün setlerde aynıdır.
- **Ürünler Forecast'la aynı:** kod, ad ve birim fiyat `apps/tyroforecast/src/sets/sets.js`'teki gibidir. Lisans, abonelik ve hizmet stokta tutulmaz.
- **Birim:** ekran "kg", "ton" ya da "adet" yazmaz, `MEASURE`'dan okur (`word` kg/adet/kutu, `chart`, `floor`, `least`). Miktarı `fmtTon`, aylık sütunları `columnScale` yazar.
- **Mal kodu:** `STOCK_CODE`, `SAMPLE_CODE`, `SPARE_CODE`. Kodun ilk harfine elle bakılmaz.
- **Kayıt:** sete bağlı her tarayıcı kaydı `setKey('...')` ile yazılır (ana sette anahtar aynı kalır).
- Seviye 3 adı "Dağılım" panelinde tek başına durur: "Binek" değil "Binek Lastiği".
- Ölçüler: toplam değer 21-41 Mn $, 365 günden eski pay %2-9, her sette farklı.

## Klavye ve erişim
`⌘K` arama, `⌘B` kenar çubuğu (telefonda menü). Arama kutusundan çıkınca sonuç listesi kapanır, arkasındaki düğmeleri örtmez. Harita işaretinin adı haritaya eklendikten **sonra** yazılır (kitaplık üstüne kendi adını basıyor): "Türkiye, 21,1 bin ton, ort. 102 gün, 13 tesis".

## Kabuk
Kenar çubuğu 232 (daraltılmış 64), satır 34, üst şerit 54, kişi satırı 42 piksel: kitle aynı, pencereyle küçülmez. Kitte bu ölçüler değişirse `family.css`'teki kabuk bölümünü de değiştir.
