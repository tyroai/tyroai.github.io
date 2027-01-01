# The Watch: sözleşme

tyro Trade'in anasayfası (`/tyrotrade/dashboard`). Kabuk Trade'indir, görünüşü ailenindir (aşağıda "Kabuk"). İngilizce açılır; kişi Türkçe seçerse sayfa da Türkçe olur.
Soru: **hangi sevkiyatım şimdi beni istiyor ve bana ne kaybettiriyor?**

## Taşıma türleri

Gemi, konteyner, tır, demiryolu, hava (`ship box truck rail air`): 18 gemi + 17 yük (`fixtures/loads.js`; 6 konteyner, 6 tır, 2 tren, 3 hava). Hepsi aynı listede, aynı hesapla: izinli süre, dolunca günlük bedel.

- Söz tek yerden: `state/modes.js` › `modeOf(s)` (kim bekletiyor, neye para ödenir, düğmede ne yazar). "Gemi", "demuraj", "rıhtım", "laycan" yazmadan önce buraya bak; "she/her" yalnız gemide.
- Gemide süre tondan çıkar ve boşaltma bitene dek para yakar; ötekilerde süre ücretsiz gündür (`freeH`), yük **serbest kalınca** durur. Bedelin bittiği an `s.costEnd`'dir, `doneAt` değil.
- Yük sınırda bekleyebilir: `s.at` beklenen yer (Kapıkule, Kars, Calais: `GATES`), `s.to` varış. Serbest kalınca oradan kapıya yürür.
- Rıhtım sırası, despatch ve "Gemi akışı" yalnız gemide. Vessel Ops yalnız gemileri okur (yama: `useVesselOps.ts`, ikinci değişken `true` ise bütün türler); Projects ve Overview hepsini sayar.
- İşaretler `marks.jsx`: `Deck` düz haritada kuşbakışı, `Mark` listede yandan, `ModeIcon` süzgeçte. Mercekte gemi `Hull`, ötekiler `Vehicle`; rota şeridi denizde `Route`, karada ve havada `LandRoute`.
- Yeni kara yolu elle çizilir: `map/uret.mjs` › `LAND_WAYS`; çizilmemiş yol üretimi durdurur.

## Üç görünüm

Sağ üstteki **Görünüm** düğmesi (`views/parts.jsx` › `LOOKS`, `useLook`). Arama ve süzgeçler görünüm değişince kalır; son bakılan görünüm hatırlanır.

| `?view=` | Dosya | Ne gösterir |
|---|---|---|
| `pano` (ilk) | `views/Dash.jsx` + `map/SeaMap.jsx` | aşağı akar (`Page flow`): harita (kahraman), dört rakam, bugün seni isteyenler (en çok 6) ve beklemenin bedeli, önümüzdeki 10 gün, para nerede |
| `gemiler` | `views/Ships.jsx` | kartın başında tek satır: hızlı kümeler ve durum açılırı; 7 sütun, 56 px satır, son sütunda iş düğmesi ya da sakin bir söz |
| `zaman` | `views/Time.jsx` | satır çizelgesi; tek satır kumanda (çizim, gruplama, 6 ya da 14 hafta) · "Gemi akışı" eski sahneyi yalnız gemilerle açar (`views/Flow.jsx` → `watch/`) |
| `hatlar` | `views/Lanes.jsx` + `lanes/` | aşağı akar: yedi hattın tahtası (kahraman), altında hatların karşılaştırması; hat açıkken (`?hat=<id>`) hat düzleşir, altında o hattın sevkiyatları |

