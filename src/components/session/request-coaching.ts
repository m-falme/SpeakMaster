import { cleanCoaching, type Coaching } from "@/lib/coaching";

const running = new Map<string, Promise<Coaching | null>>();

/**
 * Asks the server for a session's coaching. Asking again while it is being
 * written shares the same request, so one report never spends two model calls.
 */
export function requestCoaching(
  sessionId: string,
  correctedAt: string | null,
): Promise<Coaching | null> {
  const key = `${sessionId} ${correctedAt}`;
  const existing = running.get(key);
  if (existing) return existing;

  const request = fetch(`/api/sessions/${sessionId}/coaching`, { method: "POST" })
    .then(async (response) => (response.ok ? cleanCoaching(await response.json()) : null))
    .catch(() => null)
    .finally(() => running.delete(key));
  running.set(key, request);
  return request;
}
