/**
 * ŞİRKETLER — demo: Hakkımızda (`/about`) ve Ekibimiz kartlarındaki şirket satırı.
 * Tamamen kurgusal; rakamlar ve adresler uydurma.
 */
export const COMPANIES = [
  {
    id: "tyro",
    name: "TYRO Tech",
    role: "parent",
    url: "https://www.tyrotech.example/",
    facts: [
      { id: "founded", value: "2009" },
      { id: "facilities", value: "6" },
      { id: "sourcing", value: "18" },
      { id: "customers", value: "25+" },
    ],
  },
  {
    id: "tyrotech",
    name: "TYRO Tech Labs",
    role: "affiliate",
    parent: "tyro",
    url: "https://www.tyrotech.example/labs",
    focus: ["digital", "supplyChain", "ai"],
  },
]
