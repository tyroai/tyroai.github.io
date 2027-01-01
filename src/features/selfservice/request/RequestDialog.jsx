import "@/lib/i18n/selfService"
import { useId, useMemo, useRef, useState } from "react"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { expenseFormProgress, formProgress } from "@/features/selfservice/lib/formProgress"
import { leaveChecks } from "@/lib/leaveImpact"
import { FORM_TEMPLATE } from "@/lib/requestForm"
import { clearDraft } from "@/lib/requestDrafts"
import { CoachTour } from "@/components/tour/CoachTour"
import { tabOf } from "../kinds"
import { FormNarrate } from "../narrate/FormNarrate"
import { PastAdvances } from "./advance/PastAdvances"
import { useAdvanceDesk } from "./advance/useAdvanceDesk"
import { DiscardConfirm } from "./DiscardConfirm"
import { useEditClose } from "./erp/useEditClose"
import { useErpDirect } from "./erp/useErpDirect"
import { ExpenseMeta } from "./expense/head/ExpenseMeta"
import { focusFirstEmpty } from "./expense/summary/focusField"
import { useExpenseFlow } from "./expense/useExpenseFlow"
import { useGridRoom } from "./expense/useGridRoom"
import { footerSlots } from "./footerSlots"
import { RequestBody } from "./RequestBody"
import { RequestFooter } from "./RequestChrome"
import { RequestSheet } from "./RequestSheet"
import { discardSummary, expenseContext, requestContext } from "./requestText"
import { RequestWindow } from "./RequestWindow"
import { SentCheck } from "./SentCheck"
import { TyroSendButton } from "./TyroSendButton"
import { useDraftAutosave } from "./useDraftAutosave"
import { useExpenseColumns } from "./useExpenseColumns"
import { useExpenseOwners } from "./useExpenseOwners"
import { useFitHeight } from "./useFitHeight"
import { useFormKeys } from "./useFormKeys"
import { usePhoneSteps } from "./usePhoneSteps"
import { useRequestClose } from "./useRequestClose"
import { useRequestForm } from "./useRequestForm"
import { useRequestSubmit } from "./useRequestSubmit"
import "./requestForm.css"

export function RequestDialog({
  request,
  onClose,
  onSubmit,
  balance,
  company,
  leaves,
  teamEnabled,
  advances,
  expenses = null,
  erp = null,
  me = null,
}) {
  const [src, setSrc] = useState(request)
  const [last, setLast] = useState(request)
  if (request && request !== src) {
    setSrc(request)
    setLast(request)
  }
  if (!last) return null
  const restart = () => {
    clearDraft(last.kind)
    setLast({ ...last, seq: `${last.seq}+`, initial: null, origin: null })
  }
  return (
    <RequestPanel
      key={last.seq}
      kind={last.kind}
      from={last.from}
      initial={last.initial ?? null}
      origin={last.origin ?? null}
      onRestart={restart}
      open={Boolean(request)}
      onClose={onClose}
      onSubmit={onSubmit}
      balance={balance}
      company={company}
      leaves={leaves}
      teamEnabled={teamEnabled}
      advances={advances}
      expenses={expenses}
      erp={erp}
      me={me}
    />
  )
}

