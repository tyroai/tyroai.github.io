/**
 * Türkiye'deki ofisler ve tesisler: adres, santral ve yer ortak dünyadan (packages/tyro-world/src/offices.js), yani
 * imzadaki ve kartvizittekiyle aynı. Burada yalnız arama sözcükleri eklenir (alanlar `data/offices.js`te).
 */
import { company } from "@tyro/world/companies.js"
import { OFFICES } from "@tyro/world/offices.js"

const CITY = { İstanbul: "istanbul", Kocaeli: "kocaeli", Kayseri: "kayseri", Düzce: "duzce", İzmir: "izmir", Ankara: "ankara", Manisa: "manisa", Bursa: "bursa", Antalya: "antalya", Samsun: "samsun", Gaziantep: "gaziantep", Adana: "adana" }
const WORDS = {
  maslak: "merkez ofis genel merkez genel müdürlük head office hq sarıyer",
  gebze: "fabrika boya osb", korfez: "depo liman lojistik", kayseri: "fabrika yapı kimyasalları osb", duzce: "fabrika yalıtım osb",
  alsancak: "denizcilik dış ticaret konak", sogutozu: "enerji çankaya", manisa: "fabrika üretim osb", antep: "depo dağıtım lojistik",
}
const cities = OFFICES.map((o) => o.city)

export const OFFICES_TR = OFFICES.map((o) => {
  const tek = cities.filter((c) => c === o.city).length === 1
  return {
    ...o,
    company: company(o.company).name,
    city: CITY[o.city],
    approx: true,
    terms: `${o.name} ${o.city} ${WORDS[o.id] ?? ""}`,
    // Kişinin "İstanbul · Maslak" satırı bu sözcüklerle ofise bağlanır
    match: [o.name, ...(tek ? [o.city] : []), ...(o.kind === "hq" ? ["genel müdürlük", "merkez ofis"] : [])],
  }
})
