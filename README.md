# SpeakMaster

SpeakMaster is a browser-based coaching system for real speaking situations: interviews, panels and defences, presentations, boardroom meetings, and daily drills. It is designed to measure speech first, then give coaching grounded in those measurements.

It is a final-year project for the BSc Computer Technology at Multimedia University of Kenya.

## Status

Built so far:

- Landing, sign up, log in, forgot password, new password, privacy, and onboarding pages
- The Lobby with its five doors, the room pickers, and every room setup screen
- Daylight and Dark Studio themes
- Email and password accounts, and Google sign-in, through Supabase, once its keys are added
- CV, job description, and personal statement text kept in the browser with IndexedDB
- One complete one-on-one interview: the mic and camera check, the door, a room with a labelled stand-in interviewer who follows up on answers in text, the self-rating, the measured report with its Practice Estimate and coaching, and transcript correction

The interviewer's voice, the other practice rooms, daily drills, progress, and profile are not built yet. The app says so wherever they appear.

## How an interview is measured

- The Web Audio API reads the microphone in the browser. Speaking time, pauses, relative volume, and pitch come from the sound itself.
- Whisper small writes the draft transcript in the browser. Its files are downloaded once from Hugging Face and kept in the browser's cache. If they cannot load, the sound is still measured and the user types the transcript.
- Speaking rate, filler words, and word content come from the transcript, so correcting it recalculates them.
- The Practice Estimate is a number from 0 to 100 that the code calculates from speaking rate (30%), filler words (30%), pauses (20%), and time used (20%). It is guidance, not a grade, and no AI model is involved. Without a complete transcript it is not shown. The formula is in `src/lib/practice-estimate.ts`.
- Live follow-ups and coaching are written by AI models through OpenRouter, called only from the server. The measurements are worked out first and given to the model as facts. Its answer is thrown away if it uses other numbers, quotes words that were not said, or names an emotion.
- Without an OpenRouter key, or when no model answers, the interview uses its prepared questions and the coaching comes from fixed rules. The screen says so.
- Coaching is saved with the session. AI coaching is written again only after the transcript is corrected. Coaching from the fixed rules is replaced when the report is opened and an AI model answers. The CV and job description may be sent for follow-ups during that session, but are never saved to the account.
- Raw audio and video are never stored or uploaded. Measurements, the transcript, and the self-rating are saved to the user's account. Without internet they wait in the browser and are saved when it returns.
- Interviews need an account, a microphone, and a secure address (HTTPS or localhost).

## Stack

- Next.js 16, React 19, and TypeScript in strict mode
- Ordinary CSS
- Supabase for accounts, profiles, and practice sessions
- Transformers.js and ONNX Runtime Web to run Whisper in the browser
- ESLint for linting and Vitest for tests

## Getting started

Requires Node.js 20.9 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Every screen can be browsed without any keys.

## Turning on accounts

1. Copy `.env.example` to `.env.local` and fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never commit `.env.local`.
2. Run the SQL files in `supabase/migrations/` on the Supabase project, in name order. They create the `profiles` and `practice_sessions` tables, where each user can reach only their own rows.
3. In the Supabase Auth settings, set the site URL and allow `<site address>/auth/confirm` as a redirect address. Confirmation and password-reset emails use it.
4. For Google sign-in, turn on the Google provider in Supabase and add the Google client ID and secret there, never in this app. In Google Cloud, allow `<Supabase project URL>/auth/v1/callback` as a redirect address. In Supabase, also allow `<site address>/auth/callback`.
5. Restart `npm run dev`, or build again. These two values are fixed when the app is built.

The other variables in `.env.example` are for later features and must stay on the server.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
```
