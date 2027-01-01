# tyro Franchise sözleşmesi

Ekranlar yalnız `@/state/index.js`'ten okur ve yazar. Kendi hesabını yapma: rakam burada yoksa sonuçta iste. Deneme: `node apps/tyrofranchise/test/kurallar.mjs` (`BUGUN=2027-07-31` ile başka günde). Tarayıcı konsolunda `__fr.kpis()`.

## Kullanım
```jsx
import { useSel, renewals, remind } from "@/state/index.js"
const list = useSel(renewals, { to: 7 })            // önbellekli, durum değişince yenilenir
toast("Hatırlatıldı", { undo: remind(list) })       // her eylem geri alma işlevi döndürür
```
- `useSel(seçici, ...argüman)`; argümanlar düz değer olmalı (JSON). Sürüklerken seçiciyi doğrudan çağır (`networkAt(m, "ciro")`), React'e her karede yazma.
- Sonuçları değiştirme (sıralamadan önce kopyala). Bayi gözü (`lookAs(id)`) bütün seçicileri kendiliğinden daraltır, ekranda ayrıca süzme.
- Zaman: gün = bugüne göre tam sayı (0 bugün, −5 beş gün önce) → `dateOf(gün)`. Ay = 0…24 (`NOW` 24 bu ay, `LAST` 23 son kapanan) → `monthDate(m)`, `monthKey(m)` "2026-12", `monthFrom("2026-12")`.
- `ciro`, `net`, `amount`, `arr`: KDV hariç. Yenilemenin `amount` değeri güncel liste fiyatıdır: yenilenince doğan ödemeyle aynıdır. `gross` (tahsilat): KDV dahil. Hakedişte `gross` = kesinti öncesi pay.

## Kurallar (catalog.js)
Canlı = son vade en çok `GRACE` (10) gün geçmiş, ertesi gün kayıp; yaklaşan `SOON` (14) gün, ekrandaki "2 hafta" ufku; kuyruk ufku 45 (`HORIZON`). Bu sayıları metne, çizime ya da gölgelendiriciye elle yazma: hepsi sabitten okur, `LIVE` dökümlerin hazır dayanak cümlesidir. Yenileme oranı (`breath`) = son 365 gün, yalnız yıllık abonelikler; karar yoksa `null` (0 değil). Büyüme = 90 gün öncesine göre; o gün 8'den az abonelik varsa `null`.
Sabitler: `PACKAGES [{id:"kasa",name,price:1340,term:true,el,note}]`, `PLANS`, `TYPES`, `TIERS [{id:"Alev",rank:2,first:.32,renew:.15,need:{live,renewal,score}}]` (Işık, Alev, Yıldız), `STEPS` hazir·bayi·onay·odeme·odendi, `DISPUTES`, `STAGES` basvuru·gorusme·bolge·sozlesme·egitim (`days` hedef süre), `DOCS [["kimlik","Kimlik"]…]`, `MODULES` (eğitim), `LEAVE` (kayıp nedeni), `VISIT_KINDS`, `BONUS`, `BRAND`, `PROTECT_KM`.

