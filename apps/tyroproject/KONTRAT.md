# tyro Project · sözleşme

Tek kapı: `import { usePlan, actions, openProject, when, … } from "@/state/index.js"`. Ekran hesap yapmaz: rakam `D`'de yoksa sonuca yaz, iki yerde hesaplama.

## Birimler
- **w** hafta sırası: 0 bu hafta, geçmiş eksi. Aralık `FIRST=-26 … LAST=39` (`WEEKS=66`). Dizi sırası `at(w)`.
- **d** gün sırası: 0 bu pazartesi, `TODAY_D` bugün. `when(d)` → "12 Şub", `dateAt(d)`, `weekDate(w)`, `weekOfD(d)`, `dOf(date)`, `toWorkday(d)`. Haftanın adı `when(w*7)`.
- Küre: `NOW` (0..1, hafta biriminde; x = xOf(NOW)). `MONTHS` [{w, date}] ay başları, `workDays(w)`, `holidayIn(w)` → ad ya da null.
- **pct** tam haftanın yüzdesi. Kişinin projelere ayırdığı pay `base` (25-100). Doluluk `v = (iş + izin) / base`; 1 = tam dolu, `FULL` (1,02) üstü kabarma. Tatil doluluğu bozmaz (iş de azalır).
- Kimlikler: kişi `buse-karaca`, proje `bayi-portali`, taş `bayi-portali-2` (proje-aşama), aşama `k` 0-4 = `PHASES` (Keşif, Tasarım, Geliştirme, Sınama, Yayın).

## Ham satırlar (`D.s`)
```js
segs    { id:"saha-uygulamasi.6", pr:"saha-uygulamasi", k:2, p:"buse-karaca", skill:"mobil", w:3, n:3, pct:50, rate? }  // p:null = açık (sahipsiz) iplik
stones  { id:"e-fatura-4", pr:"e-fatura", k:4, name:"Canlı geçiş", d:46, trail:[{d,at:null,why:null},{d,at,why:"Seri numarası kuralı değişti"},…] } // trail[0] ilk söz, sonuncusu bugünkü tarih
tasks   { id:"e-fatura:30", pr, k:3, name:"Üç aylık mutabakat", p, d }        // bitti mi: D.taskDone(t)
leaves  { id:"izin0", p:"kerem-altin", d0:14, d1:25, kind:"Yıllık izin" }
```
Sabit: `TEAM` / `MEMBER.get(id)` `{ id, i, name, first, role, dept, unit:"BT"|"Ürün"|"İş birimleri", city, photo?, base, rate, skills:{react:3,mobil:2} }` · `PORTFOLIO` / `PROJECT.get(id)` `{ id, name, area, areaName, owner, lead, prio, color, shade }` · `SKILLS` {react:"React"…} · `AREAS` · `BONDS` [{from:taş, to:taş, lag:gün}].

