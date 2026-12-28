"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { saveSession } from "@/app/session-actions";
import { useNotice } from "@/components/notice";
import { sendHeld } from "@/lib/held-sessions";

/** Saves sessions finished offline, on arrival and when the internet returns. */
export function SendHeldSessions({ scope }: { scope: string }) {
  const notify = useNotice();
  const router = useRouter();

  useEffect(() => {
    const send = async () => {
      // Without browser storage there is nothing waiting to send.
      const count = await sendHeld(scope, saveSession).catch(() => 0);
      if (count === 0) return;
      notify("Your waiting practice session is now saved to your account.");
      // The lobby shows the latest saved session, which has just changed.
      if (window.location.pathname === "/lobby") router.refresh();
    };
    void send();
    window.addEventListener("online", send);
    return () => window.removeEventListener("online", send);
  }, [scope, notify, router]);

  return null;
}
