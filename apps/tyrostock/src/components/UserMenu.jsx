import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { PALETTES, paletteOf } from '../data/palettes';
import { setPrefs, usePrefs } from '../lib/prefs';
import { Icon } from './Icons';

// AVATAR MENÜSÜ (tyro web ve tyro care ile aynı kalıp): başlık · Profilim, Ayarlar · Tema alt menüsü · çıkış.
// Masaüstünde alt menü yana açılır; dar ekranda aynı kutunun içinde («‹ Tema»). Klavye: ↑ ↓ Home End gezinir · → açar · ← / Esc kapatır.
const Check = ({ on }) => <span aria-hidden="true" className="ts-pop-check">{on && <Icon name="check" size={16} />}</span>;
export const PaletteSwatch = ({ colors }) => <span className="ts-swatch" aria-hidden="true">{colors.map((c) => <i key={c} style={{ background: c }} />)}</span>;
const Chev = () => <span aria-hidden="true" className="ts-pop-chev"><Icon name="down" size={14} /></span>;

function PaletteOptions() {
  const { accent } = usePrefs();
  const row = (p) => (
    <button key={p.id} type="button" role="menuitemradio" aria-checked={accent === p.id} data-palette-id={p.id} className="ts-pop-item" onClick={() => setPrefs({ accent: p.id })}>
      <span className="ts-label">{p.name}</span><PaletteSwatch colors={p.swatch} /><Check on={accent === p.id} />
    </button>
  );
  return (
    <div translate="no">
      {PALETTES.filter((p) => !p.group).map(row)}
      {['solid', 'gradient'].map((g) => <div key={g} role="group" aria-label={g}><hr /><div lang="en" className="ts-pop-label">{g}</div>{PALETTES.filter((p) => p.group === g).map(row)}</div>)}
    </div>
  );
}

/** Yana açılan alt menü: tetik satırının hizasında başlar, pencerenin altından taşacaksa yukarı kayar */
function Flyout({ anchor, label, children }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current, row = anchor.current?.getBoundingClientRect(), host = el.offsetParent?.getBoundingClientRect();
    if (!row || !host) return;
    el.style.top = `${Math.max(8, Math.min(row.top - 5, window.innerHeight - el.offsetHeight - 8)) - host.top}px`;
  }, [anchor]);
  return <div ref={ref} role="menu" aria-label={label} className="ts-pop ts-pop-sub">{children}</div>;
}

export const initialsOf = (name) => (name || '').split(/\s+/).filter(Boolean).map((x) => x[0]).join('').slice(0, 2).toLocaleUpperCase('tr');

export function UserMenu({ rail, compact, user, onProfile, onSettings, onLogout, closeNav }) {
  const [open, setOpen] = useState(false), [sub, setSub] = useState(false);
  const palette = paletteOf(usePrefs().accent);
  const ref = useRef(null), button = useRef(null), row = useRef(null);
  const close = (focus) => { setOpen(false); setSub(false); if (focus) button.current?.focus(); };
  const closeSub = () => { setSub(false); requestAnimationFrame(() => ref.current?.querySelector('[data-sub]')?.focus()); };
  useEffect(() => {
    if (!open) return undefined;
    const down = (e) => { if (!ref.current?.contains(e.target)) close(false); };
    const esc = (e) => { if (e.key !== 'Escape') return; e.preventDefault(); e.stopPropagation(); if (sub) closeSub(); else close(true); };
    document.addEventListener('pointerdown', down, true); document.addEventListener('keydown', esc, true);
    return () => { document.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', esc, true); };
  }, [open, sub]);

  const focusFirst = (box) => requestAnimationFrame(() => ref.current?.querySelector(`${box} :is([aria-checked="true"], .ts-pop-item)`)?.focus());
  const openSub = (el, focus) => { row.current = el; setSub(true); if (focus || compact) focusFirst(compact ? '.ts-pop-user' : '.ts-pop-sub'); };
  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'Tab') { close(false); return; }
    if (e.key === 'ArrowLeft' && sub) { e.preventDefault(); closeSub(); return; }
    if (e.key === 'ArrowRight' && e.target.hasAttribute?.('data-sub')) { e.preventDefault(); openSub(e.target, true); return; }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const box = e.target.closest('.ts-pop') || ref.current.querySelector('.ts-pop-user');
    const items = [...box.querySelectorAll('.ts-pop-item')].filter((x) => x.closest('.ts-pop') === box), at = items.indexOf(document.activeElement);
    items[e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1 : e.key === 'ArrowDown' ? (at + 1) % items.length : (at <= 0 ? items.length : at) - 1]?.focus();
  };

  const avatar = <span className="ts-avatar" aria-hidden="true">{initialsOf(user.name)}</span>;
  const item = (icon, label, fn) => <button type="button" role="menuitem" className="ts-pop-item" onPointerEnter={compact ? undefined : () => setSub(false)} onClick={() => { close(true); closeNav(); fn(); }}><Icon name={icon} size={16} /><span className="ts-label">{label}</span></button>;

  return (
    <div className="ts-user" ref={ref} onKeyDown={onKey}>
      <button type="button" ref={button} className="ts-user-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`${user.name} — hesap menüsü`} title={rail ? user.name : undefined}
        onClick={(e) => { if (open) { close(false); return; } setOpen(true); if (e.detail === 0) focusFirst('.ts-pop-user'); }}>
        {avatar}
        {!rail && <span className="ts-user-text"><b translate="no">{user.name}</b><small translate="no">{user.email || user.role}</small></span>}
        {!rail && <svg className="ts-unfold" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 9l4-4 4 4M8 15l4 4 4-4" /></svg>}
      </button>
      {open && (
        <div className="ts-pop ts-pop-user" role="menu" aria-label="Hesap">
          {compact && sub ? (
            <><button type="button" className="ts-pop-item ts-pop-back" onClick={closeSub}><Chev /><b className="ts-label">Tema</b></button><hr /><PaletteOptions /></>
          ) : (
            <>
              <div className="ts-pop-head">{avatar}<div><b translate="no">{user.name}</b>{user.email && <small translate="no">{user.email}</small>}</div></div>
              <hr />
              {item('user', 'Profilim', onProfile)}
              {item('gear', 'Ayarlar', onSettings)}
              <hr />
              <button type="button" role="menuitem" className="ts-pop-item" data-sub="" aria-haspopup="menu" aria-expanded={sub} onPointerEnter={compact ? undefined : (e) => openSub(e.currentTarget)} onClick={(e) => openSub(e.currentTarget, e.detail === 0)}>
                <Icon name="palette" size={16} /><span className="ts-label">Tema</span><PaletteSwatch colors={palette.swatch} /><Chev />
              </button>
              {onLogout && <><hr />{item('logout', 'Çıkış yap', onLogout)}</>}
            </>
          )}
          {!compact && sub && <Flyout anchor={row} label="Tema"><PaletteOptions /></Flyout>}
        </div>
      )}
    </div>
  );
}
