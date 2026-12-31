import Link from "next/link";
import { notBuiltYet, type LaterFeature } from "@/lib/later";

/** An honest page for a destination that has not been built. */
export function LaterPage({ feature, title }: { feature: LaterFeature; title: string }) {
  return (
    <section className="later">
      <div className="later-door" aria-hidden="true">
        <span />
      </div>
      <div>
        <h1 className="display">{title}</h1>
        <p>{notBuiltYet(feature)} There is nothing to show here until then.</p>
        <Link className="btn btn-primary" href="/lobby">
          Back to the Lobby
        </Link>
      </div>
    </section>
  );
}
