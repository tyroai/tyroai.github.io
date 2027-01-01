import { useRef, useState } from "react"
import { recordKey } from "@/lib/selfServiceModel"
import { RecordList } from "../board/RecordList"
import { RecordAside } from "./RecordAside"
import "./recordsPane.css"

export function RecordsPane({ view, person, onOpen, onAsk, ...list }) {
  const aside = useRef(null)
  const [pickedKey, setPickedKey] = useState(null)
  const records = view.shown
  const picked = records.find((r) => recordKey(r) === pickedKey) ?? records[0] ?? null
  const pick = (record) => {
    const el = aside.current
    if (el && getComputedStyle(el).display !== "none") setPickedKey(recordKey(record))
    else onOpen(record)
  }
  return (
    <div className="ssc-listwrap" data-aside={picked ? "" : undefined}>
      <div className="ssc-records">
        <RecordList
          {...list}
          view={view}
          person={person}
          onAsk={onAsk}
          onOpen={pick}
          openId={picked?.id}
        />
      </div>
      {picked && (
        <RecordAside
          key={recordKey(picked)}
          ref={aside}
          record={picked}
          person={person}
          onOpen={onOpen}
          onAsk={onAsk}
        />
      )}
    </div>
  )
}
