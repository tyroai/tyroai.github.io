
export function TeamsGlyph({ className, strokeWidth = 1.8 }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      <rect x="2.75" y="6.25" width="12" height="12" rx="3" />
      <path d="M6 10h5.5M8.75 10v5" />
      <circle cx="18.25" cy="6" r="2" />
      <path d="M16.75 10.5h3.75a1.5 1.5 0 0 1 1.5 1.5v2.5a3.25 3.25 0 0 1-5.25 2.6" />
    </svg>
  )
}

export function TeamsLogo({ className }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <circle cx="19.4" cy="6.1" r="2.5" fill="#5059C9" />
      <path
        d="M16.9 10.4h5.5c.33 0 .6.27.6.6v4.2a3.35 3.35 0 0 1-6.7 0v-4.2c0-.33.27-.6.6-.6Z"
        fill="#5059C9"
      />
      <circle cx="13" cy="4.6" r="3.2" fill="#7B83EB" />
      <path
        d="M8.7 9.6h8.6c.36 0 .65.3.6.66-.35 3.05-1.6 5.35-3.15 6.6-.85.7-1.75 1.02-2.5 1.02-.42 0-.86-.1-1.3-.3V10.9c0-.72-.58-1.3-1.3-1.3H8.7Z"
        fill="#7B83EB"
      />
      <rect x="1" y="5.4" width="12.4" height="13.2" rx="1.6" fill="#4B53BC" />
      <path d="M11 9.35H8.2v6.6H6.2v-6.6H3.4V7.6H11v1.75Z" fill="#fff" />
    </svg>
  )
}
