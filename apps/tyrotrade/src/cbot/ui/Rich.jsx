import { splitRich } from "@/cbot/lib/headline"

/** "**kalın**" işaretli şablon cümlesini çizer: rakamlar kalın durur, cümle düz okunur. */
export function Rich({ children }) {
  return (
    <>
      {splitRich(children).map((part, i) => (part.bold ? <b key={i}>{part.text}</b> : part.text))}
    </>
  )
}
