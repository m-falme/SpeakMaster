import Link from "next/link";
import { Arrow } from "./arrow";
import { Brand } from "./brand";
import { Photo } from "./photo";

const PROMISES = [
  "Practise one-on-one interviews now. Four more rooms are coming soon.",
  "Raw audio and video are never stored or uploaded.",
  "You can correct your transcript. Export and delete are coming soon.",
];

/** Why someone was sent back to an account page without a login. */
export function SentBack({ children }: { children: React.ReactNode }) {
  return (
    <p className="note note-error" role="alert" style={{ marginBottom: 14 }}>
      {children}
    </p>
  );
}

export function GoogleFailed() {
  return (
    <SentBack>
      Google sign-in was cancelled or did not work. Try again, or use your email and password.
    </SentBack>
  );
}

/** The two-part card shared by sign up, log in, and the password pages. */
export function AuthCard({
  doorTitle,
  title,
  lead,
  full = false,
  children,
}: {
  doorTitle: string;
  title: string;
  lead: string;
  full?: boolean;
  children: React.ReactNode;
}) {
  return (
    <>
      <header className="auth-top">
        <Brand href="/" />
        <Link className="quiet-link" href="/">
          <Arrow back /> Back to home
        </Link>
      </header>
      <main className="auth-stage">
        <div className="auth-card">
          <aside className="auth-door">
            <Photo first src="/rooms/door_closed.jpg" at="50% 50%" width={1140} />
            <div className="auth-copy">
              <h2 className="display">{doorTitle}</h2>
              <ul>
                {PROMISES.map((promise) => (
                  <li key={promise}>
                    <span className="tick" aria-hidden="true">
                      ✓
                    </span>
                    {promise}
                  </li>
                ))}
              </ul>
            </div>
          </aside>
          <div className={full ? "auth-main auth-main-full" : "auth-main"}>
            <h1 className="display">{title}</h1>
            <p className="lead">{lead}</p>
            {children}
          </div>
        </div>
      </main>
    </>
  );
}
