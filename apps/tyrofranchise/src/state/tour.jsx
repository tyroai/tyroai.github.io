// "Nasıl okunur?": sayfa başına en çok 4 adım, her biri en çok 12 sözcük. Hedefler `data-light` ya da lightTarget adları (KONTRAT.md).
import { go } from "@tyro/ui"
import { dealers, hollows, view } from "@/state/index.js"
import { visit } from "@/network/glance.js"

const TOUR = {
  ag: () => {
    const own = view.get().dealer, h = !own && hollows()[0], top = [...dealers()].sort((a, b) => b.live - a.live)[0]
    return [
      top && { at: `bayi-${top.id}`, before: visit({ dealer: top.id }), text: "Her ışık bir bayi: boyu abonelik, parlaklığı büyüme." },
      h && { at: `il-${h.plate}`, before: visit({ plate: h.plate }), text: "Çukur, bayisi olmayan pazar; derinleştikçe boşluk büyür." },
      { at: "ag-zaman", before: visit({}), text: "Küre bugündür. Geriye çek, ağ o güne dönsün.", action: { label: "24 ayı oynat", done: false, run: () => { setTimeout(() => go("ag", { oynat: 1 }), 60) } } },
    ]
  },
  bayiler: () => [{ at: "bayi-raf", text: "Tabelanın ışığı bayinin puanıdır." }, { at: "saha-ekibi", text: "Saha ekibi: bir kişiyi dükkâna sürükle, ziyaret planlansın." }],
  yenileme: () => [{ at: "gelgit", text: "Dalga vadesi gelen tutar; ıslak kum hâlâ kurtarılabilir." }, { at: "gelgit-hafta", text: "Kıyı bugün: solu geciken, sağı yaklaşan yenileme." }],
  hakedis: () => [{ at: "hakedis-akis", text: "Ayın parası kademelerden bayilere akar." }],
  tahsilat: () => [{ at: "tahsilat-egri", text: "Eğri, KDV dahil aylık tahsilat." }],
  adaylar: () => [{ at: "aday-harita", text: "Adayı boşluğa sürükle; uygunluğu orada yeniden ölçülür." }, { at: "aday-hat", text: "Başvuru beş adım; sonuncusunda bayi açılır." }],
  paketler: () => [{ at: "paket-raf", text: "Fiyatı oyna; yıllık ciro etkisi anında değişir." }],
}
export const tourOf = (page) => (TOUR[page]?.() ?? []).filter(Boolean)
