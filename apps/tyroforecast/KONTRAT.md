# tyro Forecast: sözleşme

Her şey tek kapıdan: `import { usePlan, useView, fmt, … } from "../state/index.js"`. Rakam yalnız **dünya** (`w`) nesnesinden alınır; ekran kendi toplamını yapmaz.
Toplamlar hücrelerin (ürün × bölge) toplamıdır: ürünler, aileler, bölgeler, kabartma ve plan defteri her zaman kahraman rakama eşittir. Hesaplar saklanır; `w.x()` çağrısını `useMemo`suz kullanabilirsin.

## Dosya sahipliği
| Paket | Dosyalar | CSS öneki |
|---|---|---|
| ufuk | `src/ufuk/Horizon.jsx`, `src/ufuk/ufuk.css` ve yeni `src/ufuk/*`, `src/pages/Ufuk.*`, `src/state/insights.jsx`, `ask.jsx`, `tour.jsx` | `uf-` |
| urunler | `src/pages/Products.*`, `src/pages/Season.*`, `src/lens/Product.*` | `ur-`, `me-`, `le-` |
| plan | `src/pages/Scenarios.*`, `src/pages/Plan.*`, `src/pages/Accuracy.*`, `src/export/*` | `sn-`, `pl-`, `is-` |
| temel (dokunma) | `App.jsx`, `main.jsx`, `app.css` (`fc-`), `ufuk/{calendar,data,model}.js`, `state/{store,world,exam,stories,wheel,hooks,format,commands,index}.js` | |

Sayfa dosyası `export default` bileşen verir, CSS'ini kendisi içe aktarır, prop almaz. Büyüyünce aynı önekle yanına dosya aç (`Products.Ridges.jsx`).

## Adresler
`#/ufuk` · `#/urunler` (`?gorunum=kabartma`) · `#/mevsim` (`?hafta=18&yil=2027`) · `#/senaryolar` (`?sec=bahar,temkinli`) · `#/plan` (`?ay=2027-05`) · `#/isabet` (`?sinav=0`)
- Süzgeç (her sayfada): `?aile=dis-cephe&bolge=ege&urun=120120` → `const [sel, setSel] = useScope()`; `setSel({ family: "Tavan" })`, kaldırmak için `undefined`.
- Ürün merceği **her sayfada**: `openProduct("120120")` ya da `openProduct("120120", "Ege")` → `?mercek=120120.ege`. `#/urunler/120120` da açar. App `<ProductLens item region onClose />` verir.
- Birim ve ufuk kalıcı: `const { unit, months, prism } = useView()`; `view.set({ unit: "ton" })` (`"lira" | "ton"`, `3 | 6 | 12`).

## Zaman
`N` = 209 geçmiş hafta. **Mutlak hafta**: 0…N−1 geçmiş, N ilk tahmin haftası (bu hafta), `ALL[i]` pazartesisi. `H` = 60 ileri hafta. `MONTHS` = bu ay + 11 ay. `aheadOf(m)`: m aylık ufkun hafta sayısı (Horizon `ahead`). `weekIndex(tarih)`.
Kahraman rakam **takvim ayıdır**: bu ayın gerçekleşeni + tahmin. Ufuk ve Plan aynı toplamı verir.

## Hangi dünya
- `usePlan()` → `w`: Ürünler, Mevsim, Senaryolar, Plan, İsabet, mercek, içgörü.
- `useLive()` → `{ w, plan, trial, levers, dragging }`: yalnız Ufuk. Denenen kollar ve sürüklenen taş içinde; `trial` doğruysa `plan.run()` gümüş demettir.
- `scenarioWorld(senaryo)` → `w`. `worldOf({ ...w.what, shift: { kurban: 11 } })`: olmasaydı sorusu.

## Dünya: `sel` = `{ code?, family?, region?, group? }`, `unit` = `"lira" | "ton" | "kar"`, `m` = ay sayısı
| Çağrı | Döner (örnek) |
|---|---|
| `total(sel, unit, m)` | `{ mid: 7.455e9, lo: 7.11e9, hi: 7.81e9, last: 6.66e9, yoy: 0.119, target, gap: -1.5e8, odds: 0.27 (hedefi aşma), width: 0.047 }` |
| `sums(sel, unit, m)` | aynısı, aralıksız ve hızlı: `{ mid, last, yoy, target, gap }` |
| `measures(sel, m)` | `{ ton: 149980, lira, kar, marj: 0.288 }` |
| `months(sel, unit)` | 12 × `{ key: "2027-05", date, i, value, sistem (düzeltmesiz), done (gerçekleşen), last, target, k }` |
| `weekly(sel, unit)` | `number[60]`, bu haftadan ileri |
| `run(sel, unit)` | Horizon'un `run`'ı: `{ at, weeks, mid, lo, hi, paths: Float64Array[160] }` |
| `goal(sel, unit)` | `number[60]` hedef çizgisi (Horizon `goal`) |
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
`rakam` (her sayfanın kahraman rakamı; App kaydeder) · `ufuk`, `bugun`, `gelecek`, `taslar`, `olay-<id>` (Horizon taşları; ör. `olay-kurban-2027`), `kollar`, `tayf`, `raf`, `aile-<slug>` · `urun-<kod>`, `siralama` · `hucre-<kod>-<bölge slug>` · `cark`, `one-cikan`, `yillar` · `esneklik` (mercek) · `isik-duvari`, `senaryo-<id>` · `ay-<2027-05>` (hapıyla birlikte), `ay-<2027-05>-<aile slug>`, `defter`, `zincir` · `hedef`, `ok-<kod>`, `sinavlar`

