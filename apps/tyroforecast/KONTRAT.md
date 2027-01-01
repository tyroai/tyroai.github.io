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
| `effect(olayId)` | olayın net etkisi `{ ton, lira, kar }` |
| `holiday("ramazan" | "bayram" | "kurban", sel, unit)` | `{ label, v: -5.8e7, pct: -0.11, from, to, week, len }` |
| `ledger(unit)` | 12 × `{ …ay, gap, cells: 9 × { family, value, sistem, done, target, gap, last, edit: { k, why, by, at } | null } }` |
| `factorFor(ay, aile, değer, unit)` | yazılan değer → `editCell` çarpanı |

Geçmiş: `seriesOf(sel, unit)` → `{ weeks, v: number[209], next }`.
İsabet: `board(w)` → `{ rows: 21 × { code, name, family, isabet: 0.88, sapma: 0.11 (+ fazla tahmin), kapsama, series[6], fix }, all, byProduct }` · `score(w, sel)` → `{ isabet, sapma, kapsama, rounds: exam[6] }` · `exam(w, sel, unit, at, h)` → `{ at, date, run, actual, sum: { tahmin, gercek }, isabet, sapma, kapsama }` (küre geçmişteyken de bu; `h`yi `aheadOf(months)` ver) · `fixesOf(w)` → en çok 3 × `{ …ürün, push, before, after, sapma }` · `lastYear(w, sel)`. Genel isabet için hep `board(w).all.isabet` (%96,4); düzeltmenin kazancı `byProduct`ta belirgindir (%94,1 → %95,0).
Mevsim: `rings(w, unit, sel?)` → 9 × `{ family, byYear: { 2026: (number|null)[52] }, mean, peak: { slot, v } }` · `YEARS` · `HERE` `{ year, at: 0…1, slot }` · `notches(yıl)` → `{ key, label, a, b (0…1), from, to }` · `topOf(w, yıl, dilim, unit)` → `{ …ürün, value, lift, ahead }` · `slotDate(yıl, dilim)`.
Hikâye: `falling(w)`, `rising(w)`, `kurban(w)`, `hike(w)`, `riskiest(w)`, `widestGap(w)`, `bestWeek(w, sel)` (seçime dokunan kampanyanın üstüne binmez), `touches(olay, sel)`. Kapanan pencere odağı düşürürse `refocus(seçici…)`.
Biçim: `fmt(unit)(v)`, `<Num v {...numOf(unit, v)} />` (milyar iki hane), `shortFamily`, `familyTurn(aile)` (0…1 açı), `toMonth(tarih)` ("Haziran'a"), `LEVERS` (kol sınırları).

## Eylemler
Hepsi **geri alma işlevi** döndürür: `toast("Plana alındı", { undo: adoptScenario(id) })`. Yalnız kendi işini geri alır, sonrakilere dokunmaz; değişiklik yoksa `null`. Eylemin adı "… geri alındı" diye okunur, isim yaz. `addEvent` ve `saveScenario` `{ id, undo }` verir.
- Kol: `tryLevers({ fiyat: 0.05 })` (kaydırırken) → `commitLevers({ fiyat: 0.05 })` (bırakınca) · `dropTrial()` · `adoptTrial()`. Kollar oran (`fiyat, kur, buyume`), `kampanya` yılda hafta.
- Olay: `addEvent({ kind: "kampanya", code?, family?, region?, week | date, len: 3, pct: 0.08, name })` · sürüklerken `tryEvent(id, { weeks: 2 })` ya da `{ len }`, `{ pct }` → `commitEvent(id, aynı yama)`; vazgeçince `tryEvent(id, null)` · `removeEvent(id)`.
- Senaryo: `saveScenario(ad, levers?)` · `editScenario(id, { name | levers })` · `removeScenario(id)` · `adoptScenario(id)` · `clearBase()`.
- Plan: `editCell("2027-05", "Dış Cephe", k, WHY[1])` (kilitliyse `null`) · `clearCell` · `toggleLock(ay)` · `approveNext()` (ilk basış onaya gönderir, son onay ayları kilitler) · `recallPlan()` · `followCalendar()` · `CHAIN` (`{ person, duty }[5]`).
- Düzeltme: `applyFix(kod, push)`, `applyFixes({ kod: push })`, `clearFix(kod)`, `setGuard(kod, -0.06)`.

