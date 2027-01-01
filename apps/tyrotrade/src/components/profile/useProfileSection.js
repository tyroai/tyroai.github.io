import { useCallback, useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { DEFAULT_SECTION, resolveSection, searchWithTab } from "./sections"

export const DRILL_STATE = { profileDrill: true }
const drilled = () =>
  typeof window !== "undefined" && Boolean(window.history.state?.usr?.profileDrill)

export function useProfileSection(compact) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const requested = new URLSearchParams(search).get("tab")
  const section = resolveSection(requested, compact ? null : DEFAULT_SECTION)

  const hrefFor = useCallback(
    (id) => ({ pathname, search: searchWithTab(search, id) }),
    [pathname, search],
  )

  const back = useCallback(() => {
    if (drilled()) navigate(-1)
    else navigate(hrefFor(null), { replace: true })
  }, [navigate, hrefFor])

  useEffect(() => {
    if (!compact || !section || drilled()) return
    navigate(hrefFor(null), { replace: true })
    navigate(hrefFor(section), { state: DRILL_STATE })
  }, [compact, section])

  return { section, back, hrefFor }
}
