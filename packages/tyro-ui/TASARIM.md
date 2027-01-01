# tyro tasarım dili: "Işık"

tyro, yerli bir yapay zekâ SaaS ekosistemi. Uygulamaların ortak fikri tek cümle: **bir küre, yedi ışık.**
Logodaki siyah küre TYRO'nun kendisi. Her uygulama aynı kürenin başka renkte ışığı altında açılır.

Kullanıcının (ürün sahibi) sözleri, tartışmasız kural:
- "sakın yazı doldurma böyle"
- "görsel olarak göstermeliyiz anlaşılır şekilde; yazılar yardımcı olarak ya da tooltip olarak ya da insight olarak,
  tip ya da zarif ipuçları, mentörlükler için olabilir"
- "sanatsal, cool, kullanıcı deneyimi yüksek, premium UI ve UX"
- "eski tasarımlardan ya da mevcutlardan etkilenme"
- "tasarım tarzı olarak tüm uygulamalar uyumlu olmalı"
- "lütfen slop veya flat düşünmeden ilerleyelim": şablon gibi duran, her yerde görülen yapay zekâ işi arayüz olmayacak; düz, derinliksiz olmayacak.

## 1. İlkeler

1. **Görsel anlatır.** Her uygulamanın bir *enstrümanı* var: ana soruyu tek bakışta cevaplayan, dokunulabilen, canlı çizim.
   Kart ızgarası, dört KPI kutusu, koyu gradyanlı karşılama bandı YOK.
2. **Yazı yardımcıdır.** İlk ekranda (menü ve tablo hücreleri hariç) en çok **40 sözcük**. Etiket en çok 3 sözcük.
   Başlık altına açıklama, bölüm altına alt yazı, "Burada şunları yapabilirsiniz" yok. Açıklama ipucunda, mercekte ya da
   TYRO'nun ışığında; istenince.
3. **Küre şimdidir.** Zaman ekseni olan her görselde bugünü küçük siyah küre gösterir. Kürenin sağı gelecek, ışık oraya düşer.
4. **Işık anlam taşır.** Uygulamanın rengi yalnız üç şeyde: seçili olan, gelecek/tahmin olan, TYRO'nun gösterdiği. Süs için renk yok.
   Gerisi mürekkep (siyah), kâğıt (beyaz) ve ince çizgi.
5. **Kutu değil, çizgi.** Bölümleri boşluk ve ince çizgi ayırır. Kart yalnız eline alıp taşıyabileceğin *nesne* içindir
   (bir imza, bir kartvizit, bir bayi, bir görev).
6. **Rakam büyük ve hafif.** Kahraman rakam 56-84 px, ağırlık 300-360, sıkı aralık; birimi küçük ve soluk. Yanında cümle değil, küçük bir fark işareti.
7. **Sahnede kal.** Tıklanan her şey sağdan *mercek* olarak açılır, sahne canlı kalır. Tam ekran modal ve sayfa sayfa gezdirme yok.
8. **Her hareketin nedeni var.** Çizim şimdiden dışa doğru bir kez çizilir; rakam döner; mercek kayar. Sürekli dönen, yanıp sönen şey yok
   (kürenin göz kırpması ve düşünürken kenarındaki ışığın soluk alması hariç). `prefers-reduced-motion` uyulur.
9. **TYRO gösterir, anlatmaz.** Yapay zekâ bir metin kutusu değil: *ışık tutar*. Öneri = ilgili yeri aydınlat + tek satır (en çok 12 sözcük) + tek düğme + geri al.
10. **Her rakam sorgulanabilir.** Rakama basınca "Neden?": formülü ve kaynağı küçük bir çizimle.

## 2. Sayfa anatomisi

```
┌ kenar 232 ┐┌ kâğıt (8 px boşluk, 16 px köşe) ─────────────────────────┐
│ tyro●ad  ⇄ ││ ◧  Uygulama › Sayfa                     ⌘K Sor   ?  ●  │ 54 px
│ menü 34 px ││                                                        │
│            ││  SAHNE: enstrüman, kutusuz, kâğıdın kenarına kadar     │
│            ││  sol üstte kahraman rakam; altta ortada DOK (cam hap)  │
│            ││                                              ● TYRO    │
│            ││  RAF / DEFTER: altta nesneler ya da tablo              │
│ kişi       ││                                            │ MERCEK    │
└────────────┘└────────────────────────────────────────────┴───────────┘
```

- **Sahne** (`Stage`): ilk görünümün %55-65'i. Üstünde başlık yok; ne olduğu görselden belli.
- **Dok** (`Dock`): sahnenin altında yüzen cam hap: zaman aralığı, katman, görünüm. Filtreler burada, üstte form satırı yok.
- **Mercek** (`Lens`): sağdan 400 px panel; mobilde alttan yaprak. Önce çizim, sonra rakam, en altta eylem.
- **Raf** (`Shelf`): yatay nesne şeridi. **Defter** (`Ledger`): ince çizgili tablo.
- **Işık** (`Spotlight`): TYRO bir ya da birkaç hedefi aydınlatır, gerisi söner; yanında tek satır ve düğme. İçgörüler, ilk kullanım turu ve
  "Nasıl okunur?" aynı mekanizma.
