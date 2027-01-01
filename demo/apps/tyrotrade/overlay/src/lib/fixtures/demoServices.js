/**
 * DEMO: Microsoft Graph, tyroTrade API (`/api/trade/*`) ve diğer servislerin sahte cevapları.
 * `null` dönerse istek gerçek ağa gider (yalnız uygulamanın kendi statik dosyaları için).
 */
import { photoOf } from "@tyro/world/faces.js"
import { DIRECTORY, bootstrapPayload, getTable } from "./demoData"
import { emBiRealized, emBiMonthDetail, fabricExposure, fabricShipPlan, liveFxRates } from "./demoFinance"

const json = (body, status = 200) =>
  new Response(status === 204 ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  })

/** Arayüz dili: kaynağın LocaleProvider'ı `<html lang>` olarak yazar. */
const say = (tr, en) => (document.documentElement.lang === "tr" ? tr : en)

const me = () => ({
  id: "0d3f9a52-6b1e-4c7a-9e21-5a8c3f1b7d01",
  displayName: "Ömer Gümüş",
  givenName: "Ömer",
  surname: "Gümüş",
  mail: "omer.gumus@tyrotech.example",
  userPrincipalName: "omer.gumus@tyrotech.example",
  jobTitle: say("Satış Yöneticisi", "Sales Manager"),
  department: say("Satış", "Sales"),
  companyName: "TYRO Tech",
  officeLocation: "İstanbul · Maslak",
  mobilePhone: "+90 555 010 20 30",
  businessPhones: ["+90 212 010 20 30"],
  preferredLanguage: "tr-TR",
  city: "İstanbul",
  country: "Türkiye",
})

const people = () => [
  ["Barış Taşkın", "baris.taskin@tyrotech.example", say("Lojistik Uzmanı", "Logistics Specialist")],
  ["Mert Aksoy", "mert.aksoy@tyrotech.example", say("Operasyon Müdürü", "Operations Manager")],
  ["Pelin Kocabaş", "pelin.kocabas@tyrotech.example", say("Finans Uzmanı", "Finance Specialist")],
  ["Selin Aydın", "selin.aydin@tyrotech.example", say("Satış Direktörü", "Sales Director")],
]

const iso = (d) => new Date(Date.now() + d * 86400000).toISOString().slice(0, 19)

function mails() {
  const PEOPLE = people()
  const ME = me()
  const subj = [
    [
      say("Yükleme limanına varış · MV KESTREL BAY", "Arrival at load port · MV KESTREL BAY"),
      say("Karaçi'ye varış laycan'ın bitişinden bir gün sonra. Uzatma konuşalım mı?", "She reaches Karachi a day after the laycan closes. Shall we ask for an extension?"),
    ],
    [
      say("Rıhtım sırası · Manila", "Berth line-up · Manila"),
      say("EMERALD SEXTANT'ın rıhtımı önceki rezervasyona verildi, sırada ikinci.", "EMERALD SEXTANT lost her berth to an earlier booking and is second in line."),
    ],
    [
      say("Navlun faturası onayı", "Freight invoice for approval"),
      say("Ekteki navlun faturasını onayınıza sunarım.", "Please find the freight invoice attached for your approval."),
    ],
    [
      say("Dönem kapanışı · sabit giderler", "Period close · fixed costs"),
      say("Ay sonu dağıtımı için merkez onaylarını bekliyoruz.", "We are waiting for the cost center approvals to close the month."),
    ],
  ]
  return subj.map(([s, p], i) => ({
    id: `demo-mail-${i}`,
    subject: s,
    bodyPreview: p,
    receivedDateTime: `${iso(-i * 0.4)}Z`,
    isRead: i > 1,
    importance: i === 0 ? "high" : "normal",
    hasAttachments: i === 2,
    webLink: "#",
    from: { emailAddress: { name: PEOPLE[i][0], address: PEOPLE[i][1] } },
    toRecipients: [{ emailAddress: { name: ME.displayName, address: ME.mail } }],
    ccRecipients: [],
    body: { contentType: "html", content: `<p>${p}</p>` },
  }))
}

