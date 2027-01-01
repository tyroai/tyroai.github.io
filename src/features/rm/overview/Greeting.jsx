import { useRmText } from "../data/useRmText"
import { templatePieces } from "@/features/rm/lib/templatePieces"

const NAME =
  "bg-gradient-to-r from-brand-text-from via-brand-text-via to-brand-text-to bg-clip-text text-transparent"

const BIG = "block text-[1.875rem] leading-[1.12] tracking-[-0.025em] sm:text-[2.375rem]"

export function GreetTitle({ greet, name }) {
  const { rt } = useRmText()
  if (!name) return <span className={BIG}>{rt("rm.greet.titleNoName", { greet })}</span>
  return (
    <span className={BIG}>
      {templatePieces(rt("rm.greet.title"), { greet, name }, { name: { tone: "name" } }).map(
        (p, i) =>
          p.tone === "name" ? (
            <span key={i} className={NAME}>
              {p.text}
            </span>
          ) : p.text === "!" ? (
            <span key={i} className="text-brand">
              !
            </span>
          ) : (
            p.text
          ),
      )}
    </span>
  )
}
