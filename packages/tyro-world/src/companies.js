// Kurgusal TYRO grubu: adı, ne iş yaptığı ve rakamları bütün uygulamalarda buradan okunur. Hepsi uydurmadır.
/** Grubun kimlik kartı; `facilities` ofis listesindeki (offices.js) tesis ve liman sayısıdır. */
export const GROUP = { name: "TYRO Holding", founded: "2009", facilities: "6", sourcing: "18", customers: "25+" }
export const COMPANIES = [
  { id: "TYTC", short: "TYRO Tech", name: "TYRO Tech Yazılım Danışmanlık Hizmetleri Ticaret A.Ş.", city: "İstanbul", address: "Maslak Mah. Işık Sok. No: 7, Sarıyer / İstanbul", web: "tyrotech.example", sector: "Yazılım" },
  { id: "TYBO", short: "TYRO Boya", name: "TYRO Boya Sanayi A.Ş.", city: "Kocaeli", address: "Organize Sanayi Bölgesi 12. Cad. No: 4, Gebze / Kocaeli", web: "tyroboya.example", sector: "Boya" },
  { id: "TYYK", short: "TYRO Yapı", name: "TYRO Yapı Kimyasalları A.Ş.", city: "Kayseri", address: "Organize Sanayi Bölgesi 31. Cad. No: 18, Kayseri", web: "tyroyapi.example", sector: "Yapı kimyasalları" },
  { id: "TYIZ", short: "TYRO Yalıtım", name: "TYRO Yalıtım Sistemleri A.Ş.", city: "Düzce", address: "Beyköy OSB 5. Cad. No: 9, Düzce", web: "tyroyalitim.example", sector: "Yalıtım" },
  { id: "TYLJ", short: "TYRO Lojistik", name: "TYRO Lojistik ve Depolama A.Ş.", city: "Kocaeli", address: "Liman Yolu Cad. No: 21, Körfez / Kocaeli", web: "tyrolojistik.example", sector: "Lojistik" },
  { id: "TYDZ", short: "TYRO Denizcilik", name: "TYRO Denizcilik ve Dış Ticaret A.Ş.", city: "İzmir", address: "Alsancak Mah. Rıhtım Cad. No: 33, Konak / İzmir", web: "tyrodeniz.example", sector: "Denizcilik" },
  { id: "TYEN", short: "TYRO Enerji", name: "TYRO Enerji Üretim A.Ş.", city: "Ankara", address: "Söğütözü Mah. Rüzgâr Sok. No: 2, Çankaya / Ankara", web: "tyroenerji.example", sector: "Enerji" },
  { id: "TYHL", short: "TYRO Holding", name: "TYRO Holding A.Ş.", city: "İstanbul", address: "Maslak Mah. Işık Sok. No: 7, Sarıyer / İstanbul", web: "tyro.example", sector: "Holding" },
]
export const company = (id) => COMPANIES.find((c) => c.id === id) ?? COMPANIES[0]
