<a href="https://tyroai.github.io"><img src=".github/images/vitrin.jpg" alt="tyro: yedi uygulama, tek ışık" /></a>

# tyro

Yedi uygulama, tek ışık: **[tyroai.github.io](https://tyroai.github.io)**

<table>
  <tr>
    <td width="33%"><a href="https://tyroai.github.io"><img src="demo/overlay/public/share/ai.jpg" alt="tyro ai" /></a></td>
    <td width="33%"><a href="https://tyroai.github.io/tyroforecast/"><img src="demo/overlay/public/share/forecast.jpg" alt="tyro Forecast" /></a></td>
    <td width="33%"><a href="https://tyroai.github.io/tyroproject/"><img src="demo/overlay/public/share/project.jpg" alt="tyro Project" /></a></td>
  </tr>
  <tr>
    <td><b>tyro ai</b><br>Günün, ekibin ve TYRO tek ekranda</td>
    <td><b>tyro Forecast</b><br>Satışın ufku ve senaryolar</td>
    <td><b>tyro Project</b><br>Ekip, proje ve zaman tek tezgâhta</td>
  </tr>
  <tr>
    <td><a href="https://tyroai.github.io/tyrosign/"><img src="demo/overlay/public/share/sign.jpg" alt="tyro Sign" /></a></td>
    <td><a href="https://tyroai.github.io/tyrofranchise/"><img src="demo/overlay/public/share/franchise.jpg" alt="tyro Franchise" /></a></td>
    <td><a href="https://tyroai.github.io/tyrotrade/"><img src="demo/overlay/public/share/trade.jpg" alt="tyro Trade" /></a></td>
  </tr>
  <tr>
    <td><b>tyro Sign</b><br>İmza, kartvizit, sosyal görsel</td>
    <td><b>tyro Franchise</b><br>Bayi ağı, yenileme, hakediş</td>
    <td><b>tyro Trade</b><br>Seferler ve kâr zarar</td>
  </tr>
  <tr>
    <td><a href="https://tyroai.github.io/tyrostock/"><img src="demo/overlay/public/share/stock.jpg" alt="tyro Stock" /></a></td>
    <td colspan="2" rowspan="2"><b>Her şey tarayıcıda çalışır.</b> Sunucu yok, giriş yok, hiçbir kurum sistemine bağlantı yok.<br><br>Kişiler, firmalar, rakamlar ve içerik uydurmadır; gerçek bir şirket, kişi ya da sistemle ilgisi yoktur. Tarihler açıldığı güne göre üretilir, demo her gün bugünü gösterir.</td>
  </tr>
  <tr>
    <td><b>tyro Stock</b><br>Stok yaşı ve depo riski</td>
  </tr>
</table>

**[tyro admin](https://tyroai.github.io/tyroadmin/)**, bütün uygulamaların yönetim paneli: kullanıcı, yetki, oturum, hata, organizasyon ve
ayarlar. Her uygulamada kişi menüsünden açılır; burada kapatılan uygulama gerçekten kapanır (yalnız bu tarayıcıda).

## Veri setleri

Her uygulamada üst şeritteki veri seti düğmesi sektörü değiştirir, seçim ortaktır; kişi ve şirket aynı kalır, müşteriler, ürünler, takvim
ve posta sektöre uyar.

[karma](https://tyroai.github.io/?set=ana) ·
[beyaz eşya](https://tyroai.github.io/?set=beyaz-esya) ·
[teknoloji](https://tyroai.github.io/?set=teknoloji) ·
[tarım](https://tyroai.github.io/?set=tarim) ·
[otomotiv](https://tyroai.github.io/?set=otomotiv) ·
[gıda ve içecek](https://tyroai.github.io/?set=gida-icecek) ·
[sağlık ve ilaç](https://tyroai.github.io/?set=saglik)

## Çalıştırma

```bash
npm install
npm run dev                                          # ana uygulama
npx vite -c demo/apps/tyroforecast/vite.config.mjs   # bir alt uygulama
npm run build                                        # hepsi, dist/ altına
npm run scan                                         # sızıntı denetimi
```

## Depo

| Yol | İçerik |
|---|---|
| `packages/tyro-ui` | Ortak tasarım dili ve bileşenler ([TASARIM.md](packages/tyro-ui/TASARIM.md)) |
| `packages/tyro-world` | Ortak kurgu dünya: kadro, ofisler, şirketler, ürünler |
| `apps/tyroforecast`, `tyrosign`, `tyroproject`, `tyrofranchise`, `tyroadmin` | Elle yazılmış uygulamalar; kuralları her birinin `KONTRAT.md`'sinde |
| `demo/apps/tyrotrade/home` | tyro Trade'in elle yazılmış anasayfası |
| `demo/` | Ana uygulamanın sahte girişi, sahte arka ucu, veri setleri ve kurgusal içeriği ([KONTRAT.md](demo/KONTRAT.md)) |
| `src/`, `public/`, `index.html`, `apps/tyrotrade`, `apps/tyrostock` | **Üretilmiştir**, elle düzenlenmez (`npm run sync`, `npm run sync:app -- <ad>`) |

Microsoft Graph, Dataverse ve Copilot çağrıları tarayıcıda yakalanır ve kurgu veriden yanıtlanır. Dışarı çıkan yalnız
anahtarsız, herkese açık kaynaklardır: radyo ([Radio Browser](https://www.radio-browser.info)) ve kurlar
([Truncgil](https://finans.truncgil.com), [Frankfurter](https://frankfurter.dev), CFTC). Ulaşılamazsa kurgusal rakam gelir.

## Görseller ve lisans

Gönderi, portre ve hava fotoğrafları telifsiz [Unsplash](https://unsplash.com/license) ve
[Imageory](https://imageory.in) görselleridir; kaynakları yanlarındaki `CREDITS.md` dosyalarında. Kod MIT, bkz.
[LICENSE](LICENSE).
