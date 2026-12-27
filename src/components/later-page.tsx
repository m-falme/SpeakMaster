import Link from "next/link";
import { LATER, notBuiltYet, type LaterFeature } from "@/lib/later";

/** An honest page for a destination whose slice has not been built. */
export function LaterPage({ feature, title }: { feature: LaterFeature; title: string }) {
  return (
    <section className="later">
      <div className="later-door" aria-hidden="true">
        <span />
      </div>
      <div>
        <span className="eyebrow">Planned for slice {LATER[feature].slice}</span>
        <h1 className="display">{title}</h1>
        <p>{notBuiltYet(feature)} There is nothing to show here until then.</p>
        <Link className="btn btn-primary" href="/lobby">
          Back to the Lobby
        </Link>
      </div>
    </section>
  );
}
