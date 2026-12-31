import '../styles/login.css';
import { BrandMark, BrandWord } from '../components/Brand';
import { StockYard } from '../components/StockYard';

const MicrosoftLogo = () => <svg width="20" height="20" viewBox="0 0 21 21" aria-hidden="true"><rect width="10" height="10" fill="#F25022" /><rect x="11" width="10" height="10" fill="#7FBA00" /><rect y="11" width="10" height="10" fill="#00A4EF" /><rect x="11" y="11" width="10" height="10" fill="#FFB900" /></svg>;
export const Lockup = () => <div className="lg-brand"><BrandWord height={30} /></div>;
export const Copyright = () => <footer className="lg-foot"><p translate="no">© {new Date().getFullYear()} Powered by TYRO Tech · tyro Stock</p></footer>;

// GİRİŞ EKRANI: solda başlık ve tek Microsoft düğmesi (yazılar tyro ailesiyle aynı), sağda fareye tepki veren depo sahası
export function Login({ busy, error, ready, onEnter }) {
  return (
    <div className="lg lg-split">
      <div className="lg-side">
        <header className="lg-head"><Lockup /></header>
        <main className="lg-main">
          <h1 className="lg-title">Stok yönetimi <span>ve <em>risk analizi</em></span></h1>
          <p className="lg-sub">Şirket, tesis ve ürün bazında stok miktarını, değerini, yaşını ve risk durumunu tek platformdan izleyin.</p>
          {error && <div role="alert" className="lg-error">{error}</div>}
          <button type="button" className="lg-cta" onClick={onEnter} disabled={busy || !ready}><MicrosoftLogo />{busy ? 'Yönlendiriliyor…' : 'Microsoft ile giriş yap'}</button>
        </main>
        <Copyright />
      </div>
      <div className="lg-art"><StockYard /></div>
    </div>
  );
}
