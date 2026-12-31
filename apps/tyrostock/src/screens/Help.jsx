import { useEffect } from 'react';
import { pageOf } from '../data/nav';
import { BANDS } from '../lib/aging';
import { Icon } from '../components/Icons';
import { Btn } from '../components/ui';
import { Box, Row } from './Profile';

// YARDIM: her ekranın ne işe yaradığı, kısaca. Ekran adları ve simgeleri menüden okunur; ekran eklenince buraya da bir satır yazılır (test/help.test.mjs bakar).
export const SCREENS = {
  home: 'Toplam stok, ortalama yaş ve kritik stok tek bakışta. Sayıya basınca eğilimi, haritada bir yere basınca oradaki tesisler ve ürünler açılır.',
  risk: 'Tesislerin risk durumu, en yaşlı ve en büyük stoklar. Bir çubuğa ya da ürüne basınca ayrıntısı açılır.',
  insights: 'Veriden çıkan bulgular ve önerilen adımlar; şirketlerin stok yaşı.',
  erp: 'Yaşlandırma raporunun bütün satırları. Burada düzenlemek ya da silmek ERP\'yi değiştirmez.',
  raw: 'ERP\'den gelen kayıtlar, olduğu gibi. Kontrol etmek isteyenler için.',
  breakdown: 'Stoğu şirket, ürün, trader gibi başlıklara göre yaş aralıklarına böler. Excel ve PDF olarak iner.',
  stock: 'Şirket, tesis ve ambar bazında miktar ve değer. Excel olarak iner.',
  'stok-panosu': 'Seçtiğiniz günün genel resmi: harita, ürünler ve son 12 ay.',
  'stok-durumu': 'Aynı stok, satır satır: parti, depo, satıcı, birim fiyat ve maliyet. Bütün alanlar Düz liste\'dedir. Excel olarak iner.',
  'stok-karsilastirma': 'İki gün arasında hangi stok arttı, hangisi azaldı? Excel olarak iner.',
};
const Pages = ({ title, ids, open }) => <Box title={title}>{ids.map((id) => { const p = pageOf(id); return <Row key={id} label={<><Icon name={p.icon} size={17} />{p.label}</>} hint={SCREENS[id]}><Btn size="sm" aria-label={`${p.label} ekranını aç`} onClick={() => open(id)}>Aç</Btn></Row>; })}</Box>;
const Notes = ({ title, items }) => <Box title={title}>{items.map(([l, t]) => <Row key={l} label={l} hint={t} />)}</Box>;

const Start = ({ go }) => (
  <>
    <Box title="Bölümler">
      <Row label="Stok Yaşlandırma" hint="Stok kaç gündür bekliyor, hangisi riskli?"><Btn size="sm" aria-label="Stok Yaşlandırma yardımı" onClick={() => go('aging')}>Oku</Btn></Row>
      <Row label="Stok Durumu" hint="Seçtiğim günde nerede, ne kadar stok var?"><Btn size="sm" aria-label="Stok Durumu yardımı" onClick={() => go('status')}>Oku</Btn></Row>
    </Box>
    <Notes title="İlk adımlar" items={[
      ['1. Veriyi alın', 'Yaşlandırma ekranlarında sağ üstteki Verileri güncelle\'ye basın. Stok Durumu\'nda gün ve şirket seçip Hesapla\'ya basın.'],
      ['2. Daraltın', 'Arama kutusunu ya da filtreyi kullanın. Haritada ve grafiklerde bir yere basınca ayrıntısı açılır ya da filtrelenir.'],
      ['3. Dışarı alın', 'Tablolu ekranlarda Excel düğmesi vardır.'],
    ]} />
  </>
);

const Aging = ({ open }) => (
  <>
    <Pages title="Ekranlar" ids={['home', 'risk', 'insights', 'erp', 'raw', 'breakdown', 'stock']} open={open} />
    <Box title="Bilmeniz gerekenler">
      <Row label="Stok yaşı" hint="Malın kaç gündür stokta olduğudur. Ortalamada miktarı çok olan daha ağır basar." />
      <Row label="Kritik stok" hint="180 gün ve daha uzun süredir bekleyen miktar." />
      <Row stack label="Tesisin risk durumu" hint="Tesisteki stoğun ortalama yaşına göre"><ul className="pf-keys">{BANDS.map((b) => <li key={b.k}><i style={{ background: b.c }} />{b.l}<small>{b.r}</small></li>)}</ul></Row>
      <Row label="Hesaba girenler" hint="Madde kodu 1, 2 ya da 3 ile başlayan ürünler. Transit ve fark ambarlarını Filtreler'den ekleyebilirsiniz." />
    </Box>
  </>
);

