// "Nasıl okunur?": sayfa başına en çok 4 adım, her biri en çok 12 sözcük. Hedefler `data-light` ya da lightTarget adları (KONTRAT.md).
import { go } from "@tyro/ui"
import { dealers, hollows, payoutDesk, view } from "@/state/index.js"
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
  yenileme: () => [{ at: "gelgit", text: "Dalga vadesi gelen tutar; ıslak kum hâlâ kurtarılabilir." }, { at: "gelgit-hafta", text: "Kıyı bugün: bir yanı geciken, öbür yanı yaklaşan yenileme." }],
  hakedis: () => {
    const desk = payoutDesk(location.hash.match(/hakedis\/(\d{4}-\d{2})/)?.[1]) // açık olan ay
    return [
      { at: "hakedis-akis", text: desk.ready.length ? "Para bayilere akar; kapıyı çek, geçtiğin bayiler onaylanır." : "Para bayilere akar; her şerit bir bayinin hakedişi." },
      !view.get().dealer && desk.decide.length > 0 && { at: "hakedis-karar", text: "Düğüm itiraz, halka sıra dışı iade: ikisi de kararını bekler." },
    ]
  },
  tahsilat: () => [{ at: "tahsilat-egri", text: "Her tane bir ödeme; yığın büyüdükçe ayın tahsilatı büyür." }],
  adaylar: () => [{ at: "aday-harita", text: "Adayı boşluğa sürükle; uyumu orada yeniden ölçülür." }, { at: "aday-hat", text: "Başvuru beş adım; sonuncusunda bayi açılır." }],
  paketler: () => [{ at: "paket-raf", text: "Kapağı çek: uzayan teller ciro, kopanlar giden abonelik." }],
}
export const tourOf = (page) => (TOUR[page]?.() ?? []).filter(Boolean)
