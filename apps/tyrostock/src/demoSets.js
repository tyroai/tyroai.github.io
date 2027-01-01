// tyro Stock'un altı sektörü — TAMAMEN KURGUSAL. Seçim bütün tyro uygulamalarında ortaktır (`@tyro/world/datasets.js`); ana set
// (boya ve yapı kimyasalları) demoStockData.js'te durur, burada yalnız ötekiler var. Mamulün kodu, adı ve fiyatı tyro Forecast'la aynıdır.
//
// Ürün satırı: kod | ad | seviye 2 | seviye 3 | seviye 4 | seviye 5 | birim $ | menşe | yıllık ciro (Mn ₺, mamul) ya da =stok (bin birim)
// Menşe harfleri: ORIGIN. Birim: `word` (adet, kutu); yoksa kg.
import { datasetId } from '@tyro/world/datasets.js';

const ORIGIN = { T: 'Türkiye', I: 'İtalya', E: 'İspanya', A: 'Almanya', F: 'Fransa', P: 'Polonya', K: 'Güney Kore', C: 'Çin', J: 'Japonya', H: 'Hindistan', M: 'Mısır', S: 'Fas', O: 'Özbekistan' };

const SETS = {
  'beyaz-esya': {
    word: 'adet', letter: 'A', raw: 'Bileşen', age: 0.8, peak: [4.4, 9.8, 3.4], lines: ['Beyaz Eşya', 'Elektronik'],
    firms: { TYIT: 'TYRO Casa S.r.l.', TYES: 'TYRO Hogar S.L.', TYPL: 'TYRO Dom Sp. z o.o.', TYFA: 'TYRO Maison Maroc SARL', TYUZ: 'TYRO Texnika MChJ' },
    plants: ['Soğutucu Fabrikası', 'Çamaşır Makinesi Fabrikası', 'Fason Montaj', 'Televizyon Fabrikası', 'Kompresör Tesisi', 'Fason Küçük Alet', 'Küçük Ev Aletleri Fabrikası', 'Elektronik Kart Tesisi', 'Mutfak Ürünleri Merkezi', 'Beyaz Eşya Fabrikası', 'Elektronik Fabrikası', 'Küçük Ev Aletleri Tesisi', 'Elektronik Tesisi'],
    own: { 'Elektronik Kart': ['Antistatik Tepsi', 'Seperatörlü Koli'] },
    groups: [
      ['Beyaz Eşya', ['Karton Koli', 'Streç Palet'], `
        A1101 | No-Frost Buzdolabı 480 L | Buzdolabı | Alttan Donduruculu Dolap | No-Frost | 480 L | 390 | T P | 760
        A1102 | Gardırop Tipi Buzdolabı 610 L | Buzdolabı | Gardırop Tipi Dolap | No-Frost | 610 L | 720 | T K | 430
        A1103 | Mini Buzdolabı 120 L | Buzdolabı | Mini Dolap | Statik | 120 L | 150 | T C | 120
        A1201 | Çamaşır Makinesi 9 kg | Çamaşır Makinesi | Önden Yüklemeli Yıkama | 1400 Devir | 9 kg | 255 | T P | 690
        A1202 | Çamaşır Makinesi 12 kg Buharlı | Çamaşır Makinesi | Önden Yüklemeli Yıkama | Buharlı | 12 kg | 360 | T | 380
        A1301 | Isı Pompalı Kurutma 9 kg | Kurutma Makinesi | Isı Pompalı Kurutma | A+++ | 9 kg | 340 | T I | 360
        A1302 | Kurutmalı Çamaşır Makinesi | Kurutma Makinesi | Yıkama ve Kurutma | 1400 Devir | 10/6 kg | 430 | T K | 170
        A1401 | Bulaşık Makinesi 14 Kişilik | Bulaşık Makinesi | Solo Bulaşık | 6 Programlı | 14 Kişilik | 265 | T P | 420
        A1402 | Ankastre Bulaşık Makinesi | Bulaşık Makinesi | Ankastre Bulaşık | Yarı Gömme | 13 Kişilik | 310 | I T | 210
        A1501 | Ankastre Fırın Buharlı | Fırın ve Ocak | Ankastre Fırın | Buharlı | 72 L | 240 | I T | 290
        A1502 | İndüksiyonlu Ocak | Fırın ve Ocak | Ocak | İndüksiyonlu | 60 cm | 190 | A T | 160
        A1503 | Solo Fırın | Fırın ve Ocak | Solo Fırın | Turbo | 65 L | 205 | T | 150
        A1601 | Inverter Klima 12.000 BTU | Klima | Duvar Tipi Klima | Inverter | 12.000 BTU | 330 | T C | 620
        A1602 | Inverter Klima 18.000 BTU | Klima | Duvar Tipi Klima | Inverter | 18.000 BTU | 470 | C K | 280`],
      ['Ev Elektroniği', ['Karton Koli', 'Köpüklü Koli'], `
        A1701 | 4K Televizyon 55 inç | Televizyon | 4K Televizyon | LED | 55 inç | 300 | T P | 560
        A1702 | QLED Televizyon 65 inç | Televizyon | 4K Televizyon | QLED | 65 inç | 560 | K T | 320
        A1703 | Ses Çubuğu 2.1 | Televizyon | Ses Sistemi | Kablosuz | 2.1 | 95 | C | 90
        A1801 | Dikey Süpürge | Küçük Ev Aletleri | Süpürge | Kablosuz | 25,2 V | 120 | C T | 260
        A1802 | Robot Süpürge | Küçük Ev Aletleri | Süpürge | Lidarlı | Paspaslı | 210 | C | 190
        A1803 | Espresso Makinesi | Küçük Ev Aletleri | Kahve Makinesi | Yarı Otomatik | 15 Bar | 165 | I | 140
        A1804 | Airfryer 6 L | Küçük Ev Aletleri | Fritöz | Sıcak Hava | 6 L | 70 | T C | 180
        A1805 | Buharlı Ütü 2.800 W | Küçük Ev Aletleri | Ütü | Seramik Taban | 2.800 W | 34 | T C | 70`],
      ['Bileşen', ['Seperatörlü Koli', 'Tahta Sandık', 'Palet'], `
        A1911 | Inverter Kompresör | Soğutma Grubu | Kompresör | Inverter | R600a | 46 | K C | =9
        A1912 | Evaporatör Serpantini | Soğutma Grubu | Serpantin | Alüminyum | 480 L | 14 | T C | =11
        A1921 | Fırçasız Tambur Motoru | Motor | Tambur Motoru | Fırçasız | 9–12 kg | 27 | T C | =10
        A1922 | Dolaşım Pompası | Motor | Su Pompası | Senkron | 60 W | 8.4 | T I | =13
        A1931 | Ana Kontrol Kartı | Elektronik Kart | Kontrol Kartı | Yıkama | 230 V | 19 | C T | =14
        A1932 | Dokunmatik Gösterge Kartı | Elektronik Kart | Gösterge Kartı | Kapasitif | 4,3 inç | 23 | C K | =7
        A1941 | Paslanmaz Tambur | Gövde | Yıkama Tamburu | Paslanmaz | 9 kg | 31 | T | =8
        A1942 | Temperli Cam Raf | Gövde | Cam Raf | Temperli | 52 cm | 6.2 | T P | =16`],
    ],
    spare: 'S80010 | Koli Bandı 66 m | Ambalaj | Bant | Akrilik | 66 m | 1.1 | T\n S80020 | Streç Film 50 cm | Ambalaj | Film | 23 µm | 50 cm | 7.8 | T',
    samples: 'N10110 | Renk Paneli Buz Mavisi | Renk Numunesi | Kapı Paneli | Mat | A4 | 6 | T\n N10210 | Deneme Üretimi Sessiz Motor | Deneme Üretimi | Motor | Fırçasız | 9 kg | 41 | T\n N10310 | Deneme Üretimi Cam Kapak | Deneme Üretimi | Kapak | Temperli | 32 cm | 12 | T I',
    held: [['A0101', 'Emanet Vitrin Buzdolabı', 0, 'Vitrin Ürünü', '480 L', 420], ['A0201', 'Emanet Teşhir Televizyonu', 1, 'Vitrin Ürünü', '55 inç', 260], ['A0301', 'Emanet Kalıp Seti', 2, 'Kalıp', 'Fırın kapağı', 38]],
    sellers: { T: ['Karlıova Metal San. A.Ş.', 'Ünlükent Elektronik A.Ş.', 'Ardıçlı Plastik Ltd. Şti.', 'Beşkavak Motor San. A.Ş.'], I: ['Officine Montelume S.r.l.', 'Vetro Vallechiara S.p.A.'], A: ['Rheinblick Hausgeräte GmbH'], P: ['Zielony Most Komponenty Sp. z o.o.'], K: ['Hanbit Compressor Co.', 'Saebom Display Co.'], C: ['Yunlan Appliance Parts Co. Ltd.', 'Qingshan Boards Co. Ltd.'] },
  },

  teknoloji: {
    word: 'adet', letter: 'T', raw: 'Bileşen', age: 0.95, peak: [7.2, 10.4, 6.4], lines: ['Bilgisayar ve Mobil', 'Ağ ve Altyapı'],
    firms: { TYIT: 'TYRO Digitale S.r.l.', TYES: 'TYRO Digital Ibérica S.L.', TYPL: 'TYRO Cyfrowy Sp. z o.o.', TYFA: 'TYRO Numérique Maroc SARL', TYUZ: 'TYRO Raqamli MChJ' },
    plants: ['Bilgisayar Montaj Fabrikası', 'Dizüstü Fabrikası', 'Fason Montaj', 'Sunucu Fabrikası', 'Kablo ve Bileşen Tesisi', 'Fason Ağ Ürünleri', 'Ağ Ürünleri Fabrikası', 'Veri Merkezi Donanım Tesisi', 'Bilgisayar Merkezi', 'Montaj Fabrikası', 'Sunucu Fabrikası', 'Ağ Ürünleri Tesisi', 'Donanım Tesisi'],
    own: { 'Ekran ve Kasa': ['Karton Koli', 'Seperatörlü Koli'], 'Bellek ve Disk': ['Antistatik Tepsi', 'Karton Koli'], Güç: ['Karton Koli', 'Antistatik Tepsi'] },
    groups: [
      ['Bilgisayar ve Mobil', ['Karton Kutu', 'Antistatik Koli'], `
        T2101 | Kurumsal Dizüstü 14 inç | Dizüstü | Kurumsal Dizüstü | 16 GB | 14 inç | 780 | T C | 1180
        T2102 | İnce Dizüstü 13 inç | Dizüstü | İnce Dizüstü | 16 GB | 13 inç | 1050 | C K | 560
        T2103 | Mobil İş İstasyonu 16 inç | Dizüstü | İş İstasyonu | 64 GB | 16 inç | 1900 | C | 420
        T2201 | Ofis Monitörü 27 inç | Monitör ve Masaüstü | Monitör | QHD | 27 inç | 190 | C K | 310
        T2202 | Mini Masaüstü | Monitör ve Masaüstü | Masaüstü | 16 GB | 1 L | 520 | T C | 260
        T2203 | Hepsi Bir Arada Bilgisayar 24 inç | Monitör ve Masaüstü | Masaüstü | 16 GB | 24 inç | 690 | T C | 190
        T2701 | Kurumsal Telefon | Mobil Cihaz | Telefon | 5G | 6,1 inç | 420 | K C | 370
        T2702 | Saha Tableti Dayanıklı | Mobil Cihaz | Tablet | IP65 | 10 inç | 690 | C T | 220
        T2801 | Kablosuz Kulaklık | Çevre Birimi | Kulaklık | Gürültü Engelleyici | Kulak Üstü | 85 | C | 160
        T2802 | Yerleştirme İstasyonu | Çevre Birimi | Yerleştirme İstasyonu | USB-C | 100 W | 130 | C T | 150
        T2803 | Toplantı Kamerası 4K | Çevre Birimi | Kamera | 4K | 120° | 110 | C K | 110`],
      ['Ağ ve Altyapı', ['Antistatik Koli', 'Tahta Sandık'], `
        T2301 | Raf Tipi Sunucu 2U | Sunucu ve Depolama | Sunucu | 2U | 512 GB | 6200 | T A | 640
        T2302 | Tümleşik Depolama Birimi | Sunucu ve Depolama | Depolama Birimi | NVMe | 92 TB | 9800 | A C | 360
        T2303 | Yedekleme Cihazı | Sunucu ve Depolama | Yedekleme Cihazı | SATA | 48 TB | 3100 | T C | 150
        T2401 | Güvenlik Duvarı 1 Gbps | Ağ ve Güvenlik | Güvenlik Duvarı | Yeni Nesil | 1 Gbps | 1450 | T K | 330
        T2402 | 48 Kapılı Anahtar | Ağ ve Güvenlik | Ağ Anahtarı | Yönetilebilir | 48 Kapı | 980 | C T | 280
        T2403 | Kablosuz Erişim Noktası | Ağ ve Güvenlik | Erişim Noktası | Wi-Fi 7 | Tavan Tipi | 260 | C | 190
        T2404 | Kesintisiz Güç Kaynağı 3 kVA | Enerji ve Kabin | Güç Kaynağı | Çevrimiçi | 3 kVA | 640 | T | 170
        T2405 | Sunucu Kabini 42U | Enerji ve Kabin | Kabinet | Cam Kapılı | 42U | 520 | T P | 90`],
      ['Bileşen', ['Antistatik Tepsi', 'Makara', 'Karton Koli'], `
        T2911 | Bellek Modülü 16 GB | Bellek ve Disk | Bellek | DDR5 | 16 GB | 44 | K | =9
        T2912 | NVMe Disk 1 TB | Bellek ve Disk | Disk | PCIe 4.0 | 1 TB | 62 | K C | =7
        T2921 | Dizüstü Bataryası 57 Wh | Güç | Batarya | Lityum Polimer | 57 Wh | 33 | C | =6
        T2922 | USB-C Adaptör 65 W | Güç | Adaptör | GaN | 65 W | 16 | C T | =11
        T2931 | Ekran Paneli 14 inç | Ekran ve Kasa | Ekran Paneli | IPS | 14 inç | 58 | K C | =5
        T2932 | Magnezyum Alt Kasa | Ekran ve Kasa | Alt Kasa | Magnezyum | 14 inç | 24 | T C | =6
        T2941 | Fiber Modül 10 Gbps | Bağlantı | Optik Modül | SFP+ | 10 Gbps | 29 | C J | =4
        T2942 | Cat6A Kablo 3 m | Bağlantı | Bakır Kablo | Cat6A | 3 m | 3.4 | T | =14`],
    ],
    spare: 'S80010 | Koli Bandı 66 m | Ambalaj | Bant | Akrilik | 66 m | 1.1 | T\n S80020 | Antistatik Film 40 cm | Ambalaj | Film | Pembe | 40 cm | 12 | T',
    samples: 'N10110 | Ön Seri Dizüstü 15 inç | Ön Seri | Dizüstü | 32 GB | 15 inç | 940 | T\n N10210 | Deneme Üretimi Wi-Fi Kartı | Deneme Üretimi | Kablosuz | Wi-Fi 7 | M.2 | 27 | T\n N10310 | Renk Numunesi Kasa Kapağı | Renk Numunesi | Kasa | Eloksal | 14 inç | 18 | T I',
    held: [['T0101', 'Emanet Kiralık Dizüstü', 0, 'Kiralama Dönüşü', '14 inç', 640], ['T0201', 'Emanet Müşteri Sunucusu', 1, 'Barındırma', '2U', 46], ['T0301', 'Emanet Yedek Parça Kiti', 2, 'Servis Kiti', 'Dizüstü', 180]],
    sellers: { T: ['Kuzeyışık Bilişim A.Ş.', 'Onyedi Elektronik San. A.Ş.', 'Çınaraltı Kablo Ltd. Şti.', 'Taşkıran Metal Kabin A.Ş.'], A: ['Nordhafen Rechner GmbH'], P: ['Zielony Most Szafy Sp. z o.o.'], K: ['Hanbit Memory Co.', 'Saebom Panel Co.'], C: ['Yunlan Devices Co. Ltd.', 'Qingshan Power Co. Ltd.'], J: ['Shirakumo Optics K.K.'], I: ['Officine Vallechiara S.r.l.'] },
  },

  tarim: {
    letter: 'Z', raw: 'Hammadde', age: 0.72, peak: [1.9, 2.4, 10.2], lines: ['Tohum', 'Bitki Besleme'],
    firms: { TYIT: 'TYRO Sementi S.r.l.', TYES: 'TYRO Semillas S.L.', TYPL: 'TYRO Nasiona Sp. z o.o.', TYFA: 'TYRO Semences Maroc SARL', TYUZ: 'TYRO Agro MChJ' },
    plants: ['Tohum İşleme Tesisi', 'Tohum Fabrikası', 'Fason Tohum Eleme', 'Gübre Fabrikası', 'Yem ve Mineral Tesisi', 'Fason Torbalama', 'Bitki Koruma Fabrikası', 'Sıvı Gübre Tesisi', 'Tohum Merkezi', 'Tohum İşleme Tesisi', 'Gübre Fabrikası', 'Gübre Tesisi', 'Gübre ve Yem Tesisi'],
    own: { 'Üst Gübre': ['Torba 50 kg', 'Torba 25 kg', 'Big Bag 1000 kg'], 'Taban Gübresi': ['Torba 50 kg', 'Torba 25 kg', 'Big Bag 1000 kg'], 'Yaprak Gübresi': ['Bidon 20 L', 'Bidon 5 L'], 'Bitki Koruma': ['Bidon 20 L', 'Bidon 5 L'], 'Gübre Hammaddesi': ['Dökme', 'Big Bag 1000 kg'] },
    groups: [
      ['Tohum', ['Torba 20 kg', 'Torba 10 kg', 'Big Bag 1000 kg'], `
        Z3101 | Hibrit Mısır Tohumu FAO 600 | Mısır Tohumu | Danelik Mısır | FAO 600 | İlaçlı | 8.6 | T F | 640
        Z3102 | Silajlık Mısır Tohumu | Mısır Tohumu | Silajlık Mısır | FAO 700 | İlaçlı | 6.9 | T F | 330
        Z3201 | Yağlık Ayçiçeği Tohumu | Ayçiçeği Tohumu | Yağlık Ayçiçeği | Yüksek Oleik | İlaçlı | 14.5 | T E | 420
        Z3202 | Çerezlik Ayçiçeği Tohumu | Ayçiçeği Tohumu | Çerezlik Ayçiçeği | Uzun Dane | İlaçsız | 11.2 | T | 130
        Z3301 | Ekmeklik Buğday Tohumu | Hububat Tohumu | Buğday Tohumu | Kışlık | Sertifikalı | 0.62 | T | 360
        Z3302 | Arpa Tohumu | Hububat Tohumu | Arpa Tohumu | Kışlık | Sertifikalı | 0.55 | T P | 190
        Z3303 | Makarnalık Buğday Tohumu | Hububat Tohumu | Buğday Tohumu | Yazlık | Sertifikalı | 0.68 | T I | 160
        Z3311 | Yonca Tohumu | Yem Bitkisi Tohumu | Yonca | Çok Yıllık | Kaplamalı | 5.8 | I F | 90
        Z3312 | Macar Fiği Tohumu | Yem Bitkisi Tohumu | Fiğ | Tek Yıllık | Sertifikalı | 0.95 | T | 70`],
      ['Bitki Besleme', ['Torba 50 kg', 'Torba 25 kg', 'Bidon 20 L'], `
        Z3401 | DAP Gübre 18-46 | Taban Gübresi | Fosforlu Gübre | 18-46 | Granül | 0.66 | S M | 920
        Z3402 | NPK 20-20-0 | Taban Gübresi | Kompoze Gübre | 20-20-0 | Granül | 0.5 | T O | 610
        Z3403 | NPK 15-15-15 Çinkolu | Taban Gübresi | Kompoze Gübre | 15-15-15 | Granül | 0.56 | T | 410
        Z3501 | Üre Gübresi %46 | Üst Gübre | Azotlu Gübre | %46 | Granül | 0.44 | M O | 980
        Z3502 | Amonyum Sülfat | Üst Gübre | Azotlu Gübre | %21 | Kristal | 0.28 | T O | 360
        Z3503 | Kalsiyum Amonyum Nitrat | Üst Gübre | Azotlu Gübre | %26 | Granül | 0.34 | T P | 420
        Z3601 | Sıvı Yaprak Gübresi | Yaprak Gübresi | Sıvı Gübre | NPK | 20 L | 3.2 | T E | 180
        Z3602 | Mikro Element Karışımı | Yaprak Gübresi | Suda Çözünür Gübre | Mikro Element | Toz | 5.4 | E I | 120
        Z3701 | Yabancı Ot İlacı | Bitki Koruma | Yabancı Ot İlacı | Geniş Yapraklı | 20 L | 9.8 | A H | 310
        Z3702 | Mantar İlacı | Bitki Koruma | Mantar İlacı | Sistemik | 5 L | 16.5 | A F | 260
        Z3703 | Böcek İlacı | Bitki Koruma | Böcek İlacı | Temas Etkili | 5 L | 13.2 | H J | 190`],
      ['Yem ve Hammadde', ['Torba 50 kg', 'Dökme', 'Big Bag 1000 kg'], `
        Z3801 | Süt Yemi %21 Protein | Yem | Büyükbaş Yemi | Süt | Pelet | 0.31 | T | 540
        Z3802 | Besi Yemi | Yem | Büyükbaş Yemi | Besi | Pelet | 0.29 | T | 430
        Z3803 | Yumurta Tavuğu Yemi | Yem | Kanatlı Yemi | Yumurta | Toz | 0.34 | T | 240
        Z3911 | Potasyum Klorür | Gübre Hammaddesi | Potasyum Tuzu | %60 | Granül | 0.36 | A O | =1900
        Z3912 | Öğütülmüş Fosfat Kayası | Gübre Hammaddesi | Fosfat Kayası | %30 | Toz | 0.17 | S M | =2600
        Z3913 | Toz Kükürt | Gübre Hammaddesi | Kükürt | %99 | Toz | 0.21 | T O | =820
        Z3921 | Dane Mısır | Yem Hammaddesi | Yemlik Tahıl | Yemlik | Dökme | 0.24 | T | =2900
        Z3922 | Soya Küspesi %46 | Yem Hammaddesi | Küspe | %46 Protein | Dökme | 0.47 | E T | =1400
        Z3923 | Buğday Kepeği | Yem Hammaddesi | Kepek | İri | Dökme | 0.19 | T | =980
        Z3931 | Humik Asit Granülü | Katkı | Organik Katkı | %65 | Granül | 0.62 | T | =310`],
    ],
    spare: '800010 | Baskılı Çuval 50 kg | Ambalaj | Çuval | PP | 50 kg | 0.34 | T\n 800020 | HDPE Bidon 20 L | Ambalaj | Bidon | HDPE | 20 L | 2.1 | T',
    samples: 'N10110 | Deneme Ekimi Mısır Çeşidi | Deneme Ekimi | Mısır | FAO 550 | 5 kg | 9.4 | T F\n N10210 | Deneme Üretimi Yavaş Salımlı Gübre | Deneme Üretimi | Gübre | Kaplamalı | 10 kg | 1.4 | T\n N10310 | Çimlenme Testi Buğday | Laboratuvar Numunesi | Buğday | Kışlık | 1 kg | 0.9 | T',
    held: [['Z0101', 'Emanet Çiftçi Buğdayı', 0, 'Depolama Hizmeti', 'Ekmeklik', 420_000], ['Z0201', 'Emanet Kooperatif Gübresi', 1, 'Depolama Hizmeti', 'Üre', 260_000], ['Z0301', 'Emanet Dane Mısır', 2, 'Depolama Hizmeti', 'Kurutulmuş', 510_000]],
    sellers: { T: ['Beyazdere Tarım Ürünleri A.Ş.', 'Kuzeyışık Gübre San. A.Ş.', 'Sarıbaşak Hububat Ltd. Şti.', 'Onyedi Yem San. A.Ş.'], I: ['Sementi Vallechiara S.r.l.'], E: ['Agronutrientes Valdeluna S.L.'], A: ['Rheinblick Pflanzenschutz GmbH', 'Nordhafen Kali GmbH'], F: ['Semences du Val Clair SAS'], P: ['Zielony Most Nasiona Sp. z o.o.'], H: ['Suryodaya Crop Care Pvt. Ltd.'], J: ['Shirakumo Agro K.K.'], M: ['Wadi Abyad Fertilisers Co.'], S: ['Atlas Blanc Phosphates SARL'], O: ['Zarkent Mineral MChJ'] },
  },

  otomotiv: {
    word: 'adet', letter: 'O', raw: 'Bileşen', age: 1.1, peak: [9.2, 4.2, 7.6], lines: ['Lastik ve Akü', 'Yedek Parça'],
    firms: { TYIT: 'TYRO Ricambi S.r.l.', TYES: 'TYRO Recambios S.L.', TYPL: 'TYRO Części Sp. z o.o.', TYFA: 'TYRO Pièces Maroc SARL', TYUZ: 'TYRO Avto MChJ' },
    plants: ['Lastik Fabrikası', 'Akü Fabrikası', 'Fason Lastik Kaplama', 'Fren Sistemleri Fabrikası', 'Döküm ve Bileşen Tesisi', 'Fason Talaşlı İmalat', 'Filtre Fabrikası', 'Amortisör Tesisi', 'Lastik Merkezi', 'Akü Fabrikası', 'Yedek Parça Fabrikası', 'Filtre Tesisi', 'Yedek Parça Tesisi'],
    own: { Akü: ['Palet', 'Karton Kutu'], 'Motor Yağı': ['Karton Kutu', 'Palet'], Elektronik: ['Antistatik Tepsi', 'Karton Kutu'], 'Filtre Bileşeni': ['Karton Kutu', 'Palet'], 'Akü Bileşeni': ['Plastik Kasa', 'Palet'] },
    groups: [
      ['Lastik ve Akü', ['Lastik Rafı', 'Palet'], `
        O4101 | Yaz Lastiği 205/55 R16 | Lastik | Binek Lastiği | Yaz | 205/55 R16 | 62 | T P | 620
        O4102 | Kış Lastiği 205/55 R16 | Lastik | Binek Lastiği | Kış | 205/55 R16 | 70 | T P | 540
        O4103 | Hafif Ticari Lastik 215/65 R16 | Lastik | Hafif Ticari Lastik | Dört Mevsim | 215/65 R16 | 88 | T K | 380
        O4104 | Kamyon Lastiği 315/80 R22.5 | Lastik | Ağır Vasıta Lastiği | Çekiş | 315/80 R22.5 | 265 | T C | 310
        O4105 | SUV Lastiği 225/60 R17 | Lastik | SUV Lastiği | Dört Mevsim | 225/60 R17 | 94 | T K | 240
        O4201 | Akü 60 Ah | Akü | Binek Aküsü | Kurşun Asit | 60 Ah | 58 | T | 360
        O4202 | Start-Stop Akü 70 Ah | Akü | Binek Aküsü | AGM | 70 Ah | 105 | T A | 280
        O4203 | Ağır Vasıta Aküsü 180 Ah | Akü | Ağır Vasıta Aküsü | EFB | 180 Ah | 168 | T | 150`],
      ['Yedek Parça', ['Karton Kutu', 'Plastik Kasa', 'Palet'], `
        O4301 | Ön Fren Balatası Takımı | Fren Sistemi | Fren Balatası | Seramik | Ön Aks | 21 | T I | 420
        O4302 | Havalı Fren Diski | Fren Sistemi | Fren Diski | Havalı | 288 mm | 34 | T I | 330
        O4303 | Fren Hidroliği | Fren Sistemi | Fren Hidroliği | DOT 4 | 500 ml | 4.2 | T A | 70
        O4401 | Yağ Filtresi | Filtre | Yağ Filtresi | Vidalı | M20 | 3.1 | T P | 190
        O4402 | Hava Filtresi | Filtre | Hava Filtresi | Panel | 280 mm | 4.6 | T P | 170
        O4403 | Aktif Karbon Polen Filtresi | Filtre | Polen Filtresi | Aktif Karbon | 240 mm | 5.8 | T A | 150
        O4501 | Motor Yağı 5W-30 4 L | Motor Yağı | Tam Sentetik Yağ | 5W-30 | 4 L | 15.5 | T E | 560
        O4502 | Motor Yağı 10W-40 4 L | Motor Yağı | Yarı Sentetik Yağ | 10W-40 | 4 L | 11.8 | T E | 300
        O4601 | LED Far Ampulü | Aydınlatma | Ampul | LED | H7 | 14 | C K | 150
        O4602 | Komple Far Sol | Aydınlatma | Far | LED | Sol | 96 | I T | 130
        O4701 | Ön Amortisör | Süspansiyon | Amortisör | Gazlı | Ön Aks | 29 | T E | 310
        O4702 | Rotil ve Rot Seti | Süspansiyon | Rot ve Rotil | Dövme Çelik | Ön Aks | 17 | T | 180`],
      ['Bileşen', ['Tahta Sandık', 'Plastik Kasa', 'Big Bag'], `
        O4911 | Balata Arka Plakası | Fren Bileşeni | Balata Plakası | Kumlanmış | Ön Aks | 1.9 | T I | =92
        O4912 | Ham Disk Dökümü | Fren Bileşeni | Disk Dökümü | GG20 | 288 mm | 11 | T | =31
        O4921 | Akü Kutusu 60 Ah | Akü Bileşeni | Akü Kutusu | PP | 60 Ah | 3.2 | T | =44
        O4922 | Kurşun Izgara | Akü Bileşeni | Akü Izgarası | Kalsiyumlu | 60 Ah | 2.4 | T A | =120
        O4931 | Filtre Kâğıdı Kartuşu | Filtre Bileşeni | Filtre Kartuşu | Selüloz | 76 mm | 0.9 | A P | =140
        O4941 | Amortisör Mili | Süspansiyon Bileşeni | Amortisör Mili | Krom Kaplı | 20 mm | 5.6 | T E | =52
        O4942 | Porya Rulmanı | Süspansiyon Bileşeni | Rulman | Çift Sıra | 72 mm | 7.8 | J C | =38
        O4951 | LED Sürücü Kartı | Elektronik | Sürücü Kartı | 12 V | 35 W | 6.1 | C K | =27`],
    ],
    spare: 'S80010 | Koli Bandı 66 m | Ambalaj | Bant | Akrilik | 66 m | 1.1 | T\n S80020 | Korozyon Önleyici Kâğıt | Ambalaj | Kâğıt | VCI | 1 m | 24 | T',
    samples: 'N10110 | Ön Seri Elektrikli Araç Lastiği | Ön Seri | Lastik | Düşük Gürültü | 215/50 R19 | 128 | T\n N10210 | Deneme Üretimi Bakırsız Balata | Deneme Üretimi | Balata | Bakırsız | Ön Aks | 26 | T\n N10310 | Yol Testi Amortisörü | Yol Testi | Amortisör | Ayarlı | Ön Aks | 74 | T E',
    held: [['O0101', 'Emanet Müşteri Lastiği', 0, 'Lastik Otelciliği', 'Kış', 5200], ['O0201', 'Emanet Filo Parçası', 1, 'Filo Stoğu', 'Fren', 1800], ['O0301', 'Emanet Motor Bloğu', 2, 'Yenileme', 'Dizel', 140]],
    sellers: { T: ['Karlıova Döküm San. A.Ş.', 'Ardıçlı Kauçuk A.Ş.', 'Beşkavak Makine Ltd. Şti.', 'Taşkıran Madeni Yağ A.Ş.'], I: ['Freni Montelume S.r.l.'], E: ['Lubricantes Valdeluna S.L.'], A: ['Nordhafen Filtertechnik GmbH'], P: ['Zielony Most Opony Sp. z o.o.'], K: ['Hanbit Tire Co.'], C: ['Yunlan Auto Parts Co. Ltd.'], J: ['Shirakumo Bearing K.K.'] },
  },

  'gida-icecek': {
    letter: 'G', raw: 'Hammadde', age: 0.46, peak: [10.4, 4.6, 8.8], lines: ['Gıda', 'İçecek'],
    firms: { TYIT: 'TYRO Alimentari S.r.l.', TYES: 'TYRO Alimentos S.L.', TYPL: 'TYRO Smaki Sp. z o.o.', TYFA: 'TYRO Saveurs Maroc SARL', TYUZ: 'TYRO Ovqat MChJ' },
    plants: ['Bisküvi ve Çikolata Fabrikası', 'Makarna Fabrikası', 'Fason Paketleme', 'Meyve Suyu Fabrikası', 'İrmik ve Şeker Siloları', 'Fason Salça', 'Maden Suyu Tesisi', 'Zeytinyağı Tesisi', 'Makarna Fabrikası', 'Kuru Gıda Fabrikası', 'İçecek Fabrikası', 'Zeytinyağı Tesisi', 'Meyve Konsantresi Tesisi'],
    own: { Salça: ['Koli 12 Adet', 'Palet'], Konsantre: ['Varil 200 L', 'IBC 1000 L'], Şeker: ['Çuval 50 kg', 'Big Bag 1000 kg'], 'Un ve İrmik': ['Çuval 50 kg', 'Big Bag 1000 kg'], 'Kahve Çekirdeği': ['Çuval 50 kg', 'Big Bag 1000 kg'], 'Kakao ve Yemiş': ['Çuval 50 kg', 'Karton Koli'] },
    groups: [
      ['Kuru Gıda', ['Koli 20 Paket', 'Koli 12 Paket', 'Palet'], `
        G5101 | Burgu Makarna 500 g | Makarna | Kısa Makarna | Durum Buğdayı | 500 g | 0.72 | T I | 620
        G5102 | Spagetti 500 g | Makarna | Uzun Makarna | Durum Buğdayı | 500 g | 0.7 | T I | 520
        G5103 | Tam Buğday Penne | Makarna | Kısa Makarna | Tam Buğday | 500 g | 0.98 | T I | 150
        G5201 | Kakaolu Kremalı Bisküvi | Bisküvi ve Kraker | Kremalı Bisküvi | Kakaolu | 220 g | 2.3 | T P | 560
        G5202 | Yulaflı Bisküvi | Bisküvi ve Kraker | Sade Bisküvi | Yulaflı | 150 g | 2.7 | T P | 250
        G5203 | Tuzlu Kraker | Bisküvi ve Kraker | Kraker | Tuzlu | 180 g | 2.1 | T | 260
        G5301 | Sütlü Tablet Çikolata | Çikolata | Tablet Çikolata | Sütlü | 80 g | 6.8 | T A | 540
        G5302 | Fındıklı Bar | Çikolata | Çikolatalı Bar | Fındıklı | 40 g | 7.9 | T | 360
        G5303 | Bitter Çikolata %70 | Çikolata | Tablet Çikolata | Bitter | 80 g | 9.2 | T F | 170
        G5801 | Filtre Kahve 250 g | Kahve | Öğütülmüş Kahve | Orta Kavrum | 250 g | 11.5 | I T | 310
        G5802 | Çekirdek Kahve HoReCa 1 kg | Kahve | Çekirdek Kahve | Koyu Kavrum | 1 kg | 10.2 | I T | 280`],
      ['İçecek ve Şişeli Ürün', ['Shrink 12 Adet', 'Koli 6 Şişe', 'Palet'], `
        G5401 | Karışık Meyve Nektarı 1 L | Meyve Suyu | Meyve Nektarı | Karışık | 1 L | 0.86 | T E | 480
        G5402 | Vişne Suyu 1 L | Meyve Suyu | Meyve Nektarı | Vişne | 1 L | 0.94 | T P | 260
        G5501 | Sade Maden Suyu 200 ml | Maden Suyu | Sade Maden Suyu | Cam Şişe | 200 ml | 0.34 | T | 330
        G5502 | Limonlu Maden Suyu | Maden Suyu | Aromalı Maden Suyu | Cam Şişe | 200 ml | 0.4 | T | 210
        G5601 | Naturel Sızma Zeytinyağı | Zeytinyağı | Sızma Zeytinyağı | Erken Hasat | 1 L | 7.4 | T E | 420
        G5602 | Riviera Zeytinyağı | Zeytinyağı | Riviera Zeytinyağı | Karışım | 2 L | 6.1 | T S | 240
        G5701 | Domates Salçası 830 g | Salça | Domates Salçası | Çift Konsantre | 830 g | 1.3 | T | 380
        G5702 | Biber Salçası | Salça | Biber Salçası | Tatlı | 700 g | 1.6 | T | 180`],
      ['Hammadde', ['Big Bag 1000 kg', 'Çuval 50 kg', 'Varil 200 L'], `
        G5911 | Durum Buğdayı İrmiği | Un ve İrmik | İrmik | Durum Buğdayı | 300 µm | 0.48 | T I | =1900
        G5912 | Bisküvilik Un | Un ve İrmik | Un | Yumuşak Buğday | Tip 550 | 0.39 | T | =1300
        G5921 | Kristal Şeker | Şeker | Kristal Şeker | 2. Kategori | İnce | 0.71 | T P | =1150
        G5931 | Kakao Kitlesi | Kakao ve Yemiş | Kakao Kitlesi | Kitle | Doğal | 7.6 | A F | =120
        G5932 | Kavrulmuş Fındık Püresi | Kakao ve Yemiş | Fındık Püresi | Püre | %100 | 8.4 | T | =95
        G5941 | Elma Suyu Konsantresi | Konsantre | Elma Konsantresi | 70 Brix | Berrak | 1.9 | T P | =420
        G5942 | Portakal Suyu Konsantresi | Konsantre | Portakal Konsantresi | 65 Brix | Dondurulmuş | 3.1 | E S | =260
        G5951 | Yeşil Kahve Çekirdeği | Kahve Çekirdeği | Arabika Çekirdek | Yıkanmış | 17/18 | 5.7 | H I | =180`],
    ],
    spare: '800010 | Cam Şişe 200 ml | Ambalaj | Şişe | Yeşil Cam | 200 ml | 0.09 | T\n 800020 | Metal Kutu 830 g | Ambalaj | Teneke | Laklı | 830 g | 0.24 | T',
    samples: 'N10110 | Tadım Numunesi Yeni Nektar | Tadım Numunesi | Nektar | Nar | 1 L | 1.3 | T\n N10210 | Deneme Üretimi Protein Bar | Deneme Üretimi | Bar | %25 Protein | 50 g | 9.1 | T\n N10310 | Tadım Numunesi Soğuk Demleme | Tadım Numunesi | Kahve | Soğuk Demleme | 250 ml | 4.2 | T I',
    held: [['G0101', 'Emanet Market Markalı Makarna', 0, 'Özel Markalı', '500 g', 180_000], ['G0201', 'Emanet İhracat Salçası', 1, 'Özel Markalı', '830 g', 120_000], ['G0301', 'Emanet Durum Buğdayı', 2, 'Depolama Hizmeti', 'Dökme', 340_000]],
    sellers: { T: ['Sarıbaşak Un ve İrmik A.Ş.', 'Beyazdere Gıda San. A.Ş.', 'Ardıçlı Meyve Ürünleri Ltd. Şti.', 'Çınaraltı Fındık A.Ş.'], I: ['Molino Montelume S.r.l.', 'Torrefazione Vallechiara S.p.A.'], E: ['Cítricos Valdeluna S.L.'], A: ['Rheinblick Kakao GmbH'], F: ['Chocolaterie du Val Clair SAS'], P: ['Zielony Most Owoce Sp. z o.o.'], H: ['Suryodaya Coffee Pvt. Ltd.'], S: ['Atlas Blanc Agrumes SARL'] },
  },

  saglik: {
    word: 'kutu', letter: 'S', raw: 'Ambalaj', age: 0.56, peak: [10.2, 9.8, 8.6], lines: ['İlaç', 'Medikal'],
    firms: { TYIT: 'TYRO Salute S.r.l.', TYES: 'TYRO Salud S.L.', TYPL: 'TYRO Zdrowie Sp. z o.o.', TYFA: 'TYRO Santé Maroc SARL', TYUZ: 'TYRO Salomat MChJ' },
    plants: ['İlaç Fabrikası', 'Tablet Fabrikası', 'Fason Dolum', 'Serum Fabrikası', 'Ambalaj Tesisi', 'Fason Medikal', 'Medikal Sarf Fabrikası', 'Tanı Kiti Tesisi', 'İlaç Merkezi', 'İlaç Fabrikası', 'Serum Fabrikası', 'Medikal Sarf Tesisi', 'Serum ve Ambalaj Tesisi'],
    own: { 'Ağrı Kesici': ['Koli 96 Kutu', 'Koli 48 Kutu'], 'Kalp ve Damar': ['Koli 96 Kutu', 'Koli 48 Kutu'], Solunum: ['Koli 48 Kutu'], 'Vitamin ve Takviye': ['Koli 48 Kutu', 'Koli 96 Kutu'], 'Tanı Kiti': ['Soğuk Zincir Kutusu', 'Koli 24 Kutu'], 'Serum ve Solüsyon': ['Koli 24 Kutu', 'Palet'] },
    groups: [
      ['İlaç', ['Koli 48 Kutu', 'Koli 96 Kutu', 'Soğuk Zincir Kutusu'], `
        S6101 | Parasetamol 500 mg 20 Tablet | Ağrı Kesici | Tablet | 500 mg | 20 Tablet | 0.9 | T H | 360
        S6102 | İbuprofen 400 mg 30 Tablet | Ağrı Kesici | Tablet | 400 mg | 30 Tablet | 1.5 | T H | 310
        S6103 | Ağrı Kesici Jel 50 g | Ağrı Kesici | Jel | %5 | 50 g | 2.2 | T | 160
        S6201 | Geniş Spektrumlu Antibiyotik | Antibiyotik | Tablet | 1000 mg | 14 Tablet | 3.8 | T I | 520
        S6202 | Çocuk Antibiyotik Şurubu | Antibiyotik | Şurup | 250 mg/5 ml | 100 ml | 3.1 | T | 260
        S6301 | Tansiyon Tableti 28'li | Kalp ve Damar | Tansiyon İlacı | 10 mg | 28 Tablet | 3.4 | T A | 640
        S6302 | Kolesterol Tableti 30'lu | Kalp ve Damar | Kolesterol İlacı | 20 mg | 30 Tablet | 4.2 | T H | 470
        S6303 | Kan Sulandırıcı 56'lı | Kalp ve Damar | Kan Sulandırıcı | 5 mg | 56 Tablet | 12.6 | A F | 380
        S6401 | Solunum Spreyi 120 Doz | Solunum | Solunum Spreyi | 100 µg | 120 Doz | 7.8 | T E | 430
        S6402 | Alerji Tableti 20'li | Solunum | Tablet | 5 mg | 20 Tablet | 2.1 | T H | 250
        S6501 | D Vitamini Damla | Vitamin ve Takviye | Damla | 400 IU | 15 ml | 2.4 | T | 240
        S6502 | Multivitamin 60'lı | Vitamin ve Takviye | Tablet | Günlük | 60 Tablet | 6.2 | A T | 280
        S6503 | Omega-3 Kapsül | Vitamin ve Takviye | Kapsül | 1000 mg | 60 Kapsül | 7.1 | E P | 190`],
      ['Medikal', ['Steril Koli', 'Koli 24 Kutu', 'Palet'], `
        S6601 | İzotonik Serum 500 ml | Serum ve Solüsyon | Serum | %0,9 | 500 ml | 0.8 | T | 330
        S6602 | Dekstroz Serum 1000 ml | Serum ve Solüsyon | Serum | %5 | 1000 ml | 1.1 | T P | 210
        S6701 | Enjektör 5 ml 100'lü | Tıbbi Sarf | Enjektör | 5 ml | 100'lü | 4.6 | T C | 260
        S6702 | Steril Eldiven 50 Çift | Tıbbi Sarf | Eldiven | Pudrasız | 50 Çift | 9.5 | C H | 290
        S6703 | Steril Gazlı Bez 100'lü | Tıbbi Sarf | Gazlı Bez | 10×10 cm | 100'lü | 2.7 | T C | 120
        S6801 | Kan Şekeri Ölçüm Çubuğu 50'li | Tanı Kiti | Şeker Ölçüm Çubuğu | Elektrokimyasal | 50'li | 6.4 | K C | 270
        S6802 | Solunum Hızlı Tanı Testi | Tanı Kiti | Hızlı Tanı Testi | Antijen | 25'li | 3.6 | C K | 180`],
      ['Ambalaj', ['Koli', 'Palet'], `
        S6911 | Alüminyum Blister Folyo | Blister | Blister Folyosu | 20 µm | Baskılı | 58 | T A | =9
        S6912 | Şeffaf Blister Filmi | Blister | Blister Filmi | PVC/PVDC | 250 µm | 41 | T I | =12
        S6921 | Amber Cam Şişe 100 ml | Şişe ve Flakon | Cam Şişe | Amber Cam | 100 ml | 7.4 | T I | =38
        S6922 | Steril Flakon 10 ml | Şişe ve Flakon | Cam Flakon | Borosilikat | 10 ml | 16 | A I | =21
        S6931 | Boş Sert Kapsül | Kapsül | Sert Kapsül | Jelatin | 0 Numara | 22 | H K | =17
        S6941 | Karton İlaç Kutusu | Karton ve Baskı | İlaç Kutusu | Kabartmalı | 300 g | 9.2 | T | =54
        S6942 | Prospektüs | Karton ve Baskı | Prospektüs | Katlanmış | 50 g | 4.8 | T | =61`],
    ],
    spare: 'S80010 | Koli Bandı 66 m | Ambalaj | Bant | Akrilik | 66 m | 1.1 | T\n S80020 | Soğuk Zincir Etiketi | Ambalaj | Etiket | Isı Göstergeli | 500\'lü | 38 | T',
    samples: 'N10110 | Stabilite Numunesi Tablet | Stabilite Numunesi | Tablet | 10 mg | 28 Tablet | 4.1 | T\n N10210 | Deneme Üretimi Efervesan | Deneme Üretimi | Efervesan | 1000 mg | 20 Tablet | 2.8 | T\n N10310 | Klinik Numune Sprey | Klinik Numune | Sprey | 100 µg | 60 Doz | 8.2 | T E',
    held: [['S0101', 'Emanet Hastane İlacı', 0, 'Hastane Stoğu', 'Soğuk Zincir', 7400], ['S0201', 'Emanet İhale Serumu', 1, 'İhale Stoğu', '500 ml', 26_000], ['S0301', 'Emanet Baskı Klişesi', 2, 'Klişe', 'Kutu', 210]],
    sellers: { T: ['Kuzeyışık İlaç Hammaddeleri A.Ş.', 'Onyedi Medikal San. A.Ş.', 'Çınaraltı Cam ve Ambalaj A.Ş.', 'Beyazdere Karton Ltd. Şti.'], I: ['Vetreria Vallechiara S.p.A.'], E: ['Inhaladores Valdeluna S.L.'], A: ['Rheinblick Pharma GmbH'], F: ['Laboratoires du Val Clair SAS'], P: ['Zielony Most Medyczny Sp. z o.o.'], K: ['Hanbit Diagnostics Co.'], C: ['Yunlan Medical Co. Ltd.'], H: ['Suryodaya Pharma Pvt. Ltd.'] },
  },
};

