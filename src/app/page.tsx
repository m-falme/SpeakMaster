import Link from "next/link";
import { Arrow } from "@/components/arrow";
import { Brand } from "@/components/brand";
import { Doors } from "@/components/doors";
import { CoachingIcon, MeasuredIcon } from "@/components/feedback-icons";
import { Photo } from "@/components/photo";
import { ThemeToggle } from "@/components/theme-toggle";

const STEPS = [
  {
    title: "Choose a door",
    text: "Interviews open setup directly. Panels, Presentations and Boardroom ask which format or seat you want first.",
  },
  {
    title: "Set up the room",
    text: "Pick your field, the interviewer’s manner, and the length. Add your CV and the job description if you want.",
  },
  {
    title: "Step inside and speak",
    text: "After a quick mic and camera check, the door opens. The interviewer asks, listens, and follows up on what you said.",
  },
  {
    title: "Rate yourself, then read",
    text: "Score yourself from 0 to 100, then compare it with your Practice Estimate and read your coaching.",
  },
];

const MEASURES = ["Speaking rate (WPM)", "Filler words", "Pause time", "Volume", "Duration"];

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
          <div className="wrap">
            <div>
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
                <li>Raw audio and video never stored</li>
                <li>Edit transcripts and recalculate</li>
                <li>Built for desktop browsers</li>
              </ul>
            </div>

            <div
              className="doorway"
              role="img"
              aria-label="An open door into the one-on-one interview room, with Wanjiku Mwangi at the desk and sample measurements for pace, filler words, and time remaining."
            >
              <div className="doorway-photo">
                <Photo first src="/rooms/interview_door.jpg" at="50% 52%" width={810} />
              </div>
              <p className="doorway-caption">
                <b>Wanjiku Mwangi</b>
                Talent Lead · One-on-one interview
              </p>
              <div className="doorway-measures">
                <div>
                  <small>Measured pace, locally</small>
                  <b className="mono">
                    142 <span>WPM</span>
                  </b>
                </div>
                <div>
                  <small>Filler words</small>
                  <b className="mono">
                    1.1 <span>/ min</span>
                  </b>
                </div>
                <div>
                  <small>Time remaining</small>
                  <b className="mono">11:24</b>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="rooms" className="wrap">
          <div className="section-head">
            <h2 className="display">Five doors. Every real speaking room covered.</h2>
            <p>Pick a door, choose your format, set up your room, then step inside.</p>
          </div>
          <Doors landing />
        </section>

        <section id="how-it-works" className="wrap">
          <div className="section-head">
            <h2 className="display">How a session works</h2>
            <p>From the lobby to your report in four steps.</p>
          </div>
          <ol className="steps">
            {STEPS.map(({ title, text }, index) => (
              <li key={title}>
                <span className="mono" aria-hidden="true">
                  0{index + 1}
                </span>
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="wrap">
          <div className="section-head">
            <h2 className="display">Measurements first, AI second</h2>
            <p>The numbers come from your browser. The coaching explains them in plain English.</p>
          </div>
          <div className="feedback">
            <div>
              <p className="feedback-label">
                <MeasuredIcon /> Measured locally
              </p>
              <h3 className="display">Objective speech signals, measured inside your browser</h3>
              <p>
                Speaking rate, filler words, pauses, volume and optional face framing are computed on
                your own computer. Raw audio and video are never uploaded.
              </p>
              <ul className="feedback-list">
                {MEASURES.map((measure) => (
                  <li key={measure}>{measure}</li>
                ))}
              </ul>
            </div>
            <div>
              <p className="feedback-label feedback-label-ai">
                <CoachingIcon /> AI coaching interpretation
              </p>
              <h3 className="display">Guidance second, never a grade or an emotion diagnosis</h3>
              <p>
                You rate yourself from 0 to 100 first. Then you see your Practice Estimate, your
                strengths, and what to fix next. Correct a misheard word in your transcript and the
                word measures update.
              </p>
            </div>
          </div>
        </section>

        <section id="privacy" className="wrap privacy-row">
          <h2 className="display">Privacy and your data</h2>
          <p>
            Your audio and video never leave your browser. You can correct your transcript, and
            export or delete your data any time.{" "}
            <Link className="text-link" href="/privacy">
              Privacy Policy
            </Link>
          </p>
        </section>
      </main>

      <footer className="public-foot">
        <span>SpeakMaster · A final-year project at Multimedia University of Kenya</span>
        <Link href="/privacy">Privacy Policy</Link>
      </footer>
    </>
  );
}