- Adres: `view, q, mode, market, cargo, port, stage`, mercek `v`, tablo sırası `sort` (`risk pl eta`). Süzme tek yerden: `useSift` ve `sifted`; akış da süzülmüş gemileri çizer (`WatchProvider value`).
- `stage` bir aşama ya da küme olabilir (`inStage`): `canli` bitmemiş, `is` işi olan, `risk` para yakan ya da yakacak, `gec` varışı kayan. Listede kartın başında, öteki görünümlerde kapatılır etikette durur.
- **Her rakam ve ad bir yere gider.** Panoda `jump({ stage, market, port… })` süzülmüş listeyi açar ve geçmişe yazar: geri tuşu panoya döner. Mercek de geçmişe yazılır; Esc açıldığı yere döner. Mercekteki "Benzer sevkiyatlar" süzgeci sıfırlayıp yalnız o yeri, pazarı ya da yükü gösterir (`BARE`).
- **TYRO önerisi** (`state/insights.jsx` › `useTip`): sayfada tek şerit, kitin `Hint`'i. Panoda en değerli içgörü, çizelgede tarihle ilgili olan, listede ve akışta yok. Düğme işi yapar, bildirimden ya da ⌘Z ile geri alınır. Önerilen sevkiyat "Bugün seni isteyenler"de ikinci kez durmaz; öneri kapatılınca listeye döner.
- **Haritada ad kuralı:** dünyada yalnız seni isteyenlerin adı ve riskteki parası yazar (en çok 7, telefonda 4; önce bugün yakan, sonra parası çok olan). Gerisi küçük işaret, adı üstüne gelince. Bölgeye yaklaşınca ya da 9'dan az sevkiyatta ötekiler ve liman adları da yer buldukça yazılır. Etiket işarete ya da başka etikete değmez; yer yoksa ince çizgiyle uzağa gider, o da yoksa yazılmaz. Liman noktasına basınca oradaki sevkiyatlar.
- Kabuk kittendir: `@tyro/ui/look.jsx` (Page, Card, Table) ve `@tyro/ui/work.jsx` (SiftBar, Only, Kpi, Jobs). Trade'in renkleri `views/views.css` › `--fv-…`, haritanınkiler `map/styles.js` (`EARTH` 3D, `PAPER` düz); SVG parçaları aynı renkleri `vars()` ile `--td-…` olarak okur.
- Harita kitaplığı yok: `map/geo.js` (Miller izdüşümü, `portAt`, `along`, `spot`), kıyı `land.json`, rotalar `routes.json`; ikisini `map/uret.mjs` üretir. Etiketteki para bugün `risk.total`'dır (listedekiyle aynı); gün kaydırılınca o güne dek yanandır.
- İki bakış, sağ üstteki düğmeyle (`view.flat`, kalıcı): **3D** (ilk) ve **Düz**. Yer, ad, çakışma, tıklama ve klavye ikisinde de `SeaMap.jsx`te; bakış yalnız `look.js`teki `pt` ve `ground`. 3D ayrı pakettir (three, sonradan iner): `scene.js` tek tuvalde iki sahne tutar, dünya (`world.js`) ve olay yeri (`place.js`). WebGL yoksa ya da düşerse harita Düz'e geçer, karar mercekte verilir.
- **Dünya 2,5D:** kara ve deniz önceden pişmiş resimdir (`map/yer/*.webp`, yükseklik `kot.json`), üstündeki taşıtlar 3D (`models.js`, renk `coat.js`). Resimler `map/pisir.mjs` ile üretilir (başındaki not); taşıt modeli değişirse `resim` de yeniden pişer. Dünya yalnız bir şey değişince çizilir, durgunken kare harcamaz.
- **Hareket React'in dışındadır** (`map/live.js` › `Live`): kamera, taşıtların yeri ve etiketler her karede burada yürür; React yalnız içerik değişince ve kamera durunca çizer. Haritaya kare başına `setState` eklenmez. `world.js`te `set` içerik değişince, `frame` her karede çalışır ve yalnız sayı değiştirir.
- **Yakınlaştırma** (`map/hands.js`, `.td-yakin`): + / − / ilk görünüm düğmeleri, `+ - 0` tuşları, sürükle, iki parmak, çift tık, ⌘/Ctrl + tekerlek. Düz tekerlek sayfayı kaydırır; haritaya dokunulduysa yakınlaştırır. Elle gezinince bölge seçimi kalkar.
- **Ağır yük boş anda iner:** bölge resmi tek tek ve şerit şerit (`pour`), tam modeller ve ilk olay yeri açılıştan sonra (`warm`). Kareler 23 ms'yi aşarsa çözünürlük kendiliğinden düşer (`lighten`).
- **Karar şeridi** (`film.jsx`): bekleyen ve para yakan (`stuck`) sevkiyatlar, parası çok olandan. Şeritte ya da haritada `stuck` bir sevkiyata basınca olay yerine inilir (`?olay=<id>`), ötekiler merceği açar.
- **Ticaret hatları:** `lanes/lanes.js` hatların tanımı, sevkiyatın hattı ve özeti; `lanes/board.js` tahtadaki her yer (ekran formülü `at`, kamerayla aynı); `lanes/stage.js` 3D çizim (three, sonradan iner, durunca çizmez). WebGL yoksa aynı tahta SVG ile çizilir. Yeni güzergâhın iki ucu bir hattın duraklarında olmalı; yoksa sevkiyat hiçbir hatta görünmez. Bütün hatlarda yalnız hat adları, uçlar ve tıkalı duraklar yazılır, telefonda yalnız merkez.
- **Olay yeri** (`place.js` ışık, su, kamera, canlandırma; `places.js` dekor: liman, konteyner sahası, sınır, apron, ray). Panel `Event.jsx`, çıkış yolları `lens/ways.js`: her yol gerçek bir karardır (`decisions.js`), rakamı hesaptan gelir, en çok üç yol, ilki TYRO'nun önerisi. Karar sahnede görünür: öne alınan gemi yanaşır, sorulanın halkası sarıya döner. Geri tuşu, Esc ve "Dünyaya dön" aynı yere çıkar; karardan karara geçiş geçmişe adım eklemez. Hareket istemeyen kişide sahne durgun çizilir.
- 3D'de limandaki gemi suda durur (`berth`), kara aracı karanın üstünde, uçak havada ve gölgesi yerde. Kalabalıkta itilen taşıt gerçek yerine ince çizgiyle bağlıdır. Yalnız bir şey değişince çizilir, boşta kare harcamaz.
- Dışa aktar: `views/ExportShips.jsx` + `lens/save.js` › `saveShips`. Ekrandaki süzülmüş satırları yazar.
- Yeni bağımlılık ve dönen çark yok. ⌘K Trade'indir, kullanma. CSS öneki: yeni ekranlar `.td-`, akış `.th-`.
- Posta ve takvim çentiği yalnız sohbette ve telefonda durur; anasayfada üst şeritteki düğmelerdir.

