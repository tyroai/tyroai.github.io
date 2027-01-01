import { CoverSlide, PortfolioSlide, SummarySlide } from "./deckA"
import { BusySlide, PeopleSlide, TeamsSlide } from "./deckB"
import { ForecastSlide, TimelineSlide, UpcomingSlide } from "./deckC"

export const SLIDES = [
  { key: "cover", label: "rm.deck.t.cover", Comp: CoverSlide },
  { key: "summary", label: "rm.deck.t.summary", Comp: SummarySlide },
  { key: "portfolio", label: "rm.deck.t.portfolio", Comp: PortfolioSlide },
  { key: "busy", label: "rm.deck.t.busy", Comp: BusySlide },
  { key: "teams", label: "rm.deck.t.teams", Comp: TeamsSlide },
  { key: "people", label: "rm.deck.t.people", Comp: PeopleSlide },
  { key: "timeline", label: "rm.deck.t.timeline", Comp: TimelineSlide },
  { key: "upcoming", label: "rm.deck.t.upcoming", Comp: UpcomingSlide },
  { key: "forecast", label: "rm.deck.t.forecast", Comp: ForecastSlide },
]
