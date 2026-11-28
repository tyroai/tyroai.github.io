import { memo } from 'react';
import { Edit3, Settings } from 'lucide-react';
import { C } from '../constants/theme';
import TabBtn from './ui/TabBtn';
import LinkedInIcon from './ui/LinkedInIcon';
import ProfileDropdown from './ProfileDropdown';
import { TyroLockup } from './ui/TyroLogo';
import { TyroAppSwitcher } from '../tyro-brand/TyroAppSwitcher.jsx';
import { HEADER_LOGO_COLORS } from '../constants/logoColors';

/* ── Header Theme Configs ── */
const THEMES = {
  'navy': {
    bg: '#252b5c',
    tabBg: 'rgba(255,255,255,0.08)',
    tabActive: 'rgba(255,255,255,0.22)',
    tabText: 'rgba(255,255,255,0.6)',
    tabActiveText: '#fff',
    tabActiveIcon: '#9da3dc',
    border: 'rgba(255,255,255,0.08)',
    langBg: 'rgba(255,255,255,0.1)',
    langSlider: 'rgba(255,255,255,0.2)',
    langActive: '#fff',
    langInactive: 'rgba(255,255,255,0.45)',
    showDots: false,
  },
  gradient: {
    bg: 'linear-gradient(135deg, #252b5c 0%, #5a62a6 100%)',
    tabBg: 'rgba(255,255,255,0.1)',
    tabActive: 'rgba(255,255,255,0.2)',
    tabText: 'rgba(255,255,255,0.6)',
    tabActiveText: '#fff',
    tabActiveIcon: '#fff',
    border: 'rgba(255,255,255,0.1)',
    langBg: 'rgba(255,255,255,0.1)',
    langSlider: 'rgba(255,255,255,0.2)',
    langActive: '#fff',
    langInactive: 'rgba(255,255,255,0.45)',
    showDots: false,
  },
  light: {
    bg: 'rgba(255,255,255,0.82)',
    backdrop: 'blur(20px)',
    tabBg: 'rgba(37,43,92,0.04)',
    tabActive: '#fff',
    tabText: 'rgba(37,43,92,0.5)',
    tabActiveText: '#252b5c',
    tabActiveIcon: '#6c74b5',
    border: 'rgba(37,43,92,0.08)',
    langBg: 'rgba(37,43,92,0.06)',
    langSlider: '#fff',
    langActive: '#252b5c',
    langInactive: 'rgba(148,163,184,1)',
    showDots: false,
  },
  charcoal: {
    bg: '#14162c',
    tabBg: 'rgba(255,255,255,0.06)',
    tabActive: 'rgba(255,255,255,0.14)',
    tabText: 'rgba(255,255,255,0.5)',
    tabActiveText: '#fff',
    tabActiveIcon: '#9da3dc',
    border: 'rgba(255,255,255,0.06)',
    langBg: 'rgba(255,255,255,0.06)',
    langSlider: 'rgba(255,255,255,0.14)',
    langActive: '#fff',
    langInactive: 'rgba(255,255,255,0.4)',
    showDots: false,
  },
};

/* ── Pill Slider — themed language toggle (4 langs) ── */
const LANGS = ['tr', 'en', 'ru', 'ar'];
const LANG_LABELS = { tr: 'Türkçe', en: 'English', ru: 'Русский', ar: 'العربية' };
const LangToggle = memo(({ lang, setLang, theme }) => {
  const idx = LANGS.indexOf(lang);
  const btnW = 35;
  const pad = 3;
  const totalW = btnW * LANGS.length + pad * 2;
  return (
    <div className="lang-toggle" style={{
      position: 'relative', display: 'flex',
      padding: pad, borderRadius: 20,
      background: theme.langBg,
      width: totalW, height: 30, flexShrink: 0,
    }}>
      <span style={{
        position: 'absolute', top: pad, left: pad + idx * btnW,
        width: btnW, height: 24, borderRadius: 17,
        background: theme.langSlider,
        boxShadow: '0 1px 4px rgba(0,0,0,0.15)',
        transition: 'left 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
      }} />
      {LANGS.map(l => (
        <button key={l} onClick={() => setLang(l)} aria-label={LANG_LABELS[l]} style={{
          position: 'relative', zIndex: 1, width: btnW,
          background: 'none', border: 'none', cursor: 'pointer',
          fontSize: '0.58rem', fontWeight: 700, fontFamily: 'Inter,sans-serif',
          color: lang === l ? theme.langActive : theme.langInactive,
          transition: 'color 0.25s', padding: 0,
        }}>{l.toUpperCase()}</button>
      ))}
    </div>
  );
});

