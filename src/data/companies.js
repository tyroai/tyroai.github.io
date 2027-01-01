/**
 * ŞİRKETLER: Hakkımızda (`/about`) ve Ekibimiz kartlarındaki şirket satırı. Demo için KURGUSAL; grubun adı ve
 * rakamları ortak dünyadan okunur (packages/tyro-world/src/companies.js). Rol, tanıtım ve etiketler dört sözlükte (`about.*`).
 */
import { GROUP, company } from "@tyro/world/companies.js"

export const COMPANIES = [
  {
    id: "tyro",
    name: GROUP.name,
    role: "parent",
    url: "https://tyroai.github.io",
    facts: ["founded", "facilities", "sourcing", "customers"].map((id) => ({ id, value: GROUP[id] })),
  },
  {
    id: "tyrotech",
    name: company("TYTC").short,
    role: "affiliate",
    parent: "tyro",
    url: "https://tyroai.github.io",
    focus: ["digital", "supplyChain", "ai"],
  },
]
