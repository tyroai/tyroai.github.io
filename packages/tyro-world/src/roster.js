// Kurgusal organizasyon: bütün tyro uygulamalarında AYNI kişiler. Ana uygulamanın kadrosu (`demo/org.js`) bu listenin
// bir bölümüdür; ad, unvan, telefon, şehir ve yönetici yalnız buradan okunur. Resim içermez (betikler de okur); `ME.photo`
// people.js'te eklenir. Kişilerin tamamı uydurmadır.

const ascii = (s) => s.toLocaleLowerCase("tr").replace(/ç/g, "c").replace(/ğ/g, "g").replace(/ı/g, "i").replace(/ö/g, "o").replace(/ş/g, "s").replace(/ü/g, "u")
let n = 0
const p = (name, title, dept, boss = null, city = "İstanbul", since = "2021-03", extra = {}) => {
  n += 1
  const [first, ...rest] = name.split(" ")
  return { id: `k${n}`, name, first, last: rest.join(" "), role: title, dept, boss, city, since, mail: `${ascii(first)}.${ascii(rest.join(""))}@tyrotech.example`, phone: `+90 555 010 ${String(20 + n).slice(-2)} ${String(10 + n * 7).slice(-2)}`, ...extra }
}
/** Demo kullanıcısı */
export const ME = p("Ömer Gümüş", "Satış Yöneticisi", "Satış", "Selin Aydın", "İstanbul", "2019-05", { roleEn: "Sales Manager", phone: "+90 555 010 20 30", office: "+90 212 010 20 30" })

