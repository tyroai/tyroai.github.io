import { SidePreview } from "./preview/SidePreview"

export function EventSidePreview({ event, ...rest }) {
  return <SidePreview kind="event" item={event} {...rest} />
}
