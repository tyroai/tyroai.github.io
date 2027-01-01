// "?" turu: açık görünüm için en çok 3 adım, her biri en çok 12 sözcük. Hedefler ekrandaki data-light adları.
const LOOK = { at: "gorunum", text: "Aynı sayfa üç ayrı gözle: görünümü buradan değiştir." }, SIFT = { at: "suzgec", text: "Ara ve daralt; görünüm değişse de süzgeç kalır." }
const TOUR = {
  genel: { pano: [{ at: "sirtlar", text: "Her sırt bir uygulama: koyu tepe bugün, soluk tepe her gün." }, { at: "isler", text: "Bekleyen işler: düğme işi burada bitirir." }, LOOK], uygulamalar: [{ at: "kartlar", text: "Karta bas, o uygulamaya kimlerin girdiğini gör." }, LOOK], kisiler: [{ at: "zaman", text: "Her satır bir kişinin günü; renk, açtığı uygulama." }, LOOK] },
  kullanicilar: { liste: [SIFT, { at: "liste", text: "Birkaç kişi seç, tek seferde rol ver." }, LOOK], birimler: [{ at: "birimler", text: "Yeşil nokta şu an içeride demek; yüze bas." }, LOOK], kartlar: [{ at: "kartlar", text: "Soluk işaret, kişinin açamadığı uygulama." }, LOOK] },
  yetkiler: { tablo: [{ at: "talepler", text: "Bekleyen talebi burada onayla." }, { at: "tablo", text: "Hücreye bas, düzeyi değiştir; birim satırı hepsini değiştirir." }, LOOK], uygulamalar: [{ at: "uygulama", text: "Bu uygulamayı kim görür, kim yönetir; buradan bakıma alınır." }, LOOK], roller: [{ at: "roller", text: "Rolü değiştir, önce kaç kişinin etkileneceğini gör." }, LOOK] },
  organizasyon: { sema: [{ at: "sema", text: "Yüz kümesine bas, dal açılsın; kişiyi sürükle, başka yöneticiye bağla." }, LOOK], sirketler: [{ at: "sirketler", text: "Şirket, ofis, birim: soldan sağa iner. Ada bas, değiştir." }, { at: "birimler", text: "Birime yeni gelen bu rolle başlar." }, LOOK], liste: [{ at: "liste", text: "Taşı düğmesi kişiyi başka yöneticiye bağlar." }, LOOK] },
  oturumlar: { liste: [SIFT, { at: "liste", text: "Satıra bas: nereden girdi, o gün başka ne açtı." }, LOOK], yogunluk: [{ at: "izgara", text: "Büyük daire kalabalık saat; bas, girişleri gelsin." }, LOOK], cihazlar: [{ at: "harita", text: "Turuncu halka: o şehirden şüpheli giriş geldi." }, LOOK] },
  hatalar: { liste: [SIFT, { at: "liste", text: "Aynı hata tek satır; düğme en boş kişiye verir." }, LOOK], gunler: [{ at: "gunler", text: "Güne bas, o gün olanlar altta açılsın." }, LOOK], uygulamalar: [{ at: "kartlar", text: "Yüz oturumda kaç hata: küçük sayı sağlam uygulama." }, LOOK] },
  ayarlar: { genel: [{ at: "varsayilan", text: "Veri setini seç, bütün uygulamalar o sektörle açılır." }, { at: "demo", text: "Karışan uygulamayı başa döndür; geri alınır." }, LOOK], uygulamalar: [{ at: "uygulamalar", text: "Anahtarı kapat, uygulama bakıma girsin." }, LOOK], gecmis: [{ at: "gecmis", text: "Kim, neyi, neyden neye değiştirdi." }, LOOK] },
}
export const tourOf = (page, look) => {
  const open = /^#?\/?(kullanicilar|hatalar)\/[^?]+/.exec(window.location.hash)?.[1]
  if (open === "kullanicilar") return [{ at: "erisim", text: "Düzeye bas, erişimi değişsin; nokta rolünden farklı demek." }, { at: "baglilik", text: "Yukarıdan aşağı: kime bağlı, kim ona bağlı." }]
  if (open === "hatalar") return [{ at: "ne", text: "Hataya giden son adımlar, günlük dille." }, { at: "zaman", text: "Her yüz bir kez: hangi gün, saat kaçta." }]
  return TOUR[page]?.[look] ?? Object.values(TOUR[page] ?? {})[0] ?? []
}
