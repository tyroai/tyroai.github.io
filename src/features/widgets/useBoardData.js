import { useMemo } from "react"
import { useRmAccess } from "@/features/rm/data/useRmAccess"
import { useAppBriefCta } from "@/hooks/useDailyBriefCta"
import { CATALOG, widgetAvailable } from "./layout"


export const useBoardBriefCta = useAppBriefCta

export function useAvailableWidgets(pageAccess) {
  const rmGranted = useRmAccess().state === "granted"
  return useMemo(
    () =>
      new Set(
        Object.keys(CATALOG).filter((id) =>
          widgetAvailable(id, {
            feed: pageAccess.feed,
            todo: pageAccess.todo,
            selfService: pageAccess.selfService,
            rm: rmGranted,
            tibot: pageAccess.tibot,
          }),
        ),
      ),
    [pageAccess.feed, pageAccess.todo, pageAccess.selfService, pageAccess.tibot, rmGranted],
  )
}
