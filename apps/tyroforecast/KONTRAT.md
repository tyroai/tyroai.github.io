# tyro Forecast: sözleşme

Her şey tek kapıdan: `import { usePlan, useView, fmt, … } from "../state/index.js"`. Rakam yalnız **dünya** (`w`) nesnesinden alınır; ekran kendi toplamını yapmaz.
Toplamlar hücrelerin (ürün × bölge) toplamıdır: ürünler, aileler, bölgeler, nedenler ve plan defteri her zaman kahraman rakama eşittir. Hesaplar saklanır; `w.x()` çağrısını `useMemo`suz kullanabilirsin.

## Dosya sahipliği
| Katman | Dosyalar | CSS öneki |
|---|---|---|
| ortak sayfa iskeleti | `src/look/parts.jsx` (Page, Bar, Card, Table, Line, Goal, Key, State, Export…), `jobs.jsx` (bugünün işleri), `Event.jsx` (kampanya ekle/düzenle), `Pic.jsx` (ürün çizimleri), `look.css` | `fv-` |
| sayfalar | `src/pages/Overview` (s1), `Products` (s2), `Season` (s3), `Scenarios` (s4), `Plan` (s5), `Accuracy` (s6), `Causes` (nd) | `s1a…s6c`, `nd-`; tahta `is-`, hücre kutusu `pl-` |
| anlatım | `state/insights.jsx` (TYRO ipuçları), `state/tour.jsx` (Nasıl okunur?), `state/ask.jsx` (Sor), `state/views.js` (ilk görünümler) | |
| ürün merceği | `src/lens/Product.*`, `src/ufuk/{Mini,Prism,spectrum,paint}` | `le-`, `uf-` |
| dünya | `state/{store,world,exam,stories,wheel,hooks,format,seek,index}.js`, `ufuk/{calendar,data,model}.js` | |
| veri setleri | `src/sets/{sets,index}.js`; hangi setin açık olduğu `@tyro/world/datasets.js` | |

Sayfa `export default` bileşen verir, CSS'ini kendisi içe aktarır, prop almaz. Her sayfa `<Page flow name looks look onLook acts bar hint>` ile kurulur: başlık, işler, **Görünüm** düğmesi (hep sağ üst), altında arama ve süzgeçler, TYRO önerisi.

## Sayfanın kurulumu
- Bütün görünümler **aşağı akar** (`flow`). İlk ekran soruyu cevaplar (rakam ve ana çizim), ayrıntı altta `<Section>` bölümlerindedir. Kartın içi kaymaz; yalnız on iki aylık tablolar (Defter, Isı tablosu, Nedenler › Tablo) dar ekranda yana kayar.
- Uzun liste 5-8 kayıtla açılır, altındaki **Hepsi** kalanını getirir. Sayfada tek siyah düğme (`kind="ink"`) vardır.
- `<Hint of={useHints("plan")} />`: küredeki ipuçlarından bu sayfaya düşen. Hangi sayfada hangisi: `insights.jsx` içindeki `HERE`. Aynı iş sayfada zaten listedeyse ipucu orada gösterilmez (Hedefe yol, Onay masası, Doğruluk › Tahmin ve gerçek, Denge). `see: true` olan öneri işi yapıp sonucun göründüğü görünüme götürür.
- `hop("ufuk", "pano", "aylar", { ay })`: aynı sayfada başka görünüme tıklayarak geçiş; geri tuşu kalınan görünüme döner. Görünüm düğmesi adresi yerinde değiştirir.
- `scopeOf(sel)`: seçimi adres parametresine çevirir, başka sayfaya süzgeçle geçerken kullan.
- `<Table>` kitin tablosudur; sütuna `tel: "46%"` verilirse telefonda yalnız o sütunlar kalır ve tablo yana kaymaz.
- `<Tens v={0.28} />` on parçalı ihtimal çubuğu · `<Line flag={{ at, text }} />` eksene bağlı küçük etiket · `inMonth(tarih)` ("Şubat'ta") · `.fv-tamam` yeşil "planda" etiketi.

