import { coachPrompt, readCoaching } from "@/lib/ai/coach";
import { askModels } from "@/lib/ai/openrouter";
import { ruleCoaching } from "@/lib/rule-coaching";
import { getSession, saveCoaching } from "@/lib/session-data";

/**
 * The coaching for one saved session. Once a model has written it, it is kept
 * with the session and never asked for again. Coaching from the rules stands in
 * until a model can replace it. Correcting the transcript clears either kind,
 * and the next request writes it afresh.
 */
export async function POST(_request: Request, { params }: RouteContext<"/api/sessions/[id]/coaching">) {
  const { id } = await params;
  const session = await getSession(id);
  if (!session) return Response.json({ message: "Not found." }, { status: 404 });
  const saved = session.coaching;
  if (saved?.source === "ai") return Response.json(saved);

  // With no speech at all, a model would have nothing to go on.
  const written =
    session.audio.speakingMs > 0
      ? await askModels({
          ...coachPrompt(session),
          maxTokens: 3_000,
          eachMs: 25_000,
          totalMs: 45_000,
          read: (answer) => readCoaching(answer, session),
        })
      : null;
  // No key, or no usable answer: the saved coaching from the rules stays as it is.
  if (!written && saved) return Response.json(saved);
  const coaching = written ?? ruleCoaching(session);
  await saveCoaching(session, coaching);
  return Response.json(coaching);
}
