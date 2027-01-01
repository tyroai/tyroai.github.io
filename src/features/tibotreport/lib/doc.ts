
export const FLAG = {
  open: 1,
  reopened: 2,
  handed: 4,
  repeat: 8,
  happy: 16,
  unhappy: 32,
  crew: 64,
  it: 128,
} as const

export interface ReportCols {
  no: number[]
  day: number[]
  dept: number[]
  person: number[]
  topic: number[]
  form: number[]
  team: number[]
  service: number[]
  agent: number[]
  country: number[]
  company: number[]
  hours: number[]
  done: number[]
  flags: number[]
  errors: number[]
}

export type NameKey =
  "dept" | "person" | "form" | "team" | "service" | "agent" | "country" | "company"

export const deptKey = (name: string, under: string, companies: Set<string>) =>
  !name || under ? `${name}${under && `\t${under}`}` : companies.has(name) ? `\t${name}` : name
export function deptOf(key: string): { name: string; under: string } {
  const [name, under = ""] = key.split("\t")
  return { name, under }
}

export interface ReportDoc {
  v: 1
  base: string
  asOf: string
  today: number
  cols: ReportCols
  names: Record<NameKey, string[]>
  itDepts: number[]
  crew: number[]
  method: { labelled: number; accuracy: number }
}

export const TOPIC_KEYS = [
  "other",
  "access",
  "finance",
  "system",
  "security",
  "workflow",
  "purchase",
  "stock",
  "integration",
] as const
export const OTHER_TOPIC = 0

export const ERROR_KEYS = ["asset", "delivery", "ledger", "workflow", "access"] as const
