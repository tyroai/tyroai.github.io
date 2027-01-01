import { COMPANIES } from "@/data/hrValues"
import {
  BOX_CSS,
  esc,
  field,
  formAmount,
  formDate,
  page,
  stat,
} from "@/features/selfservice/lib/formShell"
import { extraValue } from "@/lib/selfServiceFields"


const EXPENSE_CSS =
  BOX_CSS +
  ".pill{padding:4px 12px;background:#fff;color:var(--ink);font-weight:550;" +
  "box-shadow:inset 0 0 0 1px var(--hair)}" +
  ".hero{margin-bottom:6mm;border:1px solid var(--hair);border-radius:10px;background:#fff;" +
  "box-shadow:none}" +
  ".hero div{padding:3.6mm 4mm}.hero div+div{border-left:1px solid var(--hair)}" +
  ".big{font-size:20px}" +
  ".cols{gap:6mm;align-items:start;margin-bottom:0}.cols .f{grid-template-columns:34mm 1fr}" +
  ".tbl{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}" +
  ".tbl th{padding:2.2mm 3mm 2.2mm 0;text-align:left;color:var(--muted);font-size:11.5px;" +
  "font-weight:500;border-bottom:1px solid var(--hair)}" +
  ".tbl td{padding:2.5mm 3mm 2.5mm 0;border-top:1px solid var(--hair);vertical-align:top}" +
  ".tbl tr:first-child td{border-top:0}" +
  ".tbl th:first-child,.tbl td:first-child{padding-left:4mm}" +
  ".tbl .sn{width:12mm;color:var(--faint)}" +
  ".tbl .n{text-align:right;padding-right:4mm;white-space:nowrap}" +
  ".tbl td.n{font-weight:600}" +
  ".tbl td.n small{margin-left:1.5mm;color:var(--muted);font-weight:500}" +
  ".tbl thead{display:table-header-group}.tbl tr{break-inside:avoid}" +
  ".box.lines{break-inside:auto;overflow:visible}.cols .box{margin-bottom:0}"

const REPORTING_CURRENCY = "USD"

const num = (v) => {
  if (v == null || v === "") return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

function companyCurrencyOf(lines) {
  const rated = lines.find((l) => num(extraValue(l.extra, "exchangeRate")) === 1)
  const domestic = lines.find(
    (l) =>
      num(extraValue(l.extra, "amountMst")) == null &&
      num(extraValue(l.extra, "amountReporting")) != null,
  )
  return (rated ?? domestic)?.currency ?? ""
}

function sumKnown(lines, valueOf) {
  let sum = 0
  for (const l of lines) {
    const v = valueOf(l)
    if (v == null) return ""
    sum += v
  }
  return lines.length ? formAmount(sum) : ""
}

export function expenseFormData(record, person) {
  const profile = person?.profile ?? {}
  const lines = record.lines ?? []
  const companyCurrency = companyCurrencyOf(lines)
  const ownIn = (l, currency) => (currency && l.currency === currency ? num(l.amount) : null)
  const companyOf = (l) => num(extraValue(l.extra, "amountMst")) ?? ownIn(l, companyCurrency)
  const reportingOf = (l) =>
    num(extraValue(l.extra, "amountReporting")) ??
    ownIn(l, REPORTING_CURRENCY) ??
    (companyCurrency === REPORTING_CURRENCY ? companyOf(l) : null)
  const code = String(record.company ?? "").toUpperCase()
  const manager = profile.manager ?? {}
  return {
    company: COMPANIES[code] ?? record.company ?? "",
    number: record.number ?? "",
    date: formDate(extraValue(record.extra, "reportDate") ?? record.date),
    totalCompany: sumKnown(lines, companyOf),
    companyCurrency,
    totalReporting: sumKnown(lines, reportingOf),
    reportingCurrency: REPORTING_CURRENCY,
    lines: lines.map((l) => ({
      date: formDate(l.date),
      category: l.category ?? "",
      firm: extraValue(l.extra, "vendor") ?? "",
      document: extraValue(l.extra, "receipt") ?? "",
      costCenter: extraValue(l.extra, "costCenter") ?? "",
      amount: formAmount(l.amount),
      currency: l.currency ?? "",
    })),
    employee: {
      name: profile.name ?? "",
      personnelNo: profile.personnel ?? person?.worker?.personnel ?? "",
      department: profile.department ?? "",
      position: profile.title ?? "",
    },
    manager: {
      name: manager.name ?? "",
      personnelNo: manager.personnel ?? "",
      department: manager.department ?? "",
      position: manager.title ?? "",
    },
  }
}

function personBox(heading, prefix, rows) {
  if (!rows.some(([, , value]) => value)) return ""
  const body = rows
    .map(([label, key, value]) =>
      field(label, value ? esc(value) : "—", { key: `${prefix}-${key}` }),
    )
    .join("")
  return `<section class="box"><h2>${heading}</h2>${body}</section>`
}

export function renderExpenseForm(d) {
  const v = (k) => esc(d[k])
  const hero =
    stat("Tarih", v("date")) +
    stat("Toplam Tutar (Şirket Para Birimi)", v("totalCompany"), v("companyCurrency")) +
    stat("Toplam Tutar (RPB)", v("totalReporting"), v("reportingCurrency"))
  const head =
    '<tr><th class="sn">Sn</th><th>Tarih</th><th>Masraf Kategorisi</th><th>Firma</th>' +
    '<th>Belge No</th><th>M.Merkezi</th><th class="n">Tutar</th></tr>'
  const rows = (d.lines ?? [])
    .map((ln, i) => {
      const unit = ln.amount && ln.currency ? `<small>${esc(ln.currency)}</small>` : ""
      return (
        `<tr><td class="sn">${i + 1}</td><td>${esc(ln.date)}</td><td>${esc(ln.category)}</td>` +
        `<td>${esc(ln.firm)}</td><td>${esc(ln.document)}</td><td>${esc(ln.costCenter)}</td>` +
        `<td class="n">${esc(ln.amount)}${unit}</td></tr>`
      )
    })
    .join("")
  const e = d.employee ?? {}
  const m = d.manager ?? {}
  const people =
    personBox("Harcamayı Yapan", "emp", [
      ["Ad Soyad", "name", e.name],
      ["Sicil No", "personnel", e.personnelNo],
      ["Bölümü", "department", e.department],
      ["Pozisyon", "position", e.position],
    ]) +
    personBox("Bağlı Olduğu Kişi", "mgr", [
      ["Ad Soyad", "name", m.name],
      ["Sicil No", "personnel", m.personnelNo],
      ["Bölümü", "department", m.department],
      ["Pozisyon", "position", m.position],
    ])
  const body =
    `<section class="hero">${hero}</section>` +
    '<section class="box lines"><h2>Masraflar</h2>' +
    `<table class="tbl"><thead>${head}</thead><tbody>${rows}</tbody></table></section>` +
    (people ? `<div class="cols">${people}</div>` : "")
  return page({
    title: `Masraf Formu · ${v("number")}`,
    heading: "Masraf Formu",
    sub: v("company"),
    pill: v("number"),
    body,
    css: EXPENSE_CSS,
  })
}
