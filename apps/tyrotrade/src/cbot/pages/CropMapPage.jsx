import { ModulePage } from "@/cbot/components/ModulePage"
import { CropMapView, useCropProgressHeadline } from "@/cbot/modules/cropProgress"

export function CropMapPage() {
  return <ModulePage pageId="cbot-crop-map" coverage="cropProgress" View={CropMapView} useHeadline={useCropProgressHeadline} />
}
