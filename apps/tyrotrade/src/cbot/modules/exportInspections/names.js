// FGIS hedef adları 12 karakterde kesilmiş büyük harf kısaltmalardır; yalnız açık olanlar açılır,
// gerisi başlık biçimine çevrilir. Belirsiz kısaltmalar (ör. "NEW GUINEA") olduğu gibi bırakılır.
const FULL = {
  "KOREA REP": "South Korea",
  "DOMINICN REP": "Dominican Republic",
  "UN KINGDOM": "United Kingdom",
  "UN ARAB EM": "United Arab Emirates",
  "REP S AFRICA": "South Africa",
  "FRENCH POLY": "French Polynesia",
  "VIRGIN ISLAN": "Virgin Islands",
  "BOSNIA-HERC": "Bosnia-Herzegovina",
}

const title = (s) => s.toLowerCase().replace(/(^|[\s(.-])([a-z])/g, (_, a, b) => a + b.toUpperCase())

export const destinationLabel = (raw) => FULL[raw] ?? title(raw)
