# tyro Project · sözleşme

Tek kapı: `import { usePlan, actions, openProject, when, … } from "../state/index.js"`. Ekran hesap yapmaz: rakam `D`'de yoksa sonuca yaz, iki yerde hesaplama.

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
| `D.hops(pr)` | ipliğin satırlar arası geçişleri `[{ from, to (parça), w, p0, p1, pct }]`; p0 = p1 ise aynı satırda sürer |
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
| `D.atRisk()` | **kayabilecek taşlar**: önündeki `SOON` (45) günde ve yetişmeme olasılığı yarıdan çok (`risk`). Büyük rakam, süzgeç, kırmızı halka, kırmızı bayrak, menü sayısı, Sor ve Excel yalnız bu kümeyi okur |
| `D.impact(id,d)` | taş d'ye konsa oynayanlar `[{ id, from, to }]`, ilki kendisi; ~1 ms, sürüklerken çağır |
| `D.bonds()` · `D.chain(pr)` · `D.downstream(pr)` · `D.slipLog()` | bağlar, bitişi belirleyen taş zinciri, bekleyen projeler, kayma geçmişi |
| `D.sim().get(taşId)` | taşın deneme günleri (240, sıralı): Taşlar'ın dağılımı ve merceği buradan okur, imza değişmesin |
| `D.broken()` | izinle kopan yol `[{ leave, p, pr, k, segs, w0, w1, share, days, waits:[{pr,stone,days}] }]` |
| `D.totals()` | başlık rakamları `{ active, waiting, done, people, occupancy, squeezed, bulges, overWeeks, freeHours, late, risky, cap, spent, eac, atRisk, slipped, open }` |

Kayma (`slips`, `slipDays`, `slipLog`) yalnız ileri giden kararı sayar (`slipsOf`); aynı gün içindeki ardışık taşımalar tek karardır, ilk tarihe dönülürse iz kalmaz. Proje ve taşta geç kalma tonu: 0,5 üstü `bad`, 0,3 üstü `warn`. Bütçe aşımı her yerde `budget.bust` (tavanın binde beş üstü).
tone: `good` `warn` `bad` `off`. Yakın ufuk her yerde `NEAR` = 12 hafta.
`signals(D.s)` → TYRO bulguları `[{ id, kind:"sikisan"|"kopan"|"kapasite"|"kayan", tone, page, light, text, brief:[ad, olgu], p?, pr?, stone?, w0?, w1?, fix:{ label, done, apply(durum), moves? }|null }]`. Sunum'un kararları da buradan. `brief` Sunum'da görünen iki kısa satırdır, `text` ipucunda kalır.

Sıkışmanın rengi her ekranda aynı kordur: Tezgâh `loom/ember.js`, Ekip `motif/spool.js`, Sunum `Deck.paint.js` içindeki `ember`. Açılış da ortaktır: ışık küreden yürür, sahne önünden geçtikçe görünür (`ember.js` → `dawn`, `Milestones.paint.js` → `dawn`), 1,4 saniyeyi aşmaz. Sunum 2 `Deck.cloth.js`: şeridin eni kişinin payı, atkının sıklığı doluluk, aradan geçen ışık boş kapasite.

## Ekranların ortak kuralları
- **Büyük rakam** kitteki `Hero` ve `.ty-big` ile yazılır: sayfa değişince ne yeri ne boyu oynar. Yer sıkışıksa enstrüman itilir, rakam küçülmez (Tezgâh'ın ekseni ve Ekip'in hafta cetveli yerini rakamın boyundan hesaplar).
- **Taşlar**: bayraklar önce kayabilecek taşlara gider, yer kalırsa en çok kayan ve sıradaki taşlara (`Milestones.flags.js` → `hoist`: direk ve yazı çakışmaz, rakamın bölgesine girmez). Kırmızı halkanın dolan kısmı kayma olasılığı (`paintRisk`); geçmişe sarınca ve Sunum'da halka yoktur. Süzgeç `hepsi | risk | kaydi`.
- **Sunum'un taş sahnesi**: çizim başlıktaki taşı anlatır (`River star`): öteki projeler soluklaşır, bayraklar o taşın eski sözleri ve bugünkü sözüdür, rakam iki direğin arasındaki ölçü çizgisine yazılır.
- **Sor**: ekranda yazan her sayının kendi sorusu ve çizimi vardır (sıkışan, geç kalabilecek, doluluk, kişi, kayabilecek taş); soru dönem ya da beceri taşıyorsa sayı ona göre hesaplanır. Yeni bir büyük rakam eklenirse `ask.jsx` de onu bilmelidir.
- **Ekip** (`motif/racks.js`): herkes her zaman raftadır. Ad sığmıyorsa önce aralık daralır, sonra bir raf daha açılır (bir hafta 13 pikselin altına inmeden), en son ad gizlenir, yüz kalır. Mercek açılınca kimse raf değiştirmez, yalnız sıklaşır.
- **Tezgâh adları**: dar satırlarda adlar `spread` ile en az 13,5 piksel (telefonda 12) açılır. Ad sütununa parmakla dokunmak en yakın üç kişiyi büyüteçte açar (`Loupe.jsx`): kaydır, bırak ya da büyüyen ada dokun. Satırlar zaten 30 pikselden aralıklıysa kişi doğrudan açılır. Fare ve klavyede adın düğmesi doğrudan açar. Sahipsiz bir kişi değildir, büyüteci açmaz; basılı tutunca ipucu söyler.
- **Dar duvar** (Projeler, dikey tablet ve yan tutulan telefon): 800 pikselin altında (`data-slim`) zaman ekseni büyük rakamın altına çekilir, kilimler açılır. Biten kilim, altındakinin adına en az 62 piksel yer kalıyorsa onun üstüne asılır.
- **Alçak pencere** (kitin 560 piksel sınırı): Tezgâh'ta tekerlek ve parmak önce kumaşı, kumaş bitince sayfayı kaydırır; rıhtıma hep ulaşılır. Ekip'te raf sayısını pencerenin boyu değil adlar belirler, sayfa kayar.
- **Önizleme**: işi verenin adı koyu, devralanın adı ışık renginde; devralanın adından ipliğin konacağı yere ışıktan bir çizgi yürür. Büyük rakam uygulanınca kalacak sayıyı da yazar (4 → 3), tek kişilik öneride de. Telefonda rıhtım tek el değişiminde "Kerem → Defne" yazar, çoksa yalnız sayıyı.
- **Bitiş tarağı** (`motif/Comb.jsx`): üç nokta `p50` Yarı yarıya, `p80` Olası bitiş, `p90` Onda dokuz. "En geç" denmez, hesap öyle bir söz vermiyor. Proje merceğinde risk sayı değil, üç telli işaret ve tek sözcük (Yolunda, Dikkat, Riskli); yüzdesi dökümde.
- **Tur** (`state/tour.jsx` → `tourOf(sayfa, D, telefon)`): her sayfa kendini anlatır, en çok 4 adım, sen diliyle. Sahnede karşılığı olmayan adım (kabarma ya da riskli taş yoksa) düşer.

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
`view` (kalıcı): `{ zoom:"hafta"|"ay"|"ceyrek", by:"kisi"|"proje"|"bolum", tight, sort:"tarih"|"risk"|"butce" }` · `scene` (geçici): `{ pr: parlayan iplik, preview: Dengele hesabı, find: Ekip araması }` · `focusProject(pr)` aç/kapa. Okuma `view.use((v) => v.zoom)`, yazma `view.set({ zoom })`.
`parse("React bilen ve martta boş olan")` → `{ skill, period:{a,b,label}, p, pr, free, away }`; Ekip araması ve Sor aynısını kullanır.
Renk: `yarn(pr)` CSS/SVG, `ink(pr, tema)` tuval `{ base, hi, lo, rgb }`. Renk = konu (`AREAS`), ton = aynı konudaki proje.

