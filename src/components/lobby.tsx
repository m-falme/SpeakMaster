"use client";

import { useState, useSyncExternalStore, type ReactNode } from "react";
import { greetingFor } from "@/lib/greeting";
import { Doors } from "./doors";

const neverChanges = () => () => {};

export function Lobby({ name, children }: { name: string | null; children: ReactNode }) {
  const [guide, setGuide] = useState<string | null>(null);
  // Only the browser knows the local time, so the server uses the usual words.
  const greeting = useSyncExternalStore(
    neverChanges,
    () => greetingFor(new Date().getHours()),
    () => "Good evening",
  );

  return (
    <>
      <div className="lobby-head">
        <div>
          <h1 className="display">
            {greeting}
            {name && `, ${name}`}. Which door are you opening?
          </h1>
          <p>
            {guide ??
              "Interviews are open. The other rooms are coming soon. Hover any door to preview it. Audio and video never leave your browser."}
          </p>
        </div>
        <section className="drill-card" aria-labelledby="drill-title">
          <h2 id="drill-title">Daily drill</h2>
          <p>Coming soon. Five words and a short speaking drill each day.</p>
        </section>
      </div>

      <Doors onPreview={setGuide} />

      {children}
    </>
  );
}
