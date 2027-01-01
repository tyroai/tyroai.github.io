import { ModulePage } from "@/cbot/components/ModulePage"
import { CotOverview, CotView, useCotHeadline } from "@/cbot/modules/cot"

export function CotPage() {
  return <ModulePage pageId="cbot-cot" coverage="cot" View={CotView} useHeadline={useCotHeadline} lead={<CotOverview />} />
}
