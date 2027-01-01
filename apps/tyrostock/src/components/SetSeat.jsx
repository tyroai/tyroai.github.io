// Veri seti seçici: ortak kitin başlık düğmesi. Telefonda aynı seçim hesap menüsünde satır satır durur.
// Kitin stili yalnız bu kutunun içinde geçer (`.ty`, `data-ty-app`), ekranların kendi stiline dokunmaz.
import '@tyro/ui/base.css';
import '@tyro/ui/parts.css';
import { Icon as KitIcon } from '@tyro/ui/Icon.jsx';
import { SetPicker, setMenu } from '@tyro/ui/SetPicker.jsx';
import { Icon } from './Icons';

export const SetSeat = () => <span className="ty fam-set" data-ty-app="stock"><SetPicker /></span>;
export const SetRows = () => (
  <div role="group" aria-label="Veri seti">
    <hr /><div className="ts-pop-label">Veri seti</div>
    {setMenu().map((s) => <button key={s.id} type="button" role="menuitemradio" aria-checked={s.on} className="ts-pop-item" onClick={s.run}><KitIcon of={s.icon} size={16} /><span className="ts-label">{s.label}</span>{s.on && <Icon name="check" size={16} />}</button>)}
  </div>
);
