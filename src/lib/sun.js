const RAD = Math.PI / 180

export function sunElevation(lat, lon, date) {
  const d = date.getTime() / 86400000 - 10957.5
  const g = (357.529 + 0.98560028 * d) * RAD
  const q = 280.459 + 0.98564736 * d
  const L = (q + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * RAD
  const e = (23.439 - 0.00000036 * d) * RAD
  const ra = Math.atan2(Math.cos(e) * Math.sin(L), Math.cos(L))
  const dec = Math.asin(Math.sin(e) * Math.sin(L))
  const gmst = (((18.697374558 + 24.06570982441908 * d) % 24) + 24) % 24
  const ha = (gmst * 15 + lon) * RAD - ra
  const phi = lat * RAD
  return (
    Math.asin(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(ha)) / RAD
  )
}

export function isSunDown(lat, lon, date) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return false
  return sunElevation(lat, lon, date) < -0.833
}

export function sunTimes(lat, lon, day) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  const start = new Date(day)
  start.setHours(0, 0, 0, 0)
  const end = new Date(start)
  end.setDate(start.getDate() + 1)
  const STEP = 2 * 60 * 1000
  const above = (t) => sunElevation(lat, lon, new Date(t)) > -0.833
  let rise = null
  let set = null
  let up = false
  let down = false
  let prev = above(start.getTime())
  let lit = 0
  let since = prev ? start.getTime() : null
  for (let t = start.getTime() + STEP; t <= end.getTime(); t += STEP) {
    const now = above(t)
    if (now) up = true
    else down = true
    if (now !== prev) {
      let a = t - STEP
      let b = t
      for (let i = 0; i < 12; i++) {
        const m = (a + b) / 2
        if (above(m) === prev) a = m
        else b = m
      }
      const at = new Date(Math.round((a + b) / 2))
      if (now && !rise) rise = at
      if (!now && !set) set = at
      if (now) since = at.getTime()
      else if (since != null) {
        lit += at.getTime() - since
        since = null
      }
    }
    prev = now
  }
  if (since != null) lit += end.getTime() - since
  if (above(start.getTime())) up = true
  else down = true
  return {
    rise,
    set,
    daylight: Math.round(lit / 60000),
    polar: up && !down ? "day" : down && !up ? "night" : null,
  }
}

export function sunArc(lat, lon, now = new Date()) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  const t0 = now.getTime()
  const above = (t) => sunElevation(lat, lon, new Date(t)) > -0.833
  const day = above(t0)
  const STEP = 2 * 60 * 1000
  const LIMIT = 24 * 60 * 60 * 1000
  const edge = (dir) => {
    for (let d = STEP; d <= LIMIT; d += STEP) {
      if (above(t0 + dir * d) === day) continue
      let a = t0 + dir * (d - STEP)
      let b = t0 + dir * d
      for (let i = 0; i < 12; i++) {
        const m = (a + b) / 2
        if (above(m) === day) a = m
        else b = m
      }
      return (a + b) / 2
    }
    return null
  }
  const from = edge(-1)
  const to = edge(1)
  if (from == null || to == null || to <= from) return null
  return {
    night: !day,
    progress: (t0 - from) / (to - from),
    from: new Date(from),
    to: new Date(to),
  }
}

export function daylightProgress(lat, lon, now = new Date()) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null
  const t0 = now.getTime()
  const above = (t) => sunElevation(lat, lon, new Date(t)) > -0.833
  if (!above(t0)) return null
  const STEP = 2 * 60 * 1000
  const LIMIT = 24 * 60 * 60 * 1000
  const edge = (dir) => {
    for (let d = STEP; d <= LIMIT; d += STEP) {
      if (above(t0 + dir * d)) continue
      let a = t0 + dir * (d - STEP)
      let b = t0 + dir * d
      for (let i = 0; i < 12; i++) {
        const m = (a + b) / 2
        if (above(m)) a = m
        else b = m
      }
      return (a + b) / 2
    }
    return null
  }
  const rise = edge(-1)
  const set = edge(1)
  if (rise == null || set == null || set <= rise) return null
  return (t0 - rise) / (set - rise)
}
