# The Watch: sözleşme

tyro Trade'in anasayfası (`/tyrotrade/dashboard`). Kabuk Trade'indir; biz yalnız içini çizeriz. Arayüz İngilizce.
Soru: **hangi gemim şimdi beni istiyor ve bana ne kaybettiriyor?**

## Dosya sahipliği

| Paket | Yazar | Dokunmaz |
|---|---|---|
| **watch** | `watch/**`, `home.css` | gerisi |
| **dosya** | `lens/**`, `strip/**`, `state/insights.jsx` | gerisi |
| temel (kapalı) | `Home.jsx`, `state/*` (insights hariç) | |

- CSS öneki `.th-`. `home.css` watch paketinindir; dosya paketi kendi `lens/lens.css` ve `strip/strip.css` dosyasını açıp kendi bileşeninden içe aktarır.
- `home.css` içindeki `.th-home .th-paper .th-stage .th-side .th-time .th-quiet` iskeletindir (ayarlanabilir, silinmez).
- Sağ kenarda Trade'in posta ve takvim çentiği yüzer (telefonda üst ortada): sağda 4.5rem boş bırak. ⌘K Trade'indir, kullanma. Telefonda dok sahnenin altında kalıyor, yerini watch paketi ayarlar; altta Trade'in sekme çubuğu var.
- Harita kitaplığı, yeni bağımlılık ve dönen çark yok.

## Bileşenler

```jsx
<Watch open={id|undefined} onOpen={(id) => …} />   // watch/Watch.jsx: Stage içinde, Hero ve Dock'un arkasında
<Voyage ship={ship|undefined} onClose={fn} />      // lens/Voyage.jsx: undefined iken kapalı
<Days onOpen={(id) => …} />                        // strip/Days.jsx: sahnenin altındaki şerit
<Risk onOpen={(id) => …} />                        // lens/Risk.jsx: kahraman rakam ve "Why?" açılımı
```

Adres: `?v=DZ-1219` mercek (bölünen yükün iki numarası da aynı gemiyi açar), Esc kapatır. Trade'in dosyası: `voyageHref("/vessels", no)` (`@/nonagro/overview/voyageLink`) ile `useNavigate`.
`T` TYRO. Hata, yetkisiz, boş ve yüklenme durumları `Home.jsx` › `Quiet` içinde; `Watch`, `Voyage` ve `Days` yalnız `state === "ready"` iken çizilir.

## Zaman

Bütün anlar **ms** ve "ziyaretçinin duvar saati, UTC olarak". `new Date(t).getHours()` ve kitin `day()` işlevi KULLANMA; `state/time.js`:
`HOUR DAY · dayStart(t) · fmtDay(t)` 6 Jan `· fmtDayLong` Wed 6 Jan `· fmtTime` 6 Jan 14:00 `· fmtMonth` Jan `· fmtSpan(ms)` 41 h / 6.5 days `· fmtTons(t)` 44.2k t `· nice(s)`. Para: kitin `money(v, "USD")`.

## Veri: `useWatch()` (`state/model.js`)

`{ state, retry, now, today, span:{from,to}, ships, byId, needs, money, changes, log, fleet, whatIf(patch) }`

- `span`: 14 hafta (42 gün geri, 56 ileri) ya da 6 hafta (14 geri, 28 ileri). Konsoldan bak: `__watch.ships`.
- `money`: `{ soFar:187260, toCome:603690, total:790951, perDay:41000, unpaid, ships:[riskli gemiler], live:15, waiting:4, over:2, atSea:4, open:3, tons }`. Kahraman rakam `total`.
- `fleet`: Vessel Ops'un kendi `fleetSummary` sonucu (`count, tons, exposure{totalUsd,payUsd,demUsd}, estPl…`). Oradan bir rakam gerekiyorsa bunu kullan.

### Gemi (18 satır: 3 bitmiş, 4 demirde, 1 rıhtımda, 4 denizde, 1 yüklemede, 2 adlı, 3 gemisiz)