const Status = ({ open }) => (
  <>
    <Pages title="Ekranlar" ids={['stok-panosu', 'stok-durumu', 'stok-karsilastirma']} open={open} />
    <Notes title="Fiili ve mali tarih" items={[
      ['Fiili tarih', 'Malın depoya gerçekten girip çıktığı gün. Depoda ne var diye bakarken seçin.'],
      ['Mali tarih', 'Hareketin deftere işlendiği gün. Muhasebe kayıtlarıyla karşılaştırırken seçin.'],
    ]} />
    <Notes title="Fiyat ve maliyet" items={[
      ['Satınalma birim fiyatı', 'O partiyi kaça aldık?'],
      ['Grup içi satınalma birim fiyatı', 'Mal gruba ilk kaça girdi? Ölçüsü yanındaki kolonda yazar.'],
      ['Birim maliyet', 'Stokta duran malın ortalama maliyeti. Miktarla çarpılınca toplam maliyet çıkar.'],
    ]} />
  </>
);

const Find = () => (
  <>
    <Notes title="Arama ve filtre" items={[
      ['Yaşlandırma ekranları', 'Üstteki arama (Ctrl+K) ve Filtreler düğmesi bu bölümün ekranlarında ortaktır. Ham Veriler filtreden etkilenmez.'],
      ['Stok Durumu ekranları', 'Kendi filtresi vardır ve üç ekranda ortaktır. Yaşlandırma filtresinden etkilenmez.'],
    ]} />
    <Notes title="Tablolar" items={[
      ['Sıralamak', 'Kolon başlığına basın.'],
      ['Kolon taşımak', 'Başlığı sağa ya da sola sürükleyin. Sıranız hatırlanır.'],
      ['Excel\'e almak', 'Tablonun sağ üstündeki Excel düğmesine basın. Raporlarda yalnız filtreden geçen satırlar iner; ERP Veriler ve Ham Veriler\'de hepsi iner.'],
    ]} />
    <Notes title="Görünüm" items={[['Renk teması', 'Sol alttaki adınıza basıp Tema\'yı seçin.'], ['Sayfa başına satır', 'Profilim, Görünüm sekmesinden değişir.']]} />
  </>
);

const Faq = () => (
  <Notes title="Sık sorulanlar" items={[
    ['Seçimi değiştirdim, rakamlar aynı kaldı', 'Stok Durumu\'nda gün, şirket ya da tarih türü değişince Hesapla\'ya yeniden basmanız gerekir.'],
    ['Toplam başka bir raporla tutmuyor', 'Önce rapor tarihine, sonra Fiili ve Mali seçimine, en son açık kalan filtrelere bakın.'],
    ['İki bölümün toplamı farklı', 'Yaşlandırma son rapor gününü, Stok Durumu sizin seçtiğiniz günü gösterir. Hesaba kattıkları ürünler ve ambarlar da farklıdır.'],
    ['«Bu seçimle eşleşen stok yok» yazıyor', 'Filtre ya da arama çok daralmıştır. Seçimleri temizleyin.'],
    ['Fiyat hücresinde «…» var', 'Fiyatlar rapordan biraz sonra gelir. Bitince hücre dolar, Excel düğmesi de açılır.'],
    ['Bir şirket toplama girmedi', 'O şirket okunamamıştır. Uyarının yanındaki Yeniden dene\'ye basın.'],
    ['Sorun sürüyor', 'TYRO Tech ekibine yazın. Ekranın adını, şirketi ve rapor tarihini de belirtin.'],
  ]} />
);

const TABS = [['start', 'Başlarken', 'info', Start], ['aging', 'Stok Yaşlandırma', 'clock', Aging], ['status', 'Stok Durumu', 'layers', Status], ['find', 'Filtre ve Excel', 'filter', Find], ['faq', 'Sık sorulanlar', 'help', Faq]];
export function Help({ section, go, open }) {
  const at = TABS.find((t) => t[0] === section) || TABS[0], Body = at[3];
  useEffect(() => { document.querySelector('.ts-scroll')?.scrollTo({ top: 0 }); document.querySelector('.pf > nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'center' }); }, [section]);
  return <div className="pf"><nav aria-label="Yardım bölümleri">{TABS.map(([k, l, icon]) => <button key={k} type="button" className="ts-row" aria-current={at[0] === k ? 'page' : undefined} onClick={() => go(k)}><Icon name={icon} size={18} /><span className="ts-label">{l}</span></button>)}</nav><div className="pf-body hp-body"><Body go={go} open={open} /></div></div>;
}