const rowsOf = (text) => text.trim().split('\n').map((line) => line.split('|').map((x) => x.trim()));
/** Satır → üreticinin ürün biçimi: [kod, ad, L1, L2, L3, L4, L5, $, menşeler, hacim çarpanı] */
const product = (l1) => ([code, name, l2, l3, l4, l5, usd, from, amount]) => {
  // Hedef stok (bin birim): mamulde yıllık cironun karşılığı olan miktarın beşte biri, hammaddede satırda yazan
  const k = amount ? (amount[0] === '=' ? Number(amount.slice(1)) : (Number(amount) / Number(usd)) * 4.2) : 0;
  return [code, name, l1, l2, l3, l4, l5, Number(usd), from.split(' ').map((c) => ORIGIN[c]), k / 1160];
};

function open(s) {
  if (!s) return null;
  const l1 = s.groups.map(([name]) => name);
  return {
    ...s, l1,
    products: s.groups.flatMap(([name, , text]) => rowsOf(text).map(product(name))),
    packs: { ...Object.fromEntries(s.groups.map(([name, packs]) => [name, packs])), ...s.own }, // ambalaj: ana grubun, farklıysa ürün grubunun
    spare: rowsOf(s.spare).map(product('Sarf')), samples: rowsOf(s.samples).map(product('Numune')),
    sellers: Object.fromEntries(Object.entries(s.sellers).map(([c, names]) => [ORIGIN[c], names])),
  };
}
/** Açık setin sektörü; ana sette null */
export const SECTOR = open(SETS[datasetId()]);
export const SET_ID = datasetId();

