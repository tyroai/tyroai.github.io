# Posta görselleri

Buradaki dosyalar YALNIZCA e-posta gövdesine **gömülü ek (cid)** olarak
gider — sayfada hiçbir yerde çizilmezler.

⚠️ **NEDEN DOSYA, SVG DEĞİL.** Outlook'un masaüstü istemcisi (Word motoru)
SVG çizmiyor, Gmail de gövdeye giren SVG'yi atıyor. Kalan tek güvenilir yol
PNG'yi ekin KENDİSİ olarak yollayıp `<img src="cid:…">` ile göstermek —
Outlook imzalarının yaptığı şeyin aynısı.

⚠️ **UZAK ADRES KULLANILMAZ.** `https://…/mail/tyro-working.png` yazmak
klasik okundu-bilgisi sayılır ve Outlook varsayılan olarak engeller; kutuda
kırık bir kutu kalırdı. Dosya `public/` altında duruyor ama postaya adresi
değil BAYTLARI gidiyor (gönderim anında aynı kökten okunup base64'e
çevriliyor).

⚠️ **PAKETE BİNMEZ.** Base64 bir sabit olarak koda gömülseydi Bildirimler
rota parçası ~35 KB şişerdi; burada duran dosya yalnız gönderim anında
okunuyor. Servis çalışanının ön belleğine giriyor (`npm run budget` →
`precache`).

## tyro-working.png

Uygulamanın kendi maskotu, **"Çalışıyor"** (`working`) durumunda,
Ocean Breeze v2 paletiyle. 128×137 (postada 64 px genişlikte çizilir,
yani 2×).

Yeniden üretmek için (maskotun kendi çizicisinden, elle çizim YOK):

```js
import { renderMascot } from "../../src/components/brand/mascot/mascot.mjs"
const svg = renderMascot({ state: "working", palette: "ocean-breeze-v2", mesh: true, id: "mail" })
```

sonra SVG'yi 128 px genişlikte bir sayfaya koyup saydam zeminle ekran
görüntüsü al (`--default-background-color=00000000`).