Durum: `store.use((s) => s.scenarios)`:
`{ levers, base, adopted, events, fixes, guards, byCalendar, cells, locks: { "2027-01": true }, round: { step: 0…5, log: [{ who, at }] }, scenarios }`
Olay `{ id: "kampanya-bahar", kind, name: "Bahar cephesi", family: "Dış Cephe", date: "2027-04-05", len: 3, pct: 0.08, by }` · Senaryo `{ id: "bahar", name, levers: { fiyat: -0.02, kur: 0, buyume: 0.02, kampanya: 5 }, extra: [olay], by, made, ready }` · Hücre `cells["2027-04|Dış Cephe"] = { k: 0.95, why: "Rakip girdi", by: "Hakan Soylu", at }`

## Işık hedefleri (`data-light` ya da `lightTarget`; içgörüler bunları arar, koymak zorunlu)
`ufuk`, `bugun`, `gelecek`, `olay-<id>` (Horizon taşları; ör. `olay-kurban-2027`), `kollar`, `aile-<slug>` · `urun-<kod>` · `hucre-<kod>-<bölge slug>` · `cark` · `esneklik` (mercek) · `senaryo-<id>` · `ay-<2027-05>`, `ay-<2027-05>-<aile slug>` · `hedef`, `ok-<kod>`

## Görsel diller (hepsi bir veriyi söyler)
- **Plan, kabartma kâğıt** (`Plan.Relief.jsx`): hücrenin kotu hedefe fark. Aşan kabarır ve ışır, altında kalan çöker; her eş çizgi %3. Sürüklerken 1x, durunca ekran çözünürlüğünde çizilir; hedef değişince 0,6 sn'de oturur.
- **Plan, telefon**: aynı arazi rakamsız (`bare`) küçük harita olur; dokunulan sütun aşağıdaki ay listesini açar.
- **Senaryolar**: demetin dikey aralığı küre kahraman rakamın altında kalacak kadar açılır (`domainOf(fan, room)`).
- **Mevsim, üst üste yıllar**: yıl etiketi kendi çizgisinde durur, çakışırsa çizgi boyunca kayar; aile adları o sırada çekilir.
- **Ürünler, kabartma** (`Products.scene.js`, `rise`, `pits`): parselin genişliği bölgenin satışı, tepe artan, çukur düşen (son 13 hafta). Küre en derin çukurda bekler. `grid().index` artık çizimde kullanılmaz.
- **Gece**: çark fenerdir (ışık dipten kâğıt kenarlarına vurur), hedef tahtasında tek ışık küre (gölgeler ondan kaçar), sırtların kenarı ışır.
- **Açılış**: her sahne ilk kareden sonra en çok 1,3 sn; ışığın ucu dik kesilmez, erir.

## Dikkat
- Kitin `sum(dizi, f)` işlevi sıra numarası vermez.
- Bir kol karesi 1 ms, geçmişe sürükleme karesi 2-3 ms; `board(w)` ilk seferde 30 ms.
- Hedef, geçen yılın bayram takvimiyle dağıtıldı: Şubat'taki açık Ramazan'ın öne gelmesindendir, `followCalendar()` düzeltir.
- Küre geçmişteyken kahraman rakam ve alt satırı sınava döner: `exam(...).sum.tahmin`, yanında `isabet`; `total()` aralığı ve geçen yıl farkı o sırada gösterilmez (yer tutucuda bu eksik, ufuk paketi yapar). `sum` yalnız gerçeği bilinen haftaları toplar.
- Bildirimler üst üste gelirse her "Geri al" yalnız kendi işini geri alır.
