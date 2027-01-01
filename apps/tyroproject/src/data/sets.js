// Veri setleri: ana uygulamadaki yedi setin proje yüzü. Her sektörde yedi proje o işe göre adlanır; veri, fatura, bütçe gibi her şirkette olan işler kalır.
// Hepsi kurgu: ad, tarih ve tutar hiçbir gerçek plandan gelmez. Seçim bütün tyro uygulamalarında ortaktır (`demo-dataset`).
import { rng, slug } from "@tyro/ui"
import { datasetId } from "@tyro/world/datasets.js"

/** tohumdaki proje → [yeni ad, taşlar, görevler, satın almalar, erteleme nedeni]; sıra ve sayı tohumdakiyle aynı */
const P = (name, stones, tasks, buys, why) => ({ name, stones: stones.split(", "), tasks: tasks.split(", "), buys: buys?.split(", "), why })
const PORTAL = "Sunucu ve lisans, Güvenlik sınaması", ROBOT = "İki robot kirası, Zemin işareti, İkinci dönem kira", CAMERA = "Kamera ve ışık"

const SETS = {
  ana: {},
  "beyaz-esya": { turn: 2, draw: 23, buy: 1.15, projects: {
    "bayi-portali": P("Servis portalı", "İhtiyaç listesi, Ekranlar onaylı, Pilot sürüm, Pilot servisler, Portal açılışı", "Servis görüşmeleri, Arıza kaydı haritası, Randevu ve parça ekranları, Pilot servislerle deneme, Arıza kaydı, Yedek parça siparişi, Garanti sorgusu, Tek oturum, Yük sınaması, 12 pilot servis, Servis eğitimi, Açılış duyurusu", `${PORTAL}, Servis tanıtımı`, "Garanti sorgusu kapsama girdi"),
    "saha-uygulamasi": P("Montaj uygulaması", "Usta günlüğü, Akış onaylı, Çevrimdışı sürüm, 10 montaj ekibi, Bütün ekipler", "Beş gün montajda, Kurulum formu, Rota ekranı, Tek elle kullanım, Çevrimdışı kayıt, Fotoğraflı teslim, Parça aktarımı, 10 ekiple deneme, Bölge eğitimleri, Cihaz dağıtımı"),
    "renk-asistani": P("Arıza sesi asistanı", "Ses soruları, 300 arıza kaydı, Asistan dinliyor, Ustalar deniyor, Bütün servislerde", "Servis gözlemi, Ses kayıtları, Arıza kodu eşleme, Sesten arıza, Parça önerisi, Model eşleme, 20 usta ile deneme, Usta rehberi", "Kayıt seti, Mikrofon alımı", "Gürültülü kayıtlar ayıklandı"),
    "depo-robotu": P("Yedek parça robotu", "Koridor seçimi, Yerleşim planı, İki robot hatta, Gece vardiyası, Devam kararı", "Koridor ölçümü, Güvenlik bölgesi, Parça rafı eşleme, Şarj noktası, Stok bağlantısı, Gece vardiyası denemesi, Hız karşılaştırması, Karar dosyası", ROBOT),
    "sevkiyat-ekrani": P("Montaj hattı ekranı", "Hat gözlemi, Büyük ekran taslağı, Canlı veri, Tek hat, Altı hat", "Hat gözlemi, Uzaktan okunur taslak, İstasyon sırası, Duruş nedeni, Tek hatta deneme, Kalan beş hat"),
    "kutu-kamerasi": P("Kapak hizası kamerası", "Hata türleri, Hat köşesi, Kamera ayırt ediyor, Bir vardiya, Montaj hattında", "Hatalı kapak arşivi, Işık denemesi, Hiza sapması, Çizik kontrolü, Bir vardiya deneme, Hat kurulumu", CAMERA),
    "recete-arsivi": P("Kılavuz arşivi", "Kâğıt envanteri, Arama taslağı, 3.100 kılavuz içeride, Teknik onay, Arşiv açıldı", "Kâğıt envanteri, Tarama ve eşleme, Teknik onay"),
  } },
  teknoloji: { turn: 5, draw: 9, buy: 0.85, projects: {
    "bayi-portali": P("İş ortağı portalı", "İhtiyaç listesi, Ekranlar onaylı, Pilot sürüm, Pilot ortaklar, Portal açılışı", "İş ortağı görüşmeleri, Lisans akışı haritası, Lisans ve fatura ekranları, Pilot ortaklarla deneme, Lisans yenileme, Fatura ekranı, Fırsat kaydı, Tek oturum, Yük sınaması, 12 pilot ortak, Ortak eğitimi, Açılış duyurusu", `${PORTAL}, Ortak tanıtımı`, "Fırsat kaydı kapsama girdi"),
    "saha-uygulamasi": P("Yerinde destek uygulaması", "Destek günlüğü, Akış onaylı, Çevrimdışı sürüm, 10 teknisyen, Bütün ekip", "Beş gün destekte, Ziyaret formu, Rota ekranı, Tek elle kullanım, Çevrimdışı kayıt, Fotoğraflı rapor, Cihaz aktarımı, 10 teknisyenle deneme, Bölge eğitimleri, Cihaz dağıtımı"),
    "renk-asistani": P("Kod inceleme asistanı", "Hata soruları, 300 örnek inceleme, Asistan yorum yazıyor, Ekipler deniyor, Bütün ekiplerde", "Ekip gözlemi, Örnek incelemeler, Kural eşleme, Koddan uyarı, Düzeltme önerisi, Dil eşleme, 20 geliştiriciyle deneme, Ekip rehberi", "Örnek etiketleme, Hesaplama kredisi", "Örnekler yeniden etiketlendi"),
    "depo-robotu": P("Sunucu odası robotu", "Oda seçimi, Yerleşim planı, İki robot odada, Gece vardiyası, Devam kararı", "Oda ölçümü, Güvenlik bölgesi, Kabin eşleme, Şarj noktası, Envanter bağlantısı, Gece vardiyası denemesi, Hız karşılaştırması, Karar dosyası", ROBOT),
    "sevkiyat-ekrani": P("Nöbet ekranı", "Nöbet gözlemi, Büyük ekran taslağı, Canlı veri, Tek ekip, Altı ekip", "Nöbet gözlemi, Uzaktan okunur taslak, Uyarı sırası, Çözüm süresi, Tek ekipte deneme, Kalan beş ekip"),
    "kutu-kamerasi": P("Kart dizgi kamerası", "Hata türleri, Hat köşesi, Kamera ayırt ediyor, Bir vardiya, Dizgi hattında", "Hatalı kart arşivi, Işık denemesi, Lehim boşluğu, Eksik parça, Bir vardiya deneme, Hat kurulumu", CAMERA),
    "recete-arsivi": P("Mimari karar arşivi", "Belge envanteri, Arama taslağı, 1.900 karar içeride, Mimar onayı, Arşiv açıldı", "Belge envanteri, Aktarma ve eşleme, Mimar onayı", "Aktarma hizmeti"),
  } },
  tarim: { turn: 7, draw: 17, buy: 0.95, projects: {
    "bayi-portali": P("Üretici portalı", "İhtiyaç listesi, Ekranlar onaylı, Pilot sürüm, Pilot üreticiler, Portal açılışı", "Üretici görüşmeleri, Tohum siparişi haritası, Sepet ve ekstre ekranları, Pilot üreticilerle deneme, Sipariş servisi, Hasat takvimi, Kampanya rafı, Tek oturum, Yük sınaması, 12 pilot üretici, Üretici eğitimi, Açılış duyurusu", `${PORTAL}, Üretici tanıtımı`, "Hasat takvimi kapsama girdi"),
    "saha-uygulamasi": P("Tarla ziyareti uygulaması", "Tarla günlüğü, Akış onaylı, Çevrimdışı sürüm, 10 mühendis, Bütün bölgeler", "Beş gün tarlada, Ziyaret formu, Parsel ekranı, Eldivenle kullanım, Çevrimdışı kayıt, Fotoğraflı ziyaret, Öneri aktarımı, 10 mühendisle deneme, Bölge eğitimleri, Cihaz dağıtımı"),
    "renk-asistani": P("Yaprak hastalığı asistanı", "Hastalık soruları, 300 yaprak fotoğrafı, Asistan tanıyor, Üreticiler deniyor, Bütün bayilerde", "Sera gözlemi, Yaprak fotoğrafları, Hastalık kartı eşleme, Fotoğraftan hastalık, Bakım önerisi, Bitki eşleme, 20 üreticiyle deneme, Bayi köşesi", "Fotoğraf çekimi, Yaprak ölçer", "Bulutlu çekimler ayıklandı"),
    "depo-robotu": P("Fide taşıma robotu", "Sera seçimi, Yerleşim planı, İki robot serada, Gece vardiyası, Devam kararı", "Koridor ölçümü, Güvenlik bölgesi, Tezgâh eşleme, Şarj noktası, Stok bağlantısı, Gece vardiyası denemesi, Hız karşılaştırması, Karar dosyası", ROBOT),
    "sevkiyat-ekrani": P("Kantar ekranı", "Kantar gözlemi, Büyük ekran taslağı, Canlı veri, Tek kantar, Altı kantar", "Kantar gözlemi, Uzaktan okunur taslak, Araç sırası, Nem ölçümü, Tek kantarda deneme, Kalan beş kantar"),
    "kutu-kamerasi": P("Tohum ayıklama kamerası", "Hata türleri, Hat köşesi, Kamera ayırt ediyor, Bir vardiya, Eleme hattında", "Bozuk tohum arşivi, Işık denemesi, Kırık tane, Yabancı madde, Bir vardiya deneme, Hat kurulumu", CAMERA),
    "recete-arsivi": P("Toprak analizi arşivi", "Rapor envanteri, Arama taslağı, 2.600 analiz içeride, Laboratuvar onayı, Arşiv açıldı", "Rapor envanteri, Tarama ve eşleme, Laboratuvar onayı"),
  } },
  otomotiv: { turn: 1, draw: 1, buy: 1.25, projects: {
    "bayi-portali": P("Yetkili satıcı portalı", "İhtiyaç listesi, Ekranlar onaylı, Pilot sürüm, Pilot satıcılar, Portal açılışı", "Satıcı görüşmeleri, Araç siparişi haritası, Sepet ve stok ekranları, Pilot satıcılarla deneme, Sipariş servisi, Takas değerleme, Kampanya rafı, Tek oturum, Yük sınaması, 12 pilot satıcı, Satıcı eğitimi, Açılış duyurusu", `${PORTAL}, Satıcı tanıtımı`, "Takas değerleme kapsama girdi"),
    "saha-uygulamasi": P("Yol yardım uygulaması", "Yol günlüğü, Akış onaylı, Çevrimdışı sürüm, 10 çekici, Bütün filo", "Beş gün yolda, Olay formu, Rota ekranı, Tek elle kullanım, Çevrimdışı kayıt, Fotoğraflı teslim, Servis aktarımı, 10 çekiciyle deneme, Bölge eğitimleri, Cihaz dağıtımı"),
    "renk-asistani": P("Hasar tespit asistanı", "Hasar soruları, 300 hasar fotoğrafı, Asistan yorumluyor, Eksperler deniyor, Bütün servislerde", "Servis gözlemi, Hasar fotoğrafları, Parça listesi eşleme, Fotoğraftan hasar, Onarım önerisi, Model eşleme, 20 eksperle deneme, Servis köşesi", "Fotoğraf çekimi, Boya ölçer", "Gece çekimleri eksikti"),
    "depo-robotu": P("Lastik deposu robotu", "Koridor seçimi, Yerleşim planı, İki robot hatta, Gece vardiyası, Devam kararı", "Koridor ölçümü, Güvenlik bölgesi, Lastik rafı eşleme, Şarj noktası, Stok bağlantısı, Gece vardiyası denemesi, Hız karşılaştırması, Karar dosyası", ROBOT),
    "sevkiyat-ekrani": P("Atölye ekranı", "Atölye gözlemi, Büyük ekran taslağı, Canlı veri, Tek lift, Altı lift", "Atölye gözlemi, Uzaktan okunur taslak, Araç sırası, Kalan iş süresi, Tek liftte deneme, Kalan beş lift"),
    "kutu-kamerasi": P("Boya kabini kamerası", "Hata türleri, Kabin köşesi, Kamera ayırt ediyor, Bir vardiya, Boya hattında", "Hatalı panel arşivi, Işık denemesi, Boya akması, Toz izi, Bir vardiya deneme, Hat kurulumu", CAMERA),
    "recete-arsivi": P("Onarım kılavuzu arşivi", "Kâğıt envanteri, Arama taslağı, 5.400 sayfa içeride, Teknik onay, Arşiv açıldı", "Kâğıt envanteri, Tarama ve eşleme, Teknik onay"),
  } },
  "gida-icecek": { turn: 4, draw: 10, buy: 1.05, projects: {
    "bayi-portali": P("Restoran portalı", "İhtiyaç listesi, Ekranlar onaylı, Pilot sürüm, Pilot restoranlar, Portal açılışı", "Restoran görüşmeleri, Sipariş akışı haritası, Sepet ve ekstre ekranları, Pilot restoranlarla deneme, Sipariş servisi, Teslim saati seçimi, Kampanya rafı, Tek oturum, Yük sınaması, 12 pilot restoran, Restoran eğitimi, Açılış duyurusu", `${PORTAL}, Restoran tanıtımı`, "Teslim saati kapsama girdi"),
    "saha-uygulamasi": P("Raf ziyareti uygulaması", "Market günlüğü, Akış onaylı, Çevrimdışı sürüm, 10 temsilci, Bütün saha", "Beş gün markette, Raf formu, Rota ekranı, Tek elle kullanım, Çevrimdışı kayıt, Fotoğraflı raf, Sipariş aktarımı, 10 temsilciyle deneme, Bölge eğitimleri, Cihaz dağıtımı"),
    "renk-asistani": P("Tarif asistanı", "Tarif soruları, 300 tabak fotoğrafı, Asistan tarif veriyor, Şefler deniyor, Bütün menülerde", "Mutfak gözlemi, Tabak fotoğrafları, Malzeme eşleme, Fotoğraftan tarif, İçecek önerisi, Ürün eşleme, 20 şefle deneme, Menü köşesi", "Fotoğraf çekimi, Deneme mutfağı", "Işık koşulları eksikti"),
    "depo-robotu": P("Soğuk depo robotu", "Koridor seçimi, Yerleşim planı, İki robot hatta, Gece vardiyası, Devam kararı", "Koridor ölçümü, Güvenlik bölgesi, Soğuk raf eşleme, Şarj noktası, Stok bağlantısı, Gece vardiyası denemesi, Hız karşılaştırması, Karar dosyası", ROBOT),
    "sevkiyat-ekrani": P("Dolum hattı ekranı", "Hat gözlemi, Büyük ekran taslağı, Canlı veri, Tek hat, Altı hat", "Hat gözlemi, Uzaktan okunur taslak, Parti sırası, Dolum ilerlemesi, Tek hatta deneme, Kalan beş hat"),
    "kutu-kamerasi": P("Şişe kapağı kamerası", "Hata türleri, Hat köşesi, Kamera ayırt ediyor, Bir vardiya, Dolum hattında", "Hatalı kapak arşivi, Işık denemesi, Eğik kapak, Tarih baskısı, Bir vardiya deneme, Hat kurulumu", CAMERA),
    "recete-arsivi": P("Ürün tarifi arşivi", "Kâğıt envanteri, Arama taslağı, 2.300 tarif içeride, Laboratuvar onayı, Arşiv açıldı", "Kâğıt envanteri, Tarama ve eşleme, Laboratuvar onayı"),
  } },
  saglik: { turn: 6, draw: 23, buy: 0.9, projects: {
    "bayi-portali": P("Eczane portalı", "İhtiyaç listesi, Ekranlar onaylı, Pilot sürüm, Pilot eczaneler, Portal açılışı", "Eczane görüşmeleri, Sipariş akışı haritası, Sepet ve ekstre ekranları, Pilot eczanelerle deneme, Sipariş servisi, İade takibi, Nöbet listesi, Tek oturum, Yük sınaması, 12 pilot eczane, Eczane eğitimi, Açılış duyurusu", `${PORTAL}, Eczane tanıtımı`, "İade takibi kapsama girdi"),
    "saha-uygulamasi": P("Evde bakım uygulaması", "Bakım günlüğü, Akış onaylı, Çevrimdışı sürüm, 10 hemşire, Bütün ekip", "Beş gün evde bakımda, Ziyaret formu, Rota ekranı, Eldivenle kullanım, Çevrimdışı kayıt, Fotoğraflı ziyaret, Randevu aktarımı, 10 hemşireyle deneme, Bölge eğitimleri, Cihaz dağıtımı"),
    "renk-asistani": P("Randevu asistanı", "Hasta soruları, 300 örnek konuşma, Asistan konuşuyor, Klinikler deniyor, Bütün kliniklerde", "Danışma gözlemi, Örnek konuşmalar, Bölüm eşleme, Sesten randevu, Uygun saat önerisi, Doktor eşleme, 20 danışmanla deneme, Klinik köşesi", "Ses kaydı, Kulaklık alımı", "Gürültülü kayıtlar ayıklandı"),
    "depo-robotu": P("İlaç dolabı robotu", "Kat seçimi, Yerleşim planı, İki robot katta, Gece vardiyası, Devam kararı", "Koridor ölçümü, Güvenlik bölgesi, Dolap eşleme, Şarj noktası, Stok bağlantısı, Gece vardiyası denemesi, Hız karşılaştırması, Karar dosyası", ROBOT),
    "sevkiyat-ekrani": P("Bekleme salonu ekranı", "Salon gözlemi, Büyük ekran taslağı, Canlı veri, Tek salon, Altı salon", "Salon gözlemi, Uzaktan okunur taslak, Hasta sırası, Bekleme süresi, Tek salonda deneme, Kalan beş salon"),
    "kutu-kamerasi": P("İlaç kutusu kamerası", "Hata türleri, Hat köşesi, Kamera ayırt ediyor, Bir vardiya, Paketleme hattında", "Hatalı kutu arşivi, Işık denemesi, Karekod okuma, Eksik prospektüs, Bir vardiya deneme, Hat kurulumu", CAMERA),
    "recete-arsivi": P("Hasta formu arşivi", "Kâğıt envanteri, Arama taslağı, 6.800 form içeride, Gizlilik onayı, Arşiv açıldı", "Kâğıt envanteri, Tarama ve eşleme, Gizlilik onayı"),
  } },
}

