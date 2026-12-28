"use client";

import { useEffect } from "react";
import { saveSession } from "@/app/session-actions";
import { useNotice } from "@/components/notice";
import { sendHeld } from "@/lib/held-sessions";

/** Saves sessions finished offline, on arrival and when the internet returns. */
export function SendHeldSessions({ scope }: { scope: string }) {
  const notify = useNotice();

  useEffect(() => {
    const send = async () => {
      // Without browser storage there is nothing waiting to send.
      const count = await sendHeld(scope, saveSession).catch(() => 0);
      if (count > 0) notify("Your waiting practice session is now saved to your account.");
    };
    void send();
    window.addEventListener("online", send);
    return () => window.removeEventListener("online", send);
  }, [scope, notify]);

  return null;
}