const word = SECTOR?.word;
/**
 * Miktarın birimi. Ana set ve kiloyla satılan sektörler kg ve ton; ötekiler adet ya da kutu.
 * `word` yazıda, `code` mal kartında, `chart` grafiğin altında; `floor` "stoğu olan ürün" sayılmanın alt sınırı.
 */
export const MEASURE = word
  ? { word, code: word[0].toLocaleUpperCase('tr') + word.slice(1), chart: word, floor: 100, least: `100 ${word}` }
  : { word: 'kg', code: 'KG', chart: 'ton', floor: 1000, least: '1 ton' };
/** Stok Durumu'nun topladığı birimler ve kiloya (ya da adede) çevrimi */
export const MASS = word ? { [MEASURE.code.toLocaleUpperCase('en')]: 1 } : { KG: 1, TON: 1000, MT: 1000, GR: 0.001 };
/** Yaşlandırmaya giren mal kodu ve numune kodu */
export const STOCK_CODE = SECTOR ? new RegExp(`^${SECTOR.letter}[1-9]\\d{3}$`) : /^[123]/;
export const SAMPLE_CODE = SECTOR ? /^N/ : /^T/;
/** Sarf malzemesi */
export const SPARE_CODE = /^S?8\d{4}/;
/** Tarayıcıda sete bağlı kalan her şeyin anahtarı: ana set eski adıyla durur */
export const setKey = (key) => (SECTOR ? `${key}.${SET_ID}` : key);
