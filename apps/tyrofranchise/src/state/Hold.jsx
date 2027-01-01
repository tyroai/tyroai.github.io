// Yer tutucu: ekip kendi sayfasını yazınca kullanılmaz.
import { Orb } from "@tyro/ui"
export const Hold = ({ light, children }) => <div className="fr-hold" data-light={light}><Orb size={56} mood="sleep" shadow />{children}</div>
