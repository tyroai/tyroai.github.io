
export function identitySet(...addresses) {
  const set = new Set()
  for (const a of addresses) {
    const v = String(a ?? "")
      .trim()
      .toLowerCase()
    if (v) set.add(v)
  }
  return set
}

export function isMine(ids, address) {
  if (!ids?.size || !address) return false
  return ids.has(String(address).trim().toLowerCase())
}

export function myCelebrationFrom(cel, ids) {
  if (!cel || cel.status !== "ready" || !ids?.size) return null
  const mine = (p) => p.inDays === 0 && isMine(ids, p.mail)
  const birthday = (cel.birthdays ?? []).some(mine)
  const a = (cel.anniversaries ?? []).find(mine)
  const anniversary = a && a.years >= 1 ? { years: a.years, startYear: a.startYear } : null
  return birthday || anniversary ? { birthday, anniversary } : null
}

export function previewCelebration(value, now = new Date()) {
  const v = String(value ?? "").toLowerCase()
  if (v !== "birthday" && v !== "anniversary" && v !== "both") return null
  const year = new Date(now).getFullYear()
  return {
    birthday: v !== "anniversary",
    anniversary: v === "birthday" ? null : { years: 5, startYear: year - 5 },
  }
}

export function sceneFor(cel) {
  if (!cel) return null
  const years = cel.anniversary?.years ?? null
  return { scene: cel.birthday ? (years ? "both" : "birthday") : "anniversary", years }
}
