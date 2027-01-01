import { toast } from "sonner"
import { DataRefreshToast } from "@/components/common/DataRefreshToast"
import { placeToastStack } from "@/lib/toastAvoid"

const dar = () => typeof window !== "undefined" && window.matchMedia("(max-width: 767.98px)").matches
const OPTS = {
  get position() {
    return dar() ? "bottom-center" : "top-center"
  },
  unstyled: true,
  duration: Infinity,
}

export const RESULT_DURATION = { success: 5000, info: 5000, warning: 7000, error: 9000 }
export const ASK_DURATION = 60000
export const ACTION_DURATION = 15000

export function resultDuration(state, hasAction = false) {
  if (state === "ask") return ASK_DURATION
  if (hasAction) return ACTION_DURATION
  return RESULT_DURATION[state] ?? RESULT_DURATION.success
}

function closingAction(action, id) {
  if (!action) return undefined
  return {
    label: action.label,
    onClick(event) {
      action.onClick?.(event)
      if (!event?.defaultPrevented) toast.dismiss(id)
    },
  }
}

export function startRefreshToast({ title }) {
  placeToastStack()
  const id = toast.custom(
    (toastId) => (
      <DataRefreshToast state="loading" title={title} onClose={() => toast.dismiss(toastId)} />
    ),
    OPTS,
  )
  const onClose = () => toast.dismiss(id)

  return {
    id,
    progress({ label, step, totalSteps }) {
      toast.custom(
        () => (
          <DataRefreshToast
            state="loading"
            title={title}
            detail={label}
            current={step}
            total={totalSteps}
            onClose={onClose}
          />
        ),
        { ...OPTS, id },
      )
    },
    success({ title: t, detail }) {
      toast.custom(
        () => <DataRefreshToast state="success" title={t} detail={detail} onClose={onClose} />,
        { ...OPTS, id, duration: 4500 },
      )
    },
    error({ title: t, detail, action }) {
      toast.custom(
        () => (
          <DataRefreshToast
            state="error"
            title={t}
            detail={detail}
            action={closingAction(action, id)}
            onClose={onClose}
          />
        ),
        { ...OPTS, id, duration: action ? ACTION_DURATION : 8000 },
      )
    },
  }
}

export function showResultToast({
  state = "success",
  title,
  detail,
  action,
  secondary,
  icon,
  duration,
  id,
} = {}) {
  placeToastStack()
  return toast.custom(
    (toastId) => (
      <DataRefreshToast
        state={state}
        title={title}
        detail={detail}
        action={closingAction(action, toastId)}
        secondary={closingAction(secondary, toastId)}
        icon={icon}
        onClose={() => toast.dismiss(toastId)}
      />
    ),
    { ...OPTS, id, duration: duration ?? resultDuration(state, Boolean(action)) },
  )
}
