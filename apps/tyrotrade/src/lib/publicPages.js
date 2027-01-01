export const ABOUT_PATH = "/about"
export const TEAM_PATH = "/team"
export const LOGIN_PATH = "/login"

const PUBLIC_PATHS = new Set([ABOUT_PATH, TEAM_PATH])

export function publicPagePath(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/"
  return PUBLIC_PATHS.has(path) ? path : null
}

export function isPublicPage(pathname) {
  return publicPagePath(pathname) !== null
}

export function isLightOnlyPage(pathname) {
  return (pathname.replace(/\/+$/, "") || "/") === LOGIN_PATH || isPublicPage(pathname)
}