## Veri seti

Başlıktaki seçici (`overlay/…/layout/SetSeat.jsx`; telefonda kişi menüsünde) bütün tyro uygulamalarında ortaktır. `fixtures/sets.js` yükün, alıcının ve satıcının adını, gemi yükünü ve günlük demurajı değiştirir; limanlar, tarihler, gemiler ve ton başına bedeller aynı kalır. Aşağıdaki örnek rakamlar ana settendir.

## Bileşenler

```jsx
<Watch open={id|undefined} onOpen={(id) => …} />   // watch/Watch.jsx: Stage içinde, Hero ve Dock'un arkasında
<Voyage ship={ship|undefined} onClose={fn} onJump={({ port|market|cargo }) => …} />  // lens/Voyage.jsx: undefined iken kapalı
<Days onOpen={(id) => …} />                        // strip/Days.jsx: sahnenin altındaki şerit
<Risk onOpen={(id) => …} />                        // lens/Risk.jsx: kahraman rakam ve "Why?" açılımı
```

Adres: `?v=DZ-1219` mercek (bölünen yükün iki numarası da aynı gemiyi açar), Esc kapatır. Trade'in dosyası: `voyageHref("/vessels", no)` (`@/nonagro/overview/voyageLink`) ile `useNavigate`.
`T` TYRO. Küre sahnede değil, ailedeki yerinde durur: üst şeridin sağı, telefonda alt çubuğun ortası (`seat.js` yeri verir, `Home.jsx` › `Tyro` doldurur; öteki sayfalarda aynı küre sohbeti açar). `⌘Z` son kararı geri alır, yenilemeden sonra da. Hata, yetkisiz, boş ve yüklenme durumları `Home.jsx` › `Quiet` içinde; `Watch`, `Voyage` ve `Days` yalnız `state === "ready"` iken çizilir.

## Zaman

