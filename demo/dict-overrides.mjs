// Sözlük (strings.<dil>.js) değer geçersiz kılmaları: Hakkımızda ve Ekibimiz sayfalarının gerçek
// şirket tanıtımı yerine kurgusal metin. Anahtarlar DÖNÜŞÜMDEN SONRAKİ adlarıyla yazılır.
// replace: var olan anahtarın değeri (yoksa uyarı) · drop: anahtarı sil · add: sona yeni anahtar ekle.

const tr = {
  replace: {
    "launcher.title": "tyro ai",
    "dashboard.hero.eyebrow": "tyro ai",
    "launcher.aiApps.subtitle": "Yapay zekâ destekli iş uygulamaları",
    "about.lead":
      "tyro ai, kurgusal bir şirket olan TYRO Tech'in yapay zekâ çalışma alanı. Bu site bir demodur: görünen kişilerin, kurumların ve rakamların tamamı kurgusaldır.",
    "about.tyro.desc":
      "Boyadan yalıtıma, lojistikten denizciliğe uzanan kurgusal bir şirketler grubu. Adı, tesisleri ve rakamları yalnızca ekranlar yaşasın diye uyduruldu.",
    "about.tyro.quote": "Doğru bilgiyi, doğru zamanda, doğru kişiye ulaştırmak.",
    "about.tyrotech.desc":
      "TYRO Tech, grubun yazılım şirketi: tyro ailesini tasarlar ve geliştirir. Satış, bayi, stok, proje ve ticaret ekipleri aynı ışığın altında çalışır (hepsi kurgusal).",
    "about.tyrotech.quote":
      "Teknolojiyi gösteriş için değil, ekiplerin işini kolaylaştırmak için kuruyoruz.",
    "about.fact.facilities": "Tesis ve liman",
    "about.fact.sourcing": "Ülkeden tedarik",
    "about.fact.customers": "Ülkede müşteri",
    "about.teamCta.desc": "tyro'yu tasarlayan ve geliştiren (kurgusal) ekip.",
    "about.source": "Tüm şirket bilgileri ve rakamlar kurgusaldır:",
    "team.subtitle": "TYRO Tech'te tyro'yu tasarlayan ve geliştiren kurgusal ekip.",
  },
  drop: [
    "team.member.cenk.role",
    "team.member.cenk.bio",
    "team.member.pinar.role",
    "team.member.pinar.bio",
  ],
  add: {
    "spotlight.group.apps": "Uygulamalar",
    "team.member.deniz.role": "Ürün Yöneticisi",
    "team.member.deniz.bio":
      "tyro'nun ürün yönünü belirliyor; satış ve operasyon ekipleriyle birlikte çalışıyor.",
    "team.member.elif.role": "Yapay Zekâ Mühendisi",
    "team.member.elif.bio":
      "TYRO'nun asistanlarını ve yapay zekâ servislerini geliştiriyor.",
  },
}

const en = {
  replace: {
    "launcher.title": "tyro ai",
    "dashboard.hero.eyebrow": "tyro ai",
    "about.lead":
      "tyro ai is the AI workspace of TYRO Tech, a fictional company. This site is a demo: every person, company and figure you see is made up.",
    "about.tyro.desc":
      "A fictional group of companies, from paint and insulation to logistics and shipping. Its name, plants and figures exist only to bring the screens to life.",
    "about.tyro.quote": "Getting the right information to the right person at the right time.",
    "about.tyrotech.desc":
      "TYRO Tech is the group's software company: it designs and builds the tyro family, so sales, dealer, stock, project and trade teams work under the same light (all fictional).",
    "about.tyrotech.quote":
      "We build technology to make teams' work easier, not to show off.",
    "about.fact.facilities": "Plants and ports",
    "about.fact.sourcing": "Sourcing countries",
    "about.fact.customers": "Countries with customers",
    "about.teamCta.desc": "The (fictional) team that designs and builds tyro.",
    "about.source": "All company details and figures are fictional:",
    "team.subtitle": "The fictional team at TYRO Tech that designs and builds tyro.",
  },
  drop: tr.drop,
  add: {
    "spotlight.group.apps": "Apps",
    "team.member.deniz.role": "Product Manager",
    "team.member.deniz.bio":
      "Sets the product direction for tyro, working with sales and operations teams.",
    "team.member.elif.role": "AI Engineer",
    "team.member.elif.bio": "Builds TYRO's assistants and AI services.",
  },
}

export const DICT_OVERRIDES = {
  tr,
  en,
  // RU ve AR demo sayfalarında İngilizce metin gösterilir.
  ru: en,
  ar: en,
}
