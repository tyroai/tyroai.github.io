/** Durum noktası + metin (renk tek başına taşımaz: metin her zaman yanında). `tone`: ok · error · static · none. */
export function Status({ tone = "none", children }) {
  return (
    <span className="cbot-status" data-tone={tone}>
      {children}
    </span>
  )
}
