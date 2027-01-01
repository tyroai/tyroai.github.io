import { tidyPersonName } from "@/lib/personName"

const NAME_PART = /^[\p{L}][\p{L}\-'’.]*$/u

export function namesFromSubject(subject) {
  const parts = String(subject ?? "").split(/\s*\/\/\s*/)
  if (parts.length < 2) return []
  const names = []
  for (const raw of parts.slice(1)) {
    const value = raw.replace(/[.,;:]+$/, "").trim()
    if (!value) continue
    const words = value.split(/\s+/)
    if (words.length < 2 || words.length > 3) return []
    if (!words.every((w) => w.length >= 2 && NAME_PART.test(w))) return []
    names.push(value)
  }
  return names
}

export function peopleRows(posts, limit) {
  const rows = []
  for (const post of posts) {
    const names = namesFromSubject(post.subject)
    if (names.length) {
      for (const name of names) {
        rows.push({
          key: `${post.id}:${name}`,
          postId: post.id,
          label: tidyPersonName(name),
          received: post.received,
          isPerson: true,
        })
        if (rows.length >= limit) return rows
      }
    } else {
      rows.push({
        key: post.id,
        postId: post.id,
        label: post.subject,
        received: post.received,
        isPerson: false,
      })
      if (rows.length >= limit) return rows
    }
  }
  return rows
}
