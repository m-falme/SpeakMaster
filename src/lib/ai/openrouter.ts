import "server-only";

/**
 * The only place that talks to OpenRouter. It runs on the server, so the key
 * never reaches the browser. Prompts and answers are never logged.
 */
const ADDRESS = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "z-ai/glm-5.3:free";
const BACKUP_MODEL = "google/gemma-4-31b-it:free";
/** Not worth starting another model with less time than this. */
const LEAST_MS = 1500;

const setting = (name: string) => process.env[name]?.trim() || null;

export const hasLiveAi = (): boolean => setting("OPENROUTER_API_KEY") !== null;

type Failure = "limit reached" | "key refused" | "failed" | "unusable answer";

export type Ask<T> = {
  system: string;
  user: string;
  maxTokens: number;
  /** The longest one model may take, and the longest all of them may take. */
  eachMs: number;
  totalMs: number;
  /** Checks the answer. Null means it cannot be used, so the next model is tried. */
  read: (text: string) => T | null;
  signal?: AbortSignal;
};

/**
 * Asks the default model, then the backup. The third model is only used when
 * a free limit was hit, and only when one is set. Null means none could help.
 */
export async function askModels<T>(ask: Ask<T>): Promise<T | null> {
  const key = setting("OPENROUTER_API_KEY");
  if (!key) return null;

  const deadline = Date.now() + ask.totalMs;
  let limited = false;

  async function attempt(model: string): Promise<{ value: T } | Failure> {
    const time = Math.min(ask.eachMs, deadline - Date.now());
    if (time < LEAST_MS || ask.signal?.aborted) return "failed";
    const answer = await request(key!, model, ask, time);
    if (typeof answer === "string") {
      console.warn(`OpenRouter: ${model}: ${answer}`);
      limited ||= answer === "limit reached";
    }
    return answer;
  }

  for (const model of [
    setting("OPENROUTER_MODEL_DEFAULT") ?? DEFAULT_MODEL,
    setting("OPENROUTER_MODEL_BACKUP") ?? BACKUP_MODEL,
  ]) {
    const answer = await attempt(model);
    if (typeof answer !== "string") return answer.value;
    if (answer === "key refused") return null;
  }

  const spare = setting("OPENROUTER_MODEL_LIMIT_FALLBACK");
  if (!limited || !spare) return null;
  const answer = await attempt(spare);
  return typeof answer === "string" ? null : answer.value;
}

async function request<T>(
  key: string,
  model: string,
  { system, user, maxTokens, read, signal }: Ask<T>,
  time: number,
): Promise<{ value: T } | Failure> {
  const timeout = AbortSignal.timeout(time);
  const send = (extra: object) =>
    fetch(ADDRESS, {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        model,
        max_tokens: maxTokens,
        temperature: 0.4,
        messages: [
          { role: "system", content: system },
          { role: "user", content: user },
        ],
        ...extra,
      }),
      signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    });

  try {
    // Thinking first is slow. A model that cannot skip it is asked again plainly.
    let response = await send({ reasoning: { enabled: false } });
    if (response.status === 400) response = await send({});
    if (response.status === 429) return "limit reached";
    if (response.status === 401) return "key refused";
    if (!response.ok) return "failed";

    // A provider's own error can arrive inside a successful response.
    const body = (await response.json()) as {
      error?: { code?: unknown };
      choices?: { message?: { content?: unknown }; error?: { code?: unknown } }[];
    };
    const error = body.error ?? body.choices?.[0]?.error;
    if (error) return Number(error.code) === 429 ? "limit reached" : "failed";

    const content = body.choices?.[0]?.message?.content;
    if (typeof content !== "string") return "unusable answer";
    const value = read(content.replace(/<think>[\s\S]*?<\/think>/g, "").trim());
    return value === null ? "unusable answer" : { value };
  } catch {
    return "failed";
  }
}