Bütün anlar **ms** ve "ziyaretçinin duvar saati, UTC olarak". `new Date(t).getHours()` ve kitin `day()` işlevi KULLANMA; `state/time.js`:
`HOUR DAY · dayStart(t) · fmtDay(t)` 6 Jan `· fmtDayLong` Wed 6 Jan `· fmtTime` 6 Jan 14:00 `· fmtMonth` Jan `· fmtSpan(ms)` 41 h / 6.5 days `· fmtTons(t)` 44.2k t `· nice(s)`. Hepsi seçili dilde yazar (6 Oca Çar, 41 sa, 44,2 bin t). Para: kitin `money(v, "USD")`.

## Dil

`state/words.js`: `tx(tr, en)` · `word(en)` verideki İngilizce adın Türkçesi · `days(n)` · `low(s)`. Görünen her söz buradan geçer; modül düzeyinde metin sabiti tutma, dil sonradan değişebilir (sahne dil değişince yeniden kurulur). Gemi, liman, şirket ve kişi adları çevrilmez. Acente ve armatöre giden mektuplar iki dilde de İngilizcedir (`inEnglish`), Türkçe ekranda yanlarında EN yazar.

## Veri: `useWatch()` (`state/model.js`)

`{ state, retry, now, today, span:{from,to}, ships, byId, needs, money, changes, log, fleet, whatIf(patch) }`

- `span`: 14 hafta (42 gün geri, 56 ileri) ya da 6 hafta (14 geri, 28 ileri). Konsoldan bak: `__watch.ships`.
- `money`: `{ soFar:187260, toCome:603690, total:790951, perDay:41000, unpaid, ships:[riskli gemiler], live:15, waiting:4, over:2, atSea:4, open:3, tons }`. Kahraman rakam `total`.
- `fleet`: Vessel Ops'un kendi `fleetSummary` sonucu (`count, tons, exposure{totalUsd,payUsd,demUsd}, estPl…`). Oradan bir rakam gerekiyorsa bunu kullan.

### Sevkiyat (18 gemi: 3 bitmiş, 4 demirde, 1 rıhtımda, 4 denizde, 1 yüklemede, 2 adlı, 3 gemisiz; 17 öteki tür)

Ortak alanlara ek: `mode`, `units` (kutu, vagon), `at` ve `share` (beklenen yer ve yoldaki payı), `costEnd`.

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

**Baştan başla** (`state/startOver.js`, kişi menüsünde): kararlar, görünüm ve TYRO'nun gördükleri (`tyrotrade.gordu.v1`) ilk hâline döner; bildirimdeki Geri al hepsini geri koyar. Kitteki `startOver` ile aynı davranış.

`nudge(ship, draft)` · `acceptEta(ship)` · `moveBerth(port, ids, ship)` · `markHandled(ship)` · `nameVessel(ship, offer)` · `extendLaycan(ship, days)` · `revert(key)` (kayıttan, yenilemeden sonra da; aynı yerde yenisi varsa null) · `decisionsOf(w.log, id)` → `[{ key, at, label, … }]`. `log.at` ve `nudged.at`, `handled` gerçek `Date.now()` değeridir; `fmtTime(wall(new Date(at)))` ile yaz.

Görünüm (`state/view.js`): `view.use()` → `{ look, kind:"rows"|"flow", by, weeks:14|6, group:"vessel"|"port", risk }` kalıcı; `moment.use()` → `{ at:ms|null, hover:id|null, zone }` geçici. Değiştir: `view.set({…})`, `moment.set({…})`. Çizim `at ?? now` anını gösterir.
Sohbet: `askTyro(soru, bağlam)` (`state/ask.jsx`); merceği kapatıp öyle çağır, sohbet aynı kenarda açılır. Gemi adı geçen soruya `fixtures/demoAssistant.js` › `shipAnswers` o geminin durumu, parası ve önerisiyle cevap verir. Tur: `tourOf(w)` (`state/tour.jsx`; yakan gemi varsa alevi de anlatır), doktaki soru işaretinden ya da içgörü kalmayınca küreden açılır. Excel: `lens/save.js`, "Why?" kutusundaki indirme düğmesi.

