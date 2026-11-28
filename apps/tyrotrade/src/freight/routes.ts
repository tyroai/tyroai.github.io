/**
 * Route paths for the ported freight pages.
 *
 * These live in one place because the source app used different paths
 * (`/projects`, `/dashboard`, `/data`) and six separate call sites navigated
 * to them by hand. A single stale literal was enough to bounce the user off
 * the page: navigating to a path this app doesn't define falls through to the
 * catch-all redirect, so "click Vessel Ops → land back on the dashboard".
 *
 * Must match the <Route> definitions in src/App.jsx and the ids in
 * Sidebar.jsx's navOperations.
 */
export const FREIGHT_ROUTES = {
  vessels: "/vessels",
  emOverview: "/em-overview",
  data: "/data",
  fixedCosts: "/fixed-costs",
} as const

/** Deep link to a single voyage on the Vessel Ops page. */
export function vesselRoute(projectNo: string): string {
  return `${FREIGHT_ROUTES.vessels}/${encodeURIComponent(projectNo)}`
}
