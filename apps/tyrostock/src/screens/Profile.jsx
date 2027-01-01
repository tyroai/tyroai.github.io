import { useEffect, useRef } from 'react';
import { PALETTES } from '../data/palettes';
import { BANDS, BK, FACILITY_TYPES } from '../lib/aging';
import { fN } from '../lib/format';
import { notify } from '../lib/notify';
import { PAGE_SIZES, setPrefs, usePrefs } from '../lib/prefs';
import { HDR } from '../lib/stock';
import { useStock } from '../lib/store';
import { downloadCsv, today } from '../lib/xlsx';
import { BrandMark, BrandWord } from '../components/Brand';
import { Icon } from '../components/Icons';
import { setTheme, useTheme } from '../lib/theme';
import { Avatar } from '../components/Avatar';
import { PaletteSwatch } from '../components/UserMenu';
import { Btn, Seg } from '../components/ui';

export const Row = ({ label, hint, children, stack }) => <div className="pf-row" data-stack={stack ? '' : undefined}><div><b>{label}</b>{hint && <small>{hint}</small>}</div>{children && <div className="pf-val">{children}</div>}</div>;
export const Box = ({ title, children }) => <div className="pf-group">{title && <h3>{title}</h3>}<div className="pf-box">{children}</div></div>;

function Account({ go }) {
  const { user, auth, authEnabled, login, signOut } = useStock();
  return (
    <>
      <div className="pf-hero"><Avatar user={user} /><div><h2 translate="no">{user.name}</h2><p>{user.role || 'Microsoft hesabıyla giriş yapılmadı'}</p></div></div>
      <Box title="Hesap"><Row label="Ad soyad"><span translate="no">{user.name}</span></Row>{user.email && <Row label="E-posta"><span translate="no">{user.email}</span></Row>}<Row label="Oturum" hint="Microsoft Entra ID">{auth.account ? <Btn icon="logout" onClick={signOut}>Çıkış yap</Btn> : authEnabled ? <Btn variant="primary" onClick={login}>Giriş yap</Btn> : <span>Bu kurulumda giriş kapalı</span>}</Row></Box>
      <Box title="Kısayollar"><Row label="Renk teması"><Btn icon="palette" onClick={() => go('look')}>Değiştir</Btn></Row><Row label="Veri güncelleme ve aktarım"><Btn icon="gear" onClick={() => go('data')}>Aç</Btn></Row></Box>
    </>
  );
}

function Look() {
  const { accent, pageSize } = usePrefs(), theme = useTheme();
  return (
    <>
      <Box title="Görünüm"><Row label="Tema" hint="Bütün tyro uygulamalarında geçerli"><Seg label="Tema" value={theme} onChange={setTheme} options={[['light', 'Aydınlık', 'sun'], ['dark', 'Koyu', 'moon']]} /></Row></Box>
      <Box title="Renk teması"><div className="pf-themes" role="radiogroup" aria-label="Renk teması">{PALETTES.map((p) => <button key={p.id} type="button" role="radio" aria-checked={accent === p.id} onClick={() => setPrefs({ accent: p.id })}><span className="pf-strip" style={{ background: p.create || `linear-gradient(90deg, ${p.from}, ${p.via}, ${p.to})` }} /><span className="pf-theme-name" translate="no">{p.name}{!p.group && <small>Varsayılan</small>}</span>{accent === p.id ? <Icon name="check" size={16} /> : <PaletteSwatch colors={p.swatch} />}</button>)}</div></Box>
      <Box title="Tablolar"><Row label="Sayfa başına satır" hint="ERP Veriler, Ham Veriler ve Stok Raporu"><Seg label="Sayfa başına satır" value={pageSize} onChange={(n) => setPrefs({ pageSize: n })} options={PAGE_SIZES.map((n) => [n, n])} /></Row></Box>
      <Box title="Renklerin anlamı"><Row stack label="Stok yaşı (gün)"><ul className="pf-keys">{BK.map((b) => <li key={b.k}><i style={{ background: b.c }} />{b.k}</li>)}</ul></Row><Row stack label="Risk bandı"><ul className="pf-keys">{BANDS.map((b) => <li key={b.k}><i style={{ background: b.c }} />{b.l}<small>{b.r}</small></li>)}</ul></Row><Row stack label="Tesis türü"><ul className="pf-keys">{Object.values(FACILITY_TYPES).map((t) => <li key={t.label}><i style={{ background: t.color }} />{t.label}</li>)}</ul></Row></Box>
    </>
  );
}

