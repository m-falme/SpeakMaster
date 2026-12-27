import Link from "next/link";

export function Brand({ href }: { href: "/" | "/lobby" }) {
  return (
    <Link className="brand" href={href}>
      <span className="brand-mark">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          aria-hidden="true"
        >
          <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16" />
          <path d="M9 21V9l6-2v14" />
          <circle cx="13" cy="13" r="0.9" fill="currentColor" />
        </svg>
      </span>
      SpeakMaster
    </Link>
  );
}
