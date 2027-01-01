# tyro Sign sözleşmesi

Ekranlar yalnız buradakine güvenir. `src/state/*`, `src/App.jsx`, `src/main.jsx`, `src/sign.css`, `src/export/raster.js`, `src/export/qr.js` çekirdektir: değiştirme, eksik varsa sonuçta yaz.
Tarayıcı konsolunda `sign.*` bütün seçici ve eylemlerdir (yalnız geliştirmede).

## Dosya sahipliği
| Paket | Dosyalar |
|---|---|
| koleksiyon | `src/brand/*` `src/art/*` `src/signatures/*` `src/cards/*` `src/pages/Brand.*` |
| masa | `src/pages/Desk.*` `src/pages/Signature.*` `src/desk/*` `src/export/clipboard.*` `src/state/insights.jsx` `src/state/ask.jsx` `src/state/tour.jsx` |
| kart-sosyal | `src/pages/Card.*` `src/pages/Social.*` `src/pages/DigitalCard.*` `src/export/pdf.*` `src/export/png.*` `src/export/vcf.*` |
| ekip | `src/pages/Team.*` `src/pages/Campaign.*` `src/lens/Person.*` `src/look/*` (ortak iskelet: `useLook` `useSift` `setQuery` `Status` `Phase` `Tip`; `--fv-*` renkleri) |

Kendi adınla başlayan yeni dosya açabilirsin (`Desk.lamp.jsx` gibi). CSS öneki: masa `sgm-` · imza `sgi-` · kartvizit `sgk-` · sosyal `sgs-` · dijital kart `sgd-` · ekip `sge-` · kişi merceği `sgp-` · düzenleme ve renk seçici `sgy-` · yakınlık `sgz-` · kampanya `sgc-` · marka `sgb-` · ortak `sg-` (`sign.css`: `.sg-dot[data-status]`, `.sg-face`, `.sg-sign`).

## Sözcükler
**Mühür** yalnız balmumu nesnedir ve onun eylemidir: Mühürle, mührün çatlağı, mühürlendi. **Sürüm** yayımlanan kayıttır: "Sürüm 6", "3. sürüme dönüldü", "Marka sürümü 14"; masada da ekipte de aynı ad. Renk **palet**, kalıp **tasarım**, durum **güncel / eski / eksik**. Ekrandaki adlar: `muhur` paleti "Kızıl" (kimlikler değişmez, kayıtlar bozulmaz). Eksik numara için "cep numarası eksik"; "cebi boş" yazma. Mühürle düğmesinin ipucu ne olacağını söyler: "2 değişikliği yayına al". Kendi masanda **Mühürle**, başkasının imzasında (Ekip, kişi merceği, öneriler) **Güncelle**: aynı kayıt, günlük söz.

