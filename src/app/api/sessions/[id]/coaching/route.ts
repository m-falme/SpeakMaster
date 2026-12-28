import { coachPrompt, readCoaching } from "@/lib/ai/coach";
import { askModels } from "@/lib/ai/openrouter";
import { ruleCoaching } from "@/lib/rule-coaching";
import { getSession, saveCoaching } from "@/lib/session-data";

/**
 * The coaching for one saved session. It is written once and kept with the
 * session, so opening the report again never asks a model. Correcting the
 * transcript clears it, and the next request writes it afresh.
 */
export async function POST(_request: Request, { params }: RouteContext<"/api/sessions/[id]/coaching">) {
  const { id } = await params;
  const session = await getSession(id);
  if (!session) return Response.json({ message: "Not found." }, { status: 404 });
  if (session.coaching) return Response.json(session.coaching);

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
  const coaching = written ?? ruleCoaching(session);
  await saveCoaching(session, coaching);
  return Response.json(coaching);
}
