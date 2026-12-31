import { CoachingIcon, MeasuredIcon } from "@/components/feedback-icons";
import type { Coaching, CoachingPoint } from "@/lib/coaching";

/** The short description beside the scores. Null while it is being written. */
export function CoachingSummary({
  coaching,
  refreshed,
}: {
  coaching: Coaching | null;
  /** True after a correction, when older coaching is being replaced. */
  refreshed: boolean;
}) {
  const byRules = coaching?.source === "rules";
  return (
    <div role="status">
      <span className={`badge ${byRules ? "badge-measured" : "badge-ai"}`}>
        {byRules ? <MeasuredIcon /> : <CoachingIcon />}
        {byRules ? "Coaching from your measurements" : "AI coaching interpretation"}
      </span>
      <p>
        {coaching?.summary ??
          (refreshed ? "Refreshing your coaching…" : "Writing your coaching…")}
      </p>
      {byRules && (
        <p className="fine">
          Live AI coaching is unavailable, so this was worked out from your measurements by fixed
          rules.
        </p>
      )}
    </div>
  );
}

export function CoachingPoints({ coaching }: { coaching: Coaching | null }) {
  return (
    <section className="coaching" aria-label="Coaching" aria-busy={!coaching}>
      <Points title="Strengths" coaching={coaching} points={coaching?.strengths} />
      <Points title="What to Fix Next" coaching={coaching} points={coaching?.fixes} fix />
    </section>
  );
}

function Points({
  title,
  coaching,
  points,
  fix = false,
}: {
  title: string;
  coaching: Coaching | null;
  points: CoachingPoint[] | undefined;
  fix?: boolean;
}) {
  const byRules = coaching?.source === "rules";
  return (
    <div className={`card coaching-card${fix ? " coaching-fix" : ""}`}>
      <div>
        <h2 className="display">{title}</h2>
        <span className={`badge ${byRules ? "badge-measured" : "badge-ai"}`}>
          {byRules ? <MeasuredIcon /> : <CoachingIcon />}
          {byRules ? "From your measurements" : "AI coaching"}
        </span>
      </div>
      {!points ? (
        <p>Being written…</p>
      ) : points.length === 0 ? (
        <p>
          {fix
            ? "None of the measured parts needs fixing first."
            : "None of the measured parts reached its target this time."}
        </p>
      ) : (
        <ul>
          {points.map(({ title: name, text }) => (
            <li key={name}>
              <b>{name}:</b> {text}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
