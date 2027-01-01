import "@/lib/i18n/tour"
const ifShown =
  (name, key = name) =>
  (shown) =>
    shown.includes(name) ? key : null
const ifLocale = (lang, key) => (shown, locale) => (locale === lang ? key : null)
const fine = () => Boolean(window.matchMedia?.("(pointer: fine)").matches)
const ifFine = (key) => () => (fine() ? key : null)

const viaErp = () =>
  typeof document !== "undefined" &&
  document.querySelector('[data-tour="req-next"]')?.getAttribute("data-via") === "erp"

const sendStep = (first) => ({
  id: "send",
  side: "top",
  targets: ["req-next", "req-narrate"],
  items: [first, "draft", ifShown("req-narrate", "narrate")],
})

export const TOURS = {
  home: {
    version: 5,
    steps: [
      {
        id: "start",
        targets: [
          ["welcome", "kadran"],
          ["brief", "widget:brief"],
        ],
        items: [1, 2, 3].map(
          (n) => (shown) => (shown.includes("kadran") ? `kadran${n}` : `item${n}`),
        ),
      },
      { id: "scenes", since: 5, targets: ["scenes"], items: ["item1", "item2", "item3"] },
      { id: "ask", await: true, targets: ["ask"], items: ["item1", "item2", "item3"] },
      {
        id: "cards",
        targets: ["meeting", "rhythm", "focus", "helporb"],
        items: [ifShown("meeting"), ifShown("rhythm"), ifShown("focus"), ifShown("helporb")],
      },
      { id: "edit", since: 3, targets: ["home-edit"], items: ["item1", "item2", "item3"] },
      { id: "apps", targets: ["apps"], items: ["item1", "item2", "item3"] },
      {
        id: "header",
        since: 3,
        targets: [["nav", "nav-trigger"], "search", "tray", "notch"],
        items: [
          "nav",
          "search",
          ifShown("tray"),
          (shown) => (shown.includes("notch") ? "notch" : "notchNarrow"),
        ],
      },
      { id: "control", since: 4, targets: ["control"], items: ["item1", "item2"] },
    ],
  },
  "home-edit": {
    version: 1,
    delay: 600,
    steps: [
      { id: "bar", targets: ["edit-bar"], items: ["item1", "item2", "item3"] },
      { id: "card", targets: ["edit-card"], items: ["item1", "item2", "item3"] },
      { id: "add", targets: ["edit-add"], items: ["item1"] },
      { id: "tray", targets: ["tray"], items: ["item1", "item2"] },
    ],
  },
  selfservice: {
    version: 1,
    steps: [
      { id: "summary", targets: ["ss-summary"], items: ["item1", "item2", "item3"] },
      { id: "team", targets: ["ss-team"], items: ["item1", "item2"] },
      { id: "new", targets: ["ss-new"], items: ["item1", ifLocale("tr", "narrate")] },
      { id: "find", targets: ["ss-tools"], items: ["item1", ifFine("slash")] },
      {
        id: "records",
        targets: ["ss-records", "ss-alerts", "ss-report"],
        items: [
          ifShown("ss-records", "row"),
          (shown) => (shown.includes("ss-records") && fine() ? "hover" : null),
          ifShown("ss-alerts", "alerts"),
          ifShown("ss-report", "report"),
        ],
      },
    ],
  },
  feed: {
    version: 1,
    steps: [
      { id: "tabs", targets: ["feed-tabs"], items: ["agenda", "important", "docs"] },
      { id: "stories", targets: ["feed-stories"], items: ["item1", "item2"] },
      { id: "post", targets: ["feed-actions"], items: ["item1", "item2", "item3"] },
      {
        id: "tools",
        targets: [["feed-tools", "feed-tools-narrow"]],
        items: [(shown) => (shown.includes("feed-tools") ? "wide" : "narrow")],
      },
      { id: "rail", targets: ["feed-trends"], items: ["trends"] },
    ],
  },
  todo: {
    version: 1,
    steps: [
      {
        id: "summary",
        targets: [["todo-status", "todo-kpi"]],
        items: [(shown) => (shown.includes("todo-status") ? "tiles" : "kpi"), "sync"],
      },
      {
        id: "views",
        targets: [["todo-views", "todo-views-strip"]],
        items: ["item1", ifShown("todo-views", "item2")],
      },
      { id: "add", targets: ["todo-add"], items: ["item1"] },
      { id: "tasks", targets: ["todo-list"], items: ["item1", "item2", "item3"] },
    ],
  },
  chat: {
    version: 1,
    delay: 1800,
    steps: [
      { id: "composer", targets: ["chat-composer"], items: ["item1"] },
      {
        id: "tools",
        targets: ["chat-plus", "chat-mic"],
        items: ["plus", ifShown("chat-mic", "mic")],
      },
      { id: "agent", targets: ["chat-agent"], items: ["item1", "item2"] },
      { id: "panel", targets: ["chat-dock"], items: ["item1", ifFine("item2")] },
    ],
  },
  "request-leave": {
    version: 1,
    delay: 700,
    steps: [
      {
        id: "calendar",
        targets: ["req-calendar", "req-team"],
        items: ["item1", ifShown("req-team", "team")],
      },
      { id: "impact", targets: ["req-impact"], items: ["item1", "item2", "item3"] },
      sendStep("next"),
    ],
  },
  "request-expense": {
    version: 1,
    delay: 700,
    steps: [
      { id: "receipts", targets: ["req-receipts"], items: ["item1", "item2"] },
      { id: "lines", targets: ["req-lines"], items: ["item1", "item2"] },
      sendStep("review"),
    ],
  },
  "request-advance": {
    version: 1,
    delay: 700,
    steps: [
      { id: "hints", targets: ["req-hints"], items: ["item1"] },
      sendStep(() => (viaErp() ? "nextErp" : "next")),
    ],
  },
  narrate: {
    version: 1,
    delay: 500,
    steps: [
      {
        id: "field",
        side: "top",
        targets: ["narrate", "req-narrate"],
        items: ["item1", "chips", (shown) => (shown.includes("req-narrate") ? "form" : "menu")],
      },
    ],
  },
}
