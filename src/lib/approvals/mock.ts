import type { DocumentSummary, HistoryRow, WorkItemRow } from "./types"

/**
 * ÖRNEK VERİ — entity'ler canlıya çıkana kadar ekran bununla çalışır (`APPROVALS.source = "mock"`).
 * Kişiler uydurma, adresler `.test` alanında (Graph'ta bulunmaz, baş harf çizilir). Tarihler
 * bugüne göre üretilir: liste her gün "bugün · bu hafta · daha önce" gruplarını gösterir.
 */

type Seed = {
  kind: "leave" | "expense" | "advance" | "role"
  who: [string, string]
  doc: string
  id: string
  hoursAgo: number
  dueInHours?: number
  step: string
  instruction?: string
  returned?: boolean
  summary: DocumentSummary
}

const TYPE: Record<Seed["kind"], string> = {
  leave: "BorAXAllowanceTransSelfServiceWFType",
  expense: "TRYEmployeExpenseWFType",
  advance: "TrvCashAdvanceWFType",
  role: "FTBXPRMSelfServiceRoleRequestsWFType",
}

const ACTIONS: Record<Seed["kind"], string> = {
  leave: "Approve;Reject;RequestChange;Delegate;",
  expense: "Approve;Reject;RequestChange;Delegate;",
  advance: "Approve;Reject;Delegate;",
  role: "Approve;Reject;Delegate;",
}

const dayIso = (offsetDays: number) => {
  const d = new Date()
  d.setHours(12, 0, 0, 0)
  d.setDate(d.getDate() + offsetDays)
  return d.toISOString()
}

const SEEDS: Seed[] = [
  {
    kind: "leave",
    who: ["Elif Aydın", "elif.aydin"],
    doc: "Yıllık izin",
    id: "5637190112",
    hoursAgo: 2,
    step: "Yönetici onayı",
    summary: { leaveType: "Yıllık İzin", start: dayIso(12), end: dayIso(16), days: 5 },
  },
  {
    kind: "expense",
    who: ["Mert Kaya", "mert.kaya"],
    doc: "Ankara müşteri ziyareti",
    id: "TYIK-EXP-004812",
    hoursAgo: 5,
    step: "Bütçe sahibi onayı",
    summary: {
      amount: 6840,
      currency: "TRY",
      lines: [
        { category: "Konaklama", date: dayIso(-6), amount: 3900, currency: "TRY" },
        { category: "Yemek", date: dayIso(-6), amount: 1240, currency: "TRY" },
        { category: "Taksi", date: dayIso(-5), amount: 700, currency: "TRY" },
        { category: "Yakıt", date: dayIso(-5), amount: 1000, currency: "TRY" },
      ],
    },
  },
  {
    kind: "advance",
    who: ["Zeynep Arslan", "zeynep.arslan"],
    doc: "Hamburg fuar seyahati",
    id: "TYIK-ADV-000377",
    hoursAgo: 26,
    dueInHours: 46,
    step: "Finans onayı",
    instruction: "Döviz avansı; ödeme banka hesabına yapılacak.",
    summary: { amount: 1200, currency: "EUR", purpose: "Fuar katılımı · Hamburg" },
  },
  {
    kind: "role",
    who: ["Burak Şahin", "burak.sahin"],
    doc: "Satınalma talebi onaylayıcısı",
    id: "RR-02291",
    hoursAgo: 51,
    step: "Rol sahibi onayı",
    summary: { role: "Satınalma talebi onaylayıcısı" },
  },
  {
    kind: "leave",
    who: ["Can Öztürk", "can.ozturk"],
    doc: "Mazeret izni",
    id: "5637190087",
    hoursAgo: 75,
    step: "Yönetici onayı",
    summary: { leaveType: "Mazeret İzni", start: dayIso(3), end: dayIso(3), days: 0.5 },
  },
  {
    kind: "expense",
    who: ["Selin Yıldız", "selin.yildiz"],
    doc: "Eğitim ve kırtasiye",
    id: "TYIK-EXP-004790",
    hoursAgo: 98,
    dueInHours: -20,
    step: "Yönetici onayı",
    summary: {
      amount: 2350,
      currency: "TRY",
      lines: [
        { category: "Eğitim", date: dayIso(-10), amount: 1900, currency: "TRY" },
        { category: "Kırtasiye", date: dayIso(-9), amount: 450, currency: "TRY" },
      ],
    },
  },
  {
    kind: "expense",
    who: ["Deniz Koç", "deniz.koc"],
    doc: "İstanbul – Dubai uçuşu",
    id: "TYIK-EXP-004751",
    hoursAgo: 196,
    step: "Masraf sahibine dönüş",
    instruction: "Fatura görseli okunmuyor; yeniden ekleyip gönder.",
    returned: true,
    summary: {
      amount: 412.5,
      currency: "USD",
      lines: [{ category: "Uçak bileti", date: dayIso(-14), amount: 412.5, currency: "USD" }],
    },
  },
  {
    kind: "leave",
    who: ["Ayşe Demir Karahasanoğlu", "ayse.demir"],
    doc: "Doğum izni (ücretsiz izin uzatması)",
    id: "5637189921",
    hoursAgo: 260,
    dueInHours: -96,
    step: "İK onayı",
    summary: { leaveType: "Ücretsiz İzin", start: dayIso(20), end: dayIso(49), days: 30 },
  },
]