## Seçiciler
**Ağ** `kpis()` → `{live:3259, was, growth:.13, fresh30, lost30, fresh90, lost90, dealers:64, dealersFresh, biz, term, quiet, arr, rev30, rev30Was, breath:.82, breathWas, soon:238, soonAmount, late:32, lateAmount, ahead, aheadAmount, risk, risk30}`
`METRICS [{id:"abonelik"|"ciro"|"buyume"|"kayip", label, tip, span, format, kind, good}]` (`span` = rakamın dönemi: "son 30 gün", "90 günde"; bugünün rakamının altında yazar, geçmiş ayda yerine ayın adı gelir) · `networkAt(m, ölçü)` → `[{id:"b-17", i, open, live, ciro, growth, lost, value}]` · `totalsAt(m, ölçü, bölge)` → `{dealers, live, ciro, lost, growth, value}` · `series(ölçü, bölge)` 25 sayı (büyümenin ilk 3'ü null) · `why("live"|"breath"|"risk")` → `<Why {...}>`
**Bayi** `dealers()`, `dealer(id)` → `{id:"b-17", i:16, name:"Kordon", city:"İzmir", plate:35, district, region:"Ege", lat, lon, tier:"Yıldız", score:48, mood:"dengeli", parts:[{id,label,got,max,value,kind}], opened:-1610, age, fresh, contract:470 (kalan gün), rep:"k67", repName, owner, phone, mail, tax, front:0-3 (cephe çeşidi), live, was, change, growth, arr, rev30, fresh90, fresh90Was, lost90, target, aimed, biz, term (terminal), quiet (sessiz terminal), monthly, mix:[6 paket adedi], breath, breathN, breathWas, breathDelta, thin (az veri), last, seen (son ziyaretten gün), visits:[{id,day,who,kind,score,note}], plans:[{id,date,day,who,kind,note}], team:[{id,name,role,done:[5 modül]}], trained}`; yeni bayide `breath`, `growth`, `seen`, `last` null olabilir
`MOODS` parlak·dengeli·sonuyor·tomurcuk (tomurcuk = yeni ya da ilk yenilemesi gelmemiş, zayıf DEĞİL) · `pulse(id)` → 25×`{m, live, fresh, lost, ciro, breath}` · `tierNext(id)` → `{next, ready, checks:[{label,value,need,kind,ok}]}`|null · `visitPlan()` · süzgeçsiz: `allDealers()`, `nameOf(id)`
**Yenileme** `renewals({from:-GRACE, to:45, dealer, pkg, plan:"Yıllık", minRisk})` → `[{s:1058, id:"s-1058", due:-3, date, state:"gecikti", amount, risk:.42, why, dealer, dealerName, region, biz, type, pkg, pkgName, plan, terms, silent (gün), camp, reminded, owner (kişi|null)}]` · `renewal(id)` · `riskWhy(satır)` → `<Why {...}>` · `lostOnes()` (hoşgörüsü dolmuş, 60 güne kadar; geri kazanılabilir) · `STATES` kacti·gecikti·bugun·yaklasan·aktif · `tide(from=-21, to=45)` → günler `[{d, date, n, amount, open, risk, saved, lost, items}]` (amount = open + saved + lost) · `rescued()` → `{amount, n, today}` · `clusters(gün=RISK_DAYS)` → bayi bayi `[{dealer, name, n, amount, risk, ids}]` · `swellsOf(satırlar, kıyı)` → `[{id, lane, items, from, to, amount, risk, lost}]` aynı kıyıda araları en çok 3 gün olan öbekler (denizdeki rozet ve `riskCluster()` aynı kuralı okur, `SWELL` altı yazılmaz) · `peakWeek()`, `touchList(n)`
**Hakediş** `payouts(ay|"2026-12")`, `payout("b-12:2026-12")` → `{id, m, month, dealer, name, region, tier, rates, sales, renewals, ciro, refunds, rate, decisions, first, renew, bonus, brand, claw, gross, cut, adjust, carry, owed, net, step, status, hold, dispute:{reason, amount, state:"acik"|"kabul"|"ret", by}|null}`; net = first + renew + bonus − brand − claw + adjust + carry; eksiye düşmez, açık (`owed`) sonraki ayın `carry`'sinden düşer · `PAYOUT_STATES` birikiyor·hazir·bayi·onay·odeme·odendi·itiraz·incelemede · `payoutTotals(ay)` (aynı toplamlar + `n, waiting, disputes, byTier`; `waiting` = Ömer'in adımındaki bütün satırlar, itirazlılar dahil) · `payoutDesk(ay)` → `{ready, decide}`: tek basışla onaylanacaklar ve karar isteyenler · `needsEye(satır)` açık itiraz, inceleme ya da onay adımında sıra dışı iade · `payoutSeries(bayi?)` 25×`{m,key,net,gross}` · `payoutWhy(p)` → `<Why {...}>` · `payoutLines(id)` → `[{no,day,date,biz,pkg,kind,net,share}]` · `oddPayouts(ay)`. Satırda `times` (iade payı o ayın olağanının kaç katı), `odd` (sıra dışı: topluca onaylanmaz), `checked` (incelendi: `hold(id, false)` yazar, satır yeniden sıradan onaya döner). Prim ayda en az 4 karar ve %85 yenileme ister.
**Tahsilat** `payments({q, month, dealer, pkg, plan, kind:"Yenileme", state})` → satır NO dizisi (~9 bin); satırı görünürken `payRow(no)` → `{no, code:"TF26-10421", day, date, m, dealer, dealerName, biz, pkg, pkgName, plan, kind, net, vat, gross, state, way, refund}` · `PAY_STATES` odendi·isleniyor·iade · `paySum(aynı süzgeç)` → `{n, gross, vat, net, back:{n, gross, vat, net}}`: iadeler `n` ve toplama girmez, `back`'tedir · `collections()` 25×`{m,key,gross,refunded,net}`
**Büyüme** `provinces()`, `province(plaka)` → `{plate, name, region, lat, lon, dealers:[id], live, biz, potential, reach, gap, hollow:0-1, empty, worth, inView}` · `hollows()` boş iller sıralı · `candidates()`, `candidate(id)`, `candidatesFor(plaka)` → `{id:"a-01", name, spot, plate, city, lat, lon, stage:3, stageName, wait, late, years, capital:1-4, docs:{kimlik,vergi,mali,yer}, missing:[], source, phone, front, fit:{score:96, parts, clash, near:{id,name,km,hopeful}, rival, province}}` · `placeAt(lon, lat)` → yer|null, `fit(aday, yer)` sürüklerken canlı uyum · `promised(hariç)` yeri söz verilmiş adaylar (sözleşme ve eğitim adımı): başkası için dükkân sayılır, koruma alanı vardır, ilin boşluğunu bölüşür (`hopeful`, `rival`) · `bestPlace(aday)` başka adayın beklemediği illerden en uygunu · `SPOTS` · `packages()` → `[{…paket, i, price, list, trial, yearly, live, yearlyN, monthlyN, share, arr, breath, fresh90, dealers}]` · `priceImpact(id, aylık)` → `{from,to,change,lost,live,arr,next,delta}` · `bestPrice(id)` · `packageMatrix()` → `[{dealer,name,tier,live,cells:[6],gap:paketNo|null}]`
**Coğrafya** `SHAPES [{plate,name,polys,box}]`, `BOUNDS`, `inside(şekil,lon,lat)`, `plateAt(lon,lat)`, `km`, `bizPoints()` → `{lon,lat}` Float32Array (sıra işletme no; bayisi `B.dealer[b]`, sayısı `B.n`)
**TYRO** `riskCluster()`, `fading()`, `bestGap()` `{province, candidate}`, `oddCut()`, `ending()`: kanıt yoksa null.

