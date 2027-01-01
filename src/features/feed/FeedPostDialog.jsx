import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import ArrowExpandIcon from "@hugeicons/core-free-icons/ArrowExpandIcon"
import ArrowShrinkIcon from "@hugeicons/core-free-icons/ArrowShrinkIcon"
import Cancel01Icon from "@hugeicons/core-free-icons/Cancel01Icon"
import { PersonAvatar } from "@/components/common/PersonAvatar"
import { PersonPopover } from "@/components/common/PersonPopover"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { ReaderBody } from "@/components/common/mail/ReaderBody"
import { Recipients } from "@/components/common/mail/Recipients"
import { useIsMobile } from "@/hooks/use-mobile"
import { useLocale } from "@/hooks/useLocale"
import { useMailReader } from "@/hooks/useMailReader"
import { askAboutPost } from "@/lib/feedAsk"
import { cn } from "@/lib/utils"
import { FeedMarks } from "./FeedMarks"
import { FeedTag, ForYouTag } from "./FeedTag"
import { Attachments } from "./reader/Attachments"
import { postStamp, returnFocusTo } from "./reader/postStamp"
import { ReaderFooter } from "./reader/ReaderActions"

const loadPhoneReader = () => import("./reader/PhoneReader")
const PhoneReader = lazy(() => loadPhoneReader().then((m) => ({ default: m.PhoneReader })))

