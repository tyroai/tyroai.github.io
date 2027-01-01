// Ekrandaki gemiler Excel'e: süzgeç neyi gösteriyorsa o iner, toplam satırıyla.
import FileExportIcon from "@hugeicons/core-free-icons/FileExportIcon"
import { Button, toast, usePhone } from "@tyro/ui"
import { useWatch } from "../state/model.js"
import { tx } from "../state/words.js"
import { saveShips } from "../lens/save.js"

export function ExportShips({ rows }) {
  const w = useWatch(), phone = usePhone(), label = tx("Dışa aktar", "Export")
  const run = async () => { await saveShips(w, rows); toast(tx("Liste indirildi", "List downloaded")) }
  return <Button icon={FileExportIcon} tip={phone ? label : undefined} aria-label={label} onClick={run}>{phone ? null : label}</Button>
}
