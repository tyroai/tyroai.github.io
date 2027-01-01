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
  hero: { limit: 1, minBytes: 8_000, maxBytes: 8_000_000, shrinkAbove: 500_000, types: IMAGE_TYPES },
  body: { limit: 40, minBytes: 0, maxBytes: 8_000_000, totalBytes: 24_000_000, types: IMAGE_TYPES },
}