export function FeedPostDialog({ post, photoFor, open, onOpenChange, list, onNavigate }) {
  const { t, locale } = useLocale()
  const mobile = useIsMobile()
  useEffect(() => {
    if (mobile) loadPhoneReader()
  }, [mobile])
  const [wide, setWide] = useState(false)
  const returnTo = useRef(null)
  const { body, html, waiting, failed } = useMailReader(post?.id, Boolean(post && open && !mobile))

  const at = list && post ? list.findIndex((p) => p.id === post.id) : -1
  const prev = at > 0 ? list[at - 1] : null
  const next = at >= 0 && at < list.length - 1 ? list[at + 1] : null

  if (!post) return null

  function askAssistant() {
    askAboutPost(post, t)
    onOpenChange(false)
  }

  if (mobile) {
    return (
      <Suspense fallback={null}>
        <PhoneReader
          post={post}
          photo={photoFor?.(post)}
          photoFor={photoFor}
          open={open}
          onOpenChange={onOpenChange}
          list={list}
          onNavigate={onNavigate}
          onAsk={askAssistant}
        />
      </Suspense>
    )
  }

  const { stamp, full } = postStamp(post.received, locale)
  const subject = post.subject || t("feed.noSubject")
  const photo = photoFor?.(post)

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        showCloseButton={false}
        onEscapeKeyDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if (e.metaKey || e.ctrlKey || e.altKey || e.target.closest?.("input, textarea")) return
          if (!e.currentTarget.contains(e.target)) return
          const to = e.key === "j" ? next : e.key === "k" ? prev : null
          if (!to) return
          e.preventDefault()
          onNavigate?.(to.id)
        }}
        onOpenAutoFocus={() => {
          returnTo.current = document.activeElement
        }}
        onCloseAutoFocus={(e) => {
          returnFocusTo(e, post.id, returnTo.current)
          returnTo.current = null
        }}
        className={cn(
          "gap-0 overflow-hidden p-0 text-[0.8125rem] transition-[width] data-[side=right]:w-full data-[side=right]:sm:max-w-none sm:rounded-l-2xl",
          wide
            ? "data-[side=right]:sm:w-[min(92rem,calc(100vw-1.5rem))]"
            : "data-[side=right]:sm:w-[min(54rem,calc(100vw-1.5rem))]",
        )}
      >
        <div className="shrink-0 px-5 pt-[max(env(safe-area-inset-top),1rem)] pb-4 sm:px-6 sm:pt-5">
          { }
          <div className="flex items-start gap-3">
            <div className="min-w-0 flex-1">
              <SheetTitle
                data-private=""
                className="text-pretty text-[1.0625rem] font-semibold leading-snug tracking-[-0.01em] [overflow-wrap:anywhere] sm:text-[1.125rem]"
              >
                {subject}
              </SheetTitle>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
                { }
                {post.tag ? <FeedTag tag={post.tag} accent={post.accent} /> : <ForYouTag />}
                <FeedMarks post={post} />
              </div>
            </div>
            <div className="-mr-1.5 -mt-0.5 flex shrink-0 items-center gap-0.5">
              { }
              <button
                type="button"
                onClick={() => setWide((v) => !v)}
                aria-pressed={wide}
                aria-label={t(wide ? "feed.narrow" : "feed.wide")}
                title={t(wide ? "feed.narrow" : "feed.wide")}
                className="hidden size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 sm:grid"
              >
                <HugeiconsIcon
                  icon={wide ? ArrowShrinkIcon : ArrowExpandIcon}
                  className="size-4"
                  strokeWidth={2}
                />
              </button>
              <button
                type="button"
                onClick={() => onOpenChange(false)}
                aria-label={t("feed.close")}
                className="grid size-8 place-items-center rounded-lg text-muted-foreground transition hover:bg-accent/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40 [@media(pointer:coarse)]:size-11"
              >
                <HugeiconsIcon icon={Cancel01Icon} className="size-4" strokeWidth={2} />
              </button>
            </div>
          </div>

          { }
          { }
          <PersonPopover person={{ name: post.author, address: post.address }}>
            {(trigger) => (
              <div className="mt-4 flex items-start gap-3">
                <button
                  {...trigger}
                  aria-label={t("person.openCard", { name: post.author })}
                  className="grid shrink-0 rounded-full transition hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                >
                  <PersonAvatar name={post.author} photo={photo} className="size-10" />
                </button>
                <div className="min-w-0 flex-1">
                  <div className="flex min-w-0 flex-wrap items-baseline gap-x-1.5">
                    <button
                      {...trigger}
                      data-private=""
                      className="rounded text-left text-[0.875rem] font-semibold underline-offset-2 transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40"
                    >
                      {post.author}
                    </button>
                    {post.address && post.address !== post.author?.toLowerCase() && (
                      <span
                        data-private=""
                        className="min-w-0 truncate text-[0.8125rem] text-muted-foreground"
                      >
                        {"<"}
                        {post.address}
                        {">"}
                      </span>
                    )}
                  </div>
                  { }
                  <SheetDescription className="sr-only">{full}</SheetDescription>
                  <p
                    aria-hidden="true"
                    className="mt-0.5 text-[0.75rem] text-muted-foreground sm:hidden"
                  >
                    <time dateTime={post.received?.toISOString()} title={full}>
                      {stamp}
                    </time>
                  </p>
                  {waiting ? (
                    <span
                      aria-hidden="true"
                      className="mt-1 block h-3.5 w-48 max-w-full rounded-full bg-muted"
                    />
                  ) : (
                    <>
                      <Recipients label={t("feed.mail.to")} list={body?.to} />
                      <Recipients label={t("feed.mail.cc")} list={body?.cc} />
                    </>
                  )}
                </div>
                <time
                  aria-hidden="true"
                  dateTime={post.received?.toISOString()}
                  title={full}
                  className="hidden shrink-0 text-[0.75rem] tabular-nums text-muted-foreground sm:block"
                >
                  {stamp}
                </time>
              </div>
            )}
          </PersonPopover>
          {post.hasAttachments && <Attachments post={post} enabled={open} />}
        </div>

        <ReaderBody
          post={post}
          body={body}
          html={html}
          waiting={waiting}
          failed={failed}
          title={subject}
        />
        <ReaderFooter
          post={post}
          onAsk={askAssistant}
          at={at}
          total={list?.length ?? 0}
          prev={prev}
          next={next}
          onNavigate={onNavigate}
        />
      </SheetContent>
    </Sheet>
  )
}