**Arama** `seek(satırlar, metin, (r) => [alanlar])` → her sözcüğü bir alanda geçen satırlar; büyük küçük ve Türkçe harf ayırmaz.
**Riskte** ekranda hep `tutar × kaçma olasılığı` demektir ve tek tabanı vardır: gecikenler dahil 30 gün (`RISK_DAYS`; `kpis().risk30`, `clusters()`, `touchList()`, Sor). TYRO öbeği bunun bir parçasıdır (`riskCluster()` → `{dealer, name, n, amount, risk, from, to, ids, todo}`). Süzülmüş bir kümeye "riskte" deme.
**Adlar** bayinin 0-100'ü "puan", adayınki "uyum": ipucunda, bildirimde, TYRO'da ve büyüteçte aynı sözcük. Canlı sayısı (`live`) ekranda hep "abonelik"tir: rakamda, rafta, defterde, ipucunda, dökümde. `sonuyor` ekranda "Sönük" diye yazılır.

## Eylemler (hepsi → geri al işlevi)
`renew(ids)` ödeme doğar, vade uzar · `extend(ids, gün=7)` · `remind(ids)` riski düşürür · `assign(ids, kişiId)` · `letGo(ids, neden)` · `planVisit(bayi, {when: Date|gün, who, kind, note})` · `cancelVisit(id)` · `setTarget(bayi, n)` · `setTier(bayi, kademe)` · `promote(bayi)` · `renewContract(bayi, gün)` · `approve(ids)` bir adım ilerletir · `hold(id, açık)` · `dispute(id,{reason,amount})` · `settle(id, kabul, tutar?)` · `placeCandidate(id, yer)` · `setStage(id, n)` · `advance(id)` son adımda bayi açar · `setDoc(id, belge, var)` · `dropCandidate(id)` · `openShop(id)` yeni bayi `b-a-01` · `setPrice(paket, aylık|null)` yalnız deneme fiyatı · `lookAs(bayi|null)` · `undo()` (⌘Z) · `restart()`
`ids`: satır, "s-12" ya da dizi. Yeni kademe bu aydan işler, kapanan ay değişmez. Abonelik işlemleri gün değişince temizlenir, ötekiler kalır.

## Adresler
Her görünüm, süzgeç ve ayrıntı adresten açılır: `#/<sayfa>?gorunum=…&q=…`. Ayrıntılar `#/bayiler/b-17?sekme=musteriler`, `#/musteriler/m-40`, `#/urunler/kasa`, `#/adaylar/a-04`, `#/hakedis/2026-12/b-12`; fiş ve yenileme merceği `sec=`.

| Sayfa | Görünümler (`gorunum`) |
|---|---|
| `genel` Genel bakış | `pano` · `bugun` · `degisim` |
| `ag` Ağ | `kabartma` (ekranda "Harita") · `harita` (ekranda "İller") · `bolgeler` |
| `enler` Enler | `kursu` · `tablo` · `hareket` |
| `bayiler` Bayiler | `liste` · `kartlar` · `harita` |
| `musteriler` Müşteriler | `liste` · `sektorler` · `cihazlar` |
| `urunler` Ürünler | `vitrin` · `bayiler` · `fiyat` |
| `adaylar` Adaylar | `hat` · `liste` · `harita` |
| `yenileme` Yenileme | `takvim` · `liste` · `pano` |
| `hakedis` Hakediş | `tablo` · `adimlar` · `dokum` |
| `tahsilat` Tahsilat | `liste` · `aylar` · `gunler` |