export const PEOPLE = [
  ME,
  p("Haluk Erim", "Genel Müdür", "Yönetim", null, "İstanbul", "2016-01"),
  p("Selin Aydın", "Satış Direktörü", "Satış", "Haluk Erim", "İstanbul", "2017-09"),
  p("Zeynep Acar", "Kurumsal Satış Uzmanı", "Satış", "Ömer Gümüş", "İstanbul", "2020-02"),
  p("Kaan Özdemir", "Bölge Satış Temsilcisi", "Satış", "Ömer Gümüş", "İzmir", "2021-06"),
  p("Derya Çelik", "Satış Operasyon Uzmanı", "Satış", "Ömer Gümüş", "İstanbul", "2018-11"),
  p("Onur Polat", "Kanal Satış Uzmanı", "Satış", "Ömer Gümüş", "Ankara", "2022-01"),
  p("Gizem Tunç", "Müşteri İlişkileri Uzmanı", "Satış", "Ömer Gümüş", "İstanbul", "2020-08"),
  p("Can Yıldız", "Finans Müdürü", "Finans", "Haluk Erim", "İstanbul", "2017-04"),
  p("Mert Aksoy", "Operasyon Müdürü", "Operasyon", "Haluk Erim", "Kocaeli", "2018-02"),
  p("Emre Şahin", "Pazarlama Müdürü", "Pazarlama", "Haluk Erim", "İstanbul", "2019-10"),
  p("Ayşe Demir", "İnsan Kaynakları Uzmanı", "İnsan Kaynakları", "Neslihan Duran", "İstanbul", "2020-03"),
  p("Deniz Arslan", "Ürün Yöneticisi", "Ürün", "Haluk Erim", "İstanbul", "2018-06"),
  p("Elif Kaya", "Yapay Zekâ Mühendisi", "Ürün", "Deniz Arslan", "İstanbul", "2021-09"),
  p("Tuna Erdoğan", "Bölge Satış Müdürü", "Satış", "Selin Aydın", "Ankara", "2018-07"),
  p("Melis Sarıçam", "Satış Analisti", "Satış", "Selin Aydın", "İstanbul", "2022-05"),
  p("Pelin Kocabaş", "Finans Uzmanı", "Finans", "Can Yıldız", "İstanbul", "2021-01"),
  p("Barış Taşkın", "Lojistik Uzmanı", "Operasyon", "Mert Aksoy", "Kocaeli", "2019-08"),
  p("Seda Önal", "Tedarik Planlama Uzmanı", "Operasyon", "Mert Aksoy", "Kocaeli", "2020-11"),
  p("Cansu Bilgin", "Dijital Pazarlama Uzmanı", "Pazarlama", "Emre Şahin", "İstanbul", "2022-03"),
  p("Yiğit Kaplan", "Marka Uzmanı", "Pazarlama", "Emre Şahin", "İstanbul", "2021-10"),
  p("Neslihan Duran", "İK İş Ortağı", "İnsan Kaynakları", "Haluk Erim", "İstanbul", "2018-01"),
  p("Alper Güler", "Hukuk Müşaviri", "Hukuk", "Haluk Erim", "İstanbul", "2019-02"),
  p("Tolga Ergin", "BT Altyapı Yöneticisi", "BT", "Haluk Erim", "İstanbul", "2017-11"),
  p("Cem Sönmez", "BT Destek Uzmanı", "BT", "Tolga Ergin", "İstanbul", "2021-04"),
  p("Elvan Gür", "BT Destek Uzmanı", "BT", "Tolga Ergin", "Kayseri", "2022-09"),
  p("Gökhan Yurt", "BT Destek Uzmanı", "BT", "Tolga Ergin", "Kocaeli", "2020-06"),
  p("Defne Aras", "Veri Bilimci", "Ürün", "Deniz Arslan", "İstanbul", "2022-02"),
  p("Arda Tekin", "Kıdemli Yazılım Geliştirici", "BT", "Tolga Ergin", "İstanbul", "2018-09"),
  p("Buse Karaca", "Arayüz Geliştirici", "BT", "Tolga Ergin", "İzmir", "2021-11"),
  p("Kerem Altın", "Veri Mühendisi", "BT", "Tolga Ergin", "İstanbul", "2020-05"),
  p("Nazlı Uçar", "İş Analisti", "BT", "Tolga Ergin", "İstanbul", "2019-07"),
  p("Volkan Seren", "ERP Danışmanı", "BT", "Tolga Ergin", "Kayseri", "2018-04"),
  p("İpek Doruk", "Test Mühendisi", "BT", "Tolga Ergin", "İzmir", "2022-06"),
  p("Sarp Ünal", "Sistem Mimarı", "BT", "Tolga Ergin", "İstanbul", "2017-10"),
  p("Ece Boran", "Ürün Tasarımcısı", "Ürün", "Deniz Arslan", "İstanbul", "2021-02"),
  p("Koray Tan", "Makine Öğrenmesi Mühendisi", "Ürün", "Deniz Arslan", "Ankara", "2022-10"),
  p("Lara Yalın", "Ürün Analisti", "Ürün", "Deniz Arslan", "İstanbul", "2023-01"),
  p("Hakan Soylu", "Bölge Satış Müdürü", "Satış", "Selin Aydın", "İzmir", "2018-12"),
  p("Begüm Ateş", "Kilit Müşteri Yöneticisi", "Satış", "Selin Aydın", "İstanbul", "2020-09"),
  p("Umut Keskin", "Bölge Satış Temsilcisi", "Satış", "Tuna Erdoğan", "Kayseri", "2021-08"),
  p("Sinem Varol", "Bölge Satış Temsilcisi", "Satış", "Tuna Erdoğan", "Samsun", "2022-04"),
  p("Rıza Dinç", "Bölge Satış Temsilcisi", "Satış", "Hakan Soylu", "Antalya", "2019-11"),
  p("Aslı Tuncer", "Bölge Satış Temsilcisi", "Satış", "Hakan Soylu", "Bursa", "2020-12"),
  p("Ferit Gökçe", "Bölge Satış Temsilcisi", "Satış", "Tuna Erdoğan", "Gaziantep", "2021-05"),
  p("Meltem Oral", "Muhasebe Uzmanı", "Finans", "Can Yıldız", "İstanbul", "2019-03"),
  p("Serdar Bulut", "Hazine Uzmanı", "Finans", "Can Yıldız", "İstanbul", "2020-10"),
  p("Yasemin Koru", "Bütçe ve Raporlama Uzmanı", "Finans", "Can Yıldız", "İstanbul", "2021-07"),
  p("Okan Tezel", "Tahsilat Uzmanı", "Finans", "Can Yıldız", "Ankara", "2022-08"),
  p("Figen Aksu", "Üretim Planlama Şefi", "Operasyon", "Mert Aksoy", "Manisa", "2018-03"),
  p("Levent Baykal", "Depo Müdürü", "Operasyon", "Mert Aksoy", "Kocaeli", "2017-06"),
  p("Nehir Sağlam", "Kalite Uzmanı", "Operasyon", "Mert Aksoy", "Kayseri", "2021-12"),
  p("Oğuz Yaman", "Bakım Mühendisi", "Operasyon", "Mert Aksoy", "Düzce", "2019-04"),
  p("Tülin Erez", "Satın Alma Uzmanı", "Operasyon", "Mert Aksoy", "Kocaeli", "2020-07"),
  p("Berk Aydıner", "Sevkiyat Sorumlusu", "Operasyon", "Levent Baykal", "Manisa", "2022-11"),
  p("Pınar Ilgaz", "İç İletişim Uzmanı", "Pazarlama", "Emre Şahin", "İstanbul", "2020-04"),
  p("Kaya Deren", "Etkinlik Uzmanı", "Pazarlama", "Emre Şahin", "İstanbul", "2022-07"),
  p("Selma Öz", "İçerik Editörü", "Pazarlama", "Emre Şahin", "İzmir", "2021-03"),
  p("Tarık Subaşı", "Bordro Uzmanı", "İnsan Kaynakları", "Neslihan Duran", "İstanbul", "2019-09"),
  p("Gülce Mert", "Yetenek Kazanımı Uzmanı", "İnsan Kaynakları", "Neslihan Duran", "İstanbul", "2022-12"),
  p("Ilgın Şen", "Eğitim Uzmanı", "İnsan Kaynakları", "Neslihan Duran", "İstanbul", "2023-02"),
  p("Devrim Kutlu", "Sözleşme Uzmanı", "Hukuk", "Alper Güler", "İstanbul", "2021-06"),
  p("Rüya Çetin", "Uyum Uzmanı", "Hukuk", "Alper Güler", "İstanbul", "2022-01"),
  p("Poyraz Eren", "Bayi Geliştirme Müdürü", "Bayi Ağı", "Selin Aydın", "İstanbul", "2019-01"),
  p("Hande Sezer", "Bayi Temsilcisi", "Bayi Ağı", "Poyraz Eren", "İstanbul", "2020-06"),
  p("Doruk Ayan", "Bayi Temsilcisi", "Bayi Ağı", "Poyraz Eren", "Ankara", "2021-02"),
  p("Esra Koçak", "Bayi Temsilcisi", "Bayi Ağı", "Poyraz Eren", "İzmir", "2021-09"),
  p("Mete Aslan", "Bayi Temsilcisi", "Bayi Ağı", "Poyraz Eren", "Adana", "2022-03"),
  p("Naz Güven", "Bayi Eğitim Uzmanı", "Bayi Ağı", "Poyraz Eren", "İstanbul", "2022-10"),
  p("Tamer Olgun", "Hakediş Uzmanı", "Bayi Ağı", "Poyraz Eren", "İstanbul", "2020-01"),
  p("Sıla Baran", "Müşteri Başarı Uzmanı", "Bayi Ağı", "Poyraz Eren", "Bursa", "2023-03"),
  p("Eren Yavuz", "Saha Destek Uzmanı", "BT", "Tolga Ergin", "Ankara", "2021-10"),
]
export const DEPTS = [...new Set(PEOPLE.map((x) => x.dept))]
const byN = new Map(PEOPLE.map((x) => [x.name, x])), byI = new Map(PEOPLE.map((x) => [x.id, x]))
export const person = (nameOrId) => byN.get(nameOrId) ?? byI.get(nameOrId) ?? null
export const reportsOf = (name) => PEOPLE.filter((x) => x.boss === name)
