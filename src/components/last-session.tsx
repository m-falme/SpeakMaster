import Link from "next/link";
import { practiceEstimate } from "@/lib/practice-estimate";
import { fieldName, shortTime, type PracticeSession } from "@/lib/sessions";
import { Arrow } from "./arrow";

/** The strip under the doors. Null means there is no saved interview yet. */
export function LastSession({ session }: { session: PracticeSession | "unavailable" | null }) {
  return (
    <section className="last-session" aria-label="Last session">
      <span className="badge badge-measured">Last Session</span>
      {session === null ? (
        <span>
          <strong>No sessions yet.</strong> Your most recent practice will show here.
        </span>
      ) : session === "unavailable" ? (
        <span>Your last session could not be loaded. Try again in a moment.</span>
      ) : (
        <Saved session={session} />
      )}
    </section>
  );
}

function Saved({ session }: { session: PracticeSession }) {
  const estimate = practiceEstimate(session);
  return (
    <>
      <span>
        <strong>One-on-One Interview</strong> · {fieldName(session.field)} ·{" "}
        {shortTime(session.durationMs)} · Self-Rating{" "}
        <span className="mono">{session.selfRating}</span>
        {estimate !== null && (
          <>
            {" "}
            vs Practice Estimate <b className="mono">{estimate}/100</b>
          </>
        )}
      </span>
      <span className="last-session-links">
        <Link href={`/sessions/${session.id}`}>View Report</Link>
        <Link href={`/setup/interview?retry=${session.id}`}>
          Retry Same Session <Arrow />
        </Link>
      </span>
    </>
  );
}
