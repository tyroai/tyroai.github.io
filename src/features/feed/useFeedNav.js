import { useSearchParams } from "react-router-dom"
import { useMsal } from "@azure/msal-react"
import { sourceForTag } from "@/lib/feedPolicy"
import { markOpened } from "@/features/feed/lib/forYouSession"
import { FEED_SECTIONS, PERSONAL } from "./feedSections"

export function useFeedNav() {
  const { accounts } = useMsal()
  const [params, setParams] = useSearchParams()
  const rawTag = params.get("tag")
  const tag = sourceForTag(rawTag) ? rawTag : null
  const personalOnly = rawTag === PERSONAL
  const fromAddress = personalOnly ? (params.get("from") ?? "").toLowerCase() : ""
  const openId = params.get("post")
  const congratsLink = params.get("view") === "congrats"
  const section = FEED_SECTIONS.some((x) => x.id === params.get("sec"))
    ? params.get("sec")
    : "agenda"

  function setTag(next) {
    const p = new URLSearchParams(params)
    if (next) p.set("tag", next)
    else p.delete("tag")
    p.delete("from")
    p.delete("post")
    setParams(p, { replace: true })
  }
  function setFrom(address) {
    const p = new URLSearchParams(params)
    p.set("tag", PERSONAL)
    p.set("from", address)
    p.delete("post")
    setParams(p, { replace: true })
  }
  function setOpen(id, replace = false) {
    const p = new URLSearchParams(params)
    if (id) {
      markOpened(accounts[0]?.homeAccountId, id)
      p.set("post", id)
      setParams(p, { replace })
      return
    }
    p.delete("post")
    setParams(p, { replace: true })
  }
  function setSection(next) {
    const p = new URLSearchParams(params)
    if (section === "important" && next !== "important") p.delete("mark")
    if (next === "agenda") p.delete("sec")
    else p.set("sec", next)
    setParams(p, { replace: true })
  }

  return {
    params,
    section,
    tag,
    personalOnly,
    fromAddress,
    openId,
    congratsLink,
    setTag,
    setFrom,
    setOpen,
    setSection,
  }
}
