// "Nasıl okunur?": açık sayfanın turu, en çok 4 adım, her biri en çok 12 sözcük, sen diliyle. Hedefler `data-light` ya da lightTarget adları (KONTRAT.md).
import { go } from "@tyro/ui"
import { scene, view } from "./index.js"

const loom = (more) => () => { go("tezgah"); scene.set({ pr: null, preview: null }); more?.() }
const at = (page) => () => go(page)
const TOUR = {
  tezgah: (D) => [
    { at: "tezgah", before: loom(() => view.set({ tight: false })), text: "Her satır bir kişi, her renk bir proje." },
    { at: "bugun", before: loom(), text: "Küre bugün. Solu dokundu, sağı gevşek. Tut, geçmişe sar." },
    D.bulges()[0] && { at: "kabarma", before: loom(), text: "Payı aşan satır kabarır. İpliği tut, başkasına taşı." },
    { at: "dengele", before: loom(), text: "Dengele, kabarmaları en az taşımayla indirir." },
  ],
  projeler: (D) => {
    const live = [...D.live()].sort((a, b) => b.finish.late - a.finish.late), read = live.find((p) => p.state === "suruyor") ?? live[0], free = live.find((p) => p.state === "sirada") ?? live.at(-1)
    return [
      read && { at: `proje-${read.id}`, before: at("projeler"), text: "Dokunan kısım biten iş, çubuğu aşan saçak gecikme ihtimali." },
      free && { at: `proje-${free.id}`, before: at("projeler"), text: "Kilimi tut, zamanda kaydır; söz de onunla kayar." },
    ]
  },
  ekip: (D, phone) => {
    const b = D.bulges(), hot = b.find((x) => D.leavesOf(x.p).some((l) => l.d1 >= 0 && l.d0 < 84)) ?? b[0], who = hot?.p ?? [...D.people()].sort((x, y) => y.occupancy - x.occupancy)[0].id, next = b.find((x) => x.p !== who)?.p
    return [
      { at: `kisi-${who}`, before: at("ekip"), text: "Makara kalınlığı doluluk, beyaz tarama izin." },
      !phone && next && { at: `kisi-${next}`, before: at("ekip"), text: "İpliği çek, başka makaraya bırak; iş ona geçer." },
      { at: "haftalar", before: at("ekip"), text: "Haftaları seç, o günlerde boş olanlar öne gelsin." },
    ]
  },
  taslar: (D) => {
    const red = D.atRisk()[0]
    return [
      { at: "irmak", before: at("taslar"), text: "Taşı sürükle; ona bağlı olanlar birlikte kayar." },
      red && { at: `tas-${red.id}`, before: at("taslar"), text: "Kırmızı halka, taşın kayma ihtimali." },
      { at: "gun", before: at("taslar"), text: "Küreyi geri çek, taşlar o günkü sözüne dönsün." },
    ]
  },
  sunum: (D, phone) => [{ at: "kumanda", text: phone ? "Kaydır, sahne değişsin; rakamlar hep bugünün." : "Okla ilerle, F ile büyüt; rakamlar hep bugünün." }],
}
export const tourOf = (page, D, phone) => (TOUR[page]?.(D, phone) ?? []).filter(Boolean)
