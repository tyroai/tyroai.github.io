
export const WASDE_ARCHIVE = "https://esmis.nal.usda.gov/publication/world-agricultural-supply-and-demand-estimates"

export function releaseIndex(releases, date) {
  const found = date ? releases.findIndex((r) => r.date === date) : -1
  return found >= 0 ? found : releases.length - 1
}

export function releaseOptions(releases, label) {
  return [...releases].reverse().map((r) => [r.date, label(r)])
}

export function releaseFiles(release) {
  const usda = (url) => {
    try {
      return new URL(url).hostname.endsWith("usda.gov") ? url : null
    } catch {
      return null
    }
  }
  const pdf = usda(release?.pdf)
  const xml = usda(release?.xml)
  if (!pdf && !xml) return { archive: true, url: WASDE_ARCHIVE }
  return { archive: false, pdf, xml }
}

export const releasesUpTo = (releases, i) => releases.slice(0, i + 1)
