import { splitTerms } from "@/cbot/lib/termText"
import { Term } from "./Term"

/** Terim işaretli çeviri metnini çizer: işaretli sözcükler `Term` ipucu olur, gerisi düz metin kalır. */
export function TermText({ children }) {
  return (
    <>
      {splitTerms(children).map((part, i) =>
        typeof part === "string" ? (
          part
        ) : (
          <Term key={i} id={part.id}>
            {part.text}
          </Term>
        ),
      )}
    </>
  )
}
