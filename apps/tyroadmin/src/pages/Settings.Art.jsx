// Veri seti çizimleri: her sektör tek çizgiyle (64 × 40)
const A = {
  ana: <><path d="M32 7 52 16 32 25 12 16z" /><path d="m12 22 20 9 20-9M12 28l20 9 20-9" /></>,
  "beyaz-esya": <><rect x="18" y="4" width="28" height="33" rx="4" /><path d="M18 12h28M23 8h5" /><circle cx="32" cy="24" r="8" /><path d="M26 25c3-2.500 5 2 8 .6s2.500-1.200 4-1" /></>,
  teknoloji: <><rect x="21" y="9" width="22" height="22" rx="4" /><rect x="27" y="15" width="10" height="10" rx="2" /><path d="M27 9V4M37 9V4M27 36v-5M37 36v-5M21 15h-5M21 25h-5M48 15h-5M48 25h-5" /></>,
  tarim: <><path d="M32 37V14M32 14c0-4 1.500-7 0-10-1.500 3-3 6 0 10ZM32 21c-5 0-8-3-8-7 5 0 8 3 8 7ZM32 21c5 0 8-3 8-7-5 0-8 3-8 7ZM32 29c-5 0-8-3-8-7 5 0 8 3 8 7ZM32 29c5 0 8-3 8-7-5 0-8 3-8 7Z" /><path d="M10 37h44" /></>,
  otomotiv: <><path d="M9 28v-5c0-2 1.500-3.500 3.500-4L18 17.500l5-7c1-1.300 2.300-2 4-2h12c1.600 0 3 .7 4 2l5.500 7 4.500 1.200c1.800.5 3 2 3 3.800V28a2 2 0 0 1-2 2h-3M9 28a2 2 0 0 0 2 2h4M23 30h18" /><circle cx="19" cy="30" r="4" /><circle cx="45" cy="30" r="4" /><path d="M19 17.500h28M33 9v8.500" /></>,
  "gida-icecek": <><path d="M17 15h20v12a8 8 0 0 1-8 8h-4a8 8 0 0 1-8-8zM37 19h4a4.500 4.500 0 0 1 0 9h-4" /><path d="M23 10c-1.500-2 1.500-3 0-6M31 10c-1.500-2 1.500-3 0-6M13 37h28" /></>,
  saglik: <><path d="M32 35C21 28 14 22 14 14.500 14 9 18 6 22.500 6c4 0 7.500 2.500 9.500 6 2-3.500 5.500-6 9.500-6C46 6 50 9 50 14.500 50 22 43 28 32 35Z" /><path d="M14 20h9l3-5 5 10 3.500-5H42" /></>,
}
export const SetArt = ({ id }) => <svg className="ay-ciz" viewBox="0 0 64 40" aria-hidden="true">{A[id] ?? A.ana}</svg>
