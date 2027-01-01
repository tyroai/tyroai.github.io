/** Yurt dışındaki masalar: ortak dünyadan (packages/tyro-world/src/offices.js). Alanlar `data/offices.js`te. */
import { company } from "@tyro/world/companies.js"
import { OFFICES_ABROAD as DESKS } from "@tyro/world/offices.js"

const WORDS = { dubai: "bae uae birleşik arap emirlikleri", amsterdam: "hollanda netherlands avrupa" }

export const OFFICES_ABROAD = DESKS.map((o) => ({
  ...o,
  company: company(o.company).name,
  city: o.id,
  phone: undefined,
  geo: undefined,
  approx: true,
  terms: `${o.name} ${o.city} ${WORDS[o.id]}`,
  match: [o.city],
}))
