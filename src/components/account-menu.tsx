"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { logOut } from "@/app/actions";
import { initials } from "@/lib/rooms";

export type Account = { name: string | null; email: string | null };

export function AccountMenu({ account }: { account: Account | null }) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: PointerEvent) {
      if (!menu.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div className="account" ref={menu}>
      <button
        ref={button}
        type="button"
        className="avatar"
        aria-label={account ? "Your account" : "Account, not logged in"}
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {account ? initials(account.name ?? account.email ?? "") : <GuestIcon />}
      </button>

      {open && account && (
        <div className="account-panel">
          <p>
            {account.name && <strong>{account.name}</strong>}
            {account.email}
          </p>
          <form action={logOut}>
            <button type="submit" className="btn btn-secondary btn-small btn-wide">
              Sign Out
            </button>
          </form>
        </div>
      )}

      {open && !account && (
        <div className="account-panel">
          <p>
            <strong>You are browsing as a guest</strong>
            Nothing here is saved to an account.
          </p>
          <Link className="btn btn-primary btn-small" href="/login">
            Log In
          </Link>
          <Link className="btn btn-secondary btn-small" href="/signup">
            Create Account
          </Link>
        </div>
      )}
    </div>
  );
}

function GuestIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="8" r="4" />
      <path d="M4.5 20.5c1-4 4-6 7.5-6s6.5 2 7.5 6" />
    </svg>
  );
}
