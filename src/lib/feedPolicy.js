
export const FEED_SOURCES = [
  {
    tag: "haberler",
    address: "tyro.haberler@tyrotech.example",
    accent: "from",
  },
  {
    tag: "duyuru",
    address: "tyro.duyuru@tyrotech.example",
    accent: "via",
  },
  {
    tag: "ik",
    address: "insankaynaklari@tyrotech.example",
    accent: "to",
  },
  {
    tag: "egitim",
    address: "tyro.egitim@tyrotech.example",
    accent: "deep",
  },
  {
    tag: "akademi",
    address: "tyrodijitalakademi@tyrotech.example",
    accent: "text",
  },
  {
    tag: "kulup",
    address: "tyrokulup@tyrotech.example",
    accent: "shade",
  },
]

export const ACCENT_VAR = {
  from: "var(--brand-from)",
  via: "var(--brand-via)",
  to: "var(--brand-to)",
  deep: "var(--brand-deep)",
  text: "var(--brand-text)",
  shade: "var(--brand-shade)",
}

export function accentColor(accent) {
  return ACCENT_VAR[accent] ?? ACCENT_VAR.via
}

const IMAGE_TYPES = [
  "image/png",
  "image/x-png",
  "image/jpeg",
  "image/jpg",
  "image/pjpeg",
  "image/gif",
  "image/webp",
  "image/bmp",
  "image/avif",
]

export const FEED = {
  enabled: true,

  audience: "*",

  pageSize: 20,

  lookbackMonths: 18,

  maxPages: 10,

  people: {
    titles: true,
    limit: 6,
    joinerDays: 45,
    birthdayDays: 14,
    joinerPatterns: [
      "aramiza katil",
      "aramiza hos geldin",
      "hos geldin",
      "ise baslad",
      "yeni ekip arkadas",
      "yeni katilan",
      "welcome aboard",
      "joins us",
      "new joiner",
    ],
    birthdayPatterns: ["dogum gunu", "iyi ki dogdun", "nice yillara", "happy birthday"],
  },

  hero: {
    limit: 1,
    minBytes: 8_000,
    maxBytes: 8_000_000,
    shrinkAbove: 500_000,
    types: IMAGE_TYPES,
  },

  body: {
    limit: 40,
    minBytes: 0,
    maxBytes: 8_000_000,
    totalBytes: 24_000_000,
    types: IMAGE_TYPES,
  },

  seenKey: "tyro-feed-seen-v1",
}

export function sourceForAddress(address) {
  if (!address) return null
  const key = String(address).toLowerCase().trim()
  return FEED_SOURCES.find((s) => s.address === key) ?? null
}

export function sourceForTag(tag) {
  if (!tag) return null
  return FEED_SOURCES.find((s) => s.tag === tag) ?? null
}
