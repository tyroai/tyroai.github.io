import EditBarPanel from "./editBar/EditBarPanel"
import { useWidgetEditor } from "./widgetEditorContext"

export function BoardEditBar() {
  const { editing } = useWidgetEditor()
  if (!editing) return null
  return <EditBarPanel />
}
