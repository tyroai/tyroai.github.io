/**
 * ERP'nin `TRYAIWorkflow*` entity'lerinin OData satırları — alan adları entity ile birebir
 * (yarın görevli bu şekli döndürür, ekran değişmez). Ekranın kullandığı şekil `Approval`;
 * çeviri `approvalsModel.ts › toApproval`.
 */

/** `TRYAIWorkflowWorkItemEntity` — kişiye düşen açık görev. */
export type WorkItemRow = {
  WorkItemId: string
  WorkItemRecId: number
  UserId: string
  Email: string
  UserName: string
  Status: string
  /** WorkflowWorkItemType: WorkItem · Return · RequestChange … */
  WorkItemType: string
  Subject: string
  Instruction: string
  DueDateTime: string | null
  AssignedDateTime: string | null
  CompanyId: string
  CorrelationId: string
  ElementId: string
  StepName: string
  DocumentTableId: number
  DocumentRecId: number
  DocumentCompanyId: string
  /** Gönderenin dilinde kaydedilir ("İzin talep formu" / "Leave request form"): gruplamada kullanılmaz. */
  DocumentType: string
  Document: string
  WorkflowName: string
  InstanceNumber: string
  WorkflowStatus: string
  Originator: string
  OriginatorEmail: string
  OriginatorName: string
  WorkflowTypeName: string
  /** Masrafta ExpNumber, avansta CashAdvanceNumber, rol talebinde RequestId, izinde RecId. */
  DocumentId: string
  /** "Approve;Reject;RequestChange;Delegate;" ya da dönen görevde "Resubmit". */
  AvailableActions: string
}

/** `TRYAIWorkflowHistoryEntity` — belgenin iş akışı geçmişi. */
export type HistoryRow = {
  TrackingRecId: number
  CorrelationId: string
  TrackingType: string
  TrackingContext: string
  Name: string
  UserId: string
  UserName: string
  UserEmail: string
  ActionDateTime: string | null
  Comment: string
  TrackingMessage: string
}

/**
 * Görevlinin cevabındaki iş (`api/lib/selfServiceApprovals.js` › `toItem`): ERP alan adları
 * tarayıcıya inmez, değerler olduğu gibi gelir (tarih metni, işlem listesi `;` ile).
 */
export type WireItem = {
  id: string
  recId: number | null
  correlationId: string
  itemType: string
  workflowType: string
  subject: string
  instruction: string
  step: string
  document: string
  documentId: string
  company: string
  instance: string
  assigned: string | null
  due: string | null
  originator: string
  originatorName: string
  originatorEmail: string
  actions: string
}

/** Görevlinin cevabındaki geçmiş satırı (`toHistory`). */
export type WireHistory = {
  id: number | null
  type: string
  name: string
  userId: string
  user: string
  email: string
  at: string | null
  comment: string
  message: string
}

/** `TRYAIWorkflowActionEntity` girdisi (POST). Delegate'te `TargetEmail` zorunlu. */
export type ActionInput = {
  Action: ApprovalAction
  WorkItemId: string
  CorrelationId: string
  Comment: string
  TargetEmail?: string
}

export type ApprovalAction =
  "Approve" | "Reject" | "RequestChange" | "Delegate" | "Resubmit" | "Recall"

export type ApprovalKind = "leave" | "expense" | "advance" | "role" | "other"

/**
 * Belgenin özeti (tutar, gün, kalemler) — work item entity'sinde yok. Bugün örnek veride satırla
 * gelir; canlıda görevli belge türünün entity'sinden `DocumentId` ile okuyup ekler.
 */
export type DocumentSummary = {
  /** Satırın sağındaki öne çıkan değer: tutar ya da gün. */
  amount?: number | null
  currency?: string
  days?: number | null
  start?: string | null
  end?: string | null
  leaveType?: string
  purpose?: string
  role?: string
  lines?: { category: string; date: string | null; amount: number; currency: string }[]
}

/** Ekranın kullandığı görev. */
export type Approval = {
  id: string
  recId: number
  correlationId: string
  kind: ApprovalKind
  /** Dönen görev (geri gönderildi / değişiklik istendi): kişi yeniden gönderir. */
  returned: boolean
  subject: string
  instruction: string
  step: string
  document: string
  documentId: string
  company: string
  instance: string
  assigned: Date | null
  due: Date | null
  originator: { name: string; email: string; userId: string }
  actions: ApprovalAction[]
  summary: DocumentSummary | null
}

/** Geçmiş; `closed`: iş artık kişide açık değil (başkası işlemiş ya da akış bitmiş). */
export type History = { rows: HistoryEntry[]; closed: boolean }

export type HistoryEntry = {
  id: number
  type: string
  name: string
  user: string
  email: string
  at: Date | null
  comment: string
  message: string
}
