export const RM_PATH = "/rm"

export function isRmPath(pathname) {
  return pathname === RM_PATH || pathname.startsWith(`${RM_PATH}/`)
}
