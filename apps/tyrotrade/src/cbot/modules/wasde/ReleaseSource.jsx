import { useLocale } from "@/hooks/useLocale"
import { releaseFiles } from "./releases"

function Ext({ href, children, name }) {
  const { t } = useLocale()
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="cbot-wasde-link" aria-label={t("cbot.wasde.source.newTab", { name })}>
      {children}
    </a>
  )
}

function Files({ release, fmt }) {
  const { t } = useLocale()
  const name = t("cbot.wasde.source.release", { month: fmt.monthLong(release.date), number: release.number })
  const files = releaseFiles(release)
  if (files.archive) {
    return (
      <>
        {name}{" "}
        <Ext href={files.url} name={t("cbot.wasde.source.archive")}>
          {t("cbot.wasde.source.archive")}
        </Ext>
      </>
    )
  }
  const links = [
    files.pdf ? ["pdf", files.pdf] : null,
    files.xml ? ["xml", files.xml] : null,
  ].filter(Boolean)
  return (
    <>
      {name}{" "}
      {links.map(([kind, href], k) => (
        <span key={kind}>
          {k > 0 ? " · " : null}
          <Ext href={href} name={`${name} ${t(`cbot.wasde.source.${kind}`)}`}>
            {t(`cbot.wasde.source.${kind}`)}
          </Ext>
        </span>
      ))}
    </>
  )
}

export function ReleaseSource({ releases, i, fmt }) {
  const { t } = useLocale()
  const current = releases[i]
  if (!current) return null
  const previous = i > 0 ? releases[i - 1] : null
  return (
    <span>
      {t("cbot.wasde.source.label")} <Files release={current} fmt={fmt} />
      {previous ? (
        <>
          {" · "}
          {t("cbot.wasde.source.previous")} <Files release={previous} fmt={fmt} />
        </>
      ) : null}
    </span>
  )
}
