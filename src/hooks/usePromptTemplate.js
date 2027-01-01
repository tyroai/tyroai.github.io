import { useCallback, useState } from "react"
import { useLocale } from "@/hooks/useLocale"
import {
  applySlot,
  composeTemplate,
  isTemplate,
  missingSlot,
  presetValues,
} from "@/lib/promptTemplates"

export function usePromptTemplate(rootRef, init) {
  const { t, locale } = useLocale()
  const [tpl, setTpl] = useState(() =>
    init && isTemplate(init.key)
      ? { key: init.key, values: presetValues(init.key, init.preset), open: null }
      : null,
  )

  const start = useCallback((key, extra, preset) => {
    setTpl({ ...extra, key, values: presetValues(key, preset), open: null })
  }, [])

  const setSlot = useCallback((name, value) => {
    setTpl((s) => (s ? { ...s, ...applySlot(s.key, s.values, name, value) } : s))
  }, [])

  const closeForced = useCallback((name) => {
    setTpl((s) => (s?.open && (name == null || s.open === name) ? { ...s, open: null } : s))
  }, [])

  function submit() {
    if (!tpl) return null
    const miss = missingSlot(t, tpl.key, tpl.values)
    if (miss?.focus) {
      rootRef.current?.querySelector(`[data-slot-name="${miss.name}"]`)?.focus()
      return null
    }
    if (miss) {
      setTpl((s) => (s ? { ...s, open: miss.name } : s))
      return null
    }
    return composeTemplate(t, locale, tpl.key, tpl.values)
  }

  const asText = () => (tpl ? composeTemplate(t, locale, tpl.key, tpl.values) : "")

  return { tpl, setTpl, start, setSlot, closeForced, submit, asText }
}
