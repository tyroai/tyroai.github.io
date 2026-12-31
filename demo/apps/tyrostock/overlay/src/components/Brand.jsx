// Demo: tyro Stock'un logosu ortak tyro markasıyla çizilir: "tyr" + küre, yanında ince çizgiyle "stock".
// Ürün adının rengi seçili temadan gelir (lib/prefs.js `--logo-w1`). Küre zaten logonun "o"su olduğundan
// işaret (`BrandMark`) yalnız yazının sığmadığı yerde (dar kenar çubuğu, açılış) tek başına durur.
import { TyroBrandWord, TyroOrbMark } from '../tyro-brand/TyroBrand.jsx';

export const BrandMark = ({ size = 24 }) => <TyroOrbMark size={size} className="tc-mark" />;
export const BrandWord = ({ height }) => <TyroBrandWord product="stock" height={height} fixed={!height} color="var(--logo-w1, #0d8a6a)" className="tc-word" />;
