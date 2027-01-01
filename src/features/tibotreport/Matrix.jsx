import { useLayoutEffect, useRef } from "react"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { Under } from "./PickName"
import { useReport } from "./ReportContext"

/** Hücrenin koyuluğu: satırın en yükseğine göre; en koyusu da yazıyı okutur. */
const DEEPEST = 46

/**
 * Isı tablosu: satır kalem, sütun ay ya da konu; koyu hücre çok. Her satır kendi en yükseğine göre
 * boyanır, böylece küçük departmanın yoğun ayı da görünür. Fareyle hücreye basınca o kesişim açılır;
 * dokunmatikte hücre küçük, satır adı açar. `peak`: satırın en yüksek hücresi turuncu.
 */
export function Matrix({ columns, rows, format, onRow, onCell, end, peak, title }) {
  const { t } = useReport()
  const fine = !useMediaQuery("(pointer: coarse)")
  const box = useRef(null)
  // Aylar soldan sağa: sığmazsa son aylar açık başlar.
  useLayoutEffect(() => {
    if (end) box.current.scrollLeft = box.current.scrollWidth
  }, [end, columns.length])
  return (
    <div ref={box} className="trp-matrix" role="group" aria-label={title} tabIndex={0}>
      <table>
        <thead>
          <tr>
            <th scope="col">
              <span className="sr-only">{t("tibotReport.name")}</span>
            </th>
            {columns.map((c) => (
              <th key={c.key} scope="col" data-topic={c.topic}>
                {c.topic != null && <i className="trp-dot" aria-hidden="true" />}
                {c.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const top = Math.max(...r.values, 0)
            return (
              <tr key={r.id}>
                <th scope="row">
                  <button type="button" className="w-full" onClick={() => onRow(r.id)}>
                    {r.name}
                    {r.under && <Under>{r.under}</Under>}
                  </button>
                </th>
                {r.values.map((v, c) => {
                  const text = v ? format(v) : "·"
                  return (
                    <td
                      key={columns[c].key}
                      data-topic={columns[c].topic}
                      data-peak={(peak && top > 0 && v === top) || undefined}
                      style={{ "--trp-heat": top ? `${Math.round((v / top) * DEEPEST)}%` : "0%" }}
                    >
                      {fine && onCell && v > 0 ? (
                        <button
                          type="button"
                          tabIndex={-1}
                          title={`${r.name} · ${columns[c].name}`}
                          onClick={() => onCell(r.id, c)}
                        >
                          {text}
                        </button>
                      ) : (
                        <span>{text}</span>
                      )}
                    </td>
                  )
                })}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