## Çizim dili (`watch/`)

Tek fikir: **seferler bir denizde akar, bekleyen gemi para yakar.** Işık yalnız "şimdi" küresinden gelir: solu söner, sağı aydınlanır.

| | |
|---|---|
| **Alev** (`flame.js`) | Her tel 10 bin dolar (`COIN`). Serbest süre bittiği noktadan açılır; yanmış kısım kor, gelecek kısım saydam ipek. Ucu, son tonun belirsizliği kadar saçaklanır. `flameBox` çizmeden ölçer. |
| **Tül** (`veil.js`) | Adların altında çizgiler suya gömülür; yazıya beyaz hale verilmez. Her adın parçası bir kez kesilir, yeri ya da su değişince yenilenir. |
| **Su** (`depth.js`) | Gemi nerede beklerse orası derin. İki gemi arasındaki sığlık `flood` ile dolar. Satırlı düzende (telefon, liman) her satır kâğıda oyulmuş bir kanaldır (`mask`). Kürenin ışığı `lampOf`, bantlaşmasın diye titretilir. |
| **Gemi** (`hull.js`) | Gecede koyu çelik, ay ışığı kenarı, yanan lombozlar. |
| **Açılış** (`scene.js` › `dawn`) | Küreden tek ışık dalgası, `OPEN` = 1300 ms. Yüklenirken küre aynı yerde uyur (`.th-unlit`). |
| **Günler** (`strip/`) | Her olay bir direk; yalnız seni isteyenin feneri yanar ve suya vurur. |
| **"Why?"** (`lens/Risk.jsx`) | Her boncuk bir takvim günü, boyu o günün bedeli. Yanan günler kor, gelecek günler boş. |

Safari tuvalinde `filter` yok: bulanıklığı üst üste ince biçimlerle ya da maskeyle yap.

## Işık hedefleri

Görünümlerde: `gorunum suzgec turler rakam harita gun isler risk gunler para cizelge alet liste` (tur `state/tour.jsx` bunları gezer).
`watch-hero`, `watch-stage` (Home) · `watch-days` (strip) · **`ship:<id>`** (watch; içgörüler bunu aydınlatır: tuvalde `lightTarget("ship:DZ-1219", getRect)`, öğede `data-light`) · `lens-facts` (lens).
Listede ve satırlarda ışık tek gemiye düşer, haritada ve akışta limandaki komşularını da kapsar (`useInsights(look)`).
İçgörü: `{ id, ship, at, text (≤12 sözcük), action:{ label, done, run } }`. Altısı hesaplanıyor: berth, drift, laycan, eta, vessel, despatch. Kararı verilen kendiliğinden düşer.

## Hesabın tanımı

