// Koyu zeminde logonun küresi: gövde bir tık açılır, kenarı harf kalınlığına yakın bir halkaya döner. Küçük boyda
// (18 px) "o" harfi kaybolmasın diye; gözler ve iç ışık aynı kalır.
export const ORB_DARK = { "--tyro-b0": "#77778c", "--tyro-b1": "#40404e", "--tyro-b2": "#22222b", "--tyro-b3": "#101016" }
export const RING = { grow: 1, width: 13, opacity: 0.9 }
// Ürün adı yoksa küre kutunun sağ kenarına dayanır; halka kesilmesin diye bırakılan pay
export const RING_PAD = RING.grow + RING.width / 2 + 0.5