function RequestPanel({
  kind,
  from,
  initial,
  origin,
  onRestart,
  open,
  onClose,
  onSubmit,
  balance,
  company,
  leaves,
  teamEnabled,
  advances,
  expenses,
  erp,
  me,
}) {
  const { t, locale } = useLocale()
  const mobile = useIsMobile()
  const expense = kind === "expense"
  const leave = kind === "leave"
  const owners = useExpenseOwners(expense, me)
  const columns = useExpenseColumns()
  const roomy = useGridRoom(columns.fitRem)
  const form = useRequestForm(kind, {
    owners: owners.owners,
    selfName: owners.name,
    ownCompany: owners.company,
    columns: columns.visible,
    check: leave ? (v) => leaveChecks(leaves, v) : null,
    initial,
    preset: origin == null,
  })
  const idBase = useId().replace(/:/g, "")
  const desk = useAdvanceDesk({ form, advances, enabled: kind === "advance" })
  const flow = useExpenseFlow({ form, kind, idBase })
  const rows = form.expense?.rows
  const progress = useMemo(
    () => (expense ? expenseFormProgress(rows) : formProgress(FORM_TEMPLATE[kind], form.values)),
    [expense, rows, kind, form.values],
  )
  const wide = expense && roomy && !mobile
  const table = wide
  const formId = `${idBase}-form`
  const bodyRef = useRef(null)
  const steps = usePhoneSteps({ kind, mobile, bodyRef })
  const sub = useRequestSubmit({
    kind,
    form,
    flow,
    owners: owners.owners,
    me: owners,
    balance,
    onSubmit,
    bodyRef,
    steps,
  })
  const title = t(
    origin?.v2 && (kind === "expense" || kind === "advance")
      ? `selfService.form.editTitle.${kind}`
      : `selfService.form.title.${kind}`,
  )
  const direct = useErpDirect({
    kind,
    erp,
    form,
    flow,
    owners: owners.owners,
    tyro: sub,
    bodyRef,
    title,
  })
  const editClose = useEditClose({ kind, form, open, footer: direct.footer })
  const flush = useDraftAutosave({
    kind,
    form,
    active: open && !sub.done && !editClose.edit,
    sent: sub.sent,
  })

  const keys = useFormKeys(bodyRef)
  const [full, setFull] = useState(false)
  const fitRef = useFitHeight(open && !mobile && !(wide && full))
  const tab = tabOf(kind)
  const description = t(`selfService.new.desc.${kind}`)

  const { back, confirm, setConfirm, close, requestClose, onOpenChange, onCloseAutoFocus } =
    useRequestClose({ open, onClose, from, form, sub, steps, dirty: editClose.changed })
  const firstField = () =>
    bodyRef.current?.querySelector("[data-row-start] button") ??
    [...(bodyRef.current?.querySelectorAll("button:not([data-info-tip])") ?? [])].find(
      (b) => b.checkVisibility?.() ?? b.offsetParent !== null,
    )
  const editing = expense && !flow.review
  const context = expense
    ? mobile && editing
      ? null
      : expenseContext(t, locale, { form, flow, owners: owners.owners })
    : (requestContext(t, locale, kind, { balance, company: mobile ? null : company }) ??
      (leave && erp?.pending ? (
        <span
          aria-hidden="true"
          className="ms-skeleton inline-block h-3 w-28 rounded-full align-middle"
        />
      ) : null))
  const records = useMemo(() => ({ leaves, expenses, advances }), [leaves, expenses, advances])
  const keepOutside = (e) => form.dirty && e.preventDefault()
  const step = steps.step && (steps.first ? "form" : "summary")

  const body = (
    <RequestBody
      kind={kind}
      form={form}
      flow={flow}
      idBase={idBase}
      formRef={bodyRef}
      formId={formId}
      title={title}
      onSubmit={sub.submit}
      onKeyDown={mobile ? keys.onKeyDown : undefined}
      records={records}
      desk={desk}
      origin={origin}
      onRestart={onRestart}
      step={step}
      owners={owners}
      columns={columns}
      table={table}
      balance={balance}
      teamEnabled={teamEnabled}
      via={direct.footer ? "erp" : "chat"}
      blocked={direct.blocked}
    />
  )

  const submitLabel = steps.first
    ? t("selfService.form.continue")
    : flow.reviewing && !flow.review
      ? t("selfService.expense.review")
      : null
  const tyroSend =
    direct.footer && direct.isAppAdmin && !submitLabel
      ? (placement) => (
          <TyroSendButton
            placement={placement}
            busy={sub.busy || direct.footer.busy}
            onClick={() => sub.submit()}
          />
        )
      : null
  const footer = (
    <RequestFooter
      form={form}
      kind={kind}
      mobile={mobile}
      busy={sub.busy}
      formId={formId}
      onCancel={requestClose}
      submitLabel={submitLabel}
      onBack={step === "summary" ? steps.back : flow.review ? () => flow.edit(null) : null}
      erp={direct.footer}
      tyro={mobile && tyroSend ? tyroSend("footer") : null}
      {...footerSlots({
        kind,
        mobile,
        editing,
        table,
        review: flow.review,
        form,
        idBase,
        balance,
        receipts: flow.receipts,
      })}
    />
  )

  const discard = (
    <DiscardConfirm
      open={open && confirm}
      onKeep={() => setConfirm(false)}
      edit={editClose.edit}
      onKeepDraft={() => {
        if (editClose.edit) return editClose.save?.()
        flush()
        close()
      }}
      onDiscard={() => {
        if (!editClose.edit) clearDraft(kind)
        close()
      }}
      fallback={firstField}
      icon={tab.cta}
      summary={confirm ? discardSummary(t, locale, kind, form) : null}
    />
  )
  const check = (
    <>
      <SentCheck show={sub.done} />
      {direct.dialog}
      <CoachTour id={`request-${kind}`} when={open} />
    </>
  )
  const tool = (
    <>
      {tyroSend?.("header")}
      <FormNarrate kind={kind} form={form} />
    </>
  )
  if (mobile) {
    return (
      <RequestSheet
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        icon={tab.cta}
        progress={progress}
        description={description}
        context={context}
        footer={footer}
        keepOutside={keepOutside}
        from={from}
        sent={sub.sent}
        step={steps.stepped ? (steps.first ? 1 : 2) : null}
        lead={
          kind === "advance" && steps.first && desk.available ? (
            <PastAdvances {...desk.suggest} />
          ) : null
        }
      >
        {body}
        {discard}
        {check}
      </RequestSheet>
    )
  }
  return (
    <RequestWindow
      open={open}
      onOpenChange={onOpenChange}
      kind={kind}
      tool={tool}
      frame={{ kind, wide, full, minRem: columns.minRem }}
      header={{
        icon: tab.cta,
        progress,
        title,
        description,
        context,
        meta: editing ? (
          <ExpenseMeta
            head={form.head}
            setHead={form.setHead}
            defaultTitle={form.defaultTitle}
            idBase={idBase}
            owners={owners}
          />
        ) : null,
        onClose: requestClose,
        full: wide ? full : null,
        onToggleFull: wide ? () => setFull((v) => !v) : null,
      }}
      keys={keys}
      review={flow.reviewing}
      fitRef={fitRef}
      table={table}
      keepOutside={keepOutside}
      onOpenAutoFocus={(e) => {
        back.onOpenAutoFocus()
        e.preventDefault()
        if (expense) focusFirstEmpty(idBase, form.expense.rows[0])
        else firstField()?.focus()
      }}
      onCloseAutoFocus={onCloseAutoFocus}
      footer={footer}
      extra={
        <>
          {discard}
          {check}
        </>
      }
    >
      {body}
    </RequestWindow>
  )
}