function events() {
  const base = new Date()
  base.setMinutes(0, 0, 0)
  const PEOPLE = people()
  const ev = [
    [1, 1, say("Haftalık sefer durumu", "Weekly voyage status"), "Teams"],
    [3, 1, say("Filipinler P&L gözden geçirme", "Philippines P&L review"), say("Toplantı Odası 4", "Meeting Room 4")],
    [26, 1, say("Navlun teklifi değerlendirme", "Freight offer review"), "Teams"],
  ]
  return ev.map(([h, dur, s, loc], i) => {
    const st = new Date(base.getTime() + h * 3600000)
    const en = new Date(st.getTime() + dur * 3600000)
    return {
      id: `demo-ev-${i}`,
      subject: s,
      start: { dateTime: st.toISOString().slice(0, 19), timeZone: "UTC" },
      end: { dateTime: en.toISOString().slice(0, 19), timeZone: "UTC" },
      location: { displayName: loc },
      isOnlineMeeting: loc === "Teams",
      onlineMeeting: loc === "Teams" ? { joinUrl: "#" } : null,
      organizer: { emailAddress: { name: PEOPLE[i][0], address: PEOPLE[i][1] } },
      attendees: [],
      isAllDay: false,
      showAs: "busy",
      responseStatus: { response: "accepted" },
      webLink: "#",
    }
  })
}

/** Kişinin fotoğrafı ortak dünyadan: aynı kişi bütün tyro uygulamalarında aynı yüzle görünür. */
async function face(path) {
  const who = /^\/me\//.test(path) ? me().mail : decodeURIComponent(path.split("/")[2] ?? "").toLowerCase()
  const name = who === me().mail ? me().displayName : (people().find((x) => x[1] === who)?.[0] ?? DIRECTORY.find((x) => x[0] === who)?.[1])
  const src = name && photoOf(name)
  return src ? fetch(src) : json({ error: { code: "ImageNotFound" } }, 404)
}

function graph(url, init) {
  const u = new URL(url)
  const p = u.pathname.replace(/^\/(v1\.0|beta)/, "")
  const method = (init.method || "GET").toUpperCase()
  if (method !== "GET") {
    if (/checkMemberGroups|getMemberGroups/.test(p)) return json({ value: [] })
    return json(null, 202)
  }
  if (/\/photos?\/.*\$value$/.test(p)) return face(p)
  if (/\/photo|\/\$value$|\/content$|\/thumbnails/.test(p)) return json({ error: { code: "ImageNotFound" } }, 404)
  if (/\/presence$/.test(p)) return json({ availability: "Available", activity: "Available" })
  const PEOPLE = people()
  if (p === "/me") return json(me())
  if (/^\/me\/manager/.test(p)) return json({ ...me(), displayName: PEOPLE[3][0], mail: PEOPLE[3][1], jobTitle: PEOPLE[3][2], id: "m1" })
  if (/^\/users\/[^/]+$/.test(p)) {
    const who = decodeURIComponent(p.split("/")[2])
    const person = PEOPLE.find((x) => x[1] === who)
    return json(person ? { id: who, displayName: person[0], mail: person[1], jobTitle: person[2] } : me())
  }
  if (/mailFolders\/inbox\/messages/.test(p) || /^\/me\/messages$/.test(p)) {
    const v = mails()
    return json({ value: v, "@odata.count": v.filter((m) => !m.isRead).length })
  }
  if (/calendarView|\/events$/.test(p)) return json({ value: events() })
  return json({ value: [] })
}

async function trade(op, url, init) {
  if (op === "bootstrap") return json(bootstrapPayload())
  if (op === "userNames") {
    let upns = []
    try {
      upns = JSON.parse(String(init.body || "{}")).upns ?? []
    } catch {
      /* boş */
    }
    const names = Object.fromEntries(
      upns.map((u) => [u, DIRECTORY.find((x) => x[0] === u)?.[1] ?? u]),
    )
    return json({ names })
  }
  if (op === "emBiRealized") return json(emBiRealized(new URL(url, location.href).searchParams.get("fy")))
  if (op === "emBiMonthDetail") return json(emBiMonthDetail(new URL(url, location.href).searchParams.get("month")))
  if (op === "fabricShipPlan") return json(fabricShipPlan())
  if (op === "fabricExposure") return json(fabricExposure())
  if (op === "fxRates") return json(liveFxRates())
  if (op === "roleSync") return json({ ok: true })
  if (op === "health") return json({ ok: true })
  // Yazma işlemleri bellekte "başarılı" sayılır.
  if ((init.method || "GET").toUpperCase() !== "GET") return json({ ok: true })
  return json({ error: "not-configured" }, 503)
}

export async function routeService(url, init) {
  const s = String(url)
  if (/^https:\/\/graph\.microsoft\.com\//.test(s)) return graph(s, init)
  const t = /\/api\/trade\/([^/?]+)/.exec(s)
  if (t) return trade(decodeURIComponent(t[1]), s, init)
  if (/\/api\/(health|errors?|report|telemetry)/.test(s)) return json(null, 204)
  if (/^\/api\//.test(s) || s.startsWith(`${location.origin}/api/`)) return json({ error: "not-configured" }, 503)
  if (/directline|powerplatform\.com|api\.powerbi|dynamics\.com/i.test(s)) return json({ error: "demo-offline" }, 503)
  void getTable
  return null
}