## Adresler
Sayfa bileşeni `default export`, özellikleri `{ parts, query, go }`. Mercek adresten açılır, sayfanın kendi içinde çizilir.
`#/masa` · `#/masa/surumler` · `#/imza` · `#/imza/duzenle` (`?sekme=renk|sira`) · `#/imza/<parça>` (düzenleme açık, o parçanın balonu da açık) · `#/imza/yapistir` · `#/kartvizit` · `#/kartvizit/<deste|indir|telefon>` (`?kisi=k12`) · `#/sosyal` (duvarın tamamı) · `#/sosyal/<cover|post|background|avatar>` (`?koyu=1`) · `#/ekip?gorunum=<kisiler|kartlar|birimler>&durum=<guncel|eski|eksik>&sirket=&birim=&neden=<muhursuz|telefon|alan|unvan|marka|taslak|afis|koyu>` (Birimler'de `diz=sirket`) · `#/ekip/<k12>` · `#/kampanya?gorunum=<takvim|afisler|sonuclar>` (`aralik=ay|yil`) · `#/kampanya/<kimlik>` · `#/marka/<TYBO>` · `#/kart/<omer-gumus>?v=…` (`&yuz=arka` karekod; kabuksuz; `<div class="ty">` içinde, kendi kayar)
Görünüm ayarı `query` ile taşınabilir; kırıntı kendiliğinden kurulur.

## Kimlik (her yüzeyin tek girdisi)
```jsx
import { useIdentity, useSign, useView, view, … } from "../state/index.js"
const me = useIdentity()        // Ömer; useIdentity("k12") başkası
useSign(); const c = counts()   // kayıt değişince çizer, sonra seçiciler doğrudan çağrılır
```
`identity(id)` düz nesne, durum değişmedikçe aynı referans (memo ve useMemo için güvenli):
```
{ id:"k1", slug:"omer-gumus", isMe:true, name:"Ömer Gümüş", first:"Ömer", last:"Gümüş", role:"Satış Yöneticisi", roleEn:"Sales Manager", dept:"Satış", boss:"Selin Aydın", since:"2019-05",
  companyId:"TYTC", company:{…@tyro/world}, companyName:"TYRO Tech", legalName:"TYRO Tech Yazılım … A.Ş.", web:"tyrotech.example",
  officeId:"maslak", office:{id,city,country,zip,address,phone}, city, address, officePhone:"+90 212 010 20 30", ext:"722",
  mail, phone:"+90 555 010 20 30" | "", linkedin:"linkedin.example/in/omer-gumus", photo: url | null, photoKey,
  palette:"muhur", signature:"cizgi", card:"ufuk", paper:"mat", art:"demet", seed:"omer-gumus", lang:"tr"|"en"|"both",
  hidden:["address"], order:["role","company",…], darkSafe:false, bannerMode:"auto"|"none"|kampanya kimliği, banner: kampanya | null,
  own:{palette:null,…}  // null → markadan geliyor
  social:{ cover:{art,seed,palette,title,sub} },  required:["name","role","company","phone","mail"],
  seal:{no:6,brandNo:14,at:"2026-12-16",by,reason,content} | null, missing:["phone"], changed:["role"], behind:0, status:"guncel"|"eski"|"eksik" }
```
Durum: **eksik** = mühür yok ya da zorunlu alan boş · **eski** = marka mührünün gerisinde, son mühürden farklı ya da imzasında süresi biten afiş duruyor · **guncel** = kalan. Üçünün toplamı hep 72.

## Seçiciler
| İmza | Döner |
|---|---|
| `sealsOf(id)` | eskiden yeniye `[{no,brandNo,at,by,reason,content}]` |
| `identityAt(id, no)` | eski mühür, kimlik biçiminde (perde, sürüm önizlemesi) |
| `changesOf(id)` | `[{key,label,from,to}]` son mühre göre |
| `team()` | 72 kimlik + `reasons:[{id:"unvan",label:"Yeni unvan",tip}]` (id: muhursuz telefon alan unvan marka taslak afis koyu) |
| `counts()` · `counts("k1,k2")` | `{total:72,guncel:36,eski:29,eksik:7,rate:.5}` (gün ilerledikçe değişir) |
| `spread()` | `[{d,n,share}]` son marka mührünü taşıyan kişi, günlük (güncelden büyüktür: unvanı değişen ve telefonu eksik olan da mührü taşır) |
| `requests()` `pendingOf(id)` `myRequests()` | `{id:"t-k4",personId,from,to,by,approver,at,state:"pending"}`; Ömer'de 2 |
| `surfacesOf(id)` | `[{id,label,state,sealNo,at}]` beş yüzey; kart baskıdaki mühürde kalır |
| `printOf(id)` | `{at,sealNo,brandNo,qty:250,used:132,paper}` · null |
| `stalePrint(id)` | basılı karttaki bilgiden bugün yanlış olanlar `[{key,label,from,to}]`. Kartın tek ölçütü budur (sayfa, Sor, ekip): boşsa "Bilgi geçerli", kart eski sürümden kalmış olsa da |
| `scansOf(id)` | 26 hafta `[{d,n,saved}]` |
| `brand()` | `{no:14,at,required,companies:{TYTC:{palette,signature,card,art}}}` · `brandSeals()` `[{no,at,by,reason}]` |
| `campaigns()` `campaign(id)` | `{id:"satis-gunu",title,titleEn,cta,ctaEn,url,start,end,target:{companies,depts},priority,layout,palette,art,seed,owner,draft,phase}` |
| `audience(id)` `carriers(id)` | kişi kimlikleri: hedeflenen · şu an imzasında taşıyan |
| `campaignDays(id)` `campaignTotals(id)` | `[{d,sent,clicks}]` · `{sent,clicks,rate,best}` |
| `overlaps(id)` | `[{id,title,people,days}]` aynı kişiye aynı gün düşen |
| `bannerOn(kişi, iso)` | o gün o kişide çıkacak afiş |
| `nextHoliday()` | `{name,start,end,days,campaign}` |
| `healthOf(kimlik)` | sekiz `{id,label,ok,value,fix:{label,run}|null}`; `run()` geri alma döndürür. id: genislik agirlik kontrast altmetin baglanti zorunlu afis koyu · `healthScore(kimlik)` 0..8 · `weigh(html)` bayt |
| `darkOk(kimlik)` `lateBanner(kimlik)` | işaret koyuda görünür mü (kendi zemini, karo ya da gizli) · biten afiş imzada duruyor mu |
| `staleTitles()` `expiredBanners()` `darkLost()` `missingPhones()` `behindBrand()` `unsealed()` | TYRO'nun gördüğü kişi kimlikleri (6 · 9 · 5 · 4 · 14 · 3) |
| `cardUrl(id)` `cardPath(id)` `identityFromLink(slug, v)` | karekodun adresi (değişen alanlar içinde) · uygulama yolu · adresten kimlik ya da null |

Ofisin adresi, santrali ve kişinin şirketi tek yerden gelir: `@tyro/world` `offices.js` (`OFFICES` `officeOf` `firmOf`); Sign kendi listesini tutmaz, ana uygulamanın rehberi de aynı satırı okur. Sabitler: `STATUS` `PHASE` `KEY_LABEL` `SURFACES` `surface(id)` (`{id,label,w,h,unit,bleed}`) `OFFICES` `T` (bugün) `D(n)` (n gün sonrası, iso).

## Eylemler
Dönen işlev yalnız o değişikliği geri alır: `toast("Palet değişti", { undo: setDesign(me.id, { palette: "cini" }) })`. ⌘Z kabukta bağlı. Kaydırıcı sürerken eylem çağırma, bırakınca bir kez çağır.
- **Yerinde yazma:** `typeField(id,"name",v)` her tuşta → `commitField(id,"name")` odak çıkınca (geri alma ya da null). Esc de Enter gibi bitirir ve yazılanı saklar; vazgeçmek için geri al. Unvan yazılınca İngilizcesi de gelir.
- **Yazarken biçim:** `state/tidy.js` `live(key,v)` her tuşta, `tidy(key,v)` bırakınca (telefon aralığı, küçük harf e-posta, yalın LinkedIn). `hint(key,v,me)` nazik uyarı ve tek dokunuşluk düzeltme, `fullness(me)` `{rate,left}` doluluk, `SAMPLE` boş alan örneği.
- **Canlı deneme:** sürerken `tryDesign(id,{palette})` (geçmişe girmez), bırakınca `keepDesign(id,{palette},etiket)` (tek adım, geri alma döner), vazgeçince `dropDesign()`. Geri al `undoLast()`, yinele `redoLast()` (⇧⌘Z), düğmeler için `canUndo()` `canRedo()`.
- `setFields(id, {phone})` · `setDesign(id, {palette|signature|card|paper|art|seed|lang|darkSafe|banner|order|closing})` (null → marka) · `toggleHidden(id, parça)` · `moveOrder(id, parça, ±1)` · `setSocial(id, yüzey, {art,seed,palette,title,sub})` · `reseed(id, yüzey?)` · `await setPhoto(id, dosya, {cx,cy})` · `clearPhoto(id)`
- **Mühür:** `seal(id?, neden?)` → `{no,undo}`, zorunlu alan eksikse null · `sealPeople(ids, neden?)` → `{done,skipped,undo}` · `revertTo(id,no)` → `{no,undo}` · `discardDraft(id)`
- **Marka:** `setCompany("TYTC",{palette})` (kişilerin kendi seçimini de kaldırır, Masa değişir) · `toggleRequired(key)` · `sealBrand(neden?)` → `{no,undo}` (herkes bir geride kalır)
- **Ekip:** `decide(talepId, true|false)` · `remind(ids)` → `{href,undo}` (href: hazır posta taslağı; "gönderildi" deme) · `remindedAt(id)` · `refresh(ids)` → `{done,skipped,undo}` (biten afişi bırakır ve yayınlar, tek adım; zorunlu alanı eksik kişiyi atlar) · `fillPhones(ids)` · `releaseBanners(ids?)` · `saveDark(ids)`
- **Kampanya:** `setCampaign(id,{…})` · sürükleme `Campaign.plan.jsx` içinde yerel durumdur, bırakınca `patch(id,{start,end})` tek adım yazar · `addCampaign({…})` → `{id,undo}` · `removeCampaign(id)` · `makeHolidayCampaign()` → `{id,undo|null}`
- `view.set({client:"outlook",variant:"full",mailDark:false,side:"front",surface:"cover",cut:0.64,ortam:true,desk:{imza:{x,y}}})`: görünüm, geçmişe girmez. `cut` gecenin başladığı yer (0..1, `mailDark` ile birlikte değişir), `ortam` sosyal görseli yerinde göster.
- `looks`: marka mühürlerinin o günkü görünüşü (`tyrosign.marka.v1`). `resetAll()` üç depoyu da ilk hâline alır, geri alma döndürür.

## Marka, sanat, yüzey API'si (koleksiyon içini doldurur, imzaları değişmez)
**Palet** `import { PALETTES, pal, contrast, mix, rgba, cmyk, TONES, TONE_LABEL } from "../brand/index.js"`
`pal("muhur", dark)` → `{id,label,dark,tones[5],ground,tint,second,accent,ink, accentInk,muted,line,onAccent}`. `accentInk` ve `muted` zeminde ≥ 4,5; `accent` ve `second` yalnız şekil ve büyük yazı. `PALETTES[i]` = `{id,label,light[5],dark[5]}`.
Kimlikler: muhur cini safran zeytin lale bogaz kestane gece tyro; kişinin kendi rengi `ozel-<hex>`.

**İşaret** `<Mark company="TYBO" size={32} color="currentColor" title?/>` · `<Lockup company size color ink/>` (işaret + ad) · `markInner(id, renk)` 64×64 kutuya iç çizim · `markSvg(id,{color,size,ground,pad})` bağımsız SVG · `MARKS` `[{companyId,name,company}]`. Tek renk, delikler gerçekten boş.
**Portre** `portraitUrl(kimlik,{size,dark})` `<img src>` (fotoğraf ya da addan üretilen) · `portraitSvg(kimlik,{size,dark})`.

**Sanat** `import { Art, ARTS, drawArt, artUrl } from "../art/index.jsx"`
`<Art kind seed palette dark quiet ratio|kabın boyu label?/>` · `drawArt(ctx,{kind,seed,palette,w,h,dark,quiet,ground})` · `artUrl({kind,seed,palette,w,h,dark,quiet})` → JPEG data adresi, eş zamanlı, önbellekli. Aynı girdi = aynı eser. `quiet:{x,y,w,h}` 0..1: yazı gelecek sakin bölge.
Kimlikler: dalga halka dokuma murekkep demet cini topografya takimyildiz.

**İmza** `import { SIGNATURES, PARTS, signatureHtml, signatureText, signatureImages, cleanHtml, linesOf } from "../signatures/index.js"` · `import { SignatureView } from "../signatures/View.jsx"`
`signatureHtml(kimlik,{variant:"full"|"reply",images})` → tek kök `<table>`, ≤ 600 px, eş zamanlı. Görseller verilmezse SVG önizleme gömülür. **Dışa aktarırken** `const images = await signatureImages(kimlik)` (PNG/JPEG) ve `cleanHtml(signatureHtml(kimlik,{images}))`.
Parçalar `data-part` taşır (`PARTS`: name role company phone office mail web linkedin address photo mark banner). Görselin `alt`ı ve `width="…"` özniteliği zorunlu: sağlık bunları okur.
Koyu tema: HTML tektir. `darkSafe:true` ise işaret kendi zeminini taşır. Koyu dönüşümü posta gözü yapar (`html` özelliği).
`<SignatureView identity variant images html onPart={(parça,öğe)=>…} picked="phone"/>` kabına sığar. Küçültme `signatures/fit.js` `useFit` iledir ve `scale` kullanır, `zoom` değil: Safari `zoom` ile küçülen yazıyı 9 pikselin altına indirmez, satırlar üst üste biner. `onPart` yoksa resimdir (`inert`, `role="img"`): içindeki telefon ve e-posta bağlantıları klavye sırasına girmez. Canlı imza `desk/Live.jsx` `LiveSignature` aynı kuralla çalışır; `quiet` dokunulur kalır ama odak almaz (masadaki tablet, gecenin yüzü). Zemini yoktur: uygulama koyu temadayken de beyaz posta kâğıdının üstüne koy.
Kimlikler ve sıra `signatures/list.js`tedir (`photo`, `banner` bayrakları orada). Antet, Dijital kart ve Gece kartında site ve LinkedIn yazı değil tıklanabilir simgedir (`data-part="web"`, `"linkedin"`); tam imza 190, yanıt imzası 80 pikselden yüksek olmaz. Kaldırılan tasarımın adı `HEIR` eşlemesiyle yenisine gider.
Posta gözleri: Yeni Outlook, Eski Outlook, Gmail, Apple Posta, Telefon; yapıştırma tarifi her birinin kendi menüsünü gösterir.

**Yüzeyler** `import { Surface, CardFace, Banner, surfaceSvg, bannerSvg, ratioOf, CARDS, PAPERS, LAYOUTS, KEEP_OUT } from "../cards/index.jsx"`
`<Surface identity surface="cover" dark bleed title sub/>` kabının genişliğini doldurur · `<CardFace identity side="front"|"back"/>` · `<Banner campaign lang dark/>` (600×150).
`surfaceSvg(kimlik, yüzey, {dark,bleed,url,title,sub,w,h})` → bağımsız SVG metni.

| yüzey | kutu |
|---|---|
| card-front · card-back | 85×55 mm, `bleed` ile 91×61 (viewBox −3 −3) |
| cover · post · background · avatar | 1584×396 · 1200×1200 · 1920×1080 · 800×800 px |
| badge | 54×86 mm, `bleed` ile 60×92 |

`url` kart arkasında ve yakada karekodu açar (bileşenler kendisi verir, `surfaceSvg`'ye sen ver: `cardUrl(id)`). `identity.social[yüzey]` kendiliğinden uygulanır. `[data-ink="mark"]` folyo/kabartma için işaretlenen grup. Kâğıt ve ışık (3B) kart sayfasının işidir.
Kart kimlikleri: ufuk kolofon damga pencere dikey perde · kâğıt: mat kabartma yaldiz · afiş kurulumu: sol orta serit. `KEEP_OUT[yüzey]`: yazı gelmeyen bölgeler.

**Görsele çevirme** `import { toCanvas, toBlob, toDataUrl, standalone, fontCss } from "../export/raster.js"`: `await toBlob(surfaceSvg(me,"cover"),1584,396,"image/png")` ölçü birebir, Onest ve fotoğraf gömülü; `toCanvas` gömülü yazı tipi gerçekten çizilene dek bekler, ilk görsel de yazılı çıkar. Karekod: `qr(metin)` → `{n,d,has(x,y)}` (`../export/qr.js`).

## Veri setleri
Üst satırdaki seçici yedi setten birini açar (`demo-dataset`, bütün uygulamalarla ortak). `state/sets.js` üç üretim şirketinin adını, paletini ve kampanyalarını sektöre göre değiştirir, TYRO Boya'nın işareti `brand/shapes.js` `MAKER`dan gelir; kişiler aynıdır. Kimlik ve marka kayıtları sete özeldir (`setKey`), görünüm ortaktır. Kart adresi ana set dışında `?set=` taşır.

## Işık hedefleri (`data-light`)
Masa: `ad` `imza` `kart` `telefon` `yaka` `paletler` `muhurle` `muhur` (zarf) · İmza: `imza` `saglik` `tasarimlar` `duzenle` `renk` `kopyala` · Yakınlık (üç sayfada): `yakinlik` · Kartvizit: `kart` (3B sahnede kartın kendi kutusu, `scene.box()`) `kart-rafi` `kart-kalan` `kart-indir` · Sosyal: `yuzeyler` `gorsel` `sanatlar` `zar` `gorsel-indir` · Ekip: `ozet` `suzgec` `gorunum` (kit) `liste` `kisi-<k12>` `ekip-muhurle` `firma-<kimlik>` (Kartlar) `birimler` `yayilim` (Birimler) · Kişi merceği: `kisi-muhurle` `talep` · Kampanya: `cizgi` `afis-<kimlik>` `kopmayan-<kimlik>` `bayram` (Takvim) `sonuclar` `en-iyi` (Sonuçlar) · Marka: `paletler` `isaret` (seçili şirket) `perde` `zorunlu` · Menü (kit): `menu-<sayfa>`. Bu adları koru: TYRO, Sor ve tur bunlara ışık tutar.
Telefonda hedef dokun ve alt çubuğun üstüne kayar (`sign.css` `scroll-padding-block`).

## Nasıl okunur? ve Sor
- **Tur sayfanındır:** `state/tour.jsx` `tourOf(sayfa, telefon)`; sayfa başına en çok 4 ışık, adım en çok 12 sözcük. Yeni sayfa kendi adımlarıyla gelir, başka sayfaya atlamaz. Bir görünüme bağlı adım `before` ile o görünümü açar (Ekip Kişiler'i, Kampanya Takvim'i).
- **Öneri:** `state/insights.jsx` içgörüsü `before` ile doğru listeyi açar; `on.<sayfa>` aynı içgörünün o sayfadaki yeri, sözü ve işidir. Sayfada `<Tip page>` gösterir (Masa, Ekip, Kampanya); İmza'da aynı işi denetim halkası yapar, ikinci düğme koyma.
- **Sor uygulamanın kendi sözcüklerini bilir:** sayfadaki her parça adı (LinkedIn kapağı, Gönderi, Toplantı arkası, Avatar), palet, tasarım, kampanya, alan ve kişi `deep` öğedir; "eksik", "hatırlat", "kartım kaç kaldı" çizimle cevap verir. Yeni bir ad ekrana giriyorsa `state/ask.jsx`'e de girer.

## Malzeme ve ışık
- **Yatay yüzey masadır** (`.sg-desk`: Masa, İmza, Kartvizit, Marka): zemini bakılan paletten alır, `--ground --tint --deep` ver. **Dikey yüzey duvardır** (`.sg-wall`: Sosyal): renksiz, üstündeki iş konuşur. Ekip ve Kampanya iş sayfasıdır: düz kâğıt, ortak iskelet (`Page`), üç görünüm. Doku ikisinde de `--sg-grain`.
- **Açılış:** `App.jsx` içinde `Dusk` (paket inerken alacakaranlık) ve `Dawn` (sol üstten yanan ışık, bir kez, 1,1 sn, tıklamayı kesmez; bitince kalkar, hareket azaltılmışsa hiç gelmez). Ekranlar öğelerini tek tek belirtmez; sahne hazır durur, ışık onu bulur.
- **Yakınlık tek takımdır** (`zoom/Zoom.jsx`): İmza, Kartvizit ve Sosyal'de aynı düğmeler (− yüzde +), yakınlaşınca "Sığdır" belirir. Dönüş: Sığdır, yüzde, `0`, Esc ya da boşluğa dokunuş. Tasarım, pencere ya da sayfa değişince baştan bakılır. Esc sırası: balon → yakınlık → düzenleme.
- **Düzenleme:** İmza'da Düzenle (D). Parçaya dokununca balon (`edit/Bubble.jsx`), sağda form (`edit/Form.jsx`); ikisi de `edit/fields.jsx` alanlarını kullanır. Satır ve parça birbirini ışıtır. İşaretler yalnız `.sgi-glass[data-edit]` stilidir: kopyalanan HTML'e hiçbir şey yazılmaz. Telefonda balon klavyenin üstünde durur, imza o yere yaklaşır.
- **Renk:** `edit/Colors.jsx` `Colors` (dokuz palet, tyro ürün renkleri, kendi rengi), `PaintDrop` (İmza, Sosyal) bugünkü rengi gösterip seçiciyi açar, `OwnDrop` Masa'daki paletlerin sonunda durur. Kendi rengi `ozel-<hex>` kimliğidir ve `pal()` her yerde tanır; beyazda okunmuyorsa `gentle()` düzeltir ve seçici bunu gösterir.
- **Kapanış** (`closing`, `CLOSINGS` ya da serbest söz) imzanın üstünde ayrı satırdır; boşken imza HTML'i eskisiyle birebir aynıdır.
- **Rıhtım sade:** İmza'da altı denetim (posta programı, dil, renk, üç nokta, Düzenle, Kopyala); boy, gece ve dosyalar üç noktada. Kartvizit'te kâğıt, Sosyal'de renk ve ton açılırdadır. Masa'da öbeklerin adı yazar.
- **Dar yer:** mercek açılınca ya da pencere daralınca dok ikinci işlerini toplar, ana düğme hep tam durur: İmza'da dil de üç noktaya girer, Kartvizit'te çevir, yakınlaş ve telefon çekilir. Merceğin ana düğmesi gövdede değil ayaktadır (`Lens foot`).
- **Bildirim denenen şeyi örtmez:** İmza'da sahnenin tepesine iner (tasarımlar peş peşe denenir), telefonda Kartvizit'te kart rafının üstüne çıkar.
- **Yaka ipi durur:** `desk/Strap.jsx` kart durduktan 0,9 sn sonra ipi masaya oturtur ve döngüyü bitirir; boşta kare çizilmez.
- **Masa:** `desk/Item.jsx` `what` nesnenin ne olduğunu söyler (ipucu), dokununca sayfası açılır, `more` ikinci iştir (Çevir, sıradaki ekran, Fotoğraf); adın ya da unvanın üstüne dokunmak yerinde yazdırır. `paper` alanı kâğıt nesneyi söyler; gece kâğıt lambadan uzaklaştıkça söner (`lamp.js` `shade`), ekranlar kendi ışığını verir.
- **Sosyal:** yanan tablo lambası, seçilen sanat ve paletin hangi işlere uygulanacağını söyler (duvarda dördü, yakında yalnız biri). Lambanın yanındaki tek sözcük parçanın adıdır (`.sgs-tag`, kamera ölçeği `--k` ne olursa olsun 13 px); düğme de sayıyı söyler: "4 indir", yakında "İndir".
- **Ekip:** soru "kimin imzası güncel, kiminki eski ya da eksik". Kişiler: satırda tek iş; bilgisi tamamsa Güncelle, değilse Hatırlat. Kartlar: askıda yaka kartları, şirkete göre; eski solgun, eksik kesik, hiç yayınlanmamış boş çerçeve. Birimler: en geride kalan üstte, basınca kişileri.
- **Kişi merceği:** önce imzanın gerçek önizlemesi; ışık çizgisinin solu yayındaki, sağı yenisi. Öteki dört yüzey alttaki şeritten. En altta tek ana iş.
- **Kampanya:** soru "hangi afiş, ne zamana kadar, kaç tık, sırada ne var". `Campaign.plan.jsx` takvim: ortadan kaydır, uçtan uzat (yayındakinin yalnız sonu oynar, biten yerinde durur); ok tuşu bütününü, Shift+ok sonunu bir gün oynatır. Doluluk satırı boş günü ve üst üste geleni yazar; boş güne basınca o aralık için taslak açılır. `Campaign.posters.jsx` kartlar, `Campaign.results.jsx` sıralı çubuk ve haftalık seyir, `Campaign.model.js` ölçüler (`cover` `weeks` `loose` `RANGES`).
- **Marka:** yelpazenin kanatları kendi katmanında kalır (`isolation`), rıhtımı ve TYRO'yu örtmez; telefonda yelpaze rıhtımın üstünde biter (`--fan`, `--floor`).
