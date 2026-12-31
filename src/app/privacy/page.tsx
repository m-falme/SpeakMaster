import type { Metadata } from "next";
import Link from "next/link";
import { Arrow } from "@/components/arrow";
import { Brand } from "@/components/brand";
import { ThemeToggle } from "@/components/theme-toggle";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function PrivacyPage() {
  return (
    <>
      <header className="auth-top">
        <Brand href="/" />
        <div className="public-actions">
          <ThemeToggle />
          <Link className="quiet-link" href="/">
            <Arrow back /> Back to home
          </Link>
        </div>
      </header>
      <main className="policy-page">
        <article className="policy">
          <h1 className="display">Privacy Policy</h1>
          <p className="policy-date">Last updated 30 December 2026</p>
          <p>
            SpeakMaster is a final-year project at Multimedia University of Kenya. This page says,
            in plain English, what it keeps, where it is kept, and what it never keeps. SpeakMaster
            is still being built, so parts that are not ready yet are marked.
          </p>

          <h2 className="display">What is never stored</h2>
          <p>
            <strong>Raw audio and video are never stored or uploaded.</strong> Your microphone and
            optional camera are processed inside your browser. SpeakMaster does not judge your
            emotions.
          </p>

          <h2 className="display">What is kept in your account</h2>
          <ul>
            <li>Your name, email, and the time you gave consent.</li>
            <li>Your password, held by Supabase, our account provider, in protected form.</li>
            <li>
              You can sign in with Google instead of using a password. If you do, Google provides
              your name and email for the account.
            </li>
            <li>Your field, career stage, and preferred room, if you choose them.</li>
            <li>
              Each interview you finish now saves its session measurements, transcript, your
              self-rating, your one-line reflection if you write one, and the coaching on its
              report.
            </li>
          </ul>
          <p>Each account can read only its own records.</p>

          <h2 className="display">What stays in this browser</h2>
          <ul>
            <li>Your CV, job description, and personal statement, if you add them.</li>
            <li>When those parts open: your saved project descriptions and slide PDFs.</li>
            <li>Your Daylight or Dark Studio choice, saved in this browser’s local storage.</li>
          </ul>
          <p>
            These are not in your account. They will not appear on another computer, and clearing
            your browser data deletes them. You can remove a CV, job description, or personal
            statement on its room setup screen at any time.
          </p>

          <h2 className="display">What is sent for coaching</h2>
          <p>
            During an interview and for its report, the text needed for that session is sent through
            our server to OpenRouter, which passes it to an AI model. That can include your
            transcript, and your CV or job description if you added it for that session. Audio and
            video are not sent.
          </p>

          <h2 className="display">Cookies</h2>
          <p>
            SpeakMaster uses cookies only to keep you logged in and to remember whether you asked to
            stay logged in. There are no advertising or tracking cookies.
          </p>

          <h2 className="display">Your rights</h2>
          <p>
            The Kenya Data Protection Act, 2019 gives you the right to see, correct, and delete your
            personal data, and to object to how it is used. Buttons to export your data and delete
            your account are coming soon, but not available yet.
          </p>
        </article>
      </main>
    </>
  );
}
