/** The two kinds of feedback each have one icon, so they are never confused. */

export function MeasuredIcon() {
  return (
    <Icon>
      <path d="M3 12h2l2-6 3 12 3-9 2 5 2-2h4" />
    </Icon>
  );
}

export function CoachingIcon() {
  return (
    <Icon>
      <path d="M4 4h12l4 4v12H4z" />
      <path d="M8 11h8M8 15h6" />
    </Icon>
  );
}

function Icon({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width="1.2em"
      height="1.2em"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}
