// tyroTicket raporunun belgesi: her talep bir satır, alanlar sütun sütun. Görevlinin satırlarından
// tarayıcıda kurulur (`rows.ts`).

/** `flags` bitleri (`api/lib/tibotReport.js` ile aynı). `crew` ve `it` yalnız satırda, belgede yok. */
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
  /** Ticket talep numarası. */
  no: number[]
  /** `base`den bu yana gün. */
  day: number[]
  dept: number[]
  person: number[]
  topic: number[]
  form: number[]
  team: number[]
  /** Servis uzantısı (ERP'de modül: "ERP-D365 - Finans Muhasebe"). */
  service: number[]
  /** Talebin üstünde olduğu BT çalışanı. */
  agent: number[]
  country: number[]
  company: number[]
  /** Kapanana kadar geçen saat; açıksa -1. */
  hours: number[]
  /** Kapandığı gün; açıksa -1. */
  done: number[]
  flags: number[]
  /** ERP hata türleri (bit maskesi, sıra `ERROR_KEYS`). */
  errors: number[]
}

export type NameKey =
  "dept" | "person" | "form" | "team" | "service" | "agent" | "country" | "company"

/**
 * Aynı adda departmanlar olabiliyor (iki şirketin "Finance"ı): ad, bağlı olduğu yerle birlikte tekildir.
 * Doğrudan şirkete bağlı kişinin departmanı yoktur: adı boş, yeri şirket.
 */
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
  /** `country`: ISO kodu, adı dile göre `words.ts`te. */
  names: Record<NameKey, string[]>
  itDepts: number[]
  /** Anadolu Muhasebe ekibi (müdürlerin izlediği eğitim grubu). */
  crew: number[]
  method: { labelled: number; accuracy: number }
}

/** Konu sırası `scripts/tyro_tibot/rules.py` › TOPICS ile aynı; adı sözlükteki `topic.<key>`. */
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
