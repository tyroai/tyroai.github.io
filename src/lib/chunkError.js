const CHUNK_ERROR_RE =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Unable to preload CSS/i

export function isChunkLoadError(error) {
  try {
    return CHUNK_ERROR_RE.test(String(error?.message ?? ""))
  } catch {
    return false
  }
}
