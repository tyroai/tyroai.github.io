// Uygulama kataloğu (Dataverse `tyro_launcherapps` karşılığı): asistanlar, AI uygulamaları, iş
// uygulamaları. Asistanlar her sette aynı iki tanedir (+ sektör eklemeleri); uygulamalar sektöre göre gelir.
import { tyroApp } from "../src/tyro-brand/tyroApps.js"
import { PERSONA } from "./persona.js"

export const TYPE = { agent: 100000000, ai: 100000001, business: 100000002 }

const BASE_AGENTS = [
  {
    name: "tyro Office",
    type: "agent",
    description: "İzin, masraf, takvim ve günlük işlerin için kurumsal asistan.",
    agentId: "demo_tyroOffice",
    icon: "Robot01Icon",
  },
  {
    name: "tyro Sales",
    type: "agent",
    description: "Satış hedefi, fırsat ve müşteri sorularını yanıtlar.",
    agentId: "demo_tyroSales",
    icon: "Target02Icon",
  },
]

const BASE_BUSINESS = [
  { name: "Outlook", type: "business", description: "Posta ve takvim", url: "https://outlook.office.com", icon: "Office365Icon" },
  { name: "Teams", type: "business", description: "Toplantı ve sohbet", url: "https://teams.microsoft.com", icon: "Office365Icon" },
]

// AI çözümleri: her veri setinde aynı yedi ürün. Her biri aynı sitede kendi yolunda çalışan demo uygulaması
// (`apps/<kimlik>`; Ticket ana uygulamanın içinde). Adres ve ipucu tek kaynaktan: uygulama menüsünün listesi
// (`tyro-brand/tyroApps.js`). Sıra, anasayfadaki vitrinin yerleşimidir (`features/dashboard/vitrin`).
const SITE = "https://tyroai.github.io"
const AI_SOLUTIONS = [
  ["forecast", "tyro Forecast", "AnalyticsUpIcon"],
  ["project", "tyro Project", "UserGroupIcon"],
  ["sign", "tyro Sign", "SignatureIcon"],
  ["trade", "tyro Trade", "CargoShipIcon"],
  ["franchise", "tyro Franchise", "Store01Icon"],
  ["stock", "tyro Stock", "Package01Icon"],
  ["ticket", "tyro Ticket", "Ticket01Icon"],
].map(([id, name, icon]) => {
  const { path, hint } = tyroApp(id)
  return { name, type: "ai", description: hint, url: SITE + path, icon }
})

/** Veri setinin kataloğu: sabit asistanlar + sektör asistanları + AI çözümleri + iş uygulamaları. */
export function buildCatalog(dataset) {
  const agents = [...BASE_AGENTS]
  if (dataset.salesAgentDescription) agents[1] = { ...agents[1], description: dataset.salesAgentDescription }
  const business = (dataset.apps ?? []).filter((a) => a.type !== "ai")
  return [...agents, ...(dataset.agents ?? []), ...AI_SOLUTIONS, ...business, ...BASE_BUSINESS]
}

const guidFor = (i) => `c0a7a100-5e2b-4c3d-8f10-${String(2000 + i).padStart(12, "0")}`

export function catalogRows(dataset) {
  return buildCatalog(dataset).map((c, i) => ({
    tyro_launcherappid: guidFor(i),
    tyro_name: c.name,
    tyro_type: TYPE[c.type],
    tyro_description: c.description,
    tyro_url: c.url ?? "#",
    tyro_tenantid: "",
    tyro_clientid: "",
    tyro_agentid: c.agentId ?? "",
    tyro_iconname: c.icon,
    tyro_sortorder: i + 1,
    tyro_isactive: true,
  }))
}

/** Kendi yetki satırım: yönetici değil; asistan ve AI uygulamalarının hepsine erişim var. */
export function authorizedRow(dataset) {
  const apps = buildCatalog(dataset)
    .filter((c) => c.type !== "business")
    .map((c) => c.name)
    .join(";")
  return {
    tyro_authorizedappid: "c0a7a100-5e2b-4c3d-8f10-000000009001",
    tyro_useremail: PERSONA.userPrincipalName,
    tyro_apps: apps,
    tyro_isadmin: false,
  }
}
