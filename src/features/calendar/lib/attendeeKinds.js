
const lower = (s) => String(s ?? "").toLowerCase()

export const isOptional = (p) => Boolean(p?.optional)

export const attendeeType = (p) => (isOptional(p) ? "optional" : "required")

export function splitPeople(people) {
  const required = []
  const optional = []
  for (const p of people) (isOptional(p) ? optional : required).push(p)
  return { required, optional }
}

const plain = (p) => {
  const copy = { ...p }
  delete copy.optional
  return copy
}

export function withKind(people, list, optional) {
  const mine = list.map((p) => (optional ? { ...p, optional: true } : plain(p)))
  const taken = new Set(mine.map((p) => lower(p.address)))
  const split = splitPeople(people)
  const others = (optional ? split.required : split.optional).filter(
    (p) => !taken.has(lower(p.address)),
  )
  return optional ? [...others, ...mine] : [...mine, ...others]
}

export function moveAttendee(people, address, optional) {
  const person = people.find((p) => lower(p.address) === lower(address))
  if (!person || isOptional(person) === optional) return people
  const { required, optional: opt } = splitPeople(people)
  return withKind(people, [...(optional ? opt : required), person], optional)
}
