// Plan defteri gerçek Excel: özet, ay × aile çaprazı (₺ ve ton), satır satır döküm, düzeltmeler ve onay.
import { downloadXlsx, iso, month, sum, today } from "@tyro/ui"
import { CHAIN, FAMILIES, store } from "../state/index.js"

const N0 = "#,##0", P1 = "0.0%"
const name = (m) => `${month(m.date, true)} ${m.date.getFullYear()}`

export async function planXlsx(w) {
  const { locks, round } = store.get(), lira = w.ledger("lira"), ton = w.ledger("ton")
  const cross = (rows, title) => ({
    name: title,
    columns: [{ title: "Ay", get: (r) => r.label, width: 16 }, ...FAMILIES.map((f, i) => ({ title: f, get: (r) => r.cells[i], format: N0, width: Math.max(13, f.length + 2) })), { title: "Plan", key: "value", format: N0, width: 15 }, { title: "Hedef", key: "target", format: N0, width: 15 }, { title: "Fark", key: "gap", format: N0, width: 14 }, { title: "Fark %", get: (r) => r.gap / r.target, format: P1 }, { title: "Geçen yıl", key: "last", format: N0, width: 15 }, { title: "Durum", key: "state" }],
    rows: [...rows.map((m) => ({ ...m, label: name(m), cells: m.cells.map((c) => Math.round(c.value)), state: locks[m.key] ? "Kilitli" : "Açık" })), { label: "Toplam", cells: FAMILIES.map((_, i) => sum(rows, (m) => m.cells[i].value)), value: sum(rows, (m) => m.value), target: sum(rows, (m) => m.target), gap: sum(rows, (m) => m.gap), last: sum(rows, (m) => m.last), state: "" }],
  })
  const flat = lira.flatMap((m, i) => m.cells.map((c, q) => ({ m, c, t: ton[i].cells[q] })))
  const t = w.total({}, "lira", 12), k = w.total({}, "ton", 12), sheets = [
    { name: "Özet", columns: [{ title: "Ölçü", key: "a", width: 24 }, { title: "₺", key: "b", format: N0, width: 18 }, { title: "Ton", key: "c", format: N0, width: 14 }], rows: [["Plan", t.mid, k.mid], ["Hedef", t.target, k.target], ["Hedefe fark", t.gap, k.gap], ["Geçen yıl", t.last, k.last], ["Alt sınır", t.lo, k.lo], ["Üst sınır", t.hi, k.hi]].map(([a, b, c]) => ({ a, b, c })) },
    cross(lira, "Plan ₺"), cross(ton, "Plan ton"),
    { name: "Döküm", columns: [{ title: "Ay", get: (r) => name(r.m), width: 16 }, { title: "Aile", get: (r) => r.c.family, width: 18 }, { title: "Plan ₺", get: (r) => r.c.value, format: N0, width: 15 }, { title: "Sistem ₺", get: (r) => r.c.sistem, format: N0, width: 15 }, { title: "Hedef ₺", get: (r) => r.c.target, format: N0, width: 15 }, { title: "Fark ₺", get: (r) => r.c.gap, format: N0, width: 14 }, { title: "Geçen yıl ₺", get: (r) => r.c.last, format: N0, width: 15 }, { title: "Plan ton", get: (r) => r.t.value, format: N0 }, { title: "Hedef ton", get: (r) => r.t.target, format: N0 }], rows: flat },
    { name: "Düzeltmeler", columns: [{ title: "Ay", get: (r) => name(r.m), width: 16 }, { title: "Aile", get: (r) => r.c.family, width: 18 }, { title: "Sistem ₺", get: (r) => r.c.sistem, format: N0, width: 15 }, { title: "Plan ₺", get: (r) => r.c.value, format: N0, width: 15 }, { title: "Değişim", get: (r) => r.c.value / r.c.sistem - 1, format: P1 }, { title: "Neden", get: (r) => r.c.edit.why, width: 18 }, { title: "Düzelten", get: (r) => r.c.edit.by, width: 18 }, { title: "Tarih", get: (r) => r.c.edit.at, width: 12 }], rows: flat.filter((r) => r.c.edit) },
    { name: "Onay", columns: [{ title: "Kişi", key: "who", width: 20 }, { title: "Görev", key: "duty", width: 14 }, { title: "Tarih", key: "at", width: 12 }], rows: CHAIN.map((c, i) => ({ who: c.person.name, duty: c.duty, at: i < round.step ? round.log[i]?.at : "Bekliyor" })) },
  ]
  await downloadXlsx(`tyro-forecast-plan-${iso(today())}`, sheets)
}