## Tıklama zinciri
Özet rakamı → ilgili sayfa ya da süzülmüş liste → aile, ay, bölge → ürün merceği → tek ana iş. Bölge adı bölgenin ürünlerini açar. Aile satırı Genel bakış'ta süzgeç olur, Isı tablosu'nda ürünlerini açar.
Mercek sırası: çizim, durum, rakam ve neden cümlesi; geçen yıl ve tahmin çizgisi; **Bölgeler, Fiyat, Mevsim, Neden** sekmeleri; takvimdekiler. Alttaki siyah düğme ürünün bugünkü işidir: sapan tahmin (`Tahmini düzelt`), belirsiz talep (`Temkinli al`), yoksa `Kampanya kur`; gerileme sapmadan büyükse önce kampanya.

## Adresler
| Sayfa | `?gorunum=` | Kendi süzgeci |
|---|---|---|
| `#/ufuk` Genel bakış | `pano` · `aylar` · `yol` | `?ay=2027-02` Ay ay'da açık ay |
| `#/urunler` | `liste` · `raf` · `harita` | durum, sıralama |
| `#/nedenler` | `tayf` · `aylar` · `tablo` | |
| `#/mevsim` | `isi` · `saat` · `takvim` | zirve ayı |
| `#/senaryolar` | `yan` · `deneme` · `cetvel` | `?sec=bahar`: Yan yana ve Cetvel'de nedeni açılan, masada denenen senaryo |
| `#/plan` | `defter` · `kart` · `onay` | `?ay=2027-05`, `?goster=acik|elle` |
| `#/isabet` Doğruluk | `tahta` · `karsi` · `denge` | `?sec=<kod>`, `?sapma=duzelt|fazla|eksik`, `?sinav=0…5` |

- Görünüm değişince arama ve süzgeçler kalır; sayfa en son bakılan görünümle açılır (`view.looks`), ilk kez `SCREENS` (ilk görünüm tercih sayılmaz, yalnız seçilen hatırlanır).
- Süzgeç (her sayfada): `?aile=dis-cephe&bolge=ege&urun=120120` → `useSift()` (`sel`, `setSel`, `clear`, `dirty`).
- Ürün merceği **her sayfada**: `openProduct("120120")` ya da `openProduct("120120", "Ege")` → `?mercek=120120.ege`.
- Birim ve ufuk kalıcı: `view.set({ unit: "ton" })` (`"lira" | "ton"`, `3 | 6 | 12`). `ton` o setin miktar birimidir; adı `QTY.name` (ton, adet, kutu).

## Zaman
`N` = 209 geçmiş hafta. **Mutlak hafta**: 0…N−1 geçmiş, N ilk tahmin haftası (bu hafta), `ALL[i]` pazartesisi. `H` = 60 ileri hafta. `MONTHS` = bu ay + 11 ay. `aheadOf(m)`: m aylık ufkun hafta sayısı. `weekIndex(tarih)`.
Kahraman rakam **takvim ayıdır**: bu ayın gerçekleşeni + tahmin. Ufuk ve Plan aynı toplamı verir.

## Hangi dünya
- `usePlan()` → `w`: bütün sayfalar, mercek, içgörü.
- `useDated()` → `{ w, … }`: tarihi sürüklenen kampanya da içinde (Mevsim).
- `useLive()` → `{ w, plan, trial, levers, dragging }`: yalnız Deneme masası. Denenen kollar ve sürüklenen taş içinde; `trial` doğruysa `plan.run()` gümüş demettir.
- `scenarioWorld(senaryo)` → `w`. `worldOf({ ...w.what, shift: { kurban: 11 } })`: olmasaydı sorusu.

