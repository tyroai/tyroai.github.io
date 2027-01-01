import { deptKey, FLAG, type ReportDoc } from "./doc"

/** Görevlinin satırı (`api/lib/tibotReport.js` › rowOf). `at`: açılış, 1970'ten beri dakika. */
export type Row = [
  id: number,
  at: number,
  hours: number,
  dept: string,
  person: string,
  topic: number,
  form: string,
  team: string,
  flags: number,
  errors: number,
  service: string,
  agent: string,
  country: string,
  /** Departmanın Ticket'ta bağlı olduğu yer; en üstteyse boş. */
  under: string,
  company: string,
]
export type Method = ReportDoc["method"]

export const BASE = "2025-09-01"
const REPEAT_DAYS = 30
// Türkiye yıl boyu UTC+3: gün sınırı, okuyanın saat diliminden bağımsız.
const dayOf = (minutes: number) => Math.floor((minutes + 180) / 1440)
const FIRST = dayOf(Date.parse(`${BASE}T00:00:00+03:00`) / 60_000)

/** Yenide geleni eskisinin üstüne yazar (aynı talep yeniden gelmiş olabilir), açılış sırasıyla. */
export function mergeRows(old: Row[], fresh: Row[]): Row[] {
  const byId = new Map(old.map((r) => [r[0], r]))
  for (const r of fresh) byId.set(r[0], r)
  return [...byId.values()].sort((a, b) => a[1] - b[1] || a[0] - b[0])
}

/** Ad → sıra; ilk görülen ilk sırada. */
function dictionary(first: string[] = []) {
  const at = new Map(first.map((name, i) => [name, i]))
  return {
    of(name: string) {
      let i = at.get(name)
      if (i === undefined) at.set(name, (i = at.size))
      return i
    },
    names: () => [...at.keys()],
  }
}

/** Satırlardan sayfanın belgesi. `asOf`: verinin çekildiği an (ISO). */
export function buildDoc(rows: Row[], asOf: string, method: Method): ReportDoc {
  const dept = dictionary()
  const person = dictionary()
  // Form seçilmemiş talep hep sıfırıncı sırada (sayfa "formsuz" diye ona bakar).
  const form = dictionary([""])
  const team = dictionary()
  const service = dictionary()
  const agent = dictionary()
  const country = dictionary()
  const company = dictionary()
  const it = new Set<number>()
  const crew = new Set<number>()
  const last = new Map<string, number>()
  // Altında departman olan en üst kayıt şirkettir: doğrudan ona bağlı kişinin departmanı girilmemiş.
  const companies = new Set(rows.map((r) => r[13]))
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
  for (const row of rows) {
    const [no, at, hours, deptName, personName, topic, formName, teamName, bits, errors] = row
    const day = dayOf(at) - FIRST
    const d = dept.of(deptKey(deptName, row[13], companies))
    const p = person.of(personName)
    if (bits & FLAG.it) it.add(d)
    if (bits & FLAG.crew) crew.add(p)
    // Tekrar: aynı kişi, aynı konu, son 30 gün içinde.
    const key = `${p}:${topic}`
    const seen = last.get(key)
    last.set(key, day)
    const repeat = seen !== undefined && day - seen <= REPEAT_DAYS ? FLAG.repeat : 0
    cols.no.push(no)
    cols.day.push(day)
    cols.dept.push(d)
    cols.person.push(p)
    cols.topic.push(topic)
    cols.form.push(form.of(formName))
    cols.team.push(team.of(teamName))
    cols.service.push(service.of(row[10]))
    cols.agent.push(agent.of(row[11]))
    cols.country.push(country.of(row[12]))
    cols.company.push(company.of(row[14]))
    cols.hours.push(hours)
    cols.done.push(hours < 0 ? -1 : dayOf(at + hours * 60) - FIRST)
    cols.flags.push((bits & ~(FLAG.it | FLAG.crew)) | repeat)
    cols.errors.push(errors)
  }
  return {
    v: 1,
    base: BASE,
    asOf,
    today: dayOf(Date.parse(asOf) / 60_000) - FIRST,
    cols,
    names: {
      dept: dept.names(),
      person: person.names(),
      form: form.names(),
      team: team.names(),
      service: service.names(),
      agent: agent.names(),
      country: country.names(),
      company: company.names(),
    },
    itDepts: [...it],
    crew: [...crew],
    method,
  }
}
