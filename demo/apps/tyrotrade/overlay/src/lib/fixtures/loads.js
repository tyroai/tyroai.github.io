/**
 * DEMO: gemi dışındaki yükler: konteyner, tır, demiryolu ve hava kargosu. TAMAMEN KURGU. Günler bugünden ofsettir.
 *
 * Satır biçimi `fleet.js`teki seferlerle aynıdır; bütün sayfalar ikisini tek listede okur. Fark son öğede:
 * `mode` taşıma türü, `units` kutu ya da vagon sayısı, `gate` beklenen yer [ad, yolun payı] (yoksa varış noktası),
 * `way` [km, [ara durak, pay, bekleme günü], [ara durak, pay, bekleme günü]], `arr` beklenen yere varış, `berth` serbest kaldığı gün,
 * `free` ücretsiz gün, `rate` sonrasının günlük bedeli, `out` serbest kaldıktan sonra teslime kadar gün, `freight` ton başına taşıma.
 *
 * Numaralar bilerek geçersizdir: Türkiye'de 99 il kodu yok, konteyner kodunun dördüncü harfi O olamaz, 000 hava yolu ön eki verilmez.
 */
export const MODE_IDS = ["ship", "box", "truck", "rail", "air"]
/** ERP'nin teslimat şekli */
export const DELIVERY = { ship: "Gemi", box: "Konteyner", truck: "Kara", rail: "Demiryolu", air: "Hava" }

/** Liman olmayan yerler: ad → [ülke, boylam, enlem] */
export const PLACES = {
  "Łódź": ["Poland", 19.46, 51.76],
  "Poznań": ["Poland", 16.93, 52.41],
  Leeds: ["United Kingdom", -1.55, 53.8],
  "Xi'an": ["China", 108.94, 34.34],
  "İstanbul": ["Türkiye", 28.74, 41.26],
  "Incheon": ["South Korea", 126.45, 37.46],
}

/** Beklenen sınırlar: ad → [boylam, enlem]. Haritada yük buradadır, yolun sonunda değil. */
export const GATES = { "Kapıkule": [26.36, 41.72], Kars: [43.1, 40.6], Calais: [1.86, 50.95] }

/** Taşıyıcılar (kurgusal) */
export const CARRIERS = {
  box: ["BLUE KNOT LINES", "HALF MOON CONTAINER LINE"],
  truck: ["MARTI YOLU NAKLIYAT", "YEDI TEPE TIR", "UZUN YOL TASIMACILIK"],
  rail: ["IPEK HATTI RAIL CARGO"],
  air: ["LEYLEK AIR CARGO"],
}

/** Beklenen yerdeki kişi: gümrükçü ya da terminal (kurgusal) */
export const DESKS = {
  "Kapıkule": ["Emre Tunalı", "Sınırtaşı Customs", "ops@sinirtasi.example"],
  Kars: ["Selin Aras", "Kervan Rail Customs", "ops@kervan-rail.example"],
  Calais: ["Claire Aubin", "Manche Customs Desk", "ops@manche-desk.example"],
  Derince: ["Deniz Kaptan", "Körfez Customs", "ops@korfez-customs.example"],
  "İzmir": ["Deniz Kaptan", "Körfez Customs", "ops@korfez-customs.example"],
  "İstanbul": ["Burcu Alsan", "Pist Customs", "ops@pist-customs.example"],
  "Poznań": ["Marek Zielny", "Amber Quay Agency", "ops@amberquay.example"],
  "Łódź": ["Marek Zielny", "Amber Quay Agency", "ops@amberquay.example"],
}