## D (`const D = usePlan()`; olay içinde `now()`; başka durum için `derive(durum)`)
| | |
|---|---|
| `D.cell(p,w)` | `{ load, away, base, v, room, over, segs }` |
| `D.fill(p)` | Float32Array doluluk, sıra `at(w)` |
| `D.segsOf(p)` · `D.segsIn(pr)` · `D.openSegs()` · `D.seg(id)` | iplik parçaları |
| `D.bulges()` | bugünden sonraki kabarmalar, ağırdan hafife `[{ id, p, w0, w1, weeks, peak, peakW, over, segs }]`; geçmiş dahil kişi: `D.bulgesOf(p)`; toplam taşma `D.overTotal()` |
| `D.room(p,a,b)` | `{ min, avg }` boş yüzde · `D.whoIsFree({ skill, a, b, min, except })` → `[{ p, room, min, level }]` · `D.occupancy(a,b,ids?)` 0..1 |
| `D.person(id)` / `D.people()` | kişi + `{ now, near:[12 hafta v], occupancy, room, projects:[{pr,w0,w1,pct,hours}], past, bulges, squeeze, leaves, tasks, tone }` |
| `D.project(id)` / `D.projects()` / `D.live()` | proje + `{ state:"suruyor"|"sirada"|"bitti", w0, w1, end, hours, planned, progress, phase, team:[{p,hours,ahead,pct,w0,w1,now}], crewNow, stones, next, tasks:[…done,late], tasksDone, finish, budget, risk, tone, gap, before, after }` (before/after: bağlar `{from,to,lag,room,pr}`) |
| `D.finish(pr)` | **bitiş tahmini** `{ done, end (söz), p50, p80, p90, late (0..1), slip (p80-söz, gün), all (240 deneme, sıralı) }` hepsi gün sırası |
| `D.whyFinish(pr)` | "Neden?" `[{ id, label, days }]`, toplamı `slip`; ~8 ms, yalnız istenince |
| `D.budget(pr)` | `{ cap, spent, ahead, eac, over, ratio, used, buys:[{w,v,name}], weeks:[{w, plan, spent|null, ahead|null}] }` (birikimli ₺) |
| `D.risk(pr)` | `{ v 0..1, tone, parts:[{ id, label, weight, x, v, text, people? }] }` |
| `D.gap(pr)` | sahipsiz iş: `{ skill, w0, w1, pct, need, room:[…], short, ratio, best (hafta), pool }` ya da null · `D.gapFix(pr)` yeni durum |
| `D.stone(id)` / `D.stones()` | ham taş + `{ w, first, slips, slipDays, done, p50, p80, late, risk, tone, before/after:[{id,lag,room}] }`; room eksi = çakışma |
| `D.atRisk()` | **gecikebilecek kilometre taşları**: önündeki `SOON` (45) günde ve yetişmeme olasılığı yarıdan çok (`risk`). Büyük rakam, süzgeç, kırmızı halka, kırmızı bayrak, menü sayısı, Sor ve Excel yalnız bu kümeyi okur |
| `D.impact(id,d)` | taş d'ye konsa oynayanlar `[{ id, from, to }]`, ilki kendisi; ~1 ms, sürüklerken çağır |
| `D.bonds()` · `D.chain(pr)` · `D.downstream(pr)` · `D.slipLog()` | bağlar, bitişi belirleyen taş zinciri, bekleyen projeler, kayma geçmişi |
| `D.sim().get(taşId)` | taşın deneme günleri (240, sıralı): Kilometre taşlarının dağılımı ve ayrıntısı buradan okur, imza değişmesin |
| `D.broken()` | izinle kopan yol `[{ leave, p, pr, k, segs, w0, w1, share, days, waits:[{pr,stone,days}] }]` |
| `D.totals()` | başlık rakamları `{ active, waiting, done, people, occupancy, squeezed, bulges, overWeeks, freeHours, late, risky, cap, spent, eac, atRisk, slipped, open }` |

Kayma (`slips`, `slipDays`, `slipLog`) yalnız ileri giden kararı sayar (`slipsOf`); aynı gün içindeki ardışık taşımalar tek karardır, ilk tarihe dönülürse iz kalmaz. Proje ve taşta geç kalma tonu: 0,5 üstü `bad`, 0,3 üstü `warn`. Bütçe aşımı her yerde `budget.bust` (tavanın binde beş üstü).
tone: `good` `warn` `bad` `off`. Yakın ufuk her yerde `NEAR` = 12 hafta.
`signals(D.s)` → TYRO bulguları `[{ id, kind:"sikisan"|"kopan"|"kapasite"|"kayan", tone, page, light, text, brief:[ad, olgu], p?, pr?, stone?, w0?, w1?, fix:{ label, done, apply(durum), moves? }|null }]`. Sunum'un kararları da buradan. `brief` Sunum'da görünen iki kısa satırdır, `text` ipucunda kalır.

## Sayfalar ve görünümler
Her sayfada üç görünüm vardır; düğmesi sağ üstte, adresi `?gorunum=`. Seçim sayfa başına hatırlanır (`useLook`), arama ve süzgeçler görünüm değişince kalır (`useSift`).