Süzgeç anahtarları `state/route.js` içindeki listededir; "Temizle" yalnız onları siler. Takvimdeyken Yenileme şeridine basmak listeyi o süzgeçle açar.

## Işık hedefleri
Ekrandaki `data-light` adları; tur (`state/tour.jsx`) ve öneriler (`state/insights.jsx`) bunları kullanır. Her görünümün hedefi kendi kartındadır (`liste`, `takvim`, `hakedis-dokum`, `tahsilat-ay`…), ortaklar `suzgec`, `gorunum`, `ozet`, `olculer`, `sekmeler`, satırlar `row-<id>`. Kabartma kendisi çizer: `ag-harita`, `ag-zaman`, `bayi-<id>`, `il-<plaka>`.

## Ekran kuralları
- **İskelet ortak**: sayfa `Page` (ad, üç görünüm, işler, süzgeç, `hint`) + `Card`; akan sayfa `flow` + `Section`. Kit `@tyro/ui/look.jsx` ve `@tyro/ui/work.jsx`, bu uygulamanın parçaları `look/parts.jsx`, ortak tablolar `look/tables.jsx`, yapılacak işler `look/jobs.jsx`, düz harita `look/Turkey.jsx`. Canlı levha `network/Relief.jsx` iki yerde durur: Ağ'da sahne (`network/Kabartma.jsx`), Genel bakış'ta kart (`network/Inset.jsx`, `inset`: teker ve dikey parmak sayfanındır, ekrana gelmeden kurulmaz). Ortak veri ve bakış kutuları `network/shared.js`.
- **Sayfada en çok**: 4 özet kutusu (Yenileme şeridi 5), 3 açık süzgeç (`Bar picks`; kalanı `more` ile "Daha fazla süzgeç" açılırında, seçilince satıra çıkar), 7 tablo kolonu, 1 öneri. Ayrıntı satırın merceğinde ya da sayfasındadır. En küçük yazı 12 piksel.
- **Öneri**: `useHint("nabiz", "sozlesme")` → `[şerit, şeritteki işin id'si]`. Şeritteki iş aynı sayfanın listesinde yazılmaz; düğmesi `state/insights.jsx`'teki eylemi yapar ve geri alınır.
- **Her rakam bir yere gider**: özet kutusu süzülmüş listeyi, aylık grafikte ay o ayın tahsilatını, ad kendi sayfasını açar. Ayrıntı sayfasında önce görsel, sonra en çok 5 ölçü, tek koyu düğme.
- **Aynı rakam her yerde aynı**: menüdeki Yenileme = `late`, Hakediş = `payoutTotals().waiting` (şeritte "Onayını bekliyor", adımlarda "Onayında"); "N onayla" ise `payoutDesk().ready`, yani itirazı ve sıra dışı iadesi olmayanlar.
- **Görünüm değişince süzgeç kalır.** Rakam şeridindeki kutu aynı zamanda süzgeçtir, ikinci basış kaldırır.
- **Çok kayıt**: tablo kaydırdıkça gelir, kolon en çok ilgi isteyen 5 kartla başlar ve "n kayıt daha" der, ok bütün listeyi açar; harita noktaları kümelenir. Yan listeler 5-10 satırdır, altında "hepsi" bağlantısı durur.
- **Telefon**: tablo yana kaymaz; `Table tel={["name","net","status"]}` yazılan üç kolonu (ve seçim kutusunu) gösterir, gerisi satıra basınca. Masaüstünde sütun ezilmez: `min={rem}`. Basılan her şey en az 40 piksel.
- **Her iş geri alınır**: eylem geri alma işlevi döndürür, bildirim onu taşır.
- **Renk anlam taşır**: koyu pembe yenileme, açık pembe ilk satış, yeşil iyi, kırmızı kötü, sarı dikkat; ürün rengi yalnız ürüne aittir. Zemin düzdür.
- **Hakediş** "N onayla" yalnız `ready`yi onaylar; itiraz ve sıra dışı iade tek tek karar ister.
- **Bayi gözünde** merkezin düğmeleri, aday sayfası ve kişiler arası sıralamalar yoktur; hakediş kendi aylarını listeler.

## CSS öneki
`fr-` ortak (`look/`), `ag-` ağ ve bayi gözü, `by-` bayiler, `mu-` müşteriler, `yn-` yenileme, `hk-` hakediş, `th-` tahsilat, `ad-` adaylar.
