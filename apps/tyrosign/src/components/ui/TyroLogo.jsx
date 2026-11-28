import { memo } from 'react';
import { TyroBrandWord, TyroOrbMark } from '../../tyro-brand/TyroBrand';

/*
 * DEMO: uygulama logosu ortak tyro markasıyla çizilir ("tyro" + küre, ürün adı "sign").
 * Bu uygulamada Tailwind yok → marka bileşeninin kullandığı birkaç sınıf burada tanımlı.
 * `colors.tyro` beyazsa koyu zemin kabul edilir.
 */
const BRAND_CSS = '.inline-flex{display:inline-flex}.items-center{align-items:center}.shrink-0{flex-shrink:0}.block{display:block}.overflow-visible{overflow:visible}';
const BrandCss = () => <style>{BRAND_CSS}</style>;
const isDark = (colors) => (colors?.tyro || '').toLowerCase() === '#ffffff';

/** Yalnız küre, kare. */
const TyroLogo = memo(({ size = 36, style }) => (
  <span style={{ display: 'inline-flex', flexShrink: 0, ...style }}>
    <BrandCss />
    <TyroOrbMark size={size} />
  </span>
));

/** "tyro sign" yazı logosu. */
export const TyroWordmark = memo(({ height = 20, colors, style }) => (
  <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0, color: '#1d1b2e', ...style }}>
    <BrandCss />
    <TyroBrandWord height={height * 0.9} product="sign" onDark={isDark(colors)} />
  </span>
));

/** Başlık logosu: yazı logosu ve ürün adı. */
export const TyroLockup = memo(({ height = 32, colors, style }) => (
  <span style={{ display: 'flex', alignItems: 'center', flexShrink: 0, color: '#1d1b2e', ...style }}>
    <BrandCss />
    <TyroBrandWord height={height * 0.85} product="sign" onDark={isDark(colors)} />
  </span>
));

export default TyroLogo;
