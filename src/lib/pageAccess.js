import { FEED } from "@/lib/feedPolicy"
import { MYSPACE } from "@/lib/myspacePolicy"
import { TODO_PAGE } from "@/lib/todoPolicy"
import { TIBOT } from "@/lib/tibotPolicy"
import { APPROVALS } from "@/lib/approvalsPolicy"
import { SELF_SERVICE_PAGE } from "@/lib/selfServicePolicy"
import { SELF_SERVICE_DV_PAGE, SELF_SERVICE_V2_PAGE } from "@/lib/selfServiceV2Policy"
import { SOLUTIONS_PAGE } from "@/lib/solutionsPolicy"
import { HOME_EDIT, WIDGETS_PAGE } from "@/lib/widgetsPolicy"
import { PLAN_PAGE } from "@/lib/planPolicy"
import { audienceAllows, audiencePending } from "@/lib/audience"


export function pathOf(to) {
  const s = String(to ?? "")
  const cut = s.search(/[?#]/)
  return (cut === -1 ? s : s.slice(0, cut)) || "/"
}

export function pageAccessFor(who) {
  const feed = FEED.enabled && audienceAllows(FEED.audience, who)
  const myspace = MYSPACE.enabled && audienceAllows(MYSPACE.audience, who)
  const todo = TODO_PAGE.enabled && audienceAllows(TODO_PAGE.audience, who)
  const selfService = SELF_SERVICE_PAGE.enabled && audienceAllows(SELF_SERVICE_PAGE.audience, who)
  const selfServiceV2 =
    SELF_SERVICE_V2_PAGE.enabled && audienceAllows(SELF_SERVICE_V2_PAGE.audience, who)
  const selfServiceDv =
    SELF_SERVICE_DV_PAGE.enabled && audienceAllows(SELF_SERVICE_DV_PAGE.audience, who)
  const plan = PLAN_PAGE.enabled && audienceAllows(PLAN_PAGE.audience, who)
  const widgets = WIDGETS_PAGE.enabled && audienceAllows(WIDGETS_PAGE.audience, who)
  const solutions = SOLUTIONS_PAGE.enabled && audienceAllows(SOLUTIONS_PAGE.audience, who)
  const security = audienceAllows("appAdmins", who)
  const tibot = TIBOT.enabled && audienceAllows(TIBOT.audience, who)
  const approvals = APPROVALS.enabled && audienceAllows(APPROVALS.audience, who)
  const homeEdit = HOME_EDIT.enabled && audienceAllows(HOME_EDIT.audience, who)
  const pending = {
    feed: FEED.enabled && audiencePending(FEED.audience, who),
    myspace: MYSPACE.enabled && audiencePending(MYSPACE.audience, who),
    todo: TODO_PAGE.enabled && audiencePending(TODO_PAGE.audience, who),
    selfService: SELF_SERVICE_PAGE.enabled && audiencePending(SELF_SERVICE_PAGE.audience, who),
    selfServiceDv:
      SELF_SERVICE_DV_PAGE.enabled && audiencePending(SELF_SERVICE_DV_PAGE.audience, who),
    plan: PLAN_PAGE.enabled && audiencePending(PLAN_PAGE.audience, who),
    widgets: WIDGETS_PAGE.enabled && audiencePending(WIDGETS_PAGE.audience, who),
    solutions: SOLUTIONS_PAGE.enabled && audiencePending(SOLUTIONS_PAGE.audience, who),
    security: audiencePending("appAdmins", who),
    tibot: TIBOT.enabled && audiencePending(TIBOT.audience, who),
    approvals: APPROVALS.enabled && audiencePending(APPROVALS.audience, who),
  }
  const gated = new Map([
    ["/feed", feed],
    ["/find", feed],
    ["/myspace", myspace],
    ["/todo", todo],
    ["/self-service", selfService],
    ["/self-service-v2", selfServiceDv],
    ["/tibot", tibot],
    ["/approvals", approvals],
    ["/plan", plan],
    ["/widgets", widgets],
    ["/dashboard", solutions],
    ["/security", security],
    ["/authorizations", security],
  ])
  const canOpen = (to) => gated.get(pathOf(to)) ?? true
  const home = myspace ? "/myspace" : solutions ? "/dashboard" : "/help"
  return {
    feed,
    find: feed,
    myspace,
    todo,
    selfService,
    selfServiceV2,
    selfServiceDv,
    plan,
    widgets,
    solutions,
    security,
    homeEdit,
    tibot,
    approvals,
    home,
    pending,
    canOpen,
  }
}
