import {
  cleanReplyRequest,
  interviewerPrompt,
  readReply,
  type ReplyAnswer,
} from "@/lib/ai/interviewer";
import { askModels } from "@/lib/ai/openrouter";
import { getViewer } from "@/lib/viewer";

/**
 * The interviewer's next line. Nothing sent here is saved. It is a route, not a
 * server action, so the room can cancel it when the user goes on speaking.
 */
export async function POST(request: Request) {
  if (!(await getViewer())) return Response.json({ message: "Log in first." }, { status: 401 });
  const asked = cleanReplyRequest(await request.json().catch(() => null));
  if (!asked) return Response.json({ message: "This could not be read." }, { status: 400 });

  const reply = await askModels({
    ...interviewerPrompt(asked),
    maxTokens: 800,
    eachMs: 8_000,
    totalMs: 14_000,
    read: (text) => readReply(text, asked.kind),
    signal: request.signal,
  });
  return Response.json(reply ?? ({ status: "unavailable" } satisfies ReplyAnswer));
}
