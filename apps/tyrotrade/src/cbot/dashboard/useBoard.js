import { PRODUCT_COVERAGE } from "@/cbot/products"
import { useCalendarHeadline } from "@/cbot/modules/calendar"
import { useCotHeadline } from "@/cbot/modules/cot"
import { useCropProgressHeadline } from "@/cbot/modules/cropProgress"
import { useExportInspectionsHeadline } from "@/cbot/modules/exportInspections"
import { useExportSalesHeadline } from "@/cbot/modules/exportSales"
import { useWasdeHeadline } from "@/cbot/modules/wasde"

const CARDS = [
  { coverage: "wasde", pageId: "cbot-wasde" },
  { coverage: "cropProgress", pageId: "cbot-crop-map" },
  { coverage: "calendar", pageId: "cbot-calendar" },
  { coverage: "exportSales", pageId: "cbot-export-sales" },
  { coverage: "exportInspections", pageId: "cbot-export-inspections" },
  { coverage: "cot", pageId: "cbot-cot" },
]

export function useBoard(product) {
  const heads = {
    wasde: useWasdeHeadline(product),
    cropProgress: useCropProgressHeadline(product),
    calendar: useCalendarHeadline(product),
    exportSales: useExportSalesHeadline(product),
    exportInspections: useExportInspectionsHeadline(product),
    cot: useCotHeadline(product),
  }
  const covered = (c) => PRODUCT_COVERAGE[c.coverage].includes(product)
  const cards = CARDS.filter(covered).map((c) => {
    const { status, items } = heads[c.coverage]
    return { ...c, status, item: items.find((i) => i.primary) ?? items[0] ?? null }
  })
  return {
    cards,
    unpublished: CARDS.filter((c) => !covered(c)).map((c) => c.pageId),
    loading: cards.length > 0 && cards.every((c) => c.status === "loading"),
  }
}
