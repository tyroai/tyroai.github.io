// "Nasıl okunur?": açık görünüm için en çok 3 adım, her biri en çok 12 sözcük. Hedefler ekrandaki `data-light` adları (KONTRAT.md).
import { go } from "@tyro/ui"
import { view } from "@/state/index.js"

const LOOK = { at: "gorunum", text: "Aynı sayfa üç ayrı gözle: görünümü buradan değiştir." }, SIFT = { at: "suzgec", text: "Ara ve daralt; görünüm değişse de süzgeç kalır." }
const TOUR = {
  genel: { pano: [{ at: "rakam", text: "Rakama bas, arkasındaki sayfa açılsın." }, { at: "isler", text: "Bugünün işleri: düğme işi burada bitirir." }, LOOK], bugun: [{ at: "isler", text: "Önemliden başlar; biten iş listeden düşer." }, { at: "akis", text: "Ağda az önce olanlar." }, LOOK], degisim: [{ at: "kopru", text: "Yeşil gelen, kırmızı giden abonelik." }, { at: "buyuyen", text: "Büyüyen bayiler; yanında küçülenler." }, LOOK] },
  ag: { harita: [{ at: "suzgec", text: "Neye bakacağını seç; iller ona göre yükselir." }, LOOK], kabartma: [{ at: "ag-harita", text: "Her ışık bir bayi: boyu abonelik, parlaklığı büyüme." }, { at: "ag-zaman", text: "Geriye çek, ağ o güne dönsün.", action: { label: "24 ayı oynat", done: false, run: () => { setTimeout(() => go("ag", { gorunum: "kabartma", oynat: 1 }), 60) } } }], bolgeler: [{ at: "suzgec", text: "Bölgeler aynı ölçüyle yan yana." }, LOOK] },
  enler: { kursu: [{ at: "suzgec", text: "Kimi ve neye göre sıralayacağını seç." }, { at: "kursu", text: "İlk üç kürsüde; ada bas, sayfası açılsın." }, LOOK], tablo: [{ at: "tablo", text: "Başlığa bas, sıralama değişsin." }, LOOK], hareket: [{ at: "yukselen", text: "Önceki döneme göre en çok yükselenler ve düşenler." }, LOOK] },
  bayiler: { liste: [SIFT, { at: "liste", text: "Satıra bas, bayinin sayfası açılsın." }, LOOK], kartlar: [{ at: "kartlar", text: "Tente durumunu, vitrin en çok sattığı üç ürünü gösterir." }, LOOK], harita: [{ at: "harita", text: "Haritayla yandaki liste birlikte hareket eder." }, LOOK] },
  musteriler: { liste: [SIFT, { at: "liste", text: "Satıra bas, özeti yanda açılsın." }, LOOK], sektorler: [{ at: "sektorler", text: "Koyu kare: o sektörde çok satan ürün." }, LOOK], cihazlar: [{ at: "park", text: "Sessiz cihaz sayısına bas, liste ona göre süzülsün." }, LOOK] },
  urunler: { vitrin: [{ at: "vitrin", text: "Ürüne bas, müşterileri ve fiyatı açılsın." }, LOOK], bayiler: [{ at: "matris", text: "Kesik çizgili kare ağ ortalamasının altında: satış fırsatı." }, LOOK], fiyat: [{ at: "fiyat-egri", text: "Sürgüyü kaydır, sonucu gör; beğenirsen düğmeyle dene." }, LOOK] },
  adaylar: { hat: [{ at: "kolonlar", text: "Kartı sürükle, aday öbür adıma geçsin." }, LOOK], liste: [{ at: "aday-liste", text: "Birkaçını seç, birlikte ilerlet." }, LOOK], harita: [{ at: "aday-harita", text: "Koyu il boş pazar; noktalar adaylar." }, LOOK] },
  yenileme: { takvim: [{ at: "takvim", text: "Her kare bir gün: çubuk uzadıkça tutar büyür." }, { at: "gun", text: "Seçtiğin günün müşterileri burada." }, LOOK], liste: [{ at: "liste", text: "Birkaçını seç, tek seferde hatırlat." }, LOOK], pano: [{ at: "kolonlar", text: "Kartı sürükle: hatırlatıldı ya da yenilendi." }, LOOK] },
  hakedis: { tablo: [{ at: "hakedis-tablo", text: "Kutuları seç ya da hepsini tek düğmeyle onayla." }, LOOK], adimlar: [{ at: "hakedis-adim", text: "Hakediş kimde bekliyor; sürükle, öbür adıma geçsin." }, LOOK], dokum: [{ at: "hakedis-dokum", text: "Soldan sağa: paylar eklenir, kesintiler düşer." }, LOOK] },
  tahsilat: { liste: [SIFT, { at: "tahsilat-liste", text: "Satıra bas, fişi açılsın." }, LOOK], aylar: [{ at: "tahsilat-ay", text: "Aya bas; kısa çizgi geçen yılın aynı ayı." }, { at: "ay-kart", text: "Ayın içi: ürün, bayi, ödeme yolu." }, LOOK], gunler: [{ at: "tahsilat-gun", text: "Her kare bir gün; bas, o günün ödemeleri gelsin." }, LOOK] },
}
/** Bayi ya da müşteri sayfasındayken sekmeleri, listedeyken açık görünümü anlat */
export const tourOf = (page, look) => {
  const open = /^#?\/?(bayiler|musteriler|urunler)\/[^?]+/.test(window.location.hash) || (page === "bayiler" && view.get().dealer)
  return open ? [{ at: "olculer", text: "Son durum: rakama bas, arkasındaki liste açılsın." }, { at: "sekmeler", text: "Ayrıntı sekmelerde; geri tuşu listeye döner." }] : TOUR[page]?.[look] ?? Object.values(TOUR[page] ?? {})[0] ?? []
}
