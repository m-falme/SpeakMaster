"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { activeDestination, crumbsFor, DESTINATIONS } from "@/lib/navigation";
import { AccountMenu, type Account } from "./account-menu";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";

export function TopBar({ account }: { account: Account | null }) {
  const pathname = usePathname();
  const active = activeDestination(pathname);
  const crumbs = crumbsFor(pathname);

  return (
    <header className="top-bar">
      <div className="top-bar-left">
        <Brand href="/lobby" />
        {crumbs.length > 0 && (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            <ol>
              {crumbs.map(({ label, href, strong }) => (
                <li key={label}>
                  {href ? <Link href={href}>{label}</Link> : strong ? <strong>{label}</strong> : label}
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>

      <nav className="nav-tabs" aria-label="Main">
        {DESTINATIONS.map(({ label, href }) => (
          <Link
            key={href}
            className="nav-tab"
            href={href}
            aria-current={href === pathname ? "page" : href === active ? "true" : undefined}
          >
            {label}
          </Link>
        ))}
      </nav>

      <div className="top-bar-right">
        <span className="streak-pill">
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M12 3c1 3.5 4.5 5 4.5 9.5a4.5 4.5 0 0 1-9 0c0-2 .8-3.2 1.8-4.3.3 1.2 1 2 1.9 2.3C10.6 8.3 11 5.6 12 3z" />
          </svg>
          <span>
            <span className="mono">0d</span> streak
          </span>
        </span>
        <ThemeToggle />
        <AccountMenu account={account} />
      </div>
    </header>
  );
}
