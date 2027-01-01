# tyro tasarım dili

tyro, yerli bir yapay zekâ SaaS ekosistemi. Uygulamaların ortak fikri: **bir küre, yedi ışık.** Logodaki siyah küre TYRO'nun kendisi;
her uygulama aynı kürenin başka renkteki ışığı altında açılır.

Ürün sahibinin sözleri, tartışmasız kural:
- "ilk bakışta anlaşılabilir olmalı, tıklanabilir, zincirleme aksiyon ile detaylara ulaşılabilir olmalı ve detaylar görseller ile desteklenmeli"
- "kimse kullanmazsa bu tasarımların önemi yok" · "adam wow demeli ama kullanmaya teşvik de olmalı"
- "spacing, hizalama, boşluklar ferah olmalı; onlarca şeyi aynı küçük yere sıkıştırmamalıyız, kullanıcı sıkılır ve ekranı geçer"
- "farklı ekranlar, farklı tasarımlar olabilir ama temel ortak kurallarımız olmalı ki geçiş yaptığımızda alakasız bir yere geçtik hissetmeyelim"
- "sakın yazı doldurma böyle" · "mesh renk dağılımını hepsinden kaldıralım" · "çok sade bir örnek tasarım olmuş" (düz ve sıkıcı da istemiyor)

Sıra hep aynı: **önce anlaşılır, sonra kullanılır, en son şaşırtır.** İlk ikisini bozan hiçbir fikir kalmaz.

## 1. On kural

1. **Ekran tek soruya cevap verir.** Sayfayı açan kişi 5 saniyede "ne görüyorum, iyi mi kötü mü, ne yapayım" sorularını cevaplar.
   En önemli rakam ya da çizim en büyük, en üstte ve tektir.
2. **Az göster, derine indir.** İlk ekranda en çok: 4 özet rakam, 1 ana görsel, 1 liste, 1 TYRO önerisi. Gerisi aşağıda bölüm olarak akar ya da
   tıklayınca açılır. Listede ilk 5-6 kayıt durur, "Hepsi" ile sayfasına gidilir. Aynı bilgi aynı ekranda iki kez yazmaz.
3. **Her şey tıklanır ve zincir kopmaz.** Rakam → onu oluşturan liste → kayıt → ayrıntı → eylem. Satır, kart, çubuk, nokta, kişi ve ürün adı:
   hepsi bir yere gider ve geri dönüş aynı yere getirir. Tıklanmayan şey tıklanır gibi durmaz.
4. **Ayrıntı görselle başlar.** Açılan panelde önce küçük bir çizim ya da resim, sonra 3-4 rakam, sonra kısa liste, en altta tek ana düğme.
5. **Yazı yardımcıdır.** Etiket en çok 3 sözcük, cümle en çok 12. Açıklama ipucunda. Başlık altına anlatım paragrafı yok.
6. **Renk anlam taşır.** Uygulamanın rengi: seçili olan, tahmin, TYRO. Yeşil/turuncu/kırmızı yalnız durum ve hep simge ya da sözcükle.
   Zemin düz beyaz ya da açık gri; renk geçişi, hale, parıltı yok.
7. **TYRO gösterir, önerir, yapar.** Sayfada en çok bir öneri şeridi (bkz. 5). Her öneri tek cümle, tek düğme ve geri al.
8. **Her uygulamanın bir imza görseli var** (ufuk, harita, nakış, mühür…). Yalnız konuyu anlattığı yerde ve yeterince büyük durur; süs olarak tekrarlanmaz.
9. **Her hareketin nedeni var.** Bir kez çizilir, kayar, biter. Sürekli dönen ya da yanıp sönen yok. `prefers-reduced-motion` uyulur.
10. **Günlük dil.** "Kilometre taşı", "görev", "sorumlu", "son gün" gibi işin kendi sözcükleri. Uydurma ad, mecaz, teknoloji adı, ünlem yok.

## 2. Ferahlık: boşluk ve hizalama

Boşluklar altın oranla büyüyen tek merdivenden seçilir; arada değer uydurulmaz (`packages/tyro-ui/src/tokens.css`):

| Değişken | px | Nerede |
|---|---|---|
| `--b1` | 5 | simge ile yazı, rakam ile değişimi |
| `--b2` | 8 | aynı satırdaki küçük öğeler |
| `--b3` | 13 | satır içi kolonlar, eş özet kartlarının arası, başlık ile içeriği |
| `--b4` | 21 | kartın iç boşluğu, kartların arası, sayfanın üst boşluğu |
| `--b5` | 34 | sayfanın yan ve alt boşluğu, bölümlerin arası |
| `--b6` | 55 | sunum ve boş durum |

