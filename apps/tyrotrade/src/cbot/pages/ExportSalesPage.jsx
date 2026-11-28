import { ModulePage } from "@/cbot/components/ModulePage"
import { ExportSalesView, useExportSalesHeadline } from "@/cbot/modules/exportSales"

export function ExportSalesPage() {
  return <ModulePage pageId="cbot-export-sales" coverage="exportSales" View={ExportSalesView} useHeadline={useExportSalesHeadline} />
}
