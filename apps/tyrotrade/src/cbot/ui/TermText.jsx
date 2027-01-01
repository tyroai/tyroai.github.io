import { splitTerms } from "@/cbot/lib/termText"
import { Term } from "./Term"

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
