import { splitRich } from "@/cbot/lib/headline"

export function Rich({ children }) {
  return (
    <>
      {splitRich(children).map((part, i) => (part.bold ? <b key={i}>{part.text}</b> : part.text))}
    </>
  )
}
