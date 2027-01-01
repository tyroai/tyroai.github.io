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
Canlı = son vade en çok 7 gün geçmiş (`GRACE`); yaklaşan 15 gün (`SOON`); kuyruk ufku 45 (`HORIZON`); 8. gün kayıp. Yenileme oranı (`breath`) = son 365 gün, yalnız yıllık abonelikler; karar yoksa `null` (0 değil). Büyüme = 90 gün öncesine göre; o gün 8'den az abonelik varsa `null`.
Sabitler: `PACKAGES [{id:"kasa",name,price:1340,term:true,el,note}]`, `PLANS`, `TYPES`, `TIERS [{id:"Alev",rank:2,first:.32,renew:.15,need:{live,renewal,score}}]` (Işık, Alev, Yıldız), `STEPS` hazir·bayi·onay·odeme·odendi, `DISPUTES`, `STAGES` basvuru·gorusme·bolge·sozlesme·egitim (`days` hedef süre), `DOCS [["kimlik","Kimlik"]…]`, `MODULES` (eğitim), `LEAVE` (kayıp nedeni), `VISIT_KINDS`, `BONUS`, `BRAND`, `PROTECT_KM`.

## Seçiciler
**Ağ** `kpis()` → `{live:3247, was, growth:.126, fresh30, lost30, fresh90, lost90, dealers:64, dealersFresh, biz, term, quiet, arr, rev30, rev30Was, breath:.82, breathWas, soon:253, soonAmount, late:24, lateAmount, ahead, aheadAmount, risk, risk30}`
`METRICS [{id:"abonelik"|"ciro"|"buyume"|"kayip", label, tip, format, kind, good}]` · `networkAt(m, ölçü)` → `[{id:"b-17", i, open, live, ciro, growth, lost, value}]` · `totalsAt(m, ölçü, bölge)` → `{dealers, live, ciro, lost, growth, value}` · `series(ölçü, bölge)` 25 sayı (büyümenin ilk 3'ü null) · `why("live"|"breath"|"risk")` → `<Why {...}>`
**Bayi** `dealers()`, `dealer(id)` → `{id:"b-17", i:16, name:"Kordon", city:"İzmir", plate:35, district, region:"Ege", lat, lon, tier:"Yıldız", score:48, mood:"dengeli", parts:[{id,label,got,max,value,kind}], opened:-1610, age, fresh, contract:470 (kalan gün), rep:"k67", repName, owner, phone, mail, tax, front:0-3 (cephe çeşidi), live, was, change, growth, arr, rev30, fresh90, fresh90Was, lost90, target, aimed, biz, term (terminal), quiet (sessiz terminal), monthly, mix:[6 paket adedi], breath, breathN, breathWas, breathDelta, thin (az veri), last, seen (son ziyaretten gün), visits:[{id,day,who,kind,score,note}], plans:[{id,date,day,who,kind,note}], team:[{id,name,role,done:[5 modül]}], trained}`; yeni bayide `breath`, `growth`, `seen`, `last` null olabilir
`MOODS` parlak·dengeli·sonuyor·tomurcuk (tomurcuk = yeni ya da ilk yenilemesi gelmemiş, zayıf DEĞİL) · `pulse(id)` → 25×`{m, live, fresh, lost, ciro, breath}` · `tierNext(id)` → `{next, ready, checks:[{label,value,need,kind,ok}]}`|null · `visitPlan()` · süzgeçsiz: `allDealers()`, `nameOf(id)`
**Yenileme** `renewals({from:-7, to:45, dealer, pkg, plan:"Yıllık", minRisk})` → `[{s:1058, id:"s-1058", due:-3, date, state:"gecikti", amount, risk:.42, why, dealer, dealerName, region, biz, type, pkg, pkgName, plan, terms, silent (gün), camp, reminded, owner (kişi|null)}]` · `renewal(id)` · `riskWhy(satır)` → `<Why {...}>` · `lostOnes()` (−60…−8, geri kazanılabilir) · `STATES` kacti·gecikti·bugun·yaklasan·aktif · `tide(from=-21, to=45)` → günler `[{d, date, n, amount, open, risk, saved, lost, items}]` (amount = open + saved + lost) · `rescued()` → `{amount, n, today}` · `clusters(gün, minRisk)` → `[{dealer, name, n, amount, risk, ids}]` · `peakWeek()`, `touchList(n)`
**Hakediş** `payouts(ay|"2026-12")`, `payout("b-12:2026-12")` → `{id, m, month, dealer, name, region, tier, rates, sales, renewals, ciro, refunds, rate, decisions, first, renew, bonus, brand, claw, gross, cut, adjust, carry, owed, net, step, status, hold, dispute:{reason, amount, state:"acik"|"kabul"|"ret", by}|null}`; net = first + renew + bonus − brand − claw + adjust + carry; eksiye düşmez, açık (`owed`) sonraki ayın `carry`'sinden düşer · `PAYOUT_STATES` birikiyor·hazir·bayi·onay·odeme·odendi·itiraz·incelemede · `payoutTotals(ay)` (aynı toplamlar + `n, waiting, waitingNet, disputes, byTier`) · `payoutSeries(bayi?)` 25×`{m,key,net,gross}` · `payoutWhy(p)` → `<Why {...}>` · `payoutLines(id)` → `[{no,day,date,biz,pkg,kind,net,share}]` · `oddPayouts(ay)`. Prim ayda en az 4 karar ve %85 yenileme ister.
**Tahsilat** `payments({q, month, dealer, pkg, plan, kind:"Yenileme", state})` → satır NO dizisi (~9 bin); satırı görünürken `payRow(no)` → `{no, code:"TF26-10421", day, date, m, dealer, dealerName, biz, pkg, pkgName, plan, kind, net, vat, gross, state, way, refund}` · `PAY_STATES` odendi·isleniyor·iade · `paySum(aynı süzgeç)` → `{n, gross, vat, net, refunded}` · `collections()` 25×`{m,key,gross,refunded,net}`
**Büyüme** `provinces()`, `province(plaka)` → `{plate, name, region, lat, lon, dealers:[id], live, biz, potential, reach, gap, hollow:0-1, empty, worth, inView}` · `hollows()` boş iller sıralı · `candidates()`, `candidate(id)`, `candidatesFor(plaka)` → `{id:"a-01", name, spot, plate, city, lat, lon, stage:3, stageName, wait, late, years, capital:1-4, docs:{kimlik,vergi,mali,yer}, missing:[], source, phone, front, fit:{score:96, parts, clash, near:{name,km}, province}}` · `placeAt(lon, lat)` → yer|null, `fit(aday, yer)` sürüklerken canlı puan · `SPOTS` · `packages()` → `[{…paket, i, price, list, trial, yearly, live, yearlyN, monthlyN, share, arr, breath, fresh90, dealers}]` · `priceImpact(id, aylık)` → `{from,to,change,lost,live,arr,next,delta}` · `bestPrice(id)` · `packageMatrix()` → `[{dealer,name,tier,live,cells:[6],gap:paketNo|null}]`
**Coğrafya** `SHAPES [{plate,name,polys,box}]`, `BOUNDS`, `inside(şekil,lon,lat)`, `plateAt(lon,lat)`, `km`, `bizPoints()` → `{lon,lat}` Float32Array (sıra işletme no; bayisi `B.dealer[b]`, sayısı `B.n`)
**TYRO** `riskCluster()`, `fading()`, `bestGap()` `{province, candidate}`, `oddCut()`, `ending()`: kanıt yoksa null.

**Arama** `seek(satırlar, metin, (r) => [alanlar])` → her sözcüğü bir alanda geçen satırlar; büyük küçük ve Türkçe harf ayırmaz.
**Riskte** ekranda hep `tutar × kaçma olasılığı` demektir: başlıklarda 30 gün (`kpis().risk30`), TYRO öbeğinde 7 gün (`riskCluster().risk`), ziyaret listesinde 45 gün (`touchList()`). `sonuyor` ekranda "Sönük" diye yazılır.

## Eylemler (hepsi → geri al işlevi)
`renew(ids)` ödeme doğar, vade uzar · `extend(ids, gün=7)` · `remind(ids)` riski düşürür · `assign(ids, kişiId)` · `letGo(ids, neden)` · `planVisit(bayi, {when: Date|gün, who, kind, note})` · `cancelVisit(id)` · `setTarget(bayi, n)` · `setTier(bayi, kademe)` · `promote(bayi)` · `renewContract(bayi, gün)` · `approve(ids)` bir adım ilerletir · `hold(id, açık)` · `dispute(id,{reason,amount})` · `settle(id, kabul, tutar?)` · `placeCandidate(id, yer)` · `setStage(id, n)` · `advance(id)` son adımda bayi açar · `setDoc(id, belge, var)` · `dropCandidate(id)` · `openShop(id)` yeni bayi `b-a-01` · `setPrice(paket, aylık|null)` yalnız deneme fiyatı · `lookAs(bayi|null)` · `undo()` (⌘Z) · `restart()`
`ids`: satır, "s-12" ya da dizi. Yeni kademe bu aydan işler, kapanan ay değişmez. Abonelik işlemleri gün değişince temizlenir, ötekiler kalır.

## Adresler
`#/ag?m=18&olcu=ciro&bolge=Ege&il=45` · `#/bayiler/b-17?gorunum=defter` · `#/yenileme?gun=3` · `#/hakedis/2026-12/b-12` · `#/tahsilat?ay=2026-12&q=` · `#/adaylar/a-01` · `#/paketler/kasa`. Bayi merceği her sayfadan: `openDealer(id)` (başka sayfada `?bayi=b-17`), `closeDealer()`. `setQuery({m: 12, il: null})` yerinde yazar. Sayfaya `{ parts, query, go }` gelir; kırıntı ve bayi merceğini App.jsx kurar.

## Işık hedefleri (`data-light` ya da `lightTarget`)
ag: `ag-harita`, `ag-zaman`, `bayi-<id>`, `il-<plaka>` · gelgit: `gelgit`, `gelgit-hafta` (−7…7 gün), `hakedis-akis`, `row-<hakediş id>` (Ledger kendisi koyar), `tahsilat-egri` · bayiler: `bayi-raf`, `aday-harita`, `aday-<id>`, `paket-raf`. Aynı adı iki yerde kullanma.

## Çizim fikirleri
Ağ: iğneli levha · Bayiler: ışıklı sokak · Yenileme: gelgit · Hakediş: kapılardan geçen ışık · Tahsilat: ödeme kumulu · Adaylar: ülkenin eksik parçaları (`shop/pieces.js`; yükseklik = kalan adım, alttan vuran ışık = uyum) · Paketler: cam vitrinde ışık telleri (`shop/fibers.js`, `shop/Vitrine.jsx`; tel = aboneler, kopuk tel = yenilemeyen pay, boy = fiyat).

## Sahiplik ve CSS öneki
- **ag** (`ag-`): `src/network/*`, `src/pages/Network.*`, `src/state/{insights,ask,tour,dealerView}.jsx` (dışa verdikleri adlar sabit: `useInsights, useAsk, tourOf, DealerPicker, DealerStrip, pickDealer`)
- **gelgit** (`gg-`): `src/tide/*`, `src/pages/{Renewals,Payouts,Payments}.*`, `src/export/*`
- **bayiler** (`by-`): `src/pages/{Dealers,Candidates,Packages}.*`, `src/lens/Dealer.*`, `src/shop/*`
- **çekirdek, dokunma** (`fr-`): `App.jsx`, `main.jsx`, `app.css`, `src/data/*`, `src/state/*.js`, `state/Hold.jsx` (yer tutucu), `test/*`. Eksik seçici: sonuçta yaz.
- Sayfa dosyasının dışa verdiği ad sabit: `Network, Dealers, Renewals, Payouts, Payments, Candidates, Packages`, `DealerLens({id, onClose})`. CSS'i sayfa kendi içinde alır.