const id = SETS[datasetId()] ? datasetId() : "ana"
/** turn: gecikme ve harcama hızının kaç proje kaydığı · draw: takvim çekilişi · buy: satın alma ölçeği · key: kayıt anahtarı (her setin planı kendinde kalır) */
export const SET = { ...SETS[id], id, key: (k) => (id === "ana" ? k : `${k}.${id}`) }

/** Tohumu seçili setin diline çevirir. Asistan projesi öne çekilmez: Kerem'in izninde işi devralacak Defne boş kalsın. Ana set olduğu gibi kalır; ötekilerde takvim birer hafta oynar, gecikme ve harcama hızı başka projelere geçer. */
export function dress(projects, links) {
  if (id === "ana") return { projects, links }
  const ids = new Map(), live = projects.filter((p) => p.debt || p.burn !== 1).slice(0, 9), pace = new Map(live.map((p, i) => { const q = live[(i + SET.turn) % live.length]; return [p.id, { debt: q.debt, burn: q.burn }] }))
  const list = projects.map((p) => {
    const s = SET.projects[p.id], r = rng(`${id}:takvim${SET.draw}:${p.id}`), by = Math.max(r.int(-1, 1), p.id === "renk-asistani" ? 0 : -1), name = s?.name ?? p.name, key = s ? slug(name) : p.id
    ids.set(p.id, key)
    return { ...p, ...pace.get(p.id), id: key, name, seed: p.id,
      crew: p.crew.map(([k, who, skill, w, n, pct]) => [k, who, skill, w + by, n, pct]),
      stones: p.stones.map(([k, n, w, dow, slips], i) => [k, s?.stones[i] ?? n, w + by, dow, slips?.map(([a, b, why]) => [a + by, b + Math.min(0, by), s?.why ?? why])]),
      buys: p.buys.map(([w, v, n], i) => [w + by, Math.round((v * SET.buy * r.between(0.85, 1.15)) / 5) * 5, s?.buys?.[i] ?? n]),
      tasks: p.tasks.map((t, i) => (s ? `${t.split(":")[0]}:${s.tasks[i]}` : t)) }
  })
  return { projects: list, links: links.map(([a, b, lag]) => [[ids.get(a[0]), a[1]], [ids.get(b[0]), b[1]], lag]) }
}