- **İçeriden dışarıya büyür:** bir öğenin iç boşluğu, kardeşleriyle arasındakinden küçük olmaz; ilgili şeyler yakın, ilgisizler uzak.
- **Hizalama:** sayfadaki bütün kartların sol kenarı başlığın sol kenarıyla aynı çizgide, sağ kenarı görünüm düğmesinin sağıyla aynı çizgide.
  Kart içinde başlık, çizim, liste ve düğme aynı iç kenara yaslanır. Rakamlar sağa, yazılar sola. Yan yana kartların üstü ve altı hizalı.
- **Izgara:** eş kolonlar (`.fv-izg`, `--n: 2|3|4`) ya da altın ikili (`.fv-altin`, 61,8 / 38,2). Bir satırda en çok 4 kart. Üç farklı enli kart yan yana gelmez.
- **Akan sayfa:** pano, özet, ayrıntı gibi sayfalar aşağı akar (`<Page flow>` ve `<Section>`); ekrana sığsın diye küçültülmez, hiçbir kart yarım görünüp içeride kaymaz.
  Yalnız uzun liste, harita, çizelge ve pano sütunları tam boydur ve içeride kayar; kaydıkları, son satırın kesilmesinden anlaşılır.
- **Satır yüksekliği:** tablo 52, sık tablo 46, iş listesi en az 56. Tabloda en çok 7 kolon; fazlası satıra basınca.
- **Kart içi:** en çok 3 kademe (başlık, ana değer, yardımcı). İki kenarlık iç içe girmez: kart içinde kart yerine ince çizgi ya da boşluk.
- **Boş yer kusur değildir**, ama yarım ekranlık boş kart kusurdur: içeriği az olan kart kısalır ya da komşusuyla birleşir.
- **Sözcük sayısı** (menü ve tablo hücresi hariç, 1440×900 ilk ekran): hedef 90, üst sınır 140. Ölçü: Tibot 138.

## 3. Her sayfada aynı iskelet

```
Başlık  kısa not                          Dışa aktar  [Ana düğme]  Görünüm ◐ ◑ ◒
Ara…   süzgeç  süzgeç                                          dönem / birim
● TYRO'nun tek cümlesi ............................................ [Düğme] ×
içerik
```

- **Başlık satırı** (`Page`): ad, en çok 4 sözcük not, sağda en çok bir ikincil ve bir ana düğme, en sağda **Görünüm** (en çok 3).
- **Süzgeç satırı** (`SiftBar`): solda arama, sonra en çok 3 süzgeç; fazlası "Daha fazla süzgeç" açılırında. Sağda dönem ya da birim.
  Görünüm değişince arama ve süzgeç kalır. Süzgeç varken "Temizle" görünür.
- **Kabuk** (`Shell`): kenar çubuğu 232, üst şerit 54 (kırıntı, veri seti, Sor ⌘K, ?, küre). Uygulama değişince bunların yeri ve boyu kıpırdamaz.
- **Mercek** (`Lens`): sağdan 400-480 px panel, telefonda alttan yaprak. Esc ve dışarı basmak kapatır, adres paylaşılabilir.
  Kaydın kendi sayfası varsa mercekte "Sayfasını aç".
- **Ayrıntı sayfası** (`Detail`): geri, künye, en çok 5 ölçü, sekmeler.
- **Ana düğme** siyah ve sayfada tektir. TYRO'nun düğmesi uygulama renginde. Satır içi düğmeler yumuşak.
- **Seçili öğe** her uygulamada aynı: açık renk dolgu + koyu yazı. Üstüne gelme: ince çerçeve ya da açık gri. Kart 2 px'ten fazla kalkmaz.
- **Köşe:** kart 18, iç kutu 13, düğme ve süzgeç hap. **Gölge** yalnız yüzen şeyde (mercek, menü, balon); kartta ince çerçeve.

## 4. Yazı ve rakam

- Yazı tipi **Onest**. Sayfa başlığı 26, bölüm 19, kart başlığı 15, gövde 14, tablo 13,5, yardımcı 13, en küçük **12**. Bundan küçük yazı yok (çizim içinde de).
- Kahraman rakam 44-72 (ağırlık 300-400), özet rakam 32, satır içi 14. Birim küçük ve soluk.
- Etiketler cümle düzeninde, BÜYÜK HARF yok. Üç noktayla kesilen ad ipucunda tam yazar; önemli ad kesilmez, kolon genişler.
- `1.204.560` · `%12,4` · `₺48,6 Mn` · `14,8 bin ton` · `12 Oca`. Uzun tire yerine virgül ya da nokta.

## 5. TYRO: yönlendirme ve öneri

