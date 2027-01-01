// Kurgusal TYRO grubu: adı, ne iş yaptığı ve rakamları bütün uygulamalarda buradan okunur. Hepsi uydurmadır.
import { datasetId } from "./datasets.js"

/** Grubun kimlik kartı; `facilities` ofis listesindeki (offices.js) tesis ve liman sayısıdır. */
export const GROUP = { name: "TYRO Holding", founded: "2009", facilities: "6", sourcing: "18", customers: "25+" }
/**
 * Üç üretim şirketi seçili veri setinin sektörünü taşır; kod, şehir, adres ve çalışan aynı kalır.
 * [kısa ad, ünvan, web, sektör]
 */
const MAKERS = {
  "beyaz-esya": { TYBO: ["TYRO Beyaz Eşya", "TYRO Beyaz Eşya Sanayi A.Ş.", "tyrobeyazesya.example", "Beyaz eşya"], TYYK: ["TYRO Elektronik", "TYRO Ev Elektroniği A.Ş.", "tyroelektronik.example", "Ev elektroniği"], TYIZ: ["TYRO Ev Aletleri", "TYRO Küçük Ev Aletleri A.Ş.", "tyroevaletleri.example", "Küçük ev aletleri"] },
  teknoloji: { TYBO: ["TYRO Bilgisayar", "TYRO Bilgisayar Sanayi A.Ş.", "tyrobilgisayar.example", "Bilgisayar"], TYYK: ["TYRO Sunucu", "TYRO Sunucu ve Depolama A.Ş.", "tyrosunucu.example", "Sunucu"], TYIZ: ["TYRO Ağ", "TYRO Ağ Sistemleri A.Ş.", "tyroag.example", "Ağ ürünleri"] },
  tarim: { TYBO: ["TYRO Tohum", "TYRO Tohumculuk A.Ş.", "tyrotohum.example", "Tohum"], TYYK: ["TYRO Gübre", "TYRO Gübre Sanayi A.Ş.", "tyrogubre.example", "Gübre"], TYIZ: ["TYRO Bitki", "TYRO Bitki Koruma A.Ş.", "tyrobitki.example", "Bitki koruma"] },
  otomotiv: { TYBO: ["TYRO Lastik", "TYRO Lastik ve Akü Sanayi A.Ş.", "tyrolastik.example", "Lastik ve akü"], TYYK: ["TYRO Fren", "TYRO Fren Sistemleri A.Ş.", "tyrofren.example", "Fren sistemleri"], TYIZ: ["TYRO Filtre", "TYRO Filtre Sanayi A.Ş.", "tyrofiltre.example", "Filtre"] },
  "gida-icecek": { TYBO: ["TYRO Gıda", "TYRO Gıda Sanayi A.Ş.", "tyrogida.example", "Kuru gıda"], TYYK: ["TYRO İçecek", "TYRO İçecek Sanayi A.Ş.", "tyroicecek.example", "İçecek"], TYIZ: ["TYRO Zeytin", "TYRO Zeytin ve Zeytinyağı A.Ş.", "tyrozeytin.example", "Zeytinyağı"] },
  saglik: { TYBO: ["TYRO İlaç", "TYRO İlaç Sanayi A.Ş.", "tyroilac.example", "İlaç"], TYYK: ["TYRO Serum", "TYRO Serum ve Solüsyon A.Ş.", "tyroserum.example", "Serum"], TYIZ: ["TYRO Medikal", "TYRO Medikal Sarf A.Ş.", "tyromedikal.example", "Medikal sarf"] },
}[datasetId()]
export const COMPANIES = [
  { id: "TYTC", short: "TYRO Tech", name: "TYRO Tech Yazılım Danışmanlık Hizmetleri Ticaret A.Ş.", city: "İstanbul", address: "Maslak Mah. Işık Sok. No: 7, Sarıyer / İstanbul", web: "tyrotech.example", sector: "Yazılım" },
  { id: "TYBO", short: "TYRO Boya", name: "TYRO Boya Sanayi A.Ş.", city: "Kocaeli", address: "Organize Sanayi Bölgesi 12. Cad. No: 4, Gebze / Kocaeli", web: "tyroboya.example", sector: "Boya" },
  { id: "TYYK", short: "TYRO Yapı", name: "TYRO Yapı Kimyasalları A.Ş.", city: "Kayseri", address: "Organize Sanayi Bölgesi 31. Cad. No: 18, Kayseri", web: "tyroyapi.example", sector: "Yapı kimyasalları" },
  { id: "TYIZ", short: "TYRO Yalıtım", name: "TYRO Yalıtım Sistemleri A.Ş.", city: "Düzce", address: "Beyköy OSB 5. Cad. No: 9, Düzce", web: "tyroyalitim.example", sector: "Yalıtım" },
  { id: "TYLJ", short: "TYRO Lojistik", name: "TYRO Lojistik ve Depolama A.Ş.", city: "Kocaeli", address: "Liman Yolu Cad. No: 21, Körfez / Kocaeli", web: "tyrolojistik.example", sector: "Lojistik" },
  { id: "TYDZ", short: "TYRO Denizcilik", name: "TYRO Denizcilik ve Dış Ticaret A.Ş.", city: "İzmir", address: "Alsancak Mah. Rıhtım Cad. No: 33, Konak / İzmir", web: "tyrodeniz.example", sector: "Denizcilik" },
  { id: "TYEN", short: "TYRO Enerji", name: "TYRO Enerji Üretim A.Ş.", city: "Ankara", address: "Söğütözü Mah. Rüzgâr Sok. No: 2, Çankaya / Ankara", web: "tyroenerji.example", sector: "Enerji" },
  { id: "TYHL", short: "TYRO Holding", name: "TYRO Holding A.Ş.", city: "İstanbul", address: "Maslak Mah. Işık Sok. No: 7, Sarıyer / İstanbul", web: "tyro.example", sector: "Holding" },
].map((c) => { const m = MAKERS?.[c.id]; return m ? { ...c, short: m[0], name: m[1], web: m[2], sector: m[3] } : c })
export const company = (id) => COMPANIES.find((c) => c.id === id) ?? COMPANIES[0]
