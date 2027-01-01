import { Component } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import Alert02Icon from "@hugeicons/core-free-icons/Alert02Icon"
import { Button } from "@/components/ui/button"
import { isChunkLoadError } from "@/lib/chunkError"
import { reportClientError } from "@/lib/clientErrors"
import { LocaleContext } from "@/providers/LocaleProvider"
import { cn } from "@/lib/utils"


const TR = {
  "error.boundary.title": "Bu sayfa açılamadı",
  "error.boundary.appTitle": "TYRO AI bir hatayla karşılaştı",
  "error.boundary.body": "Beklenmedik bir hata oluştu. Sayfayı yenilemek çoğu zaman sorunu çözer.",
  "error.boundary.chunkBody":
    "Sayfanın bir parçası yüklenemedi. Yeni bir sürüm yayımlanmış ya da bağlantın kesilmiş olabilir.",
  "error.boundary.reload": "Sayfayı yenile",
  "error.boundary.home": "Anasayfa'ya dön",
  "error.boundary.details": "Teknik ayrıntı",
  "error.boundary.reloading": "Sayfa yenileniyor…",
}

const HOME_HREF = `${import.meta.env.BASE_URL}myspace`

const MAX_MESSAGE = 600

const CHUNK_RELOAD_KEY = "tyro-chunk-reload"
let reloadScheduled = false

function currentBuildId() {
  try {
    return document.querySelector('script[type="module"][src]')?.src || "unknown"
  } catch {
    return "unknown"
  }
}

function reloadOnceForChunkError() {
  if (reloadScheduled) return true
  if (typeof navigator !== "undefined" && navigator.onLine === false) return false
  const build = currentBuildId()
  try {
    if (window.sessionStorage.getItem(CHUNK_RELOAD_KEY) === build) return false
    window.sessionStorage.setItem(CHUNK_RELOAD_KEY, build)
  } catch {
    return false
  }
  reloadScheduled = true
  window.location.reload()
  return true
}

function reportBoundaryError(error, context) {
  console.error(`[ErrorBoundary:${context.scope}]`, error, context)
  if (context.kind === "chunk") return
  reportClientError({
    area: context.scope === "app" ? "app" : "page",
    kind: "crash",
    op: context.scope,
    error,
    extra: context.componentStack?.split("\n").slice(0, 6).join("\n"),
  })
}

function messageOf(error) {
  try {
    const text = error instanceof Error ? `${error.name}: ${error.message}` : String(error)
    return text.length > MAX_MESSAGE ? `${text.slice(0, MAX_MESSAGE)}…` : text
  } catch {
    return "Unknown error"
  }
}

function isAtHome() {
  try {
    return window.location.pathname.replace(/\/+$/, "") === HOME_HREF.replace(/\/+$/, "")
  } catch {
    return false
  }
}

function prefersDark() {
  try {
    return window.localStorage.getItem("tyro-theme") === "dark"
  } catch {
    return false
  }
}

const INITIAL = { didCatch: false, error: null, reloading: false, componentStack: null }

export class ErrorBoundary extends Component {
  static contextType = LocaleContext

  state = INITIAL

  static getDerivedStateFromError(error) {
    return { didCatch: true, error, reloading: isChunkLoadError(error) }
  }

  componentDidCatch(error, info) {
    const chunk = isChunkLoadError(error)
    reportBoundaryError(error, {
      scope: this.props.scope ?? "page",
      kind: chunk ? "chunk" : "render",
      path: window.location.pathname,
      componentStack: info?.componentStack ?? null,
    })
    this.setState({
      reloading: chunk && reloadOnceForChunkError(),
      componentStack: import.meta.env.DEV ? (info?.componentStack ?? null) : null,
    })
  }

  componentDidUpdate(prevProps, prevState) {
    if (
      this.state.didCatch &&
      prevState.didCatch &&
      !Object.is(prevProps.resetKey, this.props.resetKey)
    ) {
      this.setState(INITIAL)
    }
  }

  text(key) {
    const fallback = TR[key]
    try {
      const t = this.context?.t
      return typeof t === "function" ? t(key, fallback) : fallback
    } catch {
      return fallback
    }
  }

  reload = () => {
    window.location.reload()
  }

  goHome = () => {
    if (typeof this.props.onHome === "function") this.props.onHome()
    else window.location.assign(HOME_HREF)
  }

  render() {
    const { didCatch, error, reloading, componentStack } = this.state
    if (!didCatch) return this.props.children

    const isApp = this.props.scope === "app"
    const shell = cn(
      "flex flex-col items-center justify-center px-4 py-10",
      isApp
        ? "min-h-[100dvh] w-full bg-background text-foreground"
        : "notch-gutter min-h-0 flex-1 overflow-y-auto",
      isApp && prefersDark() && "dark",
    )

    if (reloading) {
      return (
        <div role="status" className={shell}>
          <p className="text-[0.8125rem] text-muted-foreground">
            {this.text("error.boundary.reloading")}
          </p>
        </div>
      )
    }

    const chunk = isChunkLoadError(error)
    const stack = import.meta.env.DEV
      ? [error?.stack, componentStack].filter(Boolean).join("\n\n")
      : ""

    return (
      <div className={shell}>
        <div
          role="alert"
          className="w-full max-w-md rounded-2xl border border-border bg-card px-6 py-10 text-center"
        >
          <HugeiconsIcon
            icon={Alert02Icon}
            className="mx-auto mb-3 size-8 text-muted-foreground/40"
            strokeWidth={1.5}
            aria-hidden="true"
          />
          <h2 className="text-[0.9375rem] font-medium text-foreground">
            {this.text(isApp ? "error.boundary.appTitle" : "error.boundary.title")}
          </h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[0.8125rem] leading-relaxed text-muted-foreground">
            {this.text(chunk ? "error.boundary.chunkBody" : "error.boundary.body")}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Button
              type="button"
              onClick={this.reload}
              className="h-9 rounded-lg bg-brand-fill-deep px-4 text-[0.8125rem] font-semibold text-brand-on-brand hover:bg-brand-fill-deep [@media(pointer:coarse)]:min-h-11"
            >
              {this.text("error.boundary.reload")}
            </Button>
            { }
            {!isAtHome() && (
              <Button
                type="button"
                variant="outline"
                onClick={this.goHome}
                className="h-9 rounded-lg px-4 text-[0.8125rem] [@media(pointer:coarse)]:min-h-11"
              >
                {this.text("error.boundary.home")}
              </Button>
            )}
          </div>
          <details className="mt-6 text-left">
            <summary className="cursor-pointer text-center text-[0.75rem] text-muted-foreground transition-colors hover:text-foreground">
              {this.text("error.boundary.details")}
            </summary>
            <p className="mt-2 rounded-lg bg-muted/50 px-3 py-2 font-mono text-[0.6875rem] leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
              {messageOf(error)}
            </p>
            {stack && (
              <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-muted/50 px-3 py-2 font-mono text-[0.6875rem] leading-relaxed text-muted-foreground">
                {stack}
              </pre>
            )}
          </details>
        </div>
      </div>
    )
  }
}
