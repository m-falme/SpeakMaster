"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { greetingFor } from "@/lib/greeting";
import { notBuiltYet } from "@/lib/later";
import { Arrow } from "./arrow";
import { Doors } from "./doors";

const neverChanges = () => () => {};

export function Lobby({ name }: { name: string | null }) {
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
            {name && `, ${name}`} — which door are you opening?
          </h1>
          <p>
            Select a room to step inside. Hover any door to preview its etiquette. {guide}
          </p>
        </div>
        <section className="drill-card" aria-labelledby="drill-title">
          <div>
            <h2 id="drill-title">Daily drill</h2>
            <p>No drill today. {notBuiltYet("drills")}</p>
          </div>
          <Link className="btn btn-primary btn-small" href="/drills">
            Start Drill <Arrow />
          </Link>
        </section>
      </div>

      <Doors onPreview={setGuide} />

      <section className="last-session" aria-label="Last session">
        <span className="badge badge-measured">Last Session</span>
        <span>
          <strong>No sessions yet.</strong> Your most recent practice will show here.
        </span>
      </section>
    </>
  );
}
