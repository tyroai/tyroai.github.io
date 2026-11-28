/** Yükleniyor iskeleti: içerik gelene dek yer tutar (HIG › Loading: hemen bir şey göster). */
export function Skeleton({ height = "10rem", className }) {
  return <div aria-hidden="true" className={`cbot-skel${className ? ` ${className}` : ""}`} style={{ height }} />
}
