import TyroMascot from "./TyroMascot"
import { mascotColorsForPalette } from "./mascotPalette"

export default function MascotOrb({ paletteId, ...rest }) {
  return <TyroMascot {...rest} colors={mascotColorsForPalette(paletteId)} />
}
