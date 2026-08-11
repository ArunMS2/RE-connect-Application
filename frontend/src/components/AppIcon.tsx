// The app's icon mark. Deliberately NOT the Apple logo — that's a
// registered trademark — but borrows the same design grammar Apple's own
// app icons use: a rounded-square "squircle" container, a soft top-light
// glass highlight, and a single reduced glyph rather than a literal
// illustration. The glyph itself is a signal/connect mark (two linked
// nodes forming an "R") — appropriate for "RE-connect", a field app whose
// whole job is reconnecting a BDM's visit to the business record.
export default function AppIcon({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="rc-bg" x1="0" y1="0" x2="100" y2="100" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4C6EFF" />
          <stop offset="100%" stopColor="#2A44D6" />
        </linearGradient>
        <linearGradient id="rc-gloss" x1="20" y1="8" x2="80" y2="45" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* squircle */}
      <path
        d="M50 2C14 2 2 14 2 50s12 48 48 48 48-12 48-48S86 2 50 2Z"
        fill="url(#rc-bg)"
      />
      <path d="M50 2C14 2 2 14 2 50s12 48 48 48 48-12 48-48S86 2 50 2Z" fill="url(#rc-gloss)" />
      {/* connect-node glyph: two rounded nodes + a signal arc, reading as "R" in negative space */}
      <circle cx="34" cy="64" r="9" fill="#ffffff" />
      <circle cx="64" cy="36" r="9" fill="#ffffff" />
      <path
        d="M39 59 L59 41"
        stroke="#ffffff"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M50 22c10 0 18 8 18 18"
        stroke="#ffffff"
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
        opacity="0.9"
      />
    </svg>
  );
}