/* ── Themed Tab Button ── */
const ThemedTabBtn = memo(({ active, onClick, icon: Icon, label, theme }) => (
  <button onClick={onClick} style={{
    position: 'relative', zIndex: 1,
    display: 'flex', alignItems: 'center', gap: '0.35rem',
    padding: '0.38rem 0.75rem', borderRadius: 8, border: 'none', cursor: 'pointer',
    background: active ? theme.tabActive : 'transparent',
    color: active ? theme.tabActiveText : theme.tabText,
    fontSize: '0.72rem', fontWeight: active ? 700 : 500,
    fontFamily: 'Inter, sans-serif',
    transition: 'all 0.25s ease',
  }}>
    <Icon size={13} style={{ color: active ? theme.tabActiveIcon : theme.tabText, transition: 'color 0.25s' }} />
    {label}
  </button>
));

const AppHeader = memo(({ tab, setTab, lang, setLang, L, msalAccount, profileOpen, setProfileOpen, handleLogout, profilePhoto, headerTheme = 'light', ...rest }) => {
  const theme = THEMES[headerTheme] || THEMES['light'];
  const isGradient = headerTheme === 'gradient';

  return (
    <header className="app-header" style={{
      position: 'sticky', top: 0, zIndex: 100,
      background: theme.bg,
      backdropFilter: theme.backdrop || 'none', WebkitBackdropFilter: theme.backdrop || 'none',
      borderBottom: `1px solid ${theme.border}`,
      padding: '0 2rem', height: 56,
      display: 'flex', alignItems: 'center', gap: '0.5rem',
    }}>
      {/* Logo — kurumsal tyroSign logosu, renkleri başlık temasından */}
      <div style={{ display: 'flex', alignItems: 'center', cursor: 'pointer', flexShrink: 0 }} onClick={() => setTab('signature')}>
        <TyroLockup height={24} colors={HEADER_LOGO_COLORS[headerTheme] || HEADER_LOGO_COLORS.light} />
      </div>
      {/* Demo: tyro uygulama menüsü (tyro ↔ forecast ↔ stock ↔ project ↔ sign ↔ trade) */}
      <TyroAppSwitcher current="sign" />

      {/* Nav tabs */}
      <nav className="app-header-nav" style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
        <div className="nav-tabs-inner" style={{
          display: 'flex', gap: '2px',
          padding: 3, borderRadius: 11,
          background: theme.tabBg,
        }}>
          <ThemedTabBtn active={tab === 'signature'} onClick={() => setTab('signature')} icon={Edit3} label={L.sigTab} theme={theme} />
          <ThemedTabBtn active={tab === 'banner'} onClick={() => setTab('banner')} icon={LinkedInIcon} label={L.banTab} theme={theme} />
          <ThemedTabBtn active={tab === 'settings'} onClick={() => setTab('settings')} icon={Settings} label={L.setTab} theme={theme} />
        </div>
      </nav>

      {/* Right side */}
      <LangToggle lang={lang} setLang={setLang} theme={theme} />

      {msalAccount && (
        <ProfileDropdown
          msalAccount={msalAccount}
          lang={lang}
          profileOpen={profileOpen}
          setProfileOpen={setProfileOpen}
          handleLogout={handleLogout}
          profilePhoto={profilePhoto}
          setTab={setTab}
        />
      )}
    </header>
  );
});

export default AppHeader;
