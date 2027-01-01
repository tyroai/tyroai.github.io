// "Nasıl okunur?": her sayfa kendini anlatır. Adım başına bir cümle (en çok 12 sözcük), ışık çizimin elle tutulan yerinde.
// at: data-light, lightTarget adı ya da dikdörtgen veren işlev (KONTRAT.md, Işık hedefleri)
import { go } from "@tyro/ui"
import { fixesOf } from "./exam.js"
import { store, view } from "./store.js"

const phone = () => window.matchMedia("(max-width: 760px)").matches
const bare = () => view.set({ prism: false })
const box = (...list) => () => { const r = list.map((q) => document.querySelector(q)).find(Boolean)?.getBoundingClientRect(); return r?.width ? r : null }

const TOUR = {
  ufuk: () => [
    { at: "rakam", before: bare, text: `${view.get().months} ayda beklenen satış. Dokun, nereden geldiğini gör.` },
    { at: "bugun", before: bare, text: "Küre bugün. Geçmişe sürükle, tahmini sına." },
    { at: "gelecek", before: bare, text: "Işık olası gelecekler: sıklaştığı yer daha olası." },
    { at: "taslar", before: bare, text: "Taşlar ışığı büker. Kampanyayı sürükle, uzat, dışarı at." },
    { at: "kollar", before: bare, text: "Kolu oynat: yeni ışık yanar, eskisi gümüş kalır." },
    { at: "tayf", before: () => view.set({ prism: true }), text: "Cam, ışığı nedenlerine ayırır. Sağa it, yine birleşsin." },
    { at: "raf", before: bare, text: "Her aile kendi ufku. Dokun, ışık yalnız onda kalsın." },
  ],
  urunler: (w) => [
    { at: `urun-${[...w.products("lira", 12)].sort((a, b) => b.value - a.value)[0].code}`, text: "Her sırt bir ürün: grisi geçen aylar, ışığı beklenen satış." },
    { at: "siralama", text: "Büyüyeni, düşeni ya da en belirsizi öne getir." },
  ],
  mevsim: () => [
    { at: "cark", text: "Halka yıl; dışa taştığı hafta çok satar. Tut, çevir." },
    { at: "one-cikan", text: "Seçtiğin haftanın en güçlüleri, her biri kendi ortalamasına göre." },
    { at: "yillar", text: "Yılları üst üste koy: her yıl bir yaş halkası." },
  ],
  senaryolar: () => [
    { at: "isik-duvari", text: "Duvar ufkun sonu: ışıklı pay, hedefin tutma ihtimali." },
    { at: box(".sn-strip[data-lit]", ".sn-strip"), text: "Kolu it, yelpaze oynasın. Beğenirsen plana al." },
  ],
  plan: (w) => {
    const rows = w.ledger("lira"), { locks } = store.get(), low = rows.filter((m) => !locks[m.key]).sort((a, b) => a.gap / a.target - b.gap / b.target)[0] ?? rows[0]
    return [
      { at: `ay-${low.key}`, before: () => phone() && go("plan", { ay: low.key }, { replace: true }), text: low.gap < 0 ? "Çizgi hedef, sütun tahmin. Hap aradaki fark; dokun, kapat." : "Çizgi hedef, sütun tahmin; taşan pay hedefin üstü." },
      { at: "defter", text: "Ayın içi. Hücreye yaz, plan uysun; kilitli ay hiç oynamaz." },
      { at: "zincir", text: "Plan bu yüzlerden sırayla geçer; son imzada aylar kilitlenir." },
    ]
  },
  isabet: (w) => {
    const [fix] = fixesOf(w)
    return [
      { at: "hedef", text: "Ortaya yakın ok isabetli; sağa kaçan fazla, sola kaçan eksik." },
      fix && { at: `ok-${fix.code}`, text: "Işıklı ok hep aynı yana kaçıyor. Çek ya da düzelt." },
      { at: "sinavlar", text: "Geçmişte altı gün: ışık o günün tahmini, mürekkep gerçek." },
    ]
  },
}
export const tourOf = (page, w) => (TOUR[page]?.(w) ?? []).filter(Boolean)
