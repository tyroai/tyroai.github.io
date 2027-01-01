import { useLocation } from "react-router-dom"
import { DataStatusButton } from "./dataStatus/DataStatusButton"
import { MarketClocks } from "./MarketClocks"
import { RefreshButton } from "./RefreshButton"

const PAGE_SOURCE = {
  "/cbot/wasde": "wasde",
  "/cbot/crop-map": "cropProgress",
  "/cbot/calendar": "calendar",
  "/cbot/export-sales": "exportSales",
  "/cbot/export-inspections": "exportInspections",
  "/cbot/cot": "cot",
}

export function HeaderTools() {
  const { pathname } = useLocation()
  return (
    <>
      <DataStatusButton placement="header" focusId={PAGE_SOURCE[pathname]}>
        <MarketClocks />
      </DataStatusButton>
      <RefreshButton />
    </>
  )
}