## Adresler
`#/tezgah` · `#/projeler` · `#/projeler/<proje>` · `#/ekip` · `#/ekip/<kişi>` · `#/taslar` · `#/taslar/<taş>` · `#/sunum/<1-6>`. Başka sayfada mercek `?proje=` / `?kisi=`: sahne yerinde kalır. Yardımcılar `openProject, openPerson, openStone, closeLens`.
Sayfa bileşenleri varsayılan dışa aktarım; `pick` (açık öğe) ve Sunum'da `at` (1-6) alır. Mercekler `{ id, onClose }` alır ve `<Lens open …>` döndürür. Taş merceği gerekiyorsa `Milestones` kendi içinde açar. `tezgah` ve `sunum` tam boy (`fit`): kayacaksa içeride `height:100%; overflow:auto`. Geri alma (⌘Z, ⌘⇧Z) `App.jsx`'te tek yerden bağlıdır, sayfalar ayrıca bağlamaz; ⌘K ve T kabuktadır. Excel her yerden `actions.excel()` ile iner.

## Işık hedefleri (`data-light` ya da `lightTarget`)
Tezgâh: `tezgah, bugun, kabarma, dengele, kisi-<id>, kabarma-<id>` (kabaran haftalar), `proje-<id>` (ipliğin görünen kısmı) · Projeler: `proje-<id>` · Ekip: `kisi-<id>, haftalar, doluluk` · Taşlar: `tas-<id>, irmak` (kendine bağlı taşı olan ilk taş), `gun` (küre) · Sunum: `kumanda`. Satır ekran dışındaysa hedef işlevi önce satırı görünür kılar.

## Dosya sahipliği ve CSS öneki
| Paket | Dosyalar | Önek |
|---|---|---|
| tezgah | `src/loom/*`, `src/pages/Loom.*`, `src/state/insights.jsx`, `ask.jsx`, `tour.jsx` | `pl-` |
| projeler-ekip | `src/pages/Projects.*`, `src/lens/Project.*`, `src/pages/Team.*`, `src/lens/Person.*`, `src/motif/*` | `pp-` |
| zaman | `src/pages/Milestones.*`, `src/pages/Deck.*`, `src/export/*` (`exportPlan(D)` imzası kalsın, kişi menüsü çağırır) | `pz-` |

Ortak (dokunma): `App.jsx`, `main.jsx`, `state/` içindeki diğer dosyalar. Her ekran kendi CSS'ini kendi dosyasından alır. Paketler birbirinin dosyasını içe aktarmaz, ekip yüzü kitteki `Faces`.
Veri şekli değişirse `build.js` içindeki `VERSION` artar.

## Veride duran hikâyeler (hangi gün açılırsa açılsın)
Buse 3 hafta %140 (portal + saha + renk) → Eren devralır · Kerem izindeyken Veri gölü kopar, Çağrı merkezi asistanı bekler → Defne devralır · Çağrı merkezi asistanının yapay zekâ ipliği sahipsiz → 3 hafta kaydır · E-fatura canlı geçişi iki kez kaydı → tahmine göre yeni tarih · E-fatura bütçeyi aşıyor · İpek ve Arda hafif kabarık. Dengele hepsini 4 taşımayla indirir.
