export const EXCLUDED_ID_EXEMPT_NUMS: ReadonlySet<string> = new Set([])

export const RETURNED_ALWAYS_NEGATIVE_PROJECTS: ReadonlySet<string> = new Set([])

export function returnedSign(base: number, returned: boolean, projectNo: string): number {
  if (!returned) return base
  return RETURNED_ALWAYS_NEGATIVE_PROJECTS.has(projectNo) ? -1 : -base
}
