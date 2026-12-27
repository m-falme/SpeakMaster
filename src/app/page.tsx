import Link from "next/link";
import { Arrow } from "@/components/arrow";
import { Brand } from "@/components/brand";
import { Doors } from "@/components/doors";
import { Photo } from "@/components/photo";
import { ThemeToggle } from "@/components/theme-toggle";

export default function LandingPage() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="public-bar">
        <Brand href="/" />
        <nav className="public-links" aria-label="On this page">
          <a href="#rooms">The Rooms</a>
          <a href="#how-it-works">How It Works</a>
          <a href="#privacy">Privacy &amp; Data</a>
        </nav>
        <div className="public-actions">
          <ThemeToggle />
          <Link className="btn btn-ghost" href="/login">
            Log In
          </Link>
          <Link className="btn btn-primary" href="/signup">
            Get Started Free
          </Link>
        </div>
      </header>

      <main id="main" className="landing" tabIndex={-1}>
        <section className="hero">
          <div>
            <p className="eyebrow-pill">Desktop Speech &amp; Interview Rehearsal Studio</p>
            <h1 className="display">
              Practise the rooms that matter — before you walk into them.
            </h1>
            <p className="hero-sub">
              Step through a real doorway into 1-on-1 interviews, hackathon judging panels, thesis
              defences, presentations, and executive boardrooms. Local browser measurements first,
              plain-English AI coaching second.
            </p>
            <div className="hero-actions">
              <Link className="btn btn-primary" href="/lobby">
                Enter the Lobby Free <Arrow />
              </Link>
              <a className="btn btn-secondary" href="#how-it-works">
                See How It Works
              </a>
            </div>
            <ul className="trust-line">
              <li>✓ Raw audio &amp; video never stored</li>
              <li>✓ Edit transcripts &amp; recalculate</li>
              <li>✓ Built for desktop browsers</li>
            </ul>
          </div>

          <div className="preview">
            <div
              className="preview-screen"
              role="img"
              aria-label="Example of the one-on-one interview room, with Wanjiku Mwangi across the desk and sample measurements for pace, filler words, and time remaining."
            >
              <Photo first src="/rooms/interview.jpg" at="50% 30%" width={560} />
              <span className="preview-chip" style={{ left: 12 }}>
                Room 01 · One-on-One Interview · <em>Backend Engineering</em>
              </span>
              <span className="preview-chip preview-chip-live" style={{ right: 12 }}>
                Local audio only
              </span>
              <div className="preview-name">
                <b>Wanjiku Mwangi</b>
                <span>Talent Lead · Friendly</span>
                <span className="preview-speaking">Speaking now</span>
              </div>
              <div className="preview-metrics">
                <div>
                  <small>Measured Pace · Locally</small>
                  <b className="mono">142 WPM</b>
                </div>
                <div>
                  <small>Filler Words</small>
                  <b className="mono">
                    1.1 <span>/ min</span>
                  </b>
                </div>
                <div>
                  <small>Time Remaining</small>
                  <b className="mono">11:24</b>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="rooms">
          <div className="section-head">
            <h2 className="display">Five doors. Every real speaking room covered.</h2>
            <p>Pick a door, choose your format, configure your room, step inside.</p>
          </div>
          <Doors small />
        </section>

        <section id="how-it-works" className="explain">
          <article className="explain-card">
            <div className="explain-top">
              <span className="badge badge-measured">◆ Measured Locally</span>
              <span className="mono" style={{ color: "var(--measured-ink)" }}>
                0 B saved
              </span>
            </div>
            <h2>Objective speech signals first, inside your browser</h2>
            <p>
              Speaking rate, fillers, pauses, volume and optional face framing are computed locally.
              Raw audio and video are never uploaded.
            </p>
          </article>
          <article className="explain-card">
            <div className="explain-top">
              <span className="badge badge-ai">✦ AI Coaching Interpretation</span>
              <span className="mono" style={{ color: "var(--accent-brass)" }}>
                0–100 Est.
              </span>
            </div>
            <h2>Guidance second, never a grade or emotion diagnosis</h2>
            <p>
              Rate yourself 0–100 first, then reveal your Practice Estimate and plain-English
              coaching. Recalculate after editing your transcript.
            </p>
          </article>
          <article id="privacy" className="explain-card explain-rights">
            <h2 className="eyebrow">Privacy &amp; your data rights</h2>
            <ul className="rights">
              <li>
                <Tick />
                <span>
                  <b>Zero raw audio/video stored</b>Processed in your browser, never saved.
                </span>
              </li>
              <li>
                <Tick />
                <span>
                  <b>Edit your transcript &amp; recalculate</b>Fix misheard words; word metrics
                  refresh.
                </span>
              </li>
              <li>
                <Tick />
                <span>
                  <b>Kenya DPA 2019 aligned</b>Export or delete your data anytime.
                </span>
              </li>
            </ul>
          </article>
        </section>

        <footer className="public-foot">
          <span>SpeakMaster · A final-year project at Multimedia University of Kenya</span>
          <Link className="text-link" href="/privacy">
            Privacy Policy
          </Link>
        </footer>
      </main>
    </>
  );
}

function Tick() {
  return (
    <span className="tick" aria-hidden="true">
      ✓
    </span>
  );
}
