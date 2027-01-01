export function severityTone(severity) {
  return severity >= 3
    ? {
        badge: "bg-pl-neg/12 text-pl-neg",
        tile: "bg-pl-neg/10 text-pl-neg ring-pl-neg/20",
        spine: "bg-pl-neg",
      }
    : {
        badge: "bg-warning/15 text-warning",
        tile: "bg-warning/12 text-warning ring-warning/20",
        spine: "bg-warning",
      }
}
