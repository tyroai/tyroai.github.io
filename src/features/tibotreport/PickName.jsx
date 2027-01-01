import { useReport } from "./ReportContext"

/** Satırdaki ad; departmanda yanında bağlı olduğu yer (aynı adda departmanlar karışmasın). */
export function PickName({ pick }) {
  const { doc, words } = useReport()
  const under = words.underOf(doc, pick)
  return (
    <span className="trp-row-name">
      {words.nameOf(doc, pick)}
      {under && <Under>{under}</Under>}
    </span>
  )
}

export function Under({ children }) {
  return (
    <>
      {" "}
      <small className="trp-under">{children}</small>
    </>
  )
}
