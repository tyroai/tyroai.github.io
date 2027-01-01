import { downloadXlsx, iso } from "@tyro/ui"
import { STATES, TODAY } from "@/state/index.js"

const LIRA = '#,##0 "₺"'
/** Yenileme listesi: seçilenler ya da bütün kuyruk */
export const renewalsXlsx = (rows, name = "yenileme") => downloadXlsx(`${name}-${iso(TODAY)}`, [{
  name: "Yenileme", rows,
  columns: [
    { title: "Vade", get: (r) => iso(r.date), width: 12 }, { title: "İşletme", key: "biz", width: 30 }, { title: "Tür", key: "type", width: 14 }, { title: "Bayi", key: "dealerName", width: 16 }, { title: "Bölge", key: "region", width: 20 },
    { title: "Paket", key: "pkgName", width: 12 }, { title: "Plan", key: "plan", width: 9 }, { title: "Tutar (KDV hariç)", key: "amount", width: 18, format: LIRA }, { title: "Kaçma olasılığı", key: "risk", width: 16, format: "0%" }, { title: "Beklenen kayıp", get: (r) => Math.round(r.amount * r.risk), width: 16, format: LIRA },
    { title: "Durum", get: (r) => STATES[r.state].label, width: 16 }, { title: "Sessiz gün", key: "silent", width: 11 }, { title: "Hatırlatma", key: "reminded", width: 11 }, { title: "Sorumlu", get: (r) => r.owner?.name ?? "", width: 18 },
  ],
}])
