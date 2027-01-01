import { StationArt } from "../radioParts"
import "./stageVinyl.css"

export function StageVinyl({ station }) {
  return (
    <span aria-hidden="true" className="stage-art stage-vinyl">
      <span className="stage-vinyl-disc">
        <span className="stage-vinyl-kick">
          <span className="stage-vinyl-grooves" />
          <span className="stage-vinyl-label">
            <StationArt station={station} size="lg" className="size-full rounded-full" />
          </span>
        </span>
      </span>
      <span className="stage-vinyl-sheen" />
      <span className="stage-vinyl-spindle" />
    </span>
  )
}
