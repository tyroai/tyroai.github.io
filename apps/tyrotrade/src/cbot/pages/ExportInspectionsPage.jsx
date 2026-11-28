import { ModulePage } from "@/cbot/components/ModulePage"
import { ExportInspectionsView, useExportInspectionsHeadline } from "@/cbot/modules/exportInspections"

export function ExportInspectionsPage() {
  return <ModulePage pageId="cbot-export-inspections" coverage="exportInspections" View={ExportInspectionsView} useHeadline={useExportInspectionsHeadline} />
}