## Dünya: `sel` = `{ code?, family?, region?, group? }`, `unit` = `"lira" | "ton" | "kar"`, `m` = ay sayısı
| Çağrı | Döner (örnek) |
|---|---|
| `total(sel, unit, m)` | `{ mid: 7.455e9, lo: 7.11e9, hi: 7.81e9, last: 6.66e9, yoy: 0.119, target, gap: -1.5e8, odds: 0.27 (hedefi aşma), width: 0.047 }` |
| `sums(sel, unit, m)` | aynısı, aralıksız ve hızlı: `{ mid, last, yoy, target, gap }` |
| `measures(sel, m)` | `{ ton: 149980, lira, kar, marj: 0.288 }` |
| `months(sel, unit)` | 12 × `{ key: "2027-05", date, i, value, sistem (düzeltmesiz), done (gerçekleşen), last, target, k }` |
| `weekly(sel, unit)` | `number[60]`, bu haftadan ileri |
| `run(sel, unit)` | `{ at, weeks, mid, lo, hi, paths: Float64Array[160] }` |
| `goal(sel, unit)` | `number[60]` hedef çizgisi |
| `layers(sel, unit)` | Tayf: 7 × `{ key, label, v: number[60] }` (duzey, egilim, mevsim, takvim, fiyat, kampanya, duzeltme); `v` eksi olabilir, toplamı tam `weekly` |
| `bridge(sel, unit, m)` | "Neden?": `[{ key: "gecen", label, v }, egilim (adı "Talep"), takvim, fiyat, kampanya, duzeltme?, diger, { key: "tahmin", v }]` |
| `products(unit, m, bölge?)` | 21 × `{ code, name, family, value, share, pulse, esneklik, …total }` |
| `families(unit, m, bölge?)`, `regions(unit, m, sel?)` | `{ family | region, value, share, pulse, …total }` |
| `grid(unit, m)` | 147 × `{ code, name, family, region, value, last, yoy, pulse, index (1: ortalama yoğunluk) }` |
| `pulse(sel)` | son 13 hafta, ton, geçen yıla göre: `-0.46` |
| `curve({ code, region? })` | `{ esneklik: -0.26, price: 204, points: 51 × { p: -0.2…0.3, ton, lira, kar }, now, best: { lira, kar } }` (52 hafta) |
| `stones(from, to)` | taşlar: `{ id: "kurban-2027", kind: "takvim" | "kampanya" | "zam", week, len, label, past, fixed?, ev?, stone? }`; `fixed` sürüklenmez |
| `effect(olayId)` | olayın net etkisi `{ ton, lira, kar }`; kilitler yok sayılır, olayın kendi gücünü söyler |
| `holiday("ramazan" | "bayram" | "kurban", sel, unit)` | `{ label, v: -5.8e7, pct: -0.11, from, to, week, len }` |
| `ledger(unit)` | 12 × `{ …ay, gap, cells: 9 × { family, value, sistem, done, target, gap, last, edit: { k, why, by, at } | null } }` |
| `factorFor(ay, aile, değer, unit)` | yazılan değer → `editCell` çarpanı |
| `tryCells(w, ay, { aile: k })` | o hücreler yazılsaydı: başka bir `w` (kaydetmez); önizleme ile kayıt aynı değeri verir |
| `fillMonth(w, ay, unit)` | ayın hedef açığını kapatan hücreler `{ aile: k }` ya da `null`; elle yazılmış hücreye dokunmaz, hedefin altında kalanlara açıkları oranında dağıtır |

**Söz: kilitli ay ve elle yazılan hücre oynamaz.** Kol, olay, düzeltme ya da temkinli pay sonradan değişse de o yerler kendi varsayımının haftalarında durur. Varsayım `held`'te saklanır (`"2027-01"` ya da `"2027-04|Dış Cephe"` → kilitlendiği ya da yazıldığı andaki `{ levers, events, fixes, guards }`), dünya bunu `w.what.held`'ten okur. Yeni bir eylem yazarken `cells` ya da `locks`'a doğrudan dokunma: `editCells`, `clearCell`, `toggleLock` ikisini birlikte yürütür.