const road = (km, a, b) => [km, [a[0], a[1], a[2] ?? 0], [b[0], b[1], b[2] ?? 0]]
export const LOADS = [
  // ── Konteyner: terminalde ücretsiz gün, sonra kutu başına günlük bedel ──
  ["TYRO 358720", "Iberia", "GLAZE FRIT", "Derince", "Valencia", 0.096, -28, 11, "CFR", 9, 10, "TYNL",
    { mode: "box", units: 4, arr: -16, hour: 7, berth: -13, free: 7, rate: 440, out: 1, freight: 96, way: road(3150, ["Cape Matapan", 0.3], ["Strait of Sicily", 0.6]) }],
  ["TYRO 117394", "Home Plants", "CERAMIC PIGMENT", "Busan", "Derince", 0.06, -40, 26, "CFR", 4, 11, "TYDZ",
    { mode: "box", units: 3, arr: -12, hour: 9, berth: 3, free: 7, rate: 555, out: 1, freight: 168, unpaid: 0.4, hold: ["Customs", "Lab test result is pending"], way: road(16900, ["Malacca Strait", 0.33], ["Suez Canal", 0.87, 0.8]) }],
  ["TYRO 482106", "Iberia", "GLAZE FRIT", "İzmir", "Valencia", 0.144, -19, 12, "CFR", 9, 10, "TYDZ",
    { mode: "box", units: 6, arr: -5, hour: 8, berth: 4, free: 7, rate: 660, out: 1, freight: 92, unpaid: 0.5, hold: ["Customs", "Importer has not cleared customs yet"], way: road(2460, ["Cape Matapan", 0.2], ["Strait of Sicily", 0.55]) }],
  ["TYRO 630258", "Home Plants", "KAOLIN", "Savannah", "İzmir", 0.24, -18, 25, "CFR", 4, 1, "TYDZ",
    { mode: "box", units: 10, arr: 8, hour: 11, free: 7, rate: 1100, out: 1, freight: 61, way: road(9700, ["Gibraltar", 0.72], ["Piraeus", 0.94]) }],
  ["TYRO 905471", "South Africa", "TALC", "Karachi", "Cape Town", 0.192, -9, 24, "CFR", 11, 6, "TYNL",
    { mode: "box", units: 8, arr: 16, hour: 10, free: 5, rate: 880, out: 1, freight: 74, way: road(8900, ["Arabian Sea", 0.2], ["Mozambique Channel", 0.64]) }],
  ["TYRO 274883", "Malaysia", "GLAZE FRIT", "İzmir", "Port Klang", 0.12, 6, 21, "CFR", 7, 10, "TYSG",
    { mode: "box", units: 5, hour: 9, free: 7, rate: 550, out: 1, freight: 118, laycan: [4, 8], loadEta: 6, way: road(10300, ["Suez Canal", 0.16, 0.8], ["Indian Ocean", 0.55]) }],

  // ── Tır: sınırda ücretsiz bir gün, sonra araç başına bekleme ücreti ──
  ["99 TYR 083", "Poland", "GLAZE FRIT", "Derince", "Łódź", 0.024, -14, 1, "CPT", 5, 10, "TYPL",
    { mode: "truck", units: 1, arr: -12, hour: 6, berth: -10, free: 1, rate: 280, out: 3, freight: 131, gate: ["Kapıkule", 0.15], way: road(2150, ["İstanbul", 0.05], ["Edirne", 0.13]) }],
  ["99 TYR 104", "Poland", "GLAZE FRIT", "İzmir", "Łódź", 0.024, -4, 1, "CPT", 5, 10, "TYPL",
    { mode: "truck", units: 1, arr: -2, hour: 5, berth: 1, free: 1, rate: 280, out: 3, freight: 138, unpaid: 0.7, gate: ["Kapıkule", 0.28], hold: ["Border", "Truck line at the border"], way: road(2380, ["Çanakkale", 0.14], ["Edirne", 0.26]) }],
  ["99 TYR 231", "Poland", "BENTONITE", "Derince", "Poznań", 0.024, -6, 1, "CPT", 5, 6, "TYPL",
    { mode: "truck", units: 1, arr: -4, hour: 14, berth: -3, free: 1, rate: 280, out: 5, freight: 52, gate: ["Kapıkule", 0.14], way: road(2310, ["İstanbul", 0.05], ["Edirne", 0.12]) }],
  ["99 TYR 377", "UK & Ireland", "GLAZE FRIT", "İzmir", "Leeds", 0.022, -3, 4, "CPT", 6, 10, "TYUK",
    { mode: "truck", units: 1, arr: 2, hour: 13, berth: 3, free: 1, rate: 310, out: 1, freight: 196, unpaid: 0.7, gate: ["Calais", 0.84], docs: { "CMR waybill": "draft" }, way: road(3650, ["Edirne", 0.17], ["Vienna", 0.52]) }],
  ["99 TYR 452", "Home Plants", "CERAMIC PIGMENT", "Genoa", "Derince", 0.016, -3, 3, "CPT", 4, 11, "TYDZ",
    { mode: "truck", units: 1, arr: 1, hour: 12, free: 1, rate: 280, out: 1, freight: 148, gate: ["Kapıkule", 0.87], report: { days: 1, hoursAgo: 5, why: "Snow on the pass near Sofia" }, way: road(2280, ["Zagreb", 0.33], ["Sofia", 0.73]) }],
  ["", "Poland", "GLAZE FRIT", "İzmir", "Poznań", 0.024, 4, 2, "CPT", 5, 10, "TYPL",
    { mode: "truck", units: 1, hour: 9, free: 1, rate: 280, out: 3, freight: 141, gate: ["Kapıkule", 0.27], laycan: [3, 5], offers: [["99 TYR 518", 0, 6, 3, 9], ["99 TYR 640", 1, -4, 4, 20], ["99 TYR 725", 2, -11, 7, 30]], way: road(2540, ["Çanakkale", 0.13], ["Edirne", 0.25]) }],

  // ── Demiryolu: sınır aktarmasında ücretsiz iki gün, sonra katar başına ardiye ──
  ["RAIL 7204", "Home Plants", "CERAMIC PIGMENT", "Xi'an", "Derince", 0.24, -14, 16, "CPT", 4, 11, "TYDZ",
    { mode: "rail", units: 12, arr: 4, hour: 10, free: 2, rate: 1450, out: 2, freight: 205, gate: ["Kars", 0.86], report: { days: 3, hoursAgo: 12, why: "Ferry line on the Caspian" }, way: road(7900, ["Almaty", 0.4], ["Caspian ferry", 0.68, 1]) }],
  ["RAIL 3158", "Poland", "BENTONITE", "Derince", "Poznań", 1.2, -1, 2, "CPT", 5, 6, "TYPL",
    { mode: "rail", units: 24, loadDays: 2, arr: 3, hour: 15, free: 2, rate: 1900, out: 5, freight: 44, gate: ["Kapıkule", 0.14], way: road(2450, ["İstanbul", 0.05], ["Edirne", 0.12]) }],

  // ── Hava: gümrükte ücretsiz iki gün, sonra ardiye ──
  ["AWB 000-39052218", "Philippines", "CERAMIC PIGMENT", "İstanbul", "Manila", 0.0024, -11, 1, "CPT", 0, 11, "TYPH",
    { mode: "air", units: 1, arr: -9, hour: 18, berth: -8, free: 2, rate: 210, out: 1, freight: 390, way: road(9100, ["Baku", 0.19], ["Kolkata", 0.63]) }],
  ["AWB 000-48210937", "Home Plants", "COBALT OXIDE", "Incheon", "İstanbul", 0.0032, -5, 1, "CPT", 4, 12, "TYDZ",
    { mode: "air", units: 1, arr: -3, hour: 15, berth: 2, free: 2, rate: 420, out: 1, freight: 980, unpaid: 0.5, hold: ["Documents", "Import permit not released"], docs: { "Certificate of origin": "missing" }, way: road(8000, ["Almaty", 0.52], ["Caspian Sea", 0.73]) }],
  ["AWB 000-51774406", "South Africa", "COBALT OXIDE", "İstanbul", "Cape Town", 0.0011, -1, 1, "CPT", 11, 12, "TYNL",
    { mode: "air", units: 1, arr: 1, hour: 9, free: 2, rate: 190, out: 1, freight: 860, way: road(8300, ["Cairo", 0.14], ["Nairobi", 0.56]) }],
]
