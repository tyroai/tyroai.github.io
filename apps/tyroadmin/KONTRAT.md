# tyro admin sözleşmesi

Yönetim paneli: kim hangi uygulamayı açar, kim ne kullanıyor, nerede sorun var, benden ne bekleniyor. Kullanan: BT yöneticisi ve Ömer Gümüş (`ME_ID` = `k1`).
Ekranlar yalnız `@/state/index.js`, `@/state/route.js` ve `@/look/*`e güvenir; kural sayfada yazılmaz.

## Adresler
`#/<sayfa>/<kimlik>?gorunum=…&q=…` · görünüm değişince arama ve süzgeç durur (`useSift`), varsayılan görünüm adrese yazılmaz da olur.

| Sayfa | Görünümler | Ayrıntı |
|---|---|---|
| `genel` | `pano` `uygulamalar` `kisiler` | |
| `kullanicilar` | `liste` `birimler` `kartlar` | `#/kullanicilar/k4` kişi sayfası |
| `yetkiler` | `tablo` `uygulamalar` `roller` | `?app=` seçili uygulama |
| `organizasyon` | `sema` `sirketler` `liste` | `?kim=` şemada seçili kişi |
| `oturumlar` | `liste` `yogunluk` `cihazlar` | `?oturum=` tek oturum penceresi |
| `hatalar` | `liste` `gunler` `uygulamalar` | `#/hatalar/h1` hata sayfası, `?gun=` seçili gün |
| `ayarlar` | `genel` `uygulamalar` `gecmis` | `?app=` seçili uygulama |

## Yapı
- `src/data/` kurgusal geçmiş: `apps` (uygulamalar, ışıkları, ayarları), `levels`, `roles` (şablon, birim varsayılanı, başlangıçtaki özeller), `access0`, `sessions`, `errors`, `past` (değişiklik kaydı, bekleyen talepler), `clock`.
- `src/state/` durum ve kurallar: `store` (depo, geri alma, defter köprüsü), **`access`** (yetkinin tek kuralı), `people` `sessions` `errors` `org` `settings` `requests` `history` (seçiciler), **`actions`** (bütün yazmalar), `insights` (TYRO önerileri), `ask` (Sor cevapları), `tour` ("?" turu), `route`, `words`.
- `src/look/` ortak parçalar: `AppMark` `Level` `LevelRow` `LevelPop` `LevelKey` `Spread` `Who` `Here` `useConfirm` (ön izleme), `CloseApp` (bakım penceresi).
- `src/pages/` sayfalar. CSS önekleri: ortak `ad-` · genel `gb-` · kişi `ks-` · yetki `yt-` · organizasyon `og-` · oturum `ot-` · hata `ht-`, `hs-` · ayar `ay-`.

## Ortak defter (`@tyro/brand/tyroYonetim.js`)
Öteki uygulamaların okuduğu tek yer. `store.js` aynasını (`led`) tutar: panel yazınca deftere, kapıdan talep gelince panele geçer.

| Alan | Yazan | Etkisi |
|---|---|---|
| `access[kişi][uygulama]` | yetki, rol, talep onayı | Panelde elle verilen düzeyler. `k1`in rolü bir uygulamayı kapatırsa o `yok` da buraya yazılır: menüden kalkar, açık sekmede kapı çıkar |
| `closed[uygulama] = { note }` | bakım | Herkese bakım kapısı; yetkiler durur |
| `requests` | uygulamadaki kapı | Panelde bekleyen talep; yanıtlanınca silinir |
| `tyro.oneri` | Ayarlar, TYRO | Öneri açık mı |
| `params[uygulama][ayar]` | Ayarlar, Uygulamalar | Yalnız varsayılandan farklı olanlar. **Uygulamalar henüz okumaz** |

`kayit()` bu tarayıcının gerçek oturum ve hatalarıdır: 4 saniyede bir, başka sekmede anında okunur, listelerde "Bu tarayıcı" işaretiyle durur.

## Yetki kuralı (`state/access.js`)
1. Düzeyler azdan çoğa: `yok` `gorur` `duzenler` `yonetir`. Ekranda Yok, Görür, Düzenler, Yönetir.
2. Kişinin düzeyi rolünün şablonundan gelir. Elle verilen ve şablondan farklı olan hücre **özel**dir; rol değişince özel hücre korunur.
3. Pasif kişi hiçbir yere giremez, düzeyleri silinmez.
4. `k1` kendi `tyro` yetkisini, yönetici rolünü ve girişini kapatamaz; `tyro` kimseye `yok` verilemez ve bakıma alınamaz. Düğme kilitli, ipucunda nedeni yazar.
5. Birden çok kişiyi etkileyen her değişiklik önce ön izlemeden geçer: kaç kişi, hangi uygulama, neyden neye. Ön izleme ile sonuç aynı işlevden çıkar.

## Bozulmaması gerekenler
- **Her rakam aynı kayıttan**: özet = liste = ayrıntı. Yeni bir sayı gerekiyorsa `state/` içindeki seçiciden gelir.
- **Her yazma `act()`ten geçer**: bildirim, geri al, ⌘Z ve değişiklik kaydı birlikte gelir. Geri alınan satır silinmez, "geri alındı" diye durur.
- Demoyu başa döndürmek yalnız seçilen uygulamanın tarayıcı kayıtlarını siler; tema, veri seti ve defter kalır.
- Geçmiş sabit tohumla üretilir ve bugüne göre kayar; aynı gün iki açılışta aynı rakam çıkar. Veri seti değişince yeniden kurulur, panelin değişiklikleri (`tyroadmin.` önekli) kalır.
- Renk uygulamaların ışığından gelir, panelin kendi ışığı çelik `#46566e`. Zemin düz: hale, renk geçişi, sürekli dönen öğe yok. Yeşil, turuncu, kırmızı yalnız durum.
- İlk ekranda en çok 140 sözcük. Teknik sözcük yok: IP yerine şehir ve ofis; hatanın teknik satırı kapalı durur.
- Bütün kişi, firma, alan adı kurgu (`.example`).

## Yeni bir şey eklemek
- **Uygulama**: `data/apps.js` (ışık, iş, ayarlar), `data/roles.js` şablonlarına bir harf, `look/parts.jsx › DRAW` işareti. Sıra her yerde `APP_IDS`ten gelir.
- **Ayar**: panel ayarı `state/settings.js › SETTINGS`, uygulama ayarı `data/apps.js › set`. Ekran kendiliğinden çizer.
- **Öneri**: `state/insights.jsx`; gerçek hesaptan doğar, düğmesi işi yapar ve geri alınır.

## Denetim
```
node apps/tyroadmin/test/kurallar.mjs            # 24 kural
SETI=tarim node apps/tyroadmin/test/kurallar.mjs # başka veri seti
BUGUN=2027-03-15 node apps/tyroadmin/test/kurallar.mjs # başka gün
```
