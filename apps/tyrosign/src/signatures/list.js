// İmza koleksiyonu. photo: fotoğraf kullanır · banner: afiş tasarımın parçasıdır (diğerlerinde altına eklenir)
export const SIGNATURES = [
  { id: "cizgi", label: "Çizgi" }, { id: "kunye", label: "Künye" }, { id: "muhur", label: "Mühür" }, { id: "portre", label: "Portre", photo: true },
  { id: "pasaport", label: "Pasaport", photo: true }, { id: "ters", label: "Ters" }, { id: "afis", label: "Afiş", banner: true }, { id: "fisilti", label: "Fısıltı" },
  { id: "manset", label: "Manşet" }, { id: "harf", label: "Harf" },
]
/** Dokunulabilir parçalar: imzada data-part, mercek adresi #/imza/<parça> */
export const PARTS = { name: "Ad", role: "Unvan", company: "Şirket", phone: "Cep", office: "Santral", mail: "E-posta", web: "Web", linkedin: "LinkedIn", address: "Adres", photo: "Fotoğraf", mark: "İşaret", banner: "Afiş" }
