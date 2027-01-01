// tyro ekosistemi: ana çalışma alanı ve aynı sitedeki demo uygulamaları (uygulama menüsü ve geçiş ekranı).
// `inside`: ana uygulamanın içindeki sayfa; oradan yönlendiriciyle, başka uygulamadan sayfa değiştirerek açılır.
export const TYRO_APPS = [
  { id: "tyro", word: null, path: "/", hint: "Kurumsal AI çalışma alanı" },
  { id: "forecast", word: "forecast", path: "/tyroforecast/", hint: "Satışın ufku ve senaryolar" },
  { id: "stock", word: "stock", path: "/tyrostock/", hint: "Stok yaşı ve depo riski" },
  { id: "project", word: "project", path: "/tyroproject/", hint: "Ekip, proje ve zaman tek tezgâhta" },
  { id: "franchise", word: "franchise", path: "/tyrofranchise/", hint: "Bayi ağı, yenileme, hakediş" },
  { id: "ticket", word: "ticket", path: "/tyro-ticket", inside: true, hint: "BT destek talepleri raporu" },
  { id: "sign", word: "sign", path: "/tyrosign/", hint: "İmza, kartvizit, sosyal görsel" },
  { id: "trade", word: "trade", path: "/tyrotrade/", hint: "Seferler ve kâr zarar" },
]

export const tyroApp = (id) => TYRO_APPS.find((a) => a.id === id) ?? null
