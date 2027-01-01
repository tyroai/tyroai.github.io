import { PERSONAL_STORAGE } from "@/lib/sessionCache"

export const PHOTO_TTL = 24 * 60 * 60 * 1000
const ME_PHOTO = "https://graph.microsoft.com/v1.0/me/photo"

const PREFIX = PERSONAL_STORAGE.myPhoto.prefix
export const photoKey = (id, part) => (part ? `${PREFIX}${part}-${id}` : `${PREFIX}${id}`)

export function readPhoto(store, id) {
  const v = store.getItem(photoKey(id))
  if (v === null) return undefined
  return v === "none" ? null : v
}

export function photoDue(store, id, now) {
  if (readPhoto(store, id) === undefined) return true
  return now - Number(store.getItem(photoKey(id, "at")) || 0) > PHOTO_TTL
}

export async function checkPhoto({ get, knownEtag, hasPhoto }) {
  const meta = await get(ME_PHOTO, "json")
  if (meta.httpStatus === 404) return { blob: null, etag: null }
  if (meta.status !== "ready") return null
  const etag = meta.data?.["@odata.mediaEtag"] ?? null
  if (etag && etag === knownEtag && hasPhoto) return { same: true }
  const res = await get(`${ME_PHOTO}/$value`, "blob")
  if (res.httpStatus === 404) return { blob: null, etag: null }
  if (res.status !== "ready") return null
  return { blob: res.blob, etag }
}

export function markPhotoDue(store, id) {
  try {
    store.removeItem(photoKey(id, "at"))
  } catch {
  }
}

export function clearMyPhoto(store) {
  try {
    const keys = []
    for (let i = 0; i < store.length; i++) {
      const k = store.key(i)
      if (k?.startsWith(PREFIX)) keys.push(k)
    }
    for (const k of keys) store.removeItem(k)
  } catch {
  }
}
