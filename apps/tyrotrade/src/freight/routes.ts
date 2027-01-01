export const FREIGHT_ROUTES = {
  vessels: "/vessels",
  emOverview: "/em-overview",
  data: "/data",
  fixedCosts: "/fixed-costs",
} as const

export function vesselRoute(projectNo: string): string {
  return `${FREIGHT_ROUTES.vessels}/${encodeURIComponent(projectNo)}`
}
