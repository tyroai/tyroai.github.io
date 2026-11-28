// Demo: tyro Forecast'ın logosu ana uygulamanın "tyr + küre" yazı logosu + "forecast" (ortak marka paketi).
import { TyroBrandWord, TyroOrbMark } from '../tyro-brand/TyroBrand.jsx'

type MarkProps = { size?: number; variant?: 'default' | 'white' }

/** Yalnız küre. */
export function TyroMark({ size = 28 }: MarkProps) {
  return <TyroOrbMark size={size} />
}

type WordProps = { height?: number; onDark?: boolean; className?: string }

/** Yazı: "tyro" + "forecast". */
export function TyroWordmark({ height = 18, onDark = false, className = '' }: WordProps) {
  return <TyroBrandWord height={height} product="forecast" onDark={onDark} className={className} />
}

/** İşaret + yazı: demoda yazı logosunun kendisi (küre zaten içinde). */
export function TyroLockup({ height = 32, onDark = false, className = '' }: WordProps) {
  return <TyroBrandWord height={height} product="forecast" onDark={onDark} className={className} />
}
