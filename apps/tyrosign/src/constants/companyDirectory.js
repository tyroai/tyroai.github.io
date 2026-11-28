// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ŞİRKET REHBERİ — DEMO: kurgusal ünvan, web sitesi (.example) ve varsayılan ofis
// Alanlar: legalName, legalDisplay, website, officeId, parentId, relation, linkedin, linkedinLabel
// Grup başları (ad = grup) rehberde parentId taşımaz → kural: holding'in "subsidiary"si.
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const COMPANY_DIRECTORY = {
  'tyro-holding': {
    legalName: 'TYRO Holding Anonim Şirketi',
    website: 'www.tyroholding.example',
    officeId: 'ist-maslak',
  },

  // ── TYRO Tech ──
  'tyro-tech': {
    legalName: 'TYRO Tech Yazılım ve Danışmanlık Hizmetleri Anonim Şirketi',
    legalDisplay: 'TYRO Tech',
    website: 'www.tyrotech.example',
    officeId: 'ist-maslak',
    linkedinLabel: 'tyrotech',
  },
  'tyro-bulut': {
    legalName: 'TYRO Bulut Bilişim Hizmetleri Anonim Şirketi',
    website: 'www.tyrobulut.example',
    officeId: 'ankara',
    parentId: 'tyro-tech', relation: 'affiliate',
  },
  'tyro-danismanlik': {
    legalName: 'TYRO Yönetim Danışmanlığı Limited Şirketi',
    website: 'www.tyrodanismanlik.example',
    officeId: 'ist-kadikoy',
    parentId: 'tyro-tech', relation: 'affiliate',
  },

  // ── TYRO Gıda ──
  'tyro-gida': {
    legalName: 'TYRO Gıda Sanayi ve Ticaret Anonim Şirketi',
    website: 'www.tyrogida.example',
    officeId: 'bursa',
  },
  'tyro-tarim': {
    legalName: 'TYRO Tarım Ürünleri Anonim Şirketi',
    website: 'www.tyrotarim.example',
    officeId: 'konya',
    parentId: 'tyro-gida', relation: 'affiliate',
  },
  'tyro-icecek': {
    legalName: 'TYRO İçecek Üretim Anonim Şirketi',
    website: 'www.tyroicecek.example',
    officeId: 'izmir',
    parentId: 'tyro-gida', relation: 'affiliate',
  },

  // ── TYRO Enerji ──
  'tyro-enerji': {
    legalName: 'TYRO Enerji Yatırımları Anonim Şirketi',
    website: 'www.tyroenerji.example',
    officeId: 'ankara',
  },
  'tyro-gunes': {
    legalName: 'TYRO Güneş Enerjisi Üretim Anonim Şirketi',
    website: 'www.tyrogunes.example',
    officeId: 'konya',
    parentId: 'tyro-enerji', relation: 'affiliate',
  },

  // ── TYRO Lojistik ──
  'tyro-lojistik': {
    legalName: 'TYRO Lojistik ve Taşımacılık Anonim Şirketi',
    website: 'www.tyrolojistik.example',
    officeId: 'mersin',
  },
  'tyro-denizcilik': {
    legalName: 'TYRO Denizcilik ve Liman Hizmetleri Anonim Şirketi',
    website: 'www.tyrodenizcilik.example',
    officeId: 'mersin',
    parentId: 'tyro-lojistik', relation: 'affiliate',
  },
};
