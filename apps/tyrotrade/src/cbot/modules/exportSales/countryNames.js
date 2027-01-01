const FULL = {
  "KOREA, REPUBLIC OF": "South Korea",
  "KOREA, DEMOCRATIC PEOPLE'S REP": "North Korea",
  "CHINA, PEOPLES REPUBLIC OF": "China",
  "SOUTH AFRICA, REPUBLIC OF": "South Africa",
  "CONGO, DEMOCRATIC REPUBLIC OF": "DR Congo",
  "CONGO (BRAZZAVILLE)": "Congo (Brazzaville)",
  "TANZANIA, UNITED REPUBLIC OF": "Tanzania",
  "BAHAMAS, THE": "Bahamas",
  "GAMBIA, THE": "Gambia",
  "RUSSIAN FEDERATION": "Russia",
  "BYELARUS, REPUBLIC OF": "Belarus",
  "COTE D'IVOIRE": "Côte d'Ivoire",
  "VIRGIN ISLANDS OF THE U.S.": "U.S. Virgin Islands",
  "US MINOR OUTLYING ISLAND": "U.S. Minor Outlying Islands",
  "OTHER PACIFIC ISLANDS, NEC": "Other Pacific Islands",
  "WESTERN AFRICA, NEC": "Western Africa (other)",
  TURKEY: "Türkiye",
  SURINAM: "Suriname",
}
const SMALL = new Set(["and", "of", "the"])

export function countryLabel(raw) {
  if (FULL[raw]) return FULL[raw]
  const words = raw.replace(/, (REPUBLIC|UNITED REPUBLIC) OF$/, "").toLowerCase().split(" ")
  return words.map((w, i) => (i && SMALL.has(w) ? w : w.replace(/(^|[-(])([a-z])/g, (_, a, b) => a + b.toUpperCase()))).join(" ")
}

export const UNKNOWN_CODE = 9990
export const REGIONS = ["asia", "americas", "eu", "africa", "europe"]
const MIDDLE_EAST = [5020, 5250]
const BY_FAS_REGION = { 1: "eu", 2: "europe", 3: "europe", 4: "europe", 5: "asia", 6: "asia", 7: "asia", 8: "asia", 9: "asia", 10: "africa", 11: "americas" }

export function regionOf(code, fasRegion) {
  if (code >= MIDDLE_EAST[0] && code <= MIDDLE_EAST[1]) return "africa"
  return BY_FAS_REGION[fasRegion] ?? "asia"
}
