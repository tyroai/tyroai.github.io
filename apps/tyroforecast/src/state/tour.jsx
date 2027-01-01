// "Nasıl okunur?": her görünüm kendini anlatır. Adım başına bir cümle (en çok 12 sözcük), ışık anlatılan yerde.
// at: data-light ya da lightTarget adı (KONTRAT.md, Işık hedefleri)
import { fixesOf } from "./exam.js"
import { SCREENS } from "./views.js"

const VIEW = { at: "gorunum", text: "Aynı bilgi üç biçimde. İstediğini seç, süzgeçlerin aynı kalır." }
const TOUR = {
  "ufuk.aylar": () => [{ at: "gelecek", text: "Turuncu tahmin, gri geçen yıl, koyu çizgi hedef. Aya dokun." }, { at: "ay", text: "Seçtiğin ayın açığı hangi aileden geliyor, burada." }, { at: "isler", text: "TYRO'nun önerdiği işler. Tek dokunuşla yapılır, geri alınır." }],
  "ufuk.pano": () => [{ at: "rakam", text: "Yılın dört rakamı; ok geçen yıla göre." }, { at: "gelecek", text: "Koyu çizgi gerçekleşen, turuncu tahmin, kesikli hedef." }, { at: "raf", text: "Başlığa dokun, sırala. Satıra dokun, ayrıntısı açılsın." }],
  "ufuk.yol": () => [{ at: "gelecek", text: "Geçen yıldan hedefe basamaklar: ne artırdı, ne azalttı." }, { at: "isler", text: "Kalan açığı kapatacak işler." }],
  "urunler.liste": () => [{ at: "liste", text: "Başlığa dokun, sırala. Satıra dokun, özeti yanda açılsın." }, { at: "ozet", text: "Seçtiğin ürünün kısa özeti." }],
  "urunler.raf": (w) => [{ at: `urun-${[...w.products("lira", 12)].sort((a, b) => b.value - a.value)[0].code}`, text: "Her kart bir ürün: satış, yön ve hedefi." }],
  "urunler.harita": () => [{ at: "harita", text: "Sağdaki hızlanıyor, yukarıdaki gelecek dönem büyüyor. Resmin boyu satışı." }],
  "nedenler.tayf": () => [{ at: "ufuk", text: "Cam, tahmini nedenlerine ayırır: her renk bir neden." }, { at: "nedenler", text: "Bir nedene dokun, yalnız onun ışığı kalsın." }],
  "nedenler.aylar": () => [{ at: "ufuk", text: "Çizginin üstü artıran, altı azaltan nedenler. Aya dokun." }, { at: "nedenler", text: "Seçtiğin ayın nedenleri, büyükten küçüğe." }],
  "nedenler.tablo": () => [{ at: "ufuk", text: "Her nedenin her aydaki payı. Koyu renk büyük etki." }],
  "mevsim.isi": () => [{ at: "one-cikan", text: "Koyu kutu o ailenin güçlü ayı. Aileye dokun, ürünleri açılsın." }],
  "mevsim.saat": () => [{ at: "cark", text: "Yıl bir saat: dışa taşan ay çok satar." }, { at: "one-cikan", text: "Seçtiğin ayda öne çıkan ürünler." }],
  "mevsim.takvim": () => [{ at: "yillar", text: "Sezonlar, bayramlar ve kampanyalar tek takvimde. Kampanyaya dokun, düzenle." }, { at: "hazirlik", text: "Sezondan önce yapılacaklar. Bitince işaretle." }],
  "senaryolar.yan": () => [{ at: "senaryolar", text: "Her kart bir senaryo. Karta dokun, nedenini altta gör." }],
  "senaryolar.deneme": () => [{ at: "kollar", text: "Ayarı kaydır, sonuç yanında anında değişsin. Beğenirsen kaydet." }],
  "senaryolar.cetvel": () => [{ at: "senaryolar", text: "Çubuk olası aralık, nokta beklenen, kesikli çizgi hedef." }],
  "plan.defter": () => [{ at: "defter", text: "Hücreye bas ve yaz. Kırmızı hücre hedefin altında, kilitli ay oynamaz." }],
  "plan.kart": () => [{ at: "ay", text: "Her kart bir ay; siyah çizgi hedefi. Dokun, aileleri yanda açılsın." }],
  "plan.onay": () => [{ at: "zincir", text: "Plan bu kişilerden sırayla geçer; son onayda aylar kilitlenir." }],
  "isabet.tahta": (w) => { const [fix] = fixesOf(w); return [{ at: "hedef", text: "Ortaya yakın ok isabetli; sağa kaçan fazla, sola kaçan eksik." }, fix && { at: `ok-${fix.code}`, text: "Turuncu ok hep aynı yana kaçıyor. Ortaya çek ya da düzelt." }, { at: "sinavlar", text: "Önce düzeltilecek ürünler. Satıra dokun, oku tahtada yansın." }] },
  "isabet.karsi": () => [{ at: "sinavlar", text: "Yüze yakın sayı iyi tahmin. Ürüne dokun, yılını gör." }],
  "isabet.denge": () => [{ at: "siralama", text: "Sola uzayan eksik, sağa uzayan fazla tahmin edilen ürün." }, { at: "isler", text: "Düzeltilince en çok kazanacak ürünler." }],
}
/** look: sayfanın açık görünümü */
export const tourOf = (page, w, look) => [...(TOUR[`${page}.${look ?? SCREENS[page]}`]?.(w) ?? []), VIEW].filter(Boolean)