```js
{ id:"DZ-1219", nos:["DZ-1219"], name:"EMERALD SEXTANT"|null, label:"Emerald Sextant",   // gemisizde "Kaolin to Gdańsk"
  stage:"wait",                       // open · booked · load · sea · wait · berth · done
  from:"Derince", to:"Manila", segment, cargo:"Soda Ash", tons:44216, seller, owner,
  parcels:[{ no, buyer, tons, balance }],          // bölünen yükte 2 (Calypso Reed)
  loadEta, ld, loadEnd, bl, eta, notice, berthed, finished, berthAt, doneAt,   // ms; notice: saatli varış, berthAt/doneAt: plan ya da gerçek
  hold:{ kind:"Berth"|"Documents"|"Receiver", text }|null, waitDays:13,
  line:{ port, pos:2, of:2, ids:[baştan sona], moved }|null,
  laycan:{ from, to, extended:0 }|null, agent:{ name, firm, mail },
  way:{ nm, gate:{ name:"Suez Canal", frac, days }, sea:{ name:"Indian Ocean", frac, days } },
  // çizim
  segs:[{ kind, t0, t1, s0, s1, place, hold?, usd?, working? }], t0, t1, knots:11.6,
  here:{ s, seg, place, knots, before?, after? }, fan:[{ t, lo, hi, s }],
  range:{ early, late, n:21 },        // varış aralığı, n geçmiş sefere bakılarak
  // süre ve para
  clock:{ tons, perDay, rate:21750, except, notice, start, due, allowedH:132, usedH:298, leftH:-166, over:true, planUsedH, planOverH, planSavedH }|null,
  risk:{ soFar:146812.5, toCome:326250, total:473062.5, perDay:21750, settled },
  despatch:{ usd, hours }|null, unpaid, payment:{ balance, billed, heldBy },
  pl:{ sales, purchase, costs:[{ name, usd }], est, demurrage, after, atPlan }|null,
  docs:[{ name, status:"approved"|"draft"|"missing"|"later", at, blocks }],     // 6 belge
  report:{ eta, days:3, on, why, by, accepted }|null, etaLog:[{ on, eta, why, by, pending? }], slip,
  offers:[{ name, label, owner, delta, usdPerT, deltaUsd, loadEta, eta, fits, until, open, best }]|null,
  needs:[…], handled:ms|null, nudged:{ kind, to, at }|null, named:{…}|null }
```

- **Duraklar** `s` 0…5 (`STATIONS`, core.js): load, gate, sea, anchorage, berth, done. Gate ve sea gemiye göre ad alır (`way`).
- **Parça türleri** `kind`: queue, load, sail, canal, wait, burn (demuraj işliyor; `working` ise boşaltırken), berthing, discharge, leave. `usd`: o parçanın yaktığı.
- `posAt(segs, t, knots)` (`state/track.js`) → geminin herhangi bir andaki yeri; kaydırıcı bunu kullanır.
- `fan`: şimdiden ileriye belirsizlik (her durakta en erken/en geç an). Rıhtımdaki ve bitmişte boş.
- **İş** `needs` (gemide ve `useWatch().needs` içinde, acilden gevşeğe): `{ id, ship, kind:"demurrage"|"clock"|"laycan"|"eta"|"vessel"|"document", rank, by, text:"On demurrage 6.9 days", act:"moveBerth"|"nudge"|"extendLaycan"|"acceptEta"|"nameVessel", perDay, usd }`. Ele alınan gemi genel listeden düşer. Nudge işi listeden düşürmez, yalnız `nudged` dolar.
- `changes`: dünden beri `{ id, ship, kind, at, text }` (ETA bildirimi hep var).

### Seçiciler

| | |
|---|---|
| `rowsOf(w, v)` | ekrandaki gemiler: `[{ key, label, ships }]`; limana göre gruplu ya da tek grup |
| `daysAhead(w, 10)` | `[{ id, ship, kind, at, day, text, warn }]`; kind: arrive berth finish demurrage laycan laycanEnd loading document offer |
| `berthPreview(w, port, ids)` | `{ before, after, saving, ships:[{ id, label, from, to, was, will }] }`: karar vermeden sonuç |
| `bestBerth(w, ship)` | en çok kurtaran sıra (aynı biçim) ya da null. İkisi de `state/berth.js`te, React yok: sohbet asistanı da kullanır |
| `draftFor(ship, kind?)` (drafts.js) | `{ kind, topic, to, firm, mail, subject, lines }`; kind: agent document despatch owner broker |
| `w.whatIf({ eta, berth, vessel, laycan })` | değiştirilmiş kararlarla bütün gemiler (0,1 ms) |

## Eylemler (`state/decisions.js`)

Her biri **geri alma işlevi** döndürür: `toast("Berth line changed", { undo })`. Kalıcıdır (`tyrotrade.watch.v1`, o gün için); Vessel Ops ve Overview aynı anda değişir.

`nudge(ship, draft)` · `acceptEta(ship)` · `moveBerth(port, ids, ship)` · `markHandled(ship)` · `nameVessel(ship, offer)` · `extendLaycan(ship, days)` · `revert(key)` (kayıttan, yenilemeden sonra da; aynı yerde yenisi varsa null) · `decisionsOf(w.log, id)` → `[{ key, at, label, … }]`. `log.at` ve `nudged.at`, `handled` gerçek `Date.now()` değeridir; `fmtTime(wall(new Date(at)))` ile yaz.

Görünüm (`state/view.js`): `view.use()` → `{ weeks:14|6, group:"vessel"|"port", risk }` kalıcı; `moment.use()` → `{ at:ms|null, hover:id|null }` geçici. Değiştir: `view.set({…})`, `moment.set({…})`. Çizim `at ?? now` anını gösterir.
Sohbet: `askTyro(soru, bağlam)` (`state/ask.jsx`); merceği kapatıp öyle çağır, sohbet aynı kenarda açılır. Gemi adı geçen soruya `fixtures/demoAssistant.js` › `shipAnswers` o geminin durumu, parası ve önerisiyle cevap verir. Tur: `tourOf(w)` (`state/tour.jsx`; yakan gemi varsa alevi de anlatır), doktaki soru işaretinden ya da içgörü kalmayınca küreden açılır. Excel: `lens/save.js`, "Why?" kutusundaki indirme düğmesi.

