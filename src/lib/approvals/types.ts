
export type WorkItemRow = {
  WorkItemId: string
  WorkItemRecId: number
  UserId: string
  Email: string
  UserName: string
  Status: string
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
  DocumentType: string
  Document: string
  WorkflowName: string
  InstanceNumber: string
  WorkflowStatus: string
  Originator: string
  OriginatorEmail: string
  OriginatorName: string
  WorkflowTypeName: string
  DocumentId: string
  AvailableActions: string
}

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

export type DocumentSummary = {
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

export type Approval = {
  id: string
  recId: number
  correlationId: string
  kind: ApprovalKind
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
