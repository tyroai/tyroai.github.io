import { ModulePage } from "@/cbot/components/ModulePage"
import { WasdeView, useWasdeHeadline } from "@/cbot/modules/wasde"

export function WasdePage() {
  return <ModulePage pageId="cbot-wasde" coverage="wasde" View={WasdeView} useHeadline={useWasdeHeadline} />
}