Geçmiş: `seriesOf(sel, unit)` → `{ weeks, v: number[209], next }`.
İsabet: `board(w)` → `{ rows: 21 × { code, name, family, isabet: 0.88, sapma: 0.11 (+ fazla tahmin), kapsama, series[6], fix }, all, byProduct }` · `score(w, sel)` → `{ isabet, sapma, kapsama, rounds: exam[6] }` · `exam(w, sel, unit, at, h)` → `{ at, date, run, actual, sum: { tahmin, gercek }, isabet, sapma, kapsama }` (küre geçmişteyken de bu; `h`yi `aheadOf(months)` ver) · `fixesOf(w)` → en çok 3 × `{ …ürün, push, before, after, sapma }` · `lastYear(w, sel)`. Genel isabet için hep `board(w).all.isabet` (%96,4); düzeltmenin kazancı `byProduct`ta belirgindir (%94,1 → %95,0).
Mevsim: `rings(w, unit, sel?)` → 9 × `{ family, byYear: { 2026: (number|null)[52] }, mean, peak: { slot, v } }` · `YEARS` · `HERE` `{ year, at: 0…1, slot }` · `notches(yıl)` → `{ key, label, a, b (0…1), from, to }` · `topOf(w, yıl, dilim, unit)` → `{ …ürün, value, lift, ahead }` · `slotDate(yıl, dilim)`.
Hikâye: `falling(w)`, `rising(w)`, `kurban(w)`, `hike(w)`, `riskiest(w)`, `widestGap(w)`, `bestWeek(w, sel)` (seçime dokunan kampanyanın üstüne binmez), `touches(olay, sel)`. Kapanan pencere odağı düşürürse `refocus(seçici…)`.
Biçim: `fmt(unit)(v)`, `<Num v {...numOf(unit, v)} />` (milyar iki hane), `signed(v, hane)` (işaretli yüzde; sıfıra yuvarlanınca işaretsiz), `readLever(kol, v)` ("+%5", "6 hafta"), `gapText(ay, f)` ("₺28 Mn eksik"), `inHand(ad)` ("Selin'de"), `shortFamily`, `familyTurn(aile)` (0…1 açı), `toMonth(tarih)` ("Haziran'a"), `LEVERS` (kol sınırları).

## Eylemler
Hepsi **geri alma işlevi** döndürür: `toast("Plana alındı", { undo: adoptScenario(id) })`. Yalnız kendi işini geri alır, sonrakilere dokunmaz; değişiklik yoksa `null`. Eylemin adı "… geri alındı" diye okunur, isim yaz. `addEvent` ve `saveScenario` `{ id, undo }` verir.
- Kol: `tryLevers({ fiyat: 0.05 })` (kaydırırken) → `commitLevers({ fiyat: 0.05 })` (bırakınca) · `dropTrial()` · `adoptTrial()`. Kollar oran (`fiyat, kur, buyume`), `kampanya` yılda hafta.
- Olay: `addEvent({ kind: "kampanya", code?, family?, region?, week | date, len: 3, pct: 0.08, name })` · sürüklerken `tryEvent(id, { weeks: 2 })` ya da `{ len }`, `{ pct }` → `commitEvent(id, aynı yama)`; vazgeçince `tryEvent(id, null)` · `removeEvent(id)`.
- Senaryo: `saveScenario(ad, levers?)` · `editScenario(id, { name | levers })` · `removeScenario(id)` · `adoptScenario(id)` · `clearBase()`.
- Plan: `editCell("2027-05", "Dış Cephe", k, WHY[1])` (kilitliyse `null`; yazılan değer aynen saklanır, üst sınır yok) · `editCells(ay, { aile: k }, neden, ad)` (birlikte, tek geri alma) · `clearCell` · `toggleLock(ay)` · `allLocked(s)` · `approveNext()` (ilk basış onaya gönderir, son onay ayları kilitler) · `recallPlan()` (planı geri çeker, onaydan önceki kilitlere döner) · `followCalendar()` · `CHAIN` (`{ person, duty }[5]`).
- Onay zinciri: gönderen yalnız gönderir. Onay sıradaki kişinin **kendi yüzündedir** (ipucu "Selin olarak onayla"); düğmenin yerinde planın kimde olduğu yazar.
- Düzeltme: `applyFix(kod, push)`, `applyFixes({ kod: push })`, `clearFix(kod)`, `setGuard(kod, -0.06)`.
- Sıfırlama: `resetAll()` plan, denemeler ve ekran ayarı (`view`) için; menüdeki "Baştan başla" `resetDemo()`'dur, adresteki süzgeci de temizler. Geri alma hepsini geri koyar.

Durum: `store.use((s) => s.scenarios)`:
`{ levers, base, adopted, events, fixes, guards, byCalendar, cells, locks: { "2027-01": true }, held: { "2027-01": varsayım }, round: { step: 0…5, log: [{ who, at }], was: onaydan önceki kilitler }, scenarios }`
Olay `{ id: "kampanya-bahar", kind, name: "Bahar cephesi", family: "Dış Cephe", date: "2027-04-05", len: 3, pct: 0.08, by }` · Senaryo `{ id: "bahar", name, levers: { fiyat: -0.02, kur: 0, buyume: 0.02, kampanya: 5 }, extra: [olay], by, made, ready }` · Hücre `cells["2027-04|Dış Cephe"] = { k: 0.95, why: "Rakip girdi", by: "Hakan Soylu", at }`

