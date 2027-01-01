import FireIcon from "@hugeicons/core-free-icons/FireIcon"
import UserStar01Icon from "@hugeicons/core-free-icons/UserStar01Icon"

export const FEED_SECTIONS = [
  { id: "agenda", labelKey: "feed.section.agenda", icon: FireIcon },
  { id: "important", labelKey: "feed.section.important", icon: UserStar01Icon },
]

export const PERSONAL = "personal"

export const SECTION_HEADING = {
  agenda: { eyebrow: "feed.agenda.eyebrow", title: "feed.agenda.title" },
  important: { eyebrow: "feed.important.eyebrow", title: "feed.important.list.title" },
}