const iso = (hoursFromNow: number) => new Date(Date.now() + hoursFromNow * 3_600_000).toISOString()

export function mockWorkItems(): { row: WorkItemRow; summary: DocumentSummary }[] {
  return SEEDS.map((s, n) => ({
    summary: s.summary,
    row: {
      WorkItemId: `{WI-${1000 + n}}`,
      WorkItemRecId: 5637150000 + n,
      UserId: "",
      Email: "",
      UserName: "",
      Status: "Pending",
      WorkItemType: s.returned ? "Return" : "WorkItem",
      Subject: `${s.doc} – ${s.who[0]}`,
      Instruction: s.instruction ?? "",
      DueDateTime: s.dueInHours == null ? "1900-01-01T00:00:00Z" : iso(s.dueInHours),
      AssignedDateTime: iso(-s.hoursAgo),
      CompanyId: "hrms",
      CorrelationId: `{CR-${2000 + n}}`,
      ElementId: `{EL-${n}}`,
      StepName: s.step,
      DocumentTableId: 0,
      DocumentRecId: 5637180000 + n,
      DocumentCompanyId: s.kind === "advance" ? "hrms" : "ttec",
      DocumentType: "",
      Document: s.doc,
      WorkflowName: "",
      InstanceNumber: `WF-${String(118400 + n * 7).padStart(8, "0")}`,
      WorkflowStatus: "Pending",
      Originator: s.who[1].replace(".", ""),
      OriginatorEmail: `${s.who[1]}@ornek.test`,
      OriginatorName: s.who[0],
      WorkflowTypeName: TYPE[s.kind],
      DocumentId: s.id,
      AvailableActions: s.returned ? "Resubmit;Recall;" : ACTIONS[s.kind],
    },
  }))
}

export function mockHistory(correlationId: string): HistoryRow[] {
  const n = Number(correlationId.replace(/\D/g, "")) - 2000
  const seed = SEEDS[n]
  if (!seed) return []
  const base = (h: number) => iso(-seed.hoursAgo - h)
  const row = (
    i: number,
    type: string,
    name: string,
    user: string,
    h: number,
    comment = "",
  ): HistoryRow => ({
    TrackingRecId: 5637200000 + n * 10 + i,
    CorrelationId: correlationId,
    TrackingType: type,
    TrackingContext: "Step",
    Name: name,
    UserId: "",
    UserName: user,
    UserEmail: "",
    ActionDateTime: base(h),
    Comment: comment,
    TrackingMessage: "",
  })
  const rows = [row(0, "Submission", "Gönderildi", seed.who[0], 0.5, "")]
  if (n % 2 === 1)
    rows.push(row(1, "Approval", "Birim yöneticisi onayladı", "Kerem Ateş", 0.2, "Uygun."))
  rows.push(row(2, "Creation", seed.step, "Sana atandı", 0))
  return rows.reverse()
}
