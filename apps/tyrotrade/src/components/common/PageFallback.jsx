/** Tembel bir sayfa parçası inerken kabuk çökmesin diye yüksekliği tutan yer tutucu. */
export function PageFallback() {
  return (
    <div
      aria-hidden="true"
      className="m-4 h-[calc(100%-2rem)] animate-pulse rounded-xl bg-muted/30"
    />
  )
}