function Data() {
  const { rows, D, importFile, erp, fetchErp, auth } = useStock();
  const file = useRef(null);
  return (
    <>
      <Box title="Stok verisi">
        <Row label="ERP'den çek" hint={erp.loading ? erp.status : auth.account ? 'En güncel yaşlandırma raporunu getirir' : 'Microsoft hesabıyla giriş gerekir'}><Btn variant="primary" icon="refresh" disabled={erp.loading || !auth.account} data-busy={erp.loading ? '' : undefined} onClick={fetchErp}>{erp.loading ? 'Çekiliyor…' : 'Verileri güncelle'}</Btn></Row>
        <Row label="Excel'den yükle" hint="ERP'nin stok yaşlandırma çıktısı (.xlsx). Ekrandaki verinin yerine geçer."><Btn icon="upload" onClick={() => file.current.click()}>Dosya seç</Btn><input ref={file} type="file" accept=".xlsx,.xls" hidden onChange={(e) => { importFile(e.target.files[0]); e.target.value = ''; }} /></Row>
        <Row label="CSV olarak indir" hint={`${fN(rows.length)} satır, ${HDR.length} sütun`}><Btn icon="csv" disabled={!rows.length} onClick={() => { downloadCsv(rows, `TYRO_Export_${today()}.csv`); notify('ok', 'CSV dosyası indirildi.'); }}>İndir</Btn></Row>
        <Row label="Ekrandaki veri"><span>{fN(D.s.facilityCount)} tesis, {fN(D.s.prodCount)} ürün</span></Row>
      </Box>
    </>
  );
}

const About = () => (
  <>
    <div className="pf-hero pf-about"><BrandWord height={30} /></div>
    <Box title="Veri"><Row label="Kaynak"><span>TRY Inventory Aging Report</span></Row><Row label="Yaş hesabı" hint="Miktar ağırlıklı ortalama"><span>PurchFIFO</span></Row><Row label="Para birimi"><span>₺ yerel, $ raporlama</span></Row><Row label="Kritik eşik"><span>180 gün ve üzeri</span></Row><Row label="Hesaba giren satırlar" hint="Transit ve fark ambarları Filtreler'den açılır"><span>Madde kodu 1, 2 ya da 3 ile başlayanlar</span></Row></Box>
    <Box title="Uygulama"><Row label="Sürüm"><span>{__APP_VERSION__}</span></Row><Row label="Geliştiren"><span>TYRO Tech</span></Row></Box>
  </>
);

const TABS = [['account', 'Hesap', 'user', Account], ['look', 'Görünüm', 'palette', Look], ['data', 'Veri', 'database', Data], ['about', 'Hakkında', 'info', About]];
export function Profile({ section, go }) {
  const at = TABS.find((t) => t[0] === section) || TABS[0], Body = at[3];
  useEffect(() => { document.querySelector('.ts-scroll')?.scrollTo({ top: 0 }); }, [section]);
  return <div className="pf"><nav aria-label="Profil bölümleri">{TABS.map(([k, l, icon]) => <button key={k} type="button" className="ts-row" aria-current={at[0] === k ? 'page' : undefined} onClick={() => go(k)}><Icon name={icon} size={18} /><span className="ts-label">{l}</span></button>)}</nav><div className="pf-body"><Body go={go} /></div></div>;
}
