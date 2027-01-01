import { Component, lazy, Suspense } from "react"

const Body = lazy(() => import("./ErrorCause").then((m) => ({ default: m.ErrorCause })))

class Quiet extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? null : this.props.children
  }
}

export function LazyErrorCause(props) {
  if (!props.detail) return null
  return (
    <Quiet>
      <Suspense fallback={null}>
        <Body {...props} />
      </Suspense>
    </Quiet>
  )
}