**Nasıl okunur?** `tourOf(sayfa, w)` (`state/tour.jsx`): her sayfa kendi çizimini anlatır, başka sayfaya götürmez. En az iki adım (sayaç görünsün), adım başına bir cümle, en çok 12 sözcük. Çizimin dili değişirse turu da değiştir.

## Görsel diller (hepsi bir veriyi söyler)
- **Kahraman rakamın adı vardır**: altında ya da üstünde iki üç sözcük ("12 ayda beklenen", "12 aylık plan", "4 Oca haftası", "toplamda"). Okun dayanağı ya yanındaki rakamdır ya da ipucundadır; kırmızı yalnız geçen yılın altına düşende. Denemede sıra aynıdır: önce fark, sonra dayanağı ("+₺153 Mn planda ₺7,46 Mr").
- **İhtimal** (`Chance`, `ufuk/Mini.jsx`): "%28 ihtimal"in yanında küçük tepe; dik çizgi hedef, onu geçen pay ışıklı. Yüzdenin yanına halka koyma, "hedefin yüzde 28'i" okunur.
- **Kilit Ufuk'ta**: kilitli ayın zemin çizgisi mürekkeptir (`Horizon locks`). Bütün aylar kilitliyse kol ve senaryo konsolunda "Hedefe götür"ün yerinde "Kilitleri aç" durur.
- **Plan, açık**: hapın ipucu farkı lirayla söyler, dokununca açığı kapatan uçlar sütunda ve hücrelerde yanar; tek düğme "Açığı kapat". Tam hedefte hap işarete döner.
- **Sor, ay**: soruda ay varsa cevap o ayındır, hedefiyle yan yana (`PlanBars`). Onay sorusunun cevabı zincirdir (`Hands`).
- **Plan, kabartma kâğıt** (`Plan.Relief.jsx`): hücrenin kotu hedefe fark. Aşan kabarır ve ışır, altında kalan çöker; her eş çizgi %3. Sürüklerken 1x, durunca ekran çözünürlüğünde çizilir; hedef değişince 0,6 sn'de oturur.
- **Plan, telefon**: aynı arazi rakamsız (`bare`) küçük harita olur; dokunulan sütun aşağıdaki ay listesini açar.
- **Senaryolar**: demetin dikey aralığı küre kahraman rakamın altında kalacak kadar açılır (`domainOf(fan, room)`).
- **Mevsim, yerleşim**: çark kahraman rakamın köşesine ve listeye değmeyecek kadar büyür (`geo()`, `HERO`). Dar sahnede çark üstte, liste altta; kısa ekranda çark küçülür, yetmezse sayfa kayar. Klavye adımı dönen açıya değil varılacak yere eklenir (`wheel.goal()`).
- **Mevsim, üst üste yıllar**: yıl etiketi kendi çizgisinde durur, çakışırsa çizgi boyunca kayar; aile adları o sırada çekilir.
- **Ürünler, kabartma** (`Products.scene.js`, `rise`, `pits`): parselin genişliği bölgenin satışı, tepe artan, çukur düşen (son 13 hafta). Küre en derin çukurda bekler. `grid().index` artık çizimde kullanılmaz.
- **Gece**: çark fenerdir (ışık dipten kâğıt kenarlarına vurur), hedef tahtasında tek ışık küre (gölgeler ondan kaçar), sırtların kenarı ışır.
- **Açılış**: her sahne ilk kareden sonra en çok 1,3 sn; ışığın ucu dik kesilmez, erir.

## Dar ekran
- `useSlim()` (en çok 900 px; CSS karşılığı `@media (max-width: 900px)`): yan yana sığmayan parçalar telefon düzenine geçer. Aile rafı yana kayar, İsabet'te tahta ortalanır ve notlar çekilir, Mevsim'de liste çarkın altına iner. Dok ve alt çubuk `usePhone()` işidir (760 px).
- **Bildirim işin sonucunu örtmez** (`app.css`): Senaryolar'da her genişlikte dok'un üstünde durur, TYRO notu açıkken yukarıda.
- **Parmak**: Ufuk'ta ve Senaryolar'da çizime dokununca haftanın kutusu açılır ve durur; kayarken izler, aynı yere ikinci dokunuş, dışarısı ya da kaydırma kapatır.
- **Sığmayan ad üst üste binmez**: Ürünler'de öndeki ad yerini alır, arkada sığmayan çekilir (`data-tight`); seçilen sırtın adı hep görünür.
- Telefonda Ufuk: aile rafı ilk ekranda dok'un üstünde görünür; sahnenin yüksekliği buna göre verilir.

## Dikkat
- Kitin `sum(dizi, f)` işlevi sıra numarası vermez.
- Bir kol karesi 1 ms, geçmişe sürükleme karesi 2-3 ms; `board(w)` ilk seferde 30 ms.
- Hedef, geçen yılın bayram takvimiyle dağıtıldı: Şubat'taki açık Ramazan'ın öne gelmesindendir, `followCalendar()` düzeltir.
- Küre geçmişteyken kahraman rakam ve alt satırı sınava döner: `exam(...).sum.tahmin`, yanında `isabet`; `total()` aralığı ve geçen yıl farkı o sırada gösterilmez (yer tutucuda bu eksik, ufuk paketi yapar). `sum` yalnız gerçeği bilinen haftaları toplar.
- Bildirimler üst üste gelirse her "Geri al" yalnız kendi işini geri alır.
