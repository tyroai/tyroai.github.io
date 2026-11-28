import { freeWindows } from "@/lib/focusWindow"

/** Çizelgenin saat aralığı: mesai (08–19), seçilen saat dışarıdaysa ona kadar genişler. */
export function timelineRange(fromMin, toMin) {
  const first = Math.min(8 * 60, Math.floor((fromMin ?? 480) / 60) * 60)
  const last = Math.max(19 * 60, Math.ceil((toMin ?? 1140) / 60) * 60)
  return { first, last }
}

const CODE = { 1: "tentative", 2: "busy", 3: "oof", 4: "busy" }

/**
 * Bir kişinin o günkü meşgul dilimleri (`getSchedule › availabilityView`, 30 dk'lık karakterler):
 * `[{ from, to, kind }]` gün başından dakika; ardışık aynı dilimler birleşir.
 */
export function busySpans(person, schedFrom, day, slotMin = 30) {
  if (!person?.view) return []
  const offset = Math.round((day.getTime() - schedFrom) / (slotMin * 60_000))
  const out = []
  for (let i = 0; i < (24 * 60) / slotMin; i++) {
    const kind = CODE[person.view[offset + i]]
    if (!kind) continue
    const from = i * slotMin
    const last = out[out.length - 1]
    if (last && last.kind === kind && last.to === from) last.to = from + slotMin
    else out.push({ from, to: from + slotMin, kind })
  }
  return out
}

/**
 * Herkesin boş olduğu aralıklar (dakika): katılımcı varsa takvim durumlarından, yoksa kendi
 * toplantılarından (`freeWindows`, öğle arası hariç).
 */
export function commonFree({ people, schedFrom, day, events, now }) {
  if (people.length) {
    const busy = new Array(48).fill(false)
    for (const p of people)
      for (const s of busySpans(p, schedFrom, day))
        for (let m = s.from; m < s.to; m += 30) busy[m / 30] = true
    const out = []
    for (let i = 16; i < 38; i++) {
      if (busy[i]) continue
      const last = out[out.length - 1]
      if (last && last.to === i * 30) last.to += 30
      else out.push({ from: i * 30, to: i * 30 + 30 })
    }
    return out.filter((w) => w.to - w.from >= 30)
  }
  return freeWindows(events, day, now, { min: 30 }).map((w) => ({
    from: w.start.getHours() * 60 + w.start.getMinutes(),
    to: w.end.getHours() * 60 + w.end.getMinutes(),
  }))
}