## Çizim dili (`watch/`)

Tek fikir: **seferler bir denizde akar, bekleyen gemi para yakar.** Işık yalnız "şimdi" küresinden gelir: solu söner, sağı aydınlanır.

| | |
|---|---|
| **Alev** (`flame.js`) | Her tel 10 bin dolar (`COIN`). Serbest süre bittiği noktadan açılır; yanmış kısım kor, gelecek kısım saydam ipek. Ucu, son tonun belirsizliği kadar saçaklanır. `flameBox` çizmeden ölçer. |
| **Tül** (`veil.js`) | Adların altında çizgiler suya gömülür; yazıya beyaz hale verilmez. |
| **Su** (`depth.js`) | Gemi nerede beklerse orası derin. İki gemi arasındaki sığlık `flood` ile dolar. Satırlı düzende (telefon, liman) her satır kâğıda oyulmuş bir kanaldır (`mask`). Kürenin ışığı `lampOf`, bantlaşmasın diye titretilir. |
| **Gemi** (`hull.js`) | Gecede koyu çelik, ay ışığı kenarı, yanan lombozlar. |
| **Açılış** (`scene.js` › `dawn`) | Küreden tek ışık dalgası, `OPEN` = 1300 ms. Yüklenirken küre aynı yerde uyur (`.th-unlit`). |
| **Günler** (`strip/`) | Her olay bir direk; yalnız seni isteyenin feneri yanar ve suya vurur. |
| **"Why?"** (`lens/Risk.jsx`) | Her boncuk bir takvim günü, boyu o günün bedeli. Yanan günler kor, gelecek günler boş. |

Safari tuvalinde `filter` yok: bulanıklığı üst üste ince biçimlerle ya da maskeyle yap.

## Işık hedefleri

`watch-hero`, `watch-stage` (Home) · `watch-days` (strip) · **`ship:<id>`** (watch; içgörüler bunu aydınlatır: tuvalde `lightTarget("ship:DZ-1219", getRect)`, öğede `data-light`) · `lens-facts` (lens).
İçgörü: `{ id, ship, at, text (≤12 sözcük), action:{ label, done, run } }`. Altısı hesaplanıyor: berth, drift, laycan, eta, vessel, despatch. Kararı verilen kendiliğinden düşer.

## Hesabın tanımı

- İzinli süre = ton / anlaşılan hız. Süre varış bildiriminden 12 saat sonra işler, sayılmayan saatler düşülür; dolunca demuraj durmadan işler. Tek yer: `fixtures/fleet.js` › `laytime`.
- **Şimdiye kadar** = bugün 00:00 itibarıyla kayda geçen demuraj (Vessel Ops ve Overview'un okuduğu not). **Gelecek** = bugün 00:00'dan planlanan boşaltma sonuna. Rakam gün içinde oynamaz; `clock.usedH/leftH` dakikayla yürür.
- Varış aralığı: 21 geçmiş seferin plandan sapmasının %10-%90 dilimi, kalan yola göre daralır.
- Rıhtım: limanda tek rıhtım, sıra değişince gemiler arka arkaya yanaşır. Despatch, demurajın yarısı.

## Öteki sayfalarla karşılaştırma (1 Ocak 2027, tarayıcıda)

| | The Watch | Trade |
|---|---|---|
| Emerald Sextant demuraj | $146,812.50 | Vessel Ops $146.8K · Overview $146.8K |
| Taurus Voyager demuraj | $40,447.92 | Vessel Ops $40.4K |
| Maruziyet toplamı | $20,323,822 (ödenmemiş $20,136,562) | Vessel Ops $20.3M · $20.1M unpaid |
| Emerald maruziyet | $9.07M | Vessel Ops ve Overview $9.1M |
| Tahmini P&L | $2,487,386 | Vessel Ops +$2.5M, 15/16 pozitif |
| Tonaj | 531,075 t | Vessel Ops 531,075 t |
| Gemi | 15 canlı gemi | Vessel Ops 16 sefer (Calypso Reed iki proje, tek gemi) |
| Sabit gider | bu sayfada yok | Fixed Costs 3/16 merkez aşmış; sohbet de 3 merkez diyor |

Kararlardan sonra da tutuyor: Azure Halyard varışı 14 Ocak ve Quillon Bay "Nominated" Vessel Ops'ta görüldü; geri alınınca ikisi de eski hâline döndü. Overview'un demuraj toplamı bitmiş seferleri de saydığı için 6 sefer gösterir.
Vessel Ops'un "Needs attention 0" kutusu kendi puan eşiğindendir (40 puan), bu sayfanın sırasıyla karıştırma.

## Denetlenen

Fixtures 6 ms + gemi listesi 1 ms. Los Angeles 23:30, Tokyo 00:05 ve İstanbul Mart'ta aynı hikâyeler çıkıyor (4 bekleyen, 2 demurajda, 3 gemisiz, 1 ETA değişikliği). Konsolda yalnız kaynağın `onOpenSearch` uyarısı var (Trade'in Header'ı). Fixtures değişirse: `npm run sync:app -- tyrotrade`.
