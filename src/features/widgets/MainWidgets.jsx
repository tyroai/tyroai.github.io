import { cn } from "@/lib/utils"
import "./boardGrid.css"
import { useWidgetEditor } from "./widgetEditorContext"
import { ZoneGrid } from "./ZoneGrid"

const ROWS = "@[34rem]/myspace:[grid-template-rows:14.5rem] @[34rem]/myspace:auto-rows-[15rem]"
const LEFT_SHORT = "shortest:@[34rem]/myspace:[grid-template-rows:minmax(13rem,auto)]"

export function MainWidgets({ render }) {
  const { editing, layout } = useWidgetEditor()
  const left = editing || layout.items.some((x) => x.zone === "left")
  return (
    <div className={cn("grid gap-10", left && "board-split")}>
      {left && (
        <ZoneGrid
          zone="left"
          className={cn("grid min-w-0 gap-4", ROWS, LEFT_SHORT)}
          render={render}
        />
      )}
      <ZoneGrid
        zone="main"
        className={cn(
          "board-main grid min-w-0 grid-flow-row-dense gap-4 @[34rem]/myspace:grid-cols-2",
          ROWS,
        )}
        render={render}
      />
    </div>
  )
}
