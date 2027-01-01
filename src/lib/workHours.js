export const WORK_HOURS = Object.freeze({ from: 8, to: 17.5, eveFrom: 13, lunch: [12, 13] })

export function setClock(date, hours) {
  date.setHours(0, Math.round(hours * 60), 0, 0)
  return date
}
