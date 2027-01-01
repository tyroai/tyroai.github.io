
export function startOfWeek(d, firstDay = 1) {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const diff = (x.getDay() - firstDay + 7) % 7
  x.setDate(x.getDate() - diff)
  return x
}

function addDays(d, n) {
  const x = new Date(d)
  x.setDate(x.getDate() + n)
  return x
}

function unionMinutes(intervals) {
  if (!intervals.length) return 0
  const sorted = [...intervals].sort((a, b) => a[0] - b[0])
  let total = 0
  let [curStart, curEnd] = sorted[0]
  for (let i = 1; i < sorted.length; i += 1) {
    const [s, e] = sorted[i]
    if (s <= curEnd) {
      if (e > curEnd) curEnd = e
    } else {
      total += curEnd - curStart
      curStart = s
      curEnd = e
    }
  }
  total += curEnd - curStart
  return Math.round(total / 60000)
}

export function meetingMinutesByDay(events, weekStart) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const from = addDays(weekStart, i)
    return {
      date: from,
      from: from.getTime(),
      to: addDays(from, 1).getTime(),
      spans: [],
      items: [],
    }
  })
  for (const e of events ?? []) {
    if (!e?.start || !e?.end) continue
    if (e.isAllDay) continue
    if (e.owner) continue
    if (e.myResponse === "declined") continue
    const s = e.start.getTime()
    const en = e.end.getTime()
    if (!(en > s)) continue
    for (const day of days) {
      const a = Math.max(s, day.from)
      const b = Math.min(en, day.to)
      if (b > a) {
        day.spans.push([a, b])
        day.items.push({ event: e, from: a, to: b })
      }
    }
  }
  return days.map((d) => {
    const minutes = unionMinutes(d.spans)
    const summed = Math.round(d.spans.reduce((sum, [a, b]) => sum + (b - a), 0) / 60000)
    return {
      date: d.date,
      minutes,
      items: d.items.sort((x, y) => x.from - y.from),
      overlap: summed > minutes,
    }
  })
}

export function meetingLoad(events, now, rangeStart, firstDay = 1, rangeEnd = null) {
  const thisWeek = startOfWeek(now, firstDay)
  const lastWeek = addDays(thisWeek, -7)
  const nextWeek = addDays(thisWeek, 7)
  return {
    current: meetingMinutesByDay(events, thisWeek),
    previous: rangeStart && lastWeek < rangeStart ? null : meetingMinutesByDay(events, lastWeek),
    next:
      rangeEnd && addDays(nextWeek, 7) > rangeEnd ? null : meetingMinutesByDay(events, nextWeek),
  }
}
