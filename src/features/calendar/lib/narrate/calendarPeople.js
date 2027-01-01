import { HONORIFICS, MEETING_WORDS, VERB_STEMS, hasRoot, nameLike } from "./calendarWords"
import { fold } from "@/lib/narrate/text"


const FRONT = /[eiöü]/
const BACK = /[aıou]/
const trim = (s) => s.replace(/[,;:!?.]+$/u, "")
const isCap = (s) => /^\p{Lu}/u.test(s)
const lower = (s) => s.toLocaleLowerCase("tr")
const title = (words) =>
  words
    .map((w) => (w === lower(w) ? w.charAt(0).toLocaleUpperCase("tr") + w.slice(1) : w))
    .join(" ")

function suffixStem(tok) {
  const raw = trim(tok.raw)
  const apos = raw.search(/['’`´]/)
  if (apos > 0) {
    return /^y?l[ae]$/i.test(raw.slice(apos + 1)) ? stemOf(raw.slice(0, apos)) : null
  }
  const m = /^(.+?)(y?)(l[ae])$/iu.exec(raw)
  if (!m) return null
  const [, body, glide, ending] = m
  const vowel = [...lower(body)].reverse().find((c) => /[aeıioöuü]/.test(c))
  const harmony = lower(ending) === "le" ? FRONT : BACK
  const longEnough = body.length >= (glide ? 2 : 3)
  if (!vowel || !harmony.test(vowel) || !longEnough || /l[ıiuü]k$/iu.test(body)) return null
  return { ...stemOf(body), loose: !glide }
}

const stemOf = (raw) => ({ raw, f: fold(raw) })

export function readPeople(toks, dead) {
  const used = new Set()
  const names = []
  const allLower = !/\p{Lu}/u.test(toks.map((t) => t.raw).join(""))
  const free = (i) => i >= 0 && i < toks.length && !dead.has(i) && !used.has(i)
  const stems = toks.map(suffixStem)
  const coreOf = (i, asStem) => (asStem ? stems[i] : { raw: trim(toks[i].raw), f: trim(toks[i].f) })
  const commaEnd = (i) => /,$/.test(toks[i].raw)
  const inflected = (i) => /['’`´]/.test(toks[i].raw)

  const segment = (end, asStem) => {
    let i = end
    const idx = []
    while (free(i) && HONORIFICS.has(coreOf(i, asStem && i === end)?.f)) idx.unshift(i--)
    if (!free(i)) return null
    const stemmed = asStem && i === end
    const last = coreOf(i, stemmed)
    if (!last || !nameLike(last.f) || (!stemmed && inflected(i))) return null
    idx.unshift(i)
    const words = [last.raw]
    i -= 1
    while (
      free(i) &&
      words.length < (allLower ? 2 : 3) &&
      (allLower || (isCap(last.raw) && isCap(toks[i].raw))) &&
      !commaEnd(i) &&
      !inflected(i) &&
      nameLike(trim(toks[i].f))
    ) {
      idx.unshift(i)
      words.unshift(trim(toks[i].raw))
      i -= 1
    }
    return { idx, words, left: i }
  }

  const chain = (end, asStem) => {
    const found = []
    let i = end
    let stem = asStem
    let link = null
    for (;;) {
      const seg = segment(i, stem)
      if (!seg) break
      if (link != null) used.add(link)
      found.unshift(seg)
      i = seg.left
      stem = false
      link = null
      if (free(i) && toks[i].f === "ve") {
        link = i
        i -= 1
      } else if (!(free(i) && commaEnd(i))) break
    }
    return found
  }

  const looseOk = (i) => {
    const next = i + 1
    if (VERB_STEMS.has(stems[i].f)) return false
    if (i > 0 && isCap(toks[i].raw)) return free(next)
    return free(next) && hasRoot(trim(toks[next].f), MEETING_WORDS)
  }

  const keep = (found) => {
    for (const seg of found) {
      seg.idx.forEach((k) => used.add(k))
      names.push({ at: seg.idx[0], name: title(seg.words) })
    }
  }
  toks.forEach((tok, i) => {
    if (!free(i)) return
    if (trim(tok.f) === "ile" && trim(toks[i + 1]?.f ?? "") !== "ilgili") {
      const found = chain(i - 1, false)
      if (found.length) used.add(i)
      keep(found)
    } else if (stems[i] && (!stems[i].loose || looseOk(i))) {
      keep(chain(i, true))
    }
  })
  names.sort((a, b) => a.at - b.at)
  const seen = new Set()
  const unique = names.filter(({ name }) => {
    const key = lower(name)
    return seen.has(key) ? false : seen.add(key)
  })
  return { names: unique.map((n) => n.name), used }
}
