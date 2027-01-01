
export const COLLECTIONS = ["agents", "aiApps", "businessApps"]

const nameKey = (x) => (x.name ?? "").trim().toLowerCase()

export function mergeServerData(prev, data) {
  const merged = {}
  for (const key of COLLECTIONS) {
    const serverList = data?.[key] || []
    const prevList = prev?.[key] || []
    const prevById = new Map(prevList.map((x) => [x.id, x]))
    const prevByName = new Map(prevList.map((x) => [nameKey(x), x]))
    merged[key] = serverList.map((row) => {
      const cached = prevById.get(row.id) || prevByName.get(nameKey(row))
      return cached?.logo ? { ...row, logo: cached.logo } : row
    })
  }
  return merged
}
