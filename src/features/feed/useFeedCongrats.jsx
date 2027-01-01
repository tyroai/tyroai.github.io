import { useMemo } from "react"
import UserAdd01Icon from "@hugeicons/core-free-icons/UserAdd01Icon"
import { useCelebrations } from "@/hooks/useCelebrations"
import { useLocale } from "@/hooks/useLocale"
import { deriveHighlights, peopleRows } from "@/lib/feed"
import { FEED } from "@/lib/feedPolicy"
import { STATUS } from "@/lib/graph"
import { CelebrationPeople, CelebrationSkeleton, FeedPeople } from "./FeedRail"
import { FeedStateCard } from "./timeline/FeedStateCard"

export function useFeedCongrats({ posts, now, onOpen }) {
  const { t } = useLocale()
  const celebrations = useCelebrations()
  const celOk = celebrations.status === STATUS.ready
  const celLoading = celebrations.status === "loading"

  const hasCongrats = useMemo(
    () =>
      ["joiner", "birthday"].some(
        (kind) => peopleRows(deriveHighlights(posts, kind, now), FEED.people.limit).length > 0,
      ),
    [posts, now],
  )

  const people = (
    <>
      <FeedPeople kind="joiner" posts={posts} now={now} onOpen={onOpen} />
      {celOk ? (
        <>
          <CelebrationPeople kind="birthday" people={celebrations.birthdays} />
          <CelebrationPeople kind="anniversary" people={celebrations.anniversaries} />
        </>
      ) : celLoading ? (
        <>
          <CelebrationSkeleton kind="birthday" />
          <CelebrationSkeleton kind="anniversary" />
        </>
      ) : (
        <FeedPeople kind="birthday" posts={posts} now={now} onOpen={onOpen} />
      )}
    </>
  )
  const celEmpty =
    !hasCongrats &&
    !celLoading &&
    !(celOk && (celebrations.birthdays?.length || celebrations.anniversaries?.length))
  const empty = celEmpty && (
    <FeedStateCard
      icon={UserAdd01Icon}
      title={t("feed.congratsEmpty")}
      body={t("feed.peopleEmptyBody")}
    />
  )
  return { celebrations, people, empty }
}
