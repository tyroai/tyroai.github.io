import { Component } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { Button } from "@/components/ui/button"
import { useLocale } from "@/hooks/useLocale"
import { reportError } from "@/lib/errorReport"

export class AppErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = { error: null }
  }

  static getDerivedStateFromError(error) {
    return { error }
  }

  componentDidCatch(error, info) {
    reportError(error, {
      source: "boundary",
      area: this.props.area ?? "app",
      componentStack: String(info?.componentStack ?? "").split("\n").slice(0, 5).join("\n"),
    })
  }

  render() {
    if (this.state.error) {
      return <BoundaryFallback onRetry={() => this.setState({ error: null })} />
    }
    return this.props.children
  }
}

function BoundaryFallback({ onRetry }) {
  const { t } = useLocale()
  return (
    <div className="flex h-full min-h-[15rem] w-full flex-col items-center justify-center gap-3 p-8 text-center">
      <span className="grid size-12 place-items-center rounded-2xl bg-destructive/10 text-destructive">
        <HugeiconsIcon icon={Alert02Icon} className="size-6" strokeWidth={1.8} />
      </span>
      <div>
        <p className="text-[0.9375rem] font-semibold">{t("errors.title")}</p>
        <p className="mt-1 max-w-sm text-[0.8125rem] leading-snug text-muted-foreground">
          {t("errors.body")}
        </p>
      </div>
      <div className="mt-1 flex gap-2">
        <Button type="button" variant="outline" size="sm" onClick={onRetry}>
          {t("errors.retry")}
        </Button>
        <Button type="button" size="sm" onClick={() => window.location.reload()}>
          {t("errors.reload")}
        </Button>
      </div>
    </div>
  )
}
