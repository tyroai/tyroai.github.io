
let CATALOGUE = null
let loading = null
const listeners = new Set()

function loadCatalogue() {
  if (CATALOGUE) return Promise.resolve(CATALOGUE)
  loading ??= import("@/data/promptCatalogue")
    .then((m) => {
      CATALOGUE = m.PROMPT_CATALOGUE
      listeners.forEach((fn) => fn())
      return CATALOGUE
    })
    .catch((err) => {
      loading = null
      throw err
    })
  return loading
}

export function preloadPrompts() {
  return loadCatalogue().catch(() => {})
}

export function subscribeCatalogue(fn) {
  listeners.add(fn)
  void loadCatalogue().catch(() => {})
  return () => listeners.delete(fn)
}

const EMPTY = { topics: [], starters: [] }

export const PLACEHOLDER_RE = /\[[^\]]+\]/

const AGENT_KEYS = [
  { match: /office|ofis/, key: "office" },
  { match: /trader|tuccar/, key: "trader" },
  { match: /sales|satis/, key: "sales" },
  { match: /\bhr\b|insan kaynak/, key: "hr" },
]

export function promptKeyForAgent(agentName) {
  const n = (agentName ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/ı/g, "i")
  return AGENT_KEYS.find((a) => a.match.test(n))?.key ?? "general"
}



export function getPrompts(agentName, locale) {
  if (!CATALOGUE) return EMPTY
  const cat = CATALOGUE[promptKeyForAgent(agentName)] ?? CATALOGUE.general
  const tr = locale === "tr"
  const pick = (o, field) => (tr ? o[`${field}Tr`] : o[`${field}En`]) ?? o[`${field}En`] ?? ""
  return {
    topics: cat.topics.map((topic) => ({
      id: topic.id,
      label: pick(topic, "label"),
      blurb: pick(topic, "blurb"),
      iconHint: topic.iconHint,
      labOnly: topic.labOnly === true,
      prompts: topic.prompts.map((p, i) => ({
        id: `${topic.id}-${i}`,
        key: p.textEn,
        title: pick(p, "title"),
        text: pick(p, "text"),
        iconHint: p.iconHint,
        template: templateOf(p),
      })),
    })),
    starters: cat.starters.map((s, i) => ({
      id: `starter-${i}`,
      key: s.textEn,
      title: pick(s, "title"),
      text: pick(s, "text"),
      iconHint: s.iconHint,
      template: templateOf(s),
    })),
  }
}

function templateOf(p) {
  return p.template ? { key: p.template, preset: p.preset ?? null } : null
}
