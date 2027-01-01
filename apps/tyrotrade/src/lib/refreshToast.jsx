import { toast } from "sonner"
import { DataRefreshToast } from "@/components/common/DataRefreshToast"

const OPTS = { position: "bottom-right", unstyled: true, duration: Infinity }

export function startRefreshToast({ title }) {
  const id = toast.custom(() => <DataRefreshToast state="loading" title={title} />, OPTS)

  return {
    id,
    progress({ label, step, totalSteps, fraction }) {
      toast.custom(
        () => (
          <DataRefreshToast
            state="loading"
            title={title}
            detail={label}
            current={step}
            total={totalSteps}
            fraction={fraction}
          />
        ),
        { ...OPTS, id },
      )
    },
    success({ title: t, detail }) {
      toast.custom(() => <DataRefreshToast state="success" title={t} detail={detail} />, {
        ...OPTS,
        id,
        duration: 4500,
      })
    },
    error({ title: t, detail, action, explain, copy }) {
      const duration = explain?.headline || copy ? 30000 : action ? 15000 : 8000
      toast.custom(
        () => (
          <DataRefreshToast
            state="error"
            title={t}
            detail={detail}
            action={action}
            explain={explain}
            copy={copy}
          />
        ),
        { ...OPTS, id, duration },
      )
    },
  }
}

export function showResultToast({ state = "success", title, detail }) {
  return toast.custom(
    () => <DataRefreshToast state={state} title={title} detail={detail} />,
    { ...OPTS, duration: state === "error" ? 9000 : 5000 },
  )
}
