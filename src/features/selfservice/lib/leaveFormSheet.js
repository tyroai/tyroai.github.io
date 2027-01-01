import { companyLabel } from "@/lib/companyName"
import {
  BOX_CSS,
  esc,
  field,
  formAmount,
  formDate,
  page,
} from "@/features/selfservice/lib/formShell"
import { extraValue } from "@/lib/selfServiceFields"


const LEAVE_CSS =
  "@page{size:A4 portrait;margin:12mm}" +
  ".sheet{width:186mm;padding:11mm 11mm 8mm}" +
  ".sheet:before{height:3px;background:var(--navy)}" +
  "h1{font-size:23px}" +
  ".pill{padding:4px 12px;background:#f1f5f9;color:var(--ink);font-weight:550;" +
  "box-shadow:inset 0 0 0 1px var(--hair)}" +
  BOX_CSS +
  ".box h2{background:#f8fafc}" +
  ".sig{display:grid;grid-template-columns:1fr 1fr;gap:16mm;margin-top:17mm}" +
  ".sig>div>div{padding-top:2.2mm;border-top:1px solid #94a3b8}" +
  ".sig span{display:block;color:var(--muted);font-size:12px}" +
  ".sig b{display:block;min-height:5mm;font-weight:500}" +
  ".sig p{margin:.6mm 0 0;font-weight:600;min-height:5mm}"

const clock = (v) => (typeof v === "string" ? v.slice(0, 5) : "")

export function leaveFormData(record, person) {
  const profile = person?.profile ?? {}
  const planned = Boolean(extraValue(record.extra, "planned"))
  const type = record.typeName || record.type || ""
  const days = Number(record.days) || 0
  const hours = Number(record.hours) || 0
  return {
    name: profile.name ?? "",
    personnelNo: profile.personnel ?? person?.worker?.personnel ?? "",
    hireDate: formDate(profile.hireDate),
    company: companyLabel(profile.companyCode, profile.company ?? ""),
    department: profile.department ?? "",
    position: profile.title ?? "",
    leaveType: type && planned ? `${type} - Planlı` : type,
    typeName: type,
    duration: days > 0 ? `${formAmount(days)} gün` : hours > 0 ? `${formAmount(hours)} saat` : "",
    durationNote: days > 0 && hours > 0 ? `${formAmount(hours)} saat` : "",
    startDate: formDate(record.start),
    startTime: clock(extraValue(record.extra, "startTime")),
    endDate: formDate(record.end),
    endTime: clock(extraValue(record.extra, "endTime")),
    balance: formAmount(person?.balance?.remain),
    description: record.description ?? "",
  }
}

export function renderLeaveForm(d) {
  const v = (k) => esc(d[k])
  const at = (date, time) => [date, time].filter(Boolean).join("  ")
  const personnel =
    field("Ad Soyad", v("name"), { key: "name" }) +
    field("İşe Giriş Tarihi", v("hireDate"), { key: "hire" }) +
    field("Şirketi", v("company"), { key: "company" }) +
    field("Bölümü", v("department"), { key: "department" }) +
    field("Pozisyon", v("position"), { key: "position" })
  const leave =
    field("Türü", v("leaveType")) +
    field("İzne Çıkış Tarihi", at(v("startDate"), v("startTime"))) +
    field("İzin Bitiş Tarihi", at(v("endDate"), v("endTime"))) +
    field("Süresi", v("duration"), { unit: v("durationNote") }) +
    field("Kalan Yıllık İzin Bakiyesi (Gün)", v("balance")) +
    field("Açıklama", v("description"))
  const sign =
    `<div><div><b></b><span>Personel İmzası</span></div><p>${v("name")}</p></div>` +
    "<div><div><b></b><span>Yönetici İmzası</span></div><p></p></div>"
  const body =
    `<section class="box"><h2>İzin Kullanan Personelin</h2>${personnel}</section>` +
    `<section class="box"><h2>İznin</h2>${leave}</section>` +
    `<section class="sig">${sign}</section>`
  return page({
    title: `Personel İzin/Görev Formu · ${v("name")}`,
    heading: "Personel İzin/Görev Formu",
    sub: `${v("name")} · Sicil No ${v("personnelNo")}`,
    pill: v("typeName") || v("leaveType"),
    body,
    css: LEAVE_CSS,
  })
}
