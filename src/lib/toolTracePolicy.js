function traceNumberLocale() {
  if (typeof navigator === "undefined") return "tr-TR"
  return navigator.language || "tr-TR"
}

export const TOOL_TRACE = {
  enabled: true,
  showDuration: true,
}

export function shortToolName(id) {
  const raw = String(id || "").trim()
  if (!raw) return ""
  const i = raw.lastIndexOf(":")
  return i >= 0 && i < raw.length - 1 ? raw.slice(i + 1) : raw
}

const TOOL_LABELS = {}

export function toolDisplayName(id) {
  const short = shortToolName(id)
  if (!short) return ""
  if (TOOL_LABELS[short]) return TOOL_LABELS[short]
  const words = short
    .replace(/[_-]+/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .trim()
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : short
}

export function toolDurationSeconds(value) {
  if (value == null) return null
  if (typeof value === "number" && Number.isFinite(value) && value >= 0) {
    return value / 1000
  }
  const raw = String(value).trim()
  const clock = /^(\d+):(\d{2}):(\d{2}(?:\.\d+)?)$/.exec(raw)
  if (clock) {
    return Number(clock[1]) * 3600 + Number(clock[2]) * 60 + Number(clock[3])
  }
  if (/^\d+(\.\d+)?$/.test(raw)) return Number(raw) / 1000
  return null
}

export function foldActivityStep(activity, statusText, startedAt) {
  const a = activity ?? { received: false, steps: [], startedAt }
  const status = (statusText || "").trim()
  return {
    ...a,
    received: true,
    steps: status && a.steps[a.steps.length - 1] !== status ? [...a.steps, status] : a.steps,
  }
}

export function foldToolCall(buffer, tool) {
  const prev = buffer.get(tool.plan) || {}
  const merged = {
    id: tool.id || prev.id,
    state: tool.state ?? prev.state ?? null,
    executionTime: tool.executionTime ?? prev.executionTime ?? null,
    announced: prev.announced === true,
  }
  const name = toolDisplayName(merged.id)
  if (!name) {
    buffer.set(tool.plan, merged)
    return null
  }

  if (!/^(completed|complete|succeeded|success)$/i.test(String(merged.state || ""))) {
    buffer.set(tool.plan, merged)
    if (merged.announced) return null
    merged.announced = true
    return { kind: "running", label: name }
  }

  buffer.delete(tool.plan)
  if (!TOOL_TRACE.showDuration) return { kind: "done", label: name }
  const secs = toolDurationSeconds(merged.executionTime)
  if (secs == null) return { kind: "done", label: name }
  return {
    kind: "done",
    label: `${name} · ${secs.toLocaleString(traceNumberLocale(), { maximumFractionDigits: 1 })}s`,
  }
}

export function toolEventOf(activity) {
  if (activity?.type !== "event" || !activity?.name || activity?.value == null) return null
  let v = activity.value
  if (typeof v === "string") {
    try {
      v = JSON.parse(v)
    } catch {
      return null
    }
  }
  if (!v || typeof v !== "object") return null
  const id = v.taskDialogId
  const plan = v.planIdentifier
  if (!id || !plan) return null
  return {
    id: String(id),
    plan: String(plan),
    state: v.state == null ? null : String(v.state),
    executionTime: v.executionTime ?? null,
  }
}
