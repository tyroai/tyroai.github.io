// Ürün ailesi: tyro Stock'taki kurgusal boya ve yapı kimyasalları kataloğu (kod, ad, grup, aile, $/kg, hacim ağırlığı).
const P = [
  ["110110", "İç Cephe Boyası Mat Beyaz", "Boya", "İç Cephe", 1.55, 0.9], ["110120", "İç Cephe Boyası İpek Mat", "Boya", "İç Cephe", 1.92, 0.7], ["110130", "Silinebilir İç Cephe Boyası", "Boya", "İç Cephe", 2.2, 0.55], ["110210", "Tavan Boyası", "Boya", "Tavan", 0.98, 0.8],
  ["120110", "Silikonlu Dış Cephe Boyası", "Boya", "Dış Cephe", 2.35, 0.65], ["120120", "Akrilik Dış Cephe Boyası", "Boya", "Dış Cephe", 2.05, 0.7], ["120210", "Grenli Dış Cephe Kaplaması", "Boya", "Dış Cephe", 1.1, 0.95],
  ["130110", "Sentetik Parlak Boya", "Boya", "Ahşap ve Metal", 2.6, 0.35], ["130120", "Su Bazlı Ahşap Verniği", "Boya", "Ahşap ve Metal", 3.4, 0.22], ["130210", "Antipas Astar", "Boya", "Ahşap ve Metal", 1.75, 0.4],
  ["210110", "Seramik Yapıştırıcısı C2TE", "Yapı Kimyasalı", "Yapıştırıcı", 0.24, 2.4], ["210120", "Esnek Yapıştırıcı C2TE S1", "Yapı Kimyasalı", "Yapıştırıcı", 0.46, 1.5], ["210130", "Fayans Yapıştırıcısı C1T", "Yapı Kimyasalı", "Yapıştırıcı", 0.16, 2.6], ["210210", "Epoksi Yapıştırıcı R2T", "Yapı Kimyasalı", "Yapıştırıcı", 4.1, 0.12],
  ["220110", "Silikonlu Derz Dolgusu", "Yapı Kimyasalı", "Derz Dolgusu", 0.72, 0.7], ["230110", "Çimento Esaslı Su Yalıtımı", "Yapı Kimyasalı", "Su Yalıtımı", 0.88, 0.9], ["230120", "Poliüretan Su Yalıtımı", "Yapı Kimyasalı", "Su Yalıtımı", 3.1, 0.18],
  ["240110", "Isı Yalıtım Levha Yapıştırıcısı", "Yapı Kimyasalı", "Isı Yalıtımı", 0.15, 2.1], ["240120", "Isı Yalıtım Levha Sıvası", "Yapı Kimyasalı", "Isı Yalıtımı", 0.19, 1.9], ["250110", "Kendinden Yayılan Şap", "Yapı Kimyasalı", "Zemin", 0.31, 1.4], ["250210", "Epoksi Zemin Kaplaması", "Yapı Kimyasalı", "Zemin", 3.7, 0.16],
]
export const PRODUCTS = P.map(([code, name, group, family, usd, weight]) => ({ code, name, group, family, usd, weight }))
export const FAMILIES = [...new Set(PRODUCTS.map((x) => x.family))]
/** Bütün uygulamalarda aynı kur (Stock ile aynı) */
export const TRY_PER_USD = 40
