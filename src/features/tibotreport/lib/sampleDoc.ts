// Uydurma belge: birim testleri ve geliştirmede oturumsuz gezme (`?devauth=1`) için. Gerçek veri yok;
// üretim paketine girmez (yalnız DEV dalında içe aktarılır).
import { FLAG, type ReportDoc } from "./doc"

const DEPTS = [
  "Muhasebe\tVergi ve Muhasebe",
  "Satış\tTürkiye",
  "Finance\tÖrnek Şirket",
  "Finans\tTYRO Tech",
  "Üretim Planlama ve Kalite",
  "Sistem Destek\tBilgi Teknolojileri",
  "\tTYRO Tech",
]
const TEAMS = [
  "Sistem Destek / System Support",
  "Kurumsal Sistemler-FI / Enterprise Systems – Finance",
  "Siber Güvenlik / Cybersecurity",
]
const FORMS = [
  "",
  "D365 Yetki Talebi",
  "Günlük Deftere Nakil Hatası",
  "Yazıcı Tanımlama Talebi",
  "Satış ve Satınalma Sipariş Oluşturma Sorunları",
]
const SERVICES = [
  "ERP-D365 - Finans Muhasebe",
  "ERP-D365 - Tedarik Zinciri",
  "E-Posta/Outlook",
  "Yazıcı",
  "Bilgisayar",
]
const COUNTRIES = ["TR", "US", "IQ", "NL", ""]
const COMPANIES = ["Örnek Tahıl", "Örnek Gıda", "Örnek Liman", "Örnek Tohum", ""]
const DAYS = 487

/** Aynı tohum aynı belge: ekran denemeleri ve testler kararlı. */
export function sampleDoc(perDay = 9): ReportDoc {
  let seed = 7
  const next = (n: number) => {
    seed = (seed * 48271) % 2147483647
    return seed % n
  }
  const cols: ReportDoc["cols"] = {
    no: [],
    day: [],
    dept: [],
    person: [],
    topic: [],
    form: [],
    team: [],
    service: [],
    agent: [],
    country: [],
    company: [],
    hours: [],
    done: [],
    flags: [],
    errors: [],
  }
  for (let day = 0; day < DAYS; day++) {
    // İlk gün pazartesi: hafta sonu az talep.
    const load = day % 7 > 4 ? 1 : perDay + next(5) - (day > 390 ? 2 : 0)
    for (let k = 0; k < load; k++) {
      const topic = [0, 0, 0, 2, 2, 1, 3, 5, 6, 7, 8, 4][next(12)]
      const dept = topic === 2 ? next(2) * 3 : topic === 4 ? 5 : next(DEPTS.length)
      const open = day > DAYS - 4 ? next(3) === 0 : next(70) === 0
      cols.no.push(cols.no.length + 1000)
      cols.day.push(day)
      cols.dept.push(dept)
      cols.person.push(dept * 6 + next(6))
      cols.topic.push(topic)
      cols.form.push(topic === 1 ? 1 : topic === 2 && next(2) ? 2 : next(3) ? 0 : 3 + next(2))
      cols.team.push(topic === 2 ? 1 : topic === 4 ? 2 : 0)
      cols.service.push(topic === 2 ? 0 : topic === 6 ? 1 : 2 + (k % 3))
      cols.agent.push((topic * 3 + k) % 9)
      cols.country.push(k % 9 ? 0 : 1 + (day % 4))
      cols.company.push(k % 11 ? (dept * 3 + (k % 2)) % 4 : 4)
      // Kapanış bugünü geçmez.
      const took = next(8) === 0 ? 80 + next(200) : 0.3 + next(60) / 10
      const hours = Math.min(took, Math.max(8, (DAYS - 1 - day) * 24))
      cols.hours.push(open ? -1 : hours)
      // Mesai 9'da başlar.
      cols.done.push(open ? -1 : Math.min(DAYS - 1, day + Math.floor((9 + hours) / 24)))
      cols.flags.push(
        (open ? FLAG.open : 0) |
          (next(13) === 0 ? FLAG.reopened : 0) |
          (next(topic === 1 ? 3 : 7) === 0 ? FLAG.handed : 0) |
          (next(3) ? FLAG.repeat : 0) |
          (next(4) === 0 ? (day % 37 === 0 ? FLAG.unhappy : FLAG.happy) : 0),
      )
      cols.errors.push(
        topic === 2 && next(4) === 0 ? 1 << next(3) : topic === 5 ? 8 : topic === 1 ? 16 : 0,
      )
    }
  }
  return {
    v: 1,
    base: "2025-09-01",
    asOf: "2026-12-31T08:48",
    today: DAYS - 1,
    cols,
    names: {
      dept: DEPTS,
      person: Array.from({ length: DEPTS.length * 6 }, (_, i) => `Örnek Kişi ${i + 1}`),
      form: FORMS,
      team: TEAMS,
      service: SERVICES,
      agent: Array.from({ length: 9 }, (_, i) => `Örnek Uzman ${i + 1}`),
      country: COUNTRIES,
      company: COMPANIES,
    },
    itDepts: [5],
    crew: [0, 1, 2, 3],
    method: { labelled: 4000, accuracy: 77 },
  }
}
