import { useCallback, useEffect } from "react"
import { useLocation, useNavigate } from "react-router-dom"
import { useIsAppAdmin } from "@/hooks/useAuthorizations"
import { DEFAULT_SECTION, resolveSection, searchWithTab, visibleSections } from "./sections"

export const DRILL_STATE = { profileDrill: true }
const drilled = () =>
  typeof window !== "undefined" && Boolean(window.history.state?.usr?.profileDrill)

export function useProfileSection(compact) {
  const navigate = useNavigate()
  const { pathname, search } = useLocation()
  const adminVerdict = useIsAppAdmin()
  const requested = new URLSearchParams(search).get("tab")
  const section = resolveSection(requested, adminVerdict, compact ? null : DEFAULT_SECTION)

  const hrefFor = useCallback(
    (id) => ({ pathname, search: searchWithTab(search, id) }),
    [pathname, search],
  )

  const select = useCallback(
    (id) => {
      if (compact) navigate(hrefFor(id), { state: DRILL_STATE })
      else navigate(hrefFor(id), { replace: true })
    },
    [compact, navigate, hrefFor],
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

  return {
    section,
    select,
    back,
    hrefFor,
    adminVerdict,
    sections: visibleSections(adminVerdict),
  }
}
