// tyro ekosistemi: ana çalışma alanı ve aynı sitedeki demo uygulamaları (uygulama menüsü ve geçiş ekranı).
export const TYRO_APPS = [
  { id: "tyro", word: null, path: "/", hint: "Kurumsal AI çalışma alanı" },
  { id: "forecast", word: "forecast", path: "/tyroforecast/", hint: "Satış tahmini ve senaryo simülasyonu" },
  { id: "stock", word: "stock", path: "/tyrostock/", hint: "Stok yaşlandırma ve depo riski" },
  { id: "project", word: "project", path: "/rm", hint: "Proje portföyü ve ekip kapasitesi" },
  { id: "sign", word: "sign", path: "/tyrosign/", hint: "E-posta imzası ve dijital kartvizit" },
  { id: "trade", word: "trade", path: "/tyrotrade/", hint: "Sefer takibi ve dönem performansı" },
]

export const tyroApp = (id) => TYRO_APPS.find((a) => a.id === id) ?? null
