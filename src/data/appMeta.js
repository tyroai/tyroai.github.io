import pkg from "../../package.json"

export const appMeta = {
  name: "TYRO AI",
  brand: "TYROAI · TYRO Tech Business Solutions",
  parent: "TYRO Tech",
  version: pkg.version || "0.0.0",
  releaseDate: "2026",
  stack: ["React 19", "Vite 8", "Tailwind v4", "shadcn/ui"],
  iconLibrary: "Hugeicons",
}

export const localStorageRegistry = [
  {
    key: "tyro-theme",
    labelKey: "settings.general.storage.theme",
    descriptionKey: "settings.general.storage.themeDescription",
  },
  {
    key: "tyro-density-v1",
    labelKey: "settings.general.storage.density",
    descriptionKey: "settings.general.storage.densityDescription",
  },
  {
    key: "tyro-calm-home-v1",
    labelKey: "settings.general.storage.calmHome",
    descriptionKey: "settings.general.storage.calmHomeDescription",
  },
  {
    key: "tyro-palette",
    labelKey: "settings.general.storage.palette",
    descriptionKey: "settings.general.storage.paletteDescription",
  },
  {
    key: "tyro-locale-v2",
    labelKey: "settings.general.storage.locale",
    descriptionKey: "settings.general.storage.localeDescription",
  },
  {
    key: "tyro-config-v2",
    labelKey: "settings.general.storage.config",
    descriptionKey: "settings.general.storage.configDescription",
  },
  {
    key: "tyro-favorites-v1",
    labelKey: "settings.general.storage.favorites",
    descriptionKey: "settings.general.storage.favoritesDescription",
  },
  {
    key: "tyro-prompt-favorites-v1",
    labelKey: "settings.general.storage.promptFavorites",
    descriptionKey: "settings.general.storage.promptFavoritesDescription",
  },
  {
    key: "tyro-feed-seen-v1",
    labelKey: "settings.general.storage.feedSeen",
    descriptionKey: "settings.general.storage.feedSeenDescription",
  },
  {
    key: "tyro-bell-seen-v1",
    labelKey: "settings.general.storage.bellSeen",
    descriptionKey: "settings.general.storage.bellSeenDescription",
  },
  {
    key: "tyro-feed-hidden-v1",
    labelKey: "settings.general.storage.feedHidden",
    descriptionKey: "settings.general.storage.feedHiddenDescription",
  },
  {
    key: "tyro-tours-v1",
    match: ["tyro-tours-v1", "tyro-myspace-tour-v2"],
    labelKey: "settings.general.storage.tours",
    descriptionKey: "settings.general.storage.toursDescription",
  },
  {
    key: "tyro-celebrations-v1",
    labelKey: "settings.general.storage.celebrations",
    descriptionKey: "settings.general.storage.celebrationsDescription",
  },
  {
    key: "tyro-world-clock-v1",
    labelKey: "settings.general.storage.worldClock",
    descriptionKey: "settings.general.storage.worldClockDescription",
  },
  {
    match: ["tyro-expense-columns-*"],
    labelKey: "settings.general.storage.expenseColumns",
    descriptionKey: "settings.general.storage.expenseColumnsDescription",
  },
  { match: ["tyro-request-drafts-v1"], labelKey: "settings.general.storage.requestDrafts" },
  { match: ["tyro-ss-alerts-dismissed"], labelKey: "settings.general.storage.ssAlerts" },
  { match: ["tyro-home-layout-v1"], labelKey: "settings.general.storage.homeLayout" },
  {
    match: ["tyro-home-scene-*"],
    labelKey: "settings.general.storage.homeLayouts",
  },
  { match: ["tyro-widgets-*"], labelKey: "settings.general.storage.widgets" },
  { match: ["tyro-report-day-v1"], labelKey: "settings.general.storage.reportDay" },
  { match: ["tyro-cot-v1"], labelKey: "settings.general.storage.cot" },
  { match: ["tyro-market-*"], labelKey: "settings.general.storage.market" },
  { match: ["tyro-myspace-tasks-v1"], labelKey: "settings.general.storage.focusTasks" },
  { match: ["tyro-chat-v1:*"], labelKey: "settings.general.storage.chatSessions" },
  {
    match: ["tyro-feed-likes-v1:*", "tyro-feed-saved-v1:*"],
    labelKey: "settings.general.storage.feedReactions",
  },
  { match: ["tyro-photo-*"], labelKey: "settings.general.storage.photo" },
  { match: ["tyro-orb-*"], labelKey: "settings.general.storage.orb" },
  { match: ["tyro-edge-notch-*"], labelKey: "settings.general.storage.edgeNotch" },
  { match: ["tyro-page-layout-v1"], labelKey: "settings.general.storage.pageLayout" },
  { match: ["tyro-scene-strip-v1"], labelKey: "settings.general.storage.sceneStrip" },
  { match: ["tyro-snap-*"], labelKey: "settings.general.storage.snapshots" },
  { match: ["tyro-radio-v1"], labelKey: "settings.general.storage.radio" },
  { match: ["tyro-weather-estate"], labelKey: "settings.general.storage.weather" },
  { match: ["tyro-shared-calendars"], labelKey: "settings.general.storage.sharedCalendars" },
  { match: ["tyro-region-*"], labelKey: "settings.general.storage.regionWeather" },
  { match: ["tyro-saved-searches-v1"], labelKey: "settings.general.storage.savedSearch" },
  { match: ["tyro-daily-brief-v1"], labelKey: "settings.general.storage.dailyBrief" },
  {
    match: ["tyro-changelog-seen-v1", "tyro-whatsnew-*"],
    labelKey: "settings.general.storage.whatsNew",
  },
  {
    match: [
      "tyro-chatdock-width",
      "tyro-meeting-alert-dismissed",
      "tyro-rhythm-chart-open-v1",
      "tyro-notify-optin-dismissed",
      "tyro-notify-confirm",
      "tyro-login-muted",
      "tyro-login-initialized",
      "tyro-voice-beam-v1",
      "tyro-pwa-promo-v1",
      "tyro-calendar-v1",
    ],
    labelKey: "settings.general.storage.uiState",
  },
]
