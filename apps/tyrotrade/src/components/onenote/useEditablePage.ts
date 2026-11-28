import { useEffect, useState } from "react"
import { useMsal } from "@azure/msal-react"
import { STATUS } from "@/lib/graph"
import { parseEditable } from "@/lib/onenote/onenoteEdit"
import type { EditableDoc } from "@/lib/onenote/onenoteEdit"
import { fetchEditableContent } from "@/lib/onenote/onenoteSource"

/** DEV: sahte sayfaya OneNote'un ürettiği gibi öğe kimlikleri (`?data=…`). */

interface State {
  key: string | null
  status: string
  doc: EditableDoc | null
}

/**
 * Düzenleyicinin modeli: sayfa kimlikli içerikle okunur (`includeIDs`), yazı öğeleri ve salt
 * okunur kutulara ayrılır (`lib/onenote/onenoteEdit`). Her açılışta taze okunur — önbellek yok:
 * düzenleme, sayfanın en son hâli üzerinden yapılmalı.
 */
export function useEditablePage(id: string) {
  const { instance, accounts } = useMsal()
  const account = accounts[0] ?? null
  const [state, setState] = useState<State>({ key: null, status: "loading", doc: null })

  useEffect(() => {
    let live = true
    fetchEditableContent(instance, account, id).then((res) => {
      if (!live) return
      setState({
        key: id,
        status: res.status,
        doc: res.status === STATUS.ready ? parseEditable(res.raw) : null,
      })
    })
    return () => {
      live = false
    }
  }, [instance, account, id])

  return state.key === id
    ? { status: state.status, doc: state.doc }
    : { status: "loading", doc: null }
}
