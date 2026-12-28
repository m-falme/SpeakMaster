import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { askModels, hasLiveAi } from "./openrouter";

vi.mock("server-only", () => ({}));

/** What each model answers. Anything not listed fails. */
let answers: Record<string, () => Response | Promise<Response>>;
let asked: { model: string; headers: Headers; body: Record<string, unknown> }[];

const says = (content: string) => () => Response.json({ choices: [{ message: { content } }] });
const status = (code: number) => () => Response.json({ error: { code } }, { status: code });

const DEFAULT = "z-ai/glm-5.3:free";
const BACKUP = "google/gemma-4-31b-it:free";

beforeEach(() => {
  answers = {};
  asked = [];
  vi.stubEnv("OPENROUTER_API_KEY", "test-key");
  for (const name of ["DEFAULT", "BACKUP", "LIMIT_FALLBACK"]) vi.stubEnv(`OPENROUTER_MODEL_${name}`, "");
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.stubGlobal("fetch", async (_: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    asked.push({ model: body.model, headers: new Headers(init.headers), body });
    return (answers[body.model] ?? status(500))();
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const ask = () =>
  askModels({
    system: "Rules",
    user: "Private words",
    maxTokens: 100,
    eachMs: 5000,
    totalMs: 10_000,
    read: (text) => (text === "bad" ? null : text),
  });
const models = () => asked.map(({ model }) => model);

test("without a key nothing is sent", async () => {
  vi.stubEnv("OPENROUTER_API_KEY", " ");
  expect(hasLiveAi()).toBe(false);
  expect(await ask()).toBeNull();
  expect(asked).toEqual([]);
});

test("the default model is asked first, with the key in the header", async () => {
  answers[DEFAULT] = says("<think>hmm</think> Hello ");
  expect(await ask()).toBe("Hello");
  expect(models()).toEqual([DEFAULT]);
  expect(asked[0].headers.get("authorization")).toBe("Bearer test-key");
});

test("the backup answers when the default fails or cannot be used", async () => {
  answers[BACKUP] = says("From the backup");
  for (const first of [status(503), says("bad"), () => Promise.reject(new Error("offline"))]) {
    answers[DEFAULT] = first;
    asked = [];
    expect(await ask()).toBe("From the backup");
    expect(models()).toEqual([DEFAULT, BACKUP]);
  }
});

test("model names can be set on the server", async () => {
  vi.stubEnv("OPENROUTER_MODEL_DEFAULT", "a/one");
  vi.stubEnv("OPENROUTER_MODEL_BACKUP", "b/two");
  await ask();
  expect(models()).toEqual(["a/one", "b/two"]);
});

test("the third model is only for the free limit, and only when set", async () => {
  answers["c/paid"] = says("Paid");
  answers[DEFAULT] = status(429);
  expect(await ask()).toBeNull();

  vi.stubEnv("OPENROUTER_MODEL_LIMIT_FALLBACK", "c/paid");
  expect(await ask()).toBe("Paid");
  // The same limit reported inside a successful response.
  answers[DEFAULT] = () => Response.json({ error: { code: 429 } });
  expect(await ask()).toBe("Paid");

  answers[DEFAULT] = status(500);
  asked = [];
  expect(await ask()).toBeNull();
  expect(models()).toEqual([DEFAULT, BACKUP]);
});

test("a refused key stops at once", async () => {
  answers[DEFAULT] = status(401);
  expect(await ask()).toBeNull();
  expect(models()).toEqual([DEFAULT]);
});

test("a model that must think first is asked again without that setting", async () => {
  answers[DEFAULT] = () =>
    asked.at(-1)!.body.reasoning ? status(400)() : says("Fine")();
  expect(await ask()).toBe("Fine");
  expect(models()).toEqual([DEFAULT, DEFAULT]);
});

test("the log names the model and the problem, never the words or the key", async () => {
  await ask();
  const logged = JSON.stringify(vi.mocked(console.warn).mock.calls);
  expect(logged).toContain(DEFAULT);
  expect(logged).not.toMatch(/Private|test-key/);
});