## Işık hedefleri (`data-light` ya da `lightTarget`; içgörüler bunları arar, koymak zorunlu)
`ay` · `ay-<…>` · `ay-<…>-<…>` · `cark` · `defter` · `esneklik` (merceğin Fiyat sekmesi açıkken) · `gelecek` · `gorunum` · `harita` · `hazirlik` · `hedef` · `is-<…>` · `isik-<…>` · `isler` · `kollar` · `liste` · `neden-<…>` · `nedenler` · `olay-<…>` · `one-cikan` · `ozet` · `raf` · `rakam` · `senaryolar` · `sinavlar` · `siralama` · `tayf` · `ufuk` · `urun-<…>` · `yillar` · `zincir`

**Nasıl okunur?** `tourOf(sayfa, w, görünüm)`: her görünümün kendi turu vardır (`isabet.tahta`), sonuna ortak "Görünüm" adımı eklenir. Adım başına bir cümle, en çok 12 sözcük.

## Görsel diller (hepsi bir veriyi söyler)
- **Renk her yerde aynı**: koyu çizgi gerçekleşen, turuncu tahmin, açık turuncu olası aralık, kesikli çizgi hedef. Kırmızı hedefin altı, yeşil üstü; yanında daima işaret ya da yazı vardır.
- **Önce anlaşılır**: eksenin adı ve birimi yazar, grafiğin yanında aynı veri sıralanan bir listede durur. Bir ekranda tek büyük çizim.
- **Ürün çizimi** (`Pic`): şekli ürün grubundan, rengi aileden gelir; listede, haritada ve kartta aynıdır.
- **Nedenler**: ışın bir nedendir, yukarı giden artırır. Neden seçilince yalnız onun ışını yanar; üstteki cümle sonucu tek satırda söyler.
- **Isı tablosu**: renk satırın kendi ortalamasına göredir; çerçeveli hücre zirve aydır. Rakam yalnız zirvede ve dipte yazar, ötekiler üstüne gelince.
- **Neden bu sonuç?** (Senaryolar): plandan farkı ayar ayar toplar (`stepsOf`), yanında en çok etkilenen ürünler durur.
- **Tahta**: ok bir ürün, sağ fazla sol eksik tahmin, orta gerçek. Turuncu ok kolay düzelir; ortaya çekilebilir ya da "Düzelt".
- **Senaryo rengi** üç görünümde de aynıdır (`--sn-1…5`).
- Zemin düz, hale ve renk dağılımı yok.

## Dar ekran
- 1320 px: arama kısalır, tablo aralıkları daralır, "en iyi" yalnız işarettir. 1020 px: yan yana kartlar alt alta gelir, sayfa aşağı uzar. 760 px: Görünüm düğmesi tam satır, süzgeçler yana kayar, tablolar iki üç sütuna iner, işlerin düğmesi adın altına geçer; düğmeler en az 36 px.
- Ay adları sığmazsa tek harfe iner. Telefonda veri seti menüdedir.
- **Parmak**: çizime dokununca kutu açılır ve durur, ikinci dokunuş kapatır.

## Dikkat
- Kitin `sum(dizi, f)` işlevi sıra numarası vermez.
- Bir kol karesi 1 ms, geçmişe sürükleme karesi 2-3 ms; `board(w)` ilk seferde 30 ms.
- Hedef, geçen yılın bayram takvimiyle dağıtıldı: Şubat'taki açık Ramazan'ın öne gelmesindendir, `followCalendar()` düzeltir.
- Küre geçmişteyken kahraman rakam ve alt satırı sınava döner: `exam(...).sum.tahmin`, yanında `isabet`; `total()` aralığı ve geçen yıl farkı o sırada gösterilmez (yer tutucuda bu eksik, ufuk paketi yapar). `sum` yalnız gerçeği bilinen haftaları toplar.
- Bildirimler üst üste gelirse her "Geri al" yalnız kendi işini geri alır.
- Çizimdeki düğme açılan karta bağlanıyorsa (`Takvim`) çizim içinde bileşen tanımlama: her çizimde yeniden kurulur, kart yerini kaybeder.
- Uygulamanın otomatik testi yok; bütün görünümler tarayıcıda gezilerek denetlenir.