- **Öneri şeridi** (`<Hint of={içgörü} />`, `Page`in `hint` alanı): küre + ne oldu ve ne yapmalı (tek cümle, en çok 14 sözcük) + tek düğme + kapat.
  Cümleye basınca konunun yeri aydınlanır, düğme işi yapar, "Geri al" bildirimi çıkar. İş bitince öneri kaybolur, sıradaki gelir.
  Sayfayla ilgili değilse şerit hiç görünmez. Boş övgü ("Her şey yolunda!") yazmaz.
- **Küre (sağ üst):** bütün önerileri sırayla ışıkla gezdirir. **?**: "Nasıl okunur?", sayfayı 3-5 adımda öğretir. **Sor (⌘K):** soru sorulur, cevap önce rakam ya da çizim.
- **Yerinde zekâ:** çözülebilen sorun satırında tek düğme ("Eren devralsın", "Tarihi kaydır"). Düğme ne yapacağını söyler, "Uygula" ya da "Tamam" demez.
- **Ön izleme:** para, tarih ya da kişi değiştiren işte önce → sonra gösterilir.

## 6. İpucu, boş durum, erişilebilirlik

- **İpucu** (`data-tip`): kısaltma, simge düğme, grafikteki nokta ve kesilen ad için. En çok 12 sözcük. Temel bilgi yalnız ipucunda durmaz.
- **Grafikler:** eksende birim, gerekli yerde doğrudan etiket, üstüne gelince değer, basınca o dilimin listesi. Çift eksen, pasta, üst üste ok demeti yok.
  Kategori renkleri (sıra sabit, renk körlüğü denetiminden geçti): açık `#0077b6 #c98500 #b02a63 #6552c9 #0d8a6a`, koyu `#2f93d6 #c08320 #d4568a #8674e6 #1f9f79`; 6. seri "Diğer".
- **Boş durum:** bir satır neden + tek düğme. Yüklenirken iskelet, dönen çark yok.
- **Erişilebilirlik:** yazıda karşıtlık en az 4,5, simge ve çizgide 3. Basılan yer en az 32×32, telefonda 40. Her denetimin adı var, sıra mantıklı, odak halkası görünür.
  Sürükleyerek yapılan her iş düğmeyle ya da klavyeyle de yapılır. Anlam yalnız renkle verilmez. %200 büyütmede taşma yok.
- **Telefon (390):** tek kolon, yatay kaydırma yalnız tabloda ve süzgeç satırında; alt çubuk içeriği örtmez; kolonlu pano tek tek kayar.

## 7. Uygulamalar ve ışıkları

| Uygulama | Işık | İmza görseli |
|---|---|---|
| tyro | leylak | Kadran: günüm nasıl geçecek |
| tyro Trade | okyanus `#0077b6` | Deniz ve kara haritası: sevkiyatlarım nerede |
| tyro Stock | yeşil `#0d8a6a` | Harita ve yaş: stok nerede yaşlanıyor |
| tyro Forecast | kehribar `#bd6a00` | Tahmin çizgisi ve tayf: önümüzdeki aylar |
| tyro Sign | mühür kırmızısı `#d4401f` | Gerçek boyda imza ve kart |
| tyro Project | iris `#6552c9` | Nakış: projenin konusu kumaşa işlenir |
| tyro Franchise | erguvan `#b02a63` | Kabartma Türkiye: bayi ağı |
| tyro admin | arduvaz `#46566e` | Yetki tablosu: kim neyi açabiliyor |

tyro admin bir ürün değil, ailenin ortak odasıdır: uygulama menüsünde değil, **her uygulamanın kişi menüsünde** "Yönetim paneli" satırıdır. Yetki, bakım ve
TYRO önerisi ayarı `tyro-brand/tyroYonetim.js`'te durur; uygulama listesi çizen her yer `openApps()` / `canOpen()` kullanır, kapalı uygulama açılırsa `tyroKapi.js` karşılar.

Koyu temada ışıklar açılır (`tyro-brand/productColors.js`); ışık dolu düğmenin yazısı orada koyu mürekkeptir.

## 8. Bitmeden önce bak

Şunlardan biri varsa iş bitmemiştir: ilk ekranda 140'tan çok sözcük · 12 px'ten küçük yazı · kenarı hizasız kart · içi yarım boş ya da yarım kesik kart ·
basınca bir şey olmayan satır ya da rakam · aynı rakam iki yerde farklı · üç noktayla kesilmiş önemli ad · üst üste binen yazı · koyu temada okunmayan renk ·
telefonda taşma · adı olmayan düğme · "örnek", "test", "lorem" · gerçeğe benzeyen firma, kişi ya da ürün adı.
