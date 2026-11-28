import * as React from "react"
import { Compass } from "@/freight/icons"

/**
 * Keeps a map failure inside the map pane.
 *
 * MapLibre throws during initialisation when it cannot get a WebGL context —
 * hardware acceleration disabled, a blocked GPU driver, some remote-desktop
 * and VM setups, or an extension that stubs WebGL. Without a boundary that
 * throw unmounts the whole React tree, so Vessel Ops goes completely blank and
 * the failure reads as "the page is broken" rather than "the map can't draw
 * here". The list and the detail cards do not need WebGL and should stay
 * usable.
 */
interface Props {
  children: React.ReactNode
  /** Rendered instead of the children once a render has thrown. */
  message: string
  hint?: string
}

interface State {
  failed: boolean
  detail: string | null
}

export class MapErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false, detail: null }

  static getDerivedStateFromError(error: unknown): State {
    return {
      failed: true,
      detail: error instanceof Error ? error.message : String(error),
    }
  }

  componentDidCatch(error: unknown) {
    // Surfaced rather than swallowed: whoever reports "the map is blank" needs
    // this line from the console to tell WebGL from a data problem.
    console.error("[map] render failed — falling back to a message:", error)
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="h-full grid place-items-center rounded-3xl glass text-muted-foreground">
        <div className="max-w-sm px-6 text-center">
          <Compass className="mx-auto mb-2 size-10 opacity-50" />
          <p className="text-sm font-medium">{this.props.message}</p>
          {this.props.hint && (
            <p className="mt-1.5 text-[0.6875rem] leading-relaxed text-muted-foreground/80">
              {this.props.hint}
            </p>
          )}
          {this.state.detail && (
            <p className="mt-2 font-mono text-[0.625rem] text-muted-foreground/60">
              {this.state.detail.slice(0, 120)}
            </p>
          )}
        </div>
      </div>
    )
  }
}