- **Sor** (`Ask`, ⌘K): tek çubuk: gezin, bul, komut ver, soru sor. Cevap önce çizim ya da rakam; "Göster" sahnede ışık tutar.
- Mobil: altta 4 hedef + ortada küre, yalnız etkin hedefin adı yazar. Logonun altında sayfanın adı; basınca bütün sayfalar.
  Sahne dikey kurulur, yatay kaydırma yok. İpuçları parmakla da açılır (rakamda dokunuş, düğmede basılı tutma).
- Tablet ve alçak pencere: kenar çubuğu 64 px; açılınca cam olarak sayfanın üstüne gelir. Dar çubukta küre uygulama menüsünü açar.

## 3. Derinlik ve malzeme

Zemin düzdür: kenar çubuğu açık gri, sayfa beyaz (koyu temada düz koyu). Renk zeminde değil, yalnız verinin ve nesnenin üstündedir. Gölgeler **sol üstten** gelen tek ışığa uyar.

| Malzeme | Nerede | Nasıl |
|---|---|---|
| Kâğıt | sayfa zemini | düz beyaz (koyu temada düz koyu), renk geçişi yok; altta ince ortam gölgesi |
| Cam | dok, mercek, menü, ipucu | bulanık arka plan, üst iç kenarda parlama, ince çizgi, katmanlı gölge |
| Nesne | kart, imza, pul, kişi | kalınlığı var: üst kenar açık, alt kenar koyu, temas gölgesi; üstüne gelince 2-4 px kalkar, ışık yüzeyinde kayar |
| Oyuk | kaydırıcı yolu, bölmeli seçici, arama | içe gölge; seçili parça oyuğun içinden kabarır |
| Işık | tahmin, seçim, TYRO | düz renk: çizgi, dolgu ya da ince çerçeve. Hale, parıltı, ışık havuzu ve renk geçişli zemin YOK (Cenk, 1 Ocak 2027: "mesh renk dağılımını hepsinden kaldıralım") |
| Küre | TYRO | camsı siyah, uygulamanın ışığını kenarında yansıtır, gözleri imleci izler |

Enstrümanlar derinlikle çizilir: iplikler birbirinin altından üstünden geçer ve gölge bırakır, ışık demeti yüzlerce ince telden oluşur,
harita kabartmadır, su yükselip alçalır. Derinlik süs değil: önem, yakınlık ve belirsizlik anlatır.

**Slop denetimi** (biri varsa yeniden tasarla): başka bir ürünün ekran görüntüsüyle değiştirsen fark edilmiyorsa; ızgaraya dizilmiş eş kartlar;
her kartın sol üstünde renkli simge kutusu; anlamı olmayan degrade; aynı bilgiyi iki kez söyleyen etiket; tıklanınca bir şey yapmayan öğe;
gerçekçi olmayan yuvarlak rakamlar; "örnek", "test", "lorem"; her yerde aynı köşe yarıçapı ve aynı gölge.

## 4. Uygulamalar ve ışıkları

| Uygulama | Işık | Enstrüman (ana soru) |
|---|---|---|
| tyro | leylak | Kadran: günüm nasıl geçecek |
| tyro Trade | okyanus `#0077b6` | Seferler zamanda çizgi: gemilerim nerede bekliyor |
| tyro Stock | yeşil `#0d8a6a` | Harita ve yaş: stok nerede yaşlanıyor |
| tyro Forecast | kehribar `#bd6a00` | Ufuk: kürenin ışığı olası gelecekler |
| tyro Sign | mühür kırmızısı `#d4401f` | Masa: kimliğim her yüzeyde |
| tyro Project | iris `#6552c9` | Tezgâh: kim neyi ne zaman dokuyor |
| tyro Franchise | erguvan `#b02a63` | Ağ: bayi ağı nerede nefes alıyor |

Kategori renkleri (sıra sabit, renk körlüğü denetiminden geçti):
açık `#0077b6 #c98500 #b02a63 #6552c9 #0d8a6a`, koyu `#2f93d6 #c08320 #d4568a #8674e6 #1f9f79`.
Koyu temada ışıklar açılır (`tyro-brand/productColors.js` ile aynı tonlar); ışık dolu düğmenin yazısı orada beyaz değil koyu mürekkeptir,
bütün ışıklarda karşıtlık en az 4,5.
Sıradaki 6. seri "Diğer" (gri) olur. Durum renkleri ayrı: iyi, dikkat, sorun; hep simge ya da etiketle birlikte.

## 5. Yazı

- Yazı tipi: **Onest** (y harfi logodaki y ile aynı kuruluşta; Türkçe ve ₺ tam). Rakamlar tablo hizalı.
- Gövde 13.5 px, etiket 12 px, küçük 11 px; sayfa başlığı yok, kırıntı yeter. BÜYÜK HARFLİ etiket yok.
- Dil: kısa, etken, günlük Türkçe. Sistem ve teknoloji adı, jargon, ünlem yok. Uzun tire yerine virgül ya da nokta.
- Sayı biçimi: `1.204.560`, `%12,4`, `₺48,6 Mn`, `14,8 bin ton`; tarih `12 Oca`.

## 6. Yasaklar

Mor-mavi gradyan bant, cam üstüne cam, renkli kare içinde simge, her karta gölge, "Hoş geldiniz" başlığı, dört KPI kartı,
pasta grafik, çift eksen, dönen yükleme, uzun form, tam ekran modal, "AI destekli" rozeti, emoji, dolgu metni.
