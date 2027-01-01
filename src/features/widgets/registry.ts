
export type WidgetLook = "palette" | "glass" | "plain" | "standard" | "light" | "dark" | "hybrid"

export type HeaderShow = "value" | "range" | "icon" | "unread" | "late"

export type WidgetData = "weather" | "brief" | "cal" | "focus" | "todo"

export interface WidgetHeader {
  shows?: HeaderShow[]
  labels?: Partial<Record<HeaderShow, string>>
  width?: number
  suggest?: number
  renderAs?: string
  desc?: string
}

export interface WidgetDef {
  title: string
  handle?: false
  board?: false
  wide?: boolean
  zone?: "left"
  looks?: false | WidgetLook[]
  ownPalette?: boolean
  access?: string
  kadran?: boolean
  data?: WidgetData
  header?: false | WidgetHeader
}

export const REGISTRY = {
  weather: {
    title: "widgets.weather.title",
    looks: false,
    board: false,
    data: "weather",
    header: {
      shows: ["value", "range", "icon"],
      width: 68,
      suggest: 1,
      renderAs: "weather-plain",
      desc: "headerWidgets.desc.weather",
    },
  },
  "weather-plain": {
    title: "myspace.weather.title",
    zone: "left",
    looks: false,
    board: false,
    header: false,
  },
  "tyro-welcome": {
    title: "widgets.welcomeCard.title",
    zone: "left",
    looks: ["palette", "light", "hybrid", "glass"],
    ownPalette: true,
    header: false,
  },
  "tyro-kadran": {
    title: "widgets.kadran.title",
    looks: false,
    header: false,
    kadran: true,
  },
  ask: { title: "widgets.ask.title", wide: true, header: false },
  help: { title: "widgets.help.title", looks: false, header: false },
  brief: { title: "widgets.brief.title", wide: true, data: "brief" },
  "next-meeting": {
    title: "myspace.meeting.title",
    data: "cal",
    header: { shows: ["value", "icon"], width: 76, suggest: 5 },
  },
  rhythm: { title: "myspace.rhythm.title", wide: true, data: "cal" },
  "pending-mail": {
    title: "widgets.mail.title",
    header: {
      shows: ["value", "unread", "icon"],
      labels: { value: "headerWidgets.face.flagged" },
      width: 56,
      suggest: 8,
    },
  },
  planner: { title: "widgets.planner.title" },
  "team-today": { title: "widgets.team.title", wide: true },
  market: {
    title: "widgets.market.title",
    wide: true,
    header: { shows: ["value", "icon"], suggest: 9 },
  },
  focus: { title: "myspace.tasks.title", data: "focus", header: { suggest: 7 } },
  outcomes: { title: "widgets.outcomes.title", wide: true, data: "cal" },
  holiday: { title: "widgets.holiday.title", header: { shows: ["value", "icon"], width: 64 } },
  "report-day": {
    title: "widgets.reports.title",
    header: { shows: ["value", "icon"], width: 76 },
  },
  trader: { title: "widgets.trader.title" },
  "tyro-fx": { title: "widgets.fx.title" },
  "tyro-translate": { title: "widgets.translate.title" },
  "tyro-iett": {
    title: "widgets.iett.title",
    header: { shows: ["value", "icon"], width: 84 },
  },
  "region-weather": { title: "widgets.region.title" },
  "saved-search": { title: "widgets.saved.title" },
  onenote: { title: "widgets.onenote.title", header: false },
  sticky: {
    title: "widgets.sticky.title",
    header: {
      shows: ["value", "icon"],
      width: 96,
      suggest: 10,
      desc: "headerWidgets.desc.sticky",
    },
  },
  "rm-pulse": { title: "widgets.rm.title", access: "rm" },
  "tibot-summary": {
    title: "widgets.tibotSummary.title",
    access: "tibot",
    header: { shows: ["value", "icon"], width: 44, desc: "headerWidgets.desc.tibot-summary" },
  },
  "tibot-rhythm": {
    title: "widgets.tibotRhythm.title",
    access: "tibot",
    wide: true,
    header: { shows: ["value", "icon"], width: 44, desc: "headerWidgets.desc.tibot-rhythm" },
  },
  "tibot-intro": {
    title: "widgets.tibotIntro.title",
    access: "tibot",
    header: { shows: ["value", "icon"], width: 64, desc: "headerWidgets.desc.tibot-intro" },
  },
  "tibot-rings": {
    title: "widgets.tibotRings.title",
    access: "tibot",
    wide: true,
    header: {
      shows: ["value", "icon"],
      width: 64,
      suggest: 11,
      desc: "headerWidgets.desc.tibot-rings",
    },
  },
  "leave-balance": { title: "widgets.leave.title", access: "selfService" },
  requests: { title: "widgets.requests.title", access: "selfService" },
  "world-clock": {
    title: "widgets.worldClock.title",
    header: {
      shows: ["value", "icon"],
      labels: { icon: "headerWidgets.face.dialOnly" },
      width: 76,
      suggest: 4,
    },
  },
  "focus-timer": {
    title: "widgets.focusTimer.title",
    header: {
      shows: ["value", "icon"],
      labels: { icon: "headerWidgets.face.ringOnly" },
      width: 84,
      suggest: 3,
    },
  },
  horizon: {
    title: "widgets.horizon.title",
    wide: true,
    header: { shows: ["value", "icon"], width: 76 },
  },
  travel: {
    title: "widgets.travel.title",
    data: "cal",
    header: { shows: ["value", "icon"], width: 64 },
  },
  "focus-window": { title: "widgets.focusWindow.title", data: "cal" },
  radio: {
    title: "widgets.radio.title",
    board: false,
    wide: true,
    looks: ["palette", "standard", "light", "dark", "glass"],
    ownPalette: true,
    header: { width: 116, suggest: 2 },
  },
  "tyro-radio-stage": {
    title: "widgets.tyroStage.title",
    looks: false,
    header: false,
    handle: false,
  },
  "tyro-radio-disc": {
    title: "widgets.tyroDisc.title",
    looks: false,
    header: false,
    handle: false,
  },
} satisfies Record<string, WidgetDef>

export type WidgetId = keyof typeof REGISTRY

export const WIDGET_IDS = Object.keys(REGISTRY) as WidgetId[]

export const headerOf = (id: string): WidgetHeader =>
  (REGISTRY as Record<string, WidgetDef | undefined>)[id]?.header || {}

export const catalogKey = (id: string) => `widgets.catalog.${id}`