| Sayfa | Görünümler |
|---|---|
| `genel` | `pano` · `yol` Yol haritası · `bugun` Bugün |
| `projeler` | `liste` · `cizelge` Zaman çizelgesi · `kartlar` |
| `gorevler` | `liste` · `pano` · `takvim` |
| `ekip` | `doluluk` · `kisiler` · `tezgah` Atamalar (kişi çizelgesi; `atamalar` da açar) |
| `taslar` | `takvim` · `liste` · `baglar` |
| `butce` | `projeler` · `aylar` · `fark` Fark nereden? |
| `sunum` | `slaytlar` · `ozet` Tek sayfa · `kararlar` |
| `projeler/<id>` | `?sekme=` Özet, Görevler, Ekip, Tarihler, Bütçe |
| `ekip/<id>` | `?sekme=` Özet, Görevler, İzinler |

- Sayfa iskeleti `@tyro/ui/look.jsx` (`Page`, `Card`, `Table`, `Key`), iş parçaları `@tyro/ui/work.jsx` (`SiftBar`, `Pills`, `Lanes`, `PickBar`, `Bridge`…). Bunlar Forecast ve Franchise ile ortaktır: değişince onların ekranlarına da bakılır.
- Renk tek anlam taşır: kırmızı aşan ya da gecikebilecek, amber dikkat, yeşil yolunda. Projenin kimliği nakış: konusundan bir nesne (bayi portalı dükkân, e-fatura fatura). Nesneler `motif/objects.js`, hangi projeye hangisi `motif/pattern.js`; veri setine göre değişir. Dar çubukta (36 pikselden ince) nesne yoktur, yalnız iplik. Durum hep etiketle yazılır.
- Ekranda görünen dil proje yönetimi dilidir: kilometre taşı, planlanan tarih, erteleme, gecikme, atama. Taş, söz, kayma, iplik, kabarma, tezgâh yalnız kodda yaşar.
- Aynı rakam her sayfada aynıdır: bütçe toplamları bütün projelerden (`D.totals()`), kayabilecek taş `D.atRisk()`'ten okunur.
- Sunumda her slaytın tek sorusu ve tek okunur çizimi vardır; her kişi, proje ve tarih tıklanır. Yalnız ilk slayt tuvale çizilir (`Deck.paint.js`), ötekiler HTML ve SVG (`Deck.scenes.jsx`). Kürenin yeri sahnedeki `data-kure` noktasıdır.
- **Genel bakış** akan sayfadır, üç soruya cevap verir: "Projeler nerede?" (en riskli 6), "Bugün", "Ekip ve para". Listeler 5-6 satırdır, gerisi "Hepsi" ya da `useFew`.
- **Atamalar** (`pages/Assign.jsx`): solda kişi, sağda 12 hafta (telefonda 6, `useWeeks`). Sıkışanlar üstte ve açık, ötekiler kapalı tek satır. Çubuğa basınca devir merceği (`?is=`), başka kişiye sürükleyince aynı iş; Dengele kendi merceğinde (`?denge=1`, `pages/Balance.jsx`).
- **Bağlar**: her satır bir "önce → sonra", payı en az olan 5 bağ üstte; çizgiye basınca yalnız o zincir kalır.
- **Mercekler** sağdan gelir, sorguda durur, sayfa altta kalır: `?gorev=` (`TaskLens`), `?tas=` (`StoneLens`), `?is=`, `?denge=`. Hepsi `openLens` ile açılır, `closeLens` ile kapanır: geçmişe tek adım eklenir, geri tuşu da Esc de alttaki sayfaya döner.
- Görevin geçtiği her yer `openTask(id)`, kilometre taşının geçtiği her yer `openStone(id)` çağırır.
- **TYRO önerisi**: `<Hint of={useInsights().filter(…)} />`, sayfada bir tane. Genel bakış ilk öneriyi, Ekip sıkışan ve izinle duran işi, Kilometre taşları kayan tarihi, proje ve kişi sayfası yalnız kendininkini gösterir. Başka düğmede aynı öneri tekrar edilmez.
- Telefonda tablolar yalnız karar verdiren 3 sütunu gösterir, Görevler takvimi gün gün listedir, basılan yerler en az 40 piksel.
- **Tur** (`state/tour.jsx` → `tourOf(sayfa, görünüm)`): her görünüm kendini anlatır, en çok 4 adım, adım başına en çok 12 sözcük.
- **Sor**: ekranda yazan her sayının kendi sorusu ve çizimi vardır.

