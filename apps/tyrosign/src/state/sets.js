// Seçili veri setinin tyro Sign'daki karşılığı: afişlerin sözü ve üç üretim şirketinin rengi sektöre uyar. Ana sette hiçbir şey değişmez.
// Kimlikler aynı kalır (on-siparis, kartela…): sabitlenen afiş, tur ve adresler her sette çalışır.
import { datasetId } from "@tyro/world/datasets.js"

export const SET = datasetId()
/** Ana set yalın anahtarda durur, ötekiler kendi adıyla */
export const setKey = (key) => (SET === "ana" ? key : `${key}.${SET}`)

/** afiş: [başlık, İngilizcesi, düğme, İngilizcesi, palet, sanat] */
const WORLD = {
  "beyaz-esya": {
    wear: { TYBO: ["cini", "halka"], TYYK: ["tyro", "takimyildiz"], TYIZ: ["lale", "murekkep"] },
    say: {
      kartela: ["Sessiz seri geldi", "The quiet series is here", "Seriyi gör", "See the series", "cini", "halka"],
      "on-siparis": ["Klimada ön sipariş", "Pre-order air conditioners", "Siparişini ver", "Order now", "bogaz", "dalga"],
      "on-yil": ["Motorda on yıl güvence", "Ten years on every motor", "Belgeyi al", "Get the paper", "cini", "halka"],
      "proje-fiyat": ["Konut projesi fiyatları açıldı", "Housing project prices are open", "Teklif iste", "Get a quote", "kestane", "dokuma"],
    },
  },
  teknoloji: {
    wear: { TYBO: ["tyro", "demet"], TYYK: ["cini", "dokuma"], TYIZ: ["gece", "takimyildiz"] },
    say: {
      kartela: ["Yeni nesil dizüstüler", "The new laptops", "Modellere bak", "See the models", "tyro", "demet"],
      "on-siparis": ["Sunucuda ön sipariş", "Server pre-order week", "Siparişini ver", "Order now", "gece", "takimyildiz"],
      "on-yil": ["Yerinde beş yıl destek", "Five years on site", "Belgeyi al", "Get the paper", "cini", "dokuma"],
      "proje-fiyat": ["Kurumsal fiyatlar açıldı", "Business pricing is open", "Teklif iste", "Get a quote", "bogaz", "dalga"],
    },
  },
  tarim: {
    wear: { TYBO: ["zeytin", "topografya"], TYYK: ["kestane", "dalga"], TYIZ: ["bogaz", "halka"] },
    say: {
      "acik-kapi": ["Deneme tarlasının kapısı açık", "Our trial field is open", "Gezi planla", "Plan a visit", "zeytin", "topografya"],
      kartela: ["Yeni tohum kataloğu", "The new seed catalogue", "Çeşitlere bak", "See the varieties", "zeytin", "dalga"],
      "on-siparis": ["Bahar gübresinde ön sipariş", "Pre-order spring fertiliser", "Siparişini ver", "Order now", "safran", "topografya"],
      "on-yil": ["Tohumda çimlenme güvencesi", "Germination, guaranteed", "Belgeyi al", "Get the paper", "kestane", "halka"],
      "proje-fiyat": ["Kooperatif fiyatları açıldı", "Co-op pricing is open", "Teklif iste", "Get a quote", "zeytin", "dokuma"],
    },
  },
  otomotiv: {
    wear: { TYBO: ["tyro", "halka"], TYYK: ["muhur", "demet"], TYIZ: ["kestane", "dokuma"] },
    say: {
      kartela: ["Kışlık lastik kataloğu", "The winter tyre book", "Ebatlara bak", "See the sizes", "bogaz", "halka"],
      "on-siparis": ["Fren setinde ön sipariş", "Pre-order brake kits", "Siparişini ver", "Order now", "muhur", "halka"],
      "on-yil": ["Aküde üç yıl güvence", "Three years on every battery", "Belgeyi al", "Get the paper", "tyro", "demet"],
      "proje-fiyat": ["Filo fiyatları açıldı", "Fleet pricing is open", "Teklif iste", "Get a quote", "kestane", "dokuma"],
    },
  },
  "gida-icecek": {
    wear: { TYBO: ["safran", "topografya"], TYYK: ["lale", "murekkep"], TYIZ: ["zeytin", "dalga"] },
    say: {
      kartela: ["Yeni hasat kataloğu", "The new harvest book", "Ürünlere bak", "See the range", "safran", "topografya"],
      "on-siparis": ["Erken hasatta ön sipariş", "Pre-order the early harvest", "Siparişini ver", "Order now", "zeytin", "dalga"],
      "on-yil": ["Her şişede soğuk sıkım", "Cold pressed, every bottle", "Belgeyi al", "Get the paper", "zeytin", "murekkep"],
      "proje-fiyat": ["Otel ve restoran fiyatları", "Hotel and restaurant pricing", "Teklif iste", "Get a quote", "lale", "dokuma"],
    },
  },
  saglik: {
    wear: { TYBO: ["bogaz", "dalga"], TYYK: ["cini", "halka"], TYIZ: ["lale", "dokuma"] },
    say: {
      kartela: ["Yeni ürün rehberi", "The new product guide", "Ürünlere bak", "See the range", "bogaz", "dalga"],
      "on-siparis": ["Serumda ön sipariş", "Pre-order infusions", "Siparişini ver", "Order now", "cini", "halka"],
      "on-yil": ["Kesintisiz soğuk zincir", "An unbroken cold chain", "Belgeyi al", "Get the paper", "bogaz", "takimyildiz"],
      "proje-fiyat": ["Hastane fiyatları açıldı", "Hospital pricing is open", "Teklif iste", "Get a quote", "lale", "dokuma"],
    },
  },
}[SET]

/** Şirketin varsayılan görünüşü, sektöre göre */
export const worn = (companies) => ({ ...companies, ...Object.fromEntries(Object.entries(WORLD?.wear ?? {}).map(([id, [palette, art]]) => [id, { ...companies[id], palette, art }])) })
/** Afişin sözü, sektöre göre */
export const said = (c) => { const x = WORLD?.say[c.id]; return x ? { ...c, title: x[0], titleEn: x[1], cta: x[2], ctaEn: x[3], palette: x[4], art: x[5] } : c }
