/**
 * ŞİRKETLER — demo: Hakkımızda (`/about`) ve Ekibimiz kartlarındaki şirket satırı. Kurgusal.
 * Adlar ortak dünyadan (`packages/tyro-world/src/companies.js`): tyro Trade'in sahibi grubun denizcilik ve dış
 * ticaret şirketi, teknolojisi TYRO Tech. Ofis sayısı Sabit Giderler'deki ofislerdir; tedarik ve müşteri
 * ülkeleri grubun tanıtımındaki rakamlarla aynıdır.
 */
import { company } from "@tyro/world/companies.js"

const HOME = "https://tyroai.github.io"
const noSuffix = (name) => name.replace(/ A\.Ş\.$/, "")

export const COMPANIES = [
  {
    id: "tyro",
    name: noSuffix(company("TYDZ").name),
    role: "parent",
    url: HOME,
    facts: [
      { id: "founded", value: "2009" },
      { id: "facilities", value: "6" },
      { id: "sourcing", value: "30" },
      { id: "customers", value: "100+" },
    ],
  },
  {
    id: "tyrotech",
    name: company("TYTC").short,
    role: "affiliate",
    url: HOME,
    focus: ["digital", "supplyChain", "ai"],
  },
]
