/**
 * SIKIŞTIRMASIZ ZIP YAZICI — OOXML paketleri için.
 *
 * ─── NEDEN KENDİ YAZICIMIZ ───────────────────────────────────────────────
 *
 * `.pptx` bir ZIP'tir. Bunun için bir kütüphane eklemek (pptxgenjs ~1 MB)
 * yalnızca "Sunum"a basan kullanıcı için inen bir parça bile olsa
 * `route-chunks` bütçesini zorlardı; oysa ihtiyacımız olan tek şey ZIP'in
 * en basit hâli.
 *
 * ⚠️ SIKIŞTIRMA YOK (method 0 = stored) ve bu bilinçli: DEFLATE'i elle
 * yazmak yüzlerce satır ve gerçek bir hata riski. PowerPoint, Keynote ve
 * Google Slides sıkıştırılmamış OOXML paketlerini sorunsuz açıyor. Bedeli
 * dosya boyutu — bir sunum için birkaç yüz KB, e-postayla taşınır.
 *
 * ⚠️ TARİH SABİT. `Date.now()` kullanılmıyor: aynı veriden üretilen iki
 * dosya BİREBİR aynı olsun (fark alınabilsin, önbelleklenebilsin) ve
 * çıktı zaman damgasına göre değişmesin.
 */

export interface ZipEntry {
  /** Paket içindeki yol — "ppt/slides/slide1.xml". */
  path: string;
  /** Dosya içeriği; metin UTF-8 olarak kodlanır. */
  data: string | Uint8Array;
}

/* CRC-32 (IEEE 802.3) — ZIP başlığının istediği sağlama. Tablo bir kez
   kurulur; 25 parçalık bir paket için maliyeti ölçülemez. */
let CRC_TABLE: Uint32Array | null = null;
function crcTable(): Uint32Array {
  if (CRC_TABLE) return CRC_TABLE;
  const t = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[i] = c >>> 0;
  }
  CRC_TABLE = t;
  return t;
}

function crc32(bytes: Uint8Array): number {
  const t = crcTable();
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) c = t[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const enc = new TextEncoder();

/** Sabit zaman damgası — 2020-01-01 00:00, MS-DOS biçiminde. */
const DOS_TIME = 0;
const DOS_DATE = ((2020 - 1980) << 9) | (1 << 5) | 1;

export function buildZip(entries: readonly ZipEntry[]): Blob {
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;

  for (const e of entries) {
    const name = enc.encode(e.path);
    const data = typeof e.data === "string" ? enc.encode(e.data) : e.data;
    const crc = crc32(data);

    // Yerel dosya başlığı
    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); // imza
    lv.setUint16(4, 20, true); // sürüm
    lv.setUint16(6, 0, true); // bayrak
    lv.setUint16(8, 0, true); // yöntem: stored
    lv.setUint16(10, DOS_TIME, true);
    lv.setUint16(12, DOS_DATE, true);
    lv.setUint32(14, crc, true);
    lv.setUint32(18, data.length, true); // sıkıştırılmış boy
    lv.setUint32(22, data.length, true); // ham boy
    lv.setUint16(26, name.length, true);
    lv.setUint16(28, 0, true); // ek alan yok
    local.set(name, 30);

    chunks.push(local, data);

    // Merkezi dizin girdisi
    const cd = new Uint8Array(46 + name.length);
    const cv = new DataView(cd.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true); // üreten sürüm
    cv.setUint16(6, 20, true); // gereken sürüm
    cv.setUint16(8, 0, true);
    cv.setUint16(10, 0, true);
    cv.setUint16(12, DOS_TIME, true);
    cv.setUint16(14, DOS_DATE, true);
    cv.setUint32(16, crc, true);
    cv.setUint32(20, data.length, true);
    cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true);
    cv.setUint32(42, offset, true); // yerel başlığın konumu
    cd.set(name, 46);
    central.push(cd);

    offset += local.length + data.length;
  }

  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, centralSize, true);
  ev.setUint32(16, offset, true);

  /* `Uint8Array<ArrayBufferLike>` TS'in BlobPart'ına doğrudan uymuyor
     (lib.dom bunu `ArrayBuffer` ile sınırlıyor); parçalar tek bir tampona
     kopyalanıyor — hem tip sorunu biter hem Blob tek parçadan kurulur. */
  const parts = [...chunks, ...central, end];
  const total = parts.reduce((n2, c) => n2 + c.length, 0);
  const out = new Uint8Array(total);
  let at = 0;
  for (const c of parts) {
    out.set(c, at);
    at += c.length;
  }
  return new Blob([out], {
    type: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  });
}
