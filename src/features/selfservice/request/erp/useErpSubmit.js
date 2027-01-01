import { useRef, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import { erpPreview } from "@/features/selfservice/lib/erpPreview"
import { closeStep, erpPlan, errorOf, sendErp } from "@/features/selfservice/lib/erpSubmitFlow"
import { clearDraft } from "@/lib/requestDrafts"
import { useSelfServiceV2 } from "@/features/selfservice/v2/useSelfServiceV2"
import { readV2Dimension } from "@/features/selfservice/v2/lib/v2Api"
import { dimensionOwner } from "./useOwnerDimension"


export function useErpSubmit({
  kind,
  form,
  flow,
  owners,
  alias,
  uploader,
  sent,
  markSent,
  onDone,
  onDenied = null,
  bodyRef,
  create = undefined,
}) {
  const { t, locale } = useLocale()
  const v2 = useSelfServiceV2()
  const categoryOf = v2?.categoryOf ?? null
  const [state, setState] = useState(null)
  const [preparing, setPreparing] = useState(false)
  const running = useRef(false)

  const prepare = async () => {
    if (preparing || state || sent.current) return
    let out = flow?.review ?? null
    if (!out) {
      const job = form.build()
      if (!job) {
        requestAnimationFrame(() =>
          bodyRef.current?.querySelector("[aria-invalid='true']")?.focus(),
        )
        return
      }
      setPreparing(true)
      try {
        out = await job
      } finally {
        setPreparing(false)
      }
    }
    const plan = erpPlan(kind, form, { email: alias, locale, categoryOf })
    if (!plan.ok) {
      setState({ phase: "invalid", problems: plan.errors })
      return
    }
    if (v2 && kind === "expense") {
      const owner = dimensionOwner(form, alias)
      setPreparing(true)
      const dim = await readV2Dimension(owner)
        .catch(() => null)
        .finally(() => setPreparing(false))
      if (dim?.missing) {
        const key = owner
          ? "selfService.erp.err.noDimensionOther"
          : "selfService.erp.err.noDimension"
        setState({ phase: "invalid", problems: [{ key, vars: { company: dim.company || "—" } }] })
        return
      }
    }
    const files = out?.files ?? []
    const ownerName = owners?.find((o) => o.email === form.head?.owner)?.name ?? null
    const next = {
      plan,
      files,
      ownerName,
      rows: erpPreview(t, locale, kind, plan, { ownerName, files: files.map((f) => f.name) }),
    }
    await write(next)
  }

  const write = async ({ plan, files, ...rest }) => {
    if (running.current) return
    running.current = true
    setState({ phase: "writing", step: null, plan, files, ...rest })
    const onStep = (name, n, total) => setState((s) => ({ ...s, step: { name, n, total } }))
    try {
      const outcome = await sendErp(
        { kind, plan, files, uploader },
        { create, onStep, fallback: onDenied, markSent, deleteDraft: () => clearDraft(kind) },
      )
      if (outcome.phase === "fallback") setState(null)
      else setState((s) => ({ ...s, ...outcome }))
    } catch (e) {
      setState((s) => ({ ...s, phase: "error", error: errorOf(e), partial: null }))
    } finally {
      running.current = false
    }
  }

  const cancel = () => {
    const step = closeStep(kind, state)
    if (step.type === "done") onDone(kind, step.result)
    else if (step.type === "reset") setState(null)
  }

  const confirm = () => state?.phase === "confirm" && write(state)
  const show = (preview = null) =>
    state?.phase === "done" && onDone(kind, { ...state.result, show: true, preview })

  return { prepare, confirm, cancel, show, state, preparing }
}
