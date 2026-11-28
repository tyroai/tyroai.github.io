/**
 * `@hugeicons/core-free-icons/<IconAdı>` derin importlarının tipi.
 *
 * Paket ikon başına modül DAĞITIYOR (`dist/esm/<Ad>.js`) ama ikon başına tip
 * DOSYASI üretmiyor: `dist/types/` içinde yalnızca `index.d.ts` var. Bu yüzden
 * derin import TS7016 ile "örtük any" sayılıyordu.
 *
 * Şekil, paketin kendi `IconSvgObject`'inin aynısıdır; onu kopyalamak zorundayız
 * çünkü paket o tipi dışa AKTARMIYOR (`index.d.ts` sonundaki export listesinde
 * yalnızca ikon sabitleri var).
 *
 * Neden derin import: barrel'ı içeri almak 12.920 ikonun tamamını bundle'a
 * sokuyor (bkz. `src/lib/iconRegistry.js`).
 */
declare module "@hugeicons/core-free-icons/*" {
  const icon:
    | [string, { [key: string]: string | number }][]
    | readonly (readonly [string, { readonly [key: string]: string | number }])[]
  export default icon
}