- İzinli süre = ton / anlaşılan hız. Süre varış bildiriminden 12 saat sonra işler, sayılmayan saatler düşülür; dolunca demuraj durmadan işler. Tek yer: `fixtures/fleet.js` › `laytime`.
- **Şimdiye kadar** = bugün 00:00 itibarıyla kayda geçen demuraj (Vessel Ops ve Overview'un okuduğu not). **Gelecek** = bugün 00:00'dan planlanan boşaltma sonuna. Rakam gün içinde oynamaz; `clock.usedH/leftH` dakikayla yürür.
- Varış aralığı: 21 geçmiş seferin plandan sapmasının %10-%90 dilimi, kalan yola göre daralır.
- Rıhtım: limanda tek rıhtım, sıra değişince gemiler arka arkaya yanaşır. Despatch, demurajın yarısı.

## Öteki sayfalarla karşılaştırma (1 Ocak 2027, tarayıcıda)

Rakamlar gemilerindir (`?mode=ship`); öteki 17 yük bunların üstüne eklenir ve gemilerin hiçbir rakamını değiştirmez (`fixtures` ayrı tohum kullanır).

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
Vessel Ops'un "Needs attention 2" kutusu kendi puan eşiğindendir (40 puan), bu sayfanın sırasıyla karıştırma.

### Overview'un kâr tabloları

İki tablo aynı seferleri sayar, yalnız aylara dağıtır: biri fatura ayına, öteki teslim ayına. **Bütün yıl görünümünde toplamları aynıdır** (1 Ocak 2027: bütçe $5.7M, gerçekleşen $2.5M, %43.8). Aylık ya da çeyreklik seçilince faturaya göre tablo o döneme daralır, Power BI tablosu hep bütün yılı gösterir (kaynağın davranışı). Kurgu seferler yaklaşık on ay geriye gider: geçen mali yılda tabloların ilk ayları boştur, üstteki kart ise bütün yılın özetini okur (açık iş).

Toplamları tutan kurallar:

- Bütçe tek yerden gelir: `fixtures/emBudget.js` › `hqBudget(ay)`. Başka yerde bütçe satırı üretme.
- Yalnız teslim edilen sefer gerçekleşmiştir; yoldaki seferin faturası olsa da sayılmaz (yama: `useEmOverview.ts`).
- EM Consolidated hiçbir yılda HQ'dan küçük olamaz (`demoFinance.js` › `consolidatedLift`).
- Demuraj ve despatch tedarikçi kalemidir: demuraj maliyeti artırır, despatch azaltır.
- İki alıcıya bölünen seferde ürün satırı partilere tonajı oranında yazılır (yama: `composeProjects.ts`).

## Kabuk

Kaynağın bileşenleri yamalarla aileye uyar; işlem sayfalarının düzenine dokunulmaz.

| | |
|---|---|
| `patches.mjs` | bütün yamalar (kabuk, dil, açılış teması, kişi, kâr tabloları), nedenleriyle |
| `overlay/src/styles/family.css` | kabuğun görünüşü; ölçüler `packages/tyro-ui/src/shell.css` ile aynı ve px: Trade kök yazıyı küçültür, kabuk oynamasın. Anasayfa kendi kökünü 16 px yapar |
| `overlay/…/layout/TyroSeat.jsx` | TYRO'nun yeri ve öteki sayfalardaki küre |
| `overlay/…/layout/PhoneTop.jsx`, `MobileTabBar.jsx` | telefonun üst şeridi (logo, uygulama menüsü, sayfa adı) ve ortası küre alt çubuk |
| `overlay/…/layout/Later.jsx` | ekran yerine oturunca bağlanan parçalar (sohbetin ön ısıtması) |

Kişi, yüzler ve şirket hikâyesi ortak dünyadan (`@tyro/world`): `fixtures/demoServices.js` fotoğrafı `photoOf` ile verir, `data/companies.js` ana şirketi TYRO Denizcilik ve Dış Ticaret, teknolojisini TYRO Tech yazar. Ana uygulamaya dönüş uygulama menüsündendir.

## Açılış

- İlk boyamadan önce `index.html` ortak temayı (`tyro-theme`) okur: koyu temada beyaz çakmaz. Giriş, Hakkımızda ve Ekip hep açık temadır.
- `fixtures/boot.js` anasayfanın, tanımların ve veri yenilemenin dosyalarını baştan birlikte ister. Açılışın önüne yeni bir `await import(…)` zinciri koyma: yavaş bağlantıda her halka bir gidiş dönüş.
- Finans tabloları ilk sorulduğunda kurulur (`demoData.js` › `FINANCE_TABLES`). Asistanın genel cevapları ilk soruda kurulur; gemi cevapları ve bekleyen işler her soruda, kararlar yansısın diye.
- Binlerce satırda `toLocaleString` çağırma; biçimleyiciyi bir kez kur.
- Ölçüm (hızlı 4G, işlemci 4 kat yavaş, aynı anda art arda): sahne 4,3 → 2,3 sn ve 3,1 → 1,9 sn; en uzun kilit 1,2 → 0,2 sn.

## Denetlenen

Fixtures 6 ms + gemi listesi 1 ms. Los Angeles 23:30, Tokyo 00:05 ve İstanbul Mart'ta aynı hikâyeler çıkıyor (4 bekleyen, 2 demurajda, 3 gemisiz, 1 ETA değişikliği). Konsolda yalnız kaynağın `onOpenSearch` uyarısı var (Trade'in Header'ı). Fixtures değişirse: `npm run sync:app -- tyrotrade`.