## Veri setleri (`src/data/sets.js`)
Üst satırdaki seçici yedi setten birini açar (`demo-dataset`, bütün uygulamalarla ortak). `dress()` tohumu o sektörün diline çevirir: yedi projenin adı, taşları, görevleri, satın almaları değişir; takvim birer hafta oynar. Her setin planı ve görünümü ayrı saklanır (`SET.key`). `draw` çekilişi bilerek seçildi: çakışan bağ yok, sıkışan 4-9 kişi, dört bulgunun da çözümü var. Tohum değişirse yedi set yeniden açılıp sayılır.

## Eylemler (hepsi kaydeder, bildirim + "Geri al" verir; geri alma işlevi döndürür, değişiklik yoksa null)
```js
actions.move(segId, { to?: kişi|null, by?: hafta, part?: [w0,w1], pct? })   // yalnız gelecek kısım taşınır, gerekirse bölünür
actions.setPct(segId, pct) · actions.assign({ pr,k,p,skill,w,n,pct }) · actions.unassign(segId)
actions.addLeave(p, d0, d1, tür?) · actions.dropLeave(izinId)
actions.moveStone(taşId, d, neden?) · actions.shiftProject(pr, hafta, neden?) · actions.toggleTask(id)
const b = actions.previewBalance({ only?: kişi })  // { state, moves:[{ id,pr,skill,from,to,by,part,pct,gain }], before, after, left }
actions.applyBalance(b) · actions.applyFix(sinyal.fix) // applyFix bildirim vermez
actions.undo() · actions.redo() · actions.reset()
```
Son seçenek `{ say: "metin" | false }`. Özel dönüşüm: `act((s) => yeniDurum, "etiket")`.
**Önizleme / sürükleme:** saf dönüşümler `moveSeg, setPct, addLeave, moveStone(s,id,d).state, shiftProject, movable(seg)`; `derive(moveSeg(plan.get(), id, o))`. Yük 0,2 ms; bitiş tahmini ~8-15 ms olduğundan sürüklerken yalnız yük okunur (`cell, fill, bulges, impact`), bırakınca gerisi.

## Görünüm
`view` (kalıcı): `{ looks }`, sayfa başına seçili görünüm.
`parse("React bilen ve martta boş olan")` → `{ skill, period:{a,b,label}, p, pr, free, away }`; Ekip araması ve Sor aynısını kullanır.
Renk: `yarn(pr)` CSS/SVG, `ink(pr, tema)` tuval `{ rgb }`. Renk = konu (`AREAS`), ton = aynı konudaki proje.

## Adresler
Yardımcılar `openProject(id)`, `openPerson(id)`, `openStone(id)`, `openTask(id)` (açık sayfanın üstünde), `goStone(id)` (sayfadan ayrılıp listede, merceği açık), `openAssign({ kisi?, proje?, denge? })`; genel gezinme kitteki `go(sayfa, sorgu)`. Eski adresler yönlenir: `#/tezgah` → `ekip?gorunum=tezgah`, `projeler?proje=` → `projeler/<id>`, `ekip?kisi=` → `ekip/<id>` (Atamalar dışında), `ekip?gorunum=atamalar` → `tezgah`, `taslar?sec=` → `?tas=`. Geri alma (⌘Z, ⌘⇧Z) `App.jsx`'te tek yerden bağlıdır; ⌘K ve T kabuktadır.

## Işık hedefleri (`data-light`)
Kartın `light` adı hedeftir: `rakam, projeler, isler, doluluk, dengele, taslar, butce, yol, cizelge, kartlar, liste, gorevler, takvim, baglar, aylar, kopru, kagit, kararlar, tezgah, bosluk`; tek öğe için `proje-<id>`, `kisi-<id>`, `tas-<id>`.

## Veride duran hikâyeler (hangi gün açılırsa açılsın)
Buse 3 hafta %140 (portal + saha + renk) → Eren devralır · Kerem izindeyken Veri gölü kopar, Çağrı merkezi asistanı bekler → Defne devralır · Çağrı merkezi asistanının yapay zekâ ipliği sahipsiz → 3 hafta kaydır · E-fatura canlı geçişi iki kez kaydı → tahmine göre yeni tarih · E-fatura bütçeyi aşıyor · İpek ve Arda hafif kabarık. Dengele hepsini 4 taşımayla indirir.
