import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { ACCOUNTS_NOT_READY } from "@/lib/supabase/config";
import { GOOGLE_SIGN_UP_COOKIE, KEEP_COOKIE } from "@/lib/supabase/session-cookies";
import { proxy } from "../proxy";
import {
  agreeToConsent,
  continueWithGoogle,
  declineConsent,
  logIn,
  logOut,
  saveOnboarding,
  signUp,
  updatePassword,
} from "./actions";
import { GET as googleReturn } from "./auth/callback/route";

/**
 * The real actions and the real Supabase client, with only the network, the
 * request cookies, and the redirect replaced.
 */
type Cookie = { value: string; options?: { maxAge?: number } };
type Call = { method: string; url: URL; body: Record<string, unknown> };

const { jar } = vi.hoisted(() => ({ jar: new Map<string, Cookie>() }));

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: async () => ({
    getAll: () => [...jar].map(([name, { value }]) => ({ name, value })),
    get: (name: string) => jar.get(name),
    set: (name: string, value: string, options?: Cookie["options"]) => {
      if (options?.maxAge === 0) jar.delete(name);
      else jar.set(name, { value, options });
    },
    delete: (name: string) => jar.delete(name),
  }),
  headers: async () => new Headers({ origin: "http://localhost:3000" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirect:${path}`);
  },
}));

const USER = {
  id: "00000000-0000-4000-8000-000000000001",
  email: "test@example.com",
  user_metadata: { full_name: "Test Person", consent_recorded_at: "2026-12-27T00:00:00.000Z" },
};

let calls: Call[] = [];
let profile: { id: string } | null = null;
/** A Google account has a name, but no consent time until Sign Up records it. */
let user: { id: string; email: string; user_metadata: Record<string, string> } = USER;
let consentFails = false;
/** Any other request that should fail, such as "GET /auth/v1/user". */
let broken = "";

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

function session() {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  const token = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: USER.id, exp, user_metadata: user.user_metadata })}.c2ln`;
  return {
    access_token: token,
    refresh_token: "refresh",
    token_type: "bearer",
    expires_in: 3600,
    expires_at: exp,
    user,
  };
}

function reply({ method, url, body }: Call): Response {
  if (`${method} ${url.pathname}` === broken) return Response.json({}, { status: 400 });
  switch (`${method} ${url.pathname}`) {
    case "POST /auth/v1/signup":
      return Response.json(USER);
    case "POST /auth/v1/token":
      return body.password === "right-password" || body.auth_code === "good-code" || body.refresh_token
        ? Response.json(session())
        : Response.json({ error_code: "invalid_credentials", msg: "no" }, { status: 400 });
    case "GET /auth/v1/user":
      return Response.json(user);
    case "PUT /auth/v1/user":
      if (consentFails) return Response.json({}, { status: 500 });
      user = { ...user, user_metadata: { ...user.user_metadata, ...(body.data as object) } };
      return Response.json(user);
    case "POST /auth/v1/logout":
      return new Response(null, { status: 204 });
    case "GET /rest/v1/profiles":
      return Response.json(profile ? [profile] : []);
    case "POST /rest/v1/profiles":
      return new Response(null, { status: 201 });
    default:
      return Response.json({}, { status: 404 });
  }
}

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
};
const idle = { status: "idle" } as const;
const details = { email: USER.email, password: "right-password" };
const sent = (method: string, path: string) =>
  calls.filter((call) => call.method === method && call.url.pathname === path);
/** Not the one-time `-code-verifier` cookies, which are not a login. */
const loginCookie = () => [...jar].find(([name]) => /-auth-token(\.\d+)?$/.test(name))?.[1];

beforeEach(() => {
  jar.clear();
  calls = [];
  profile = null;
  user = USER;
  consentFails = false;
  broken = "";
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://supabase.test");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  vi.stubGlobal("fetch", async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const text = await request.text();
    const call = {
      method: request.method,
      url: new URL(request.url),
      body: text ? JSON.parse(text) : {},
    };
    calls.push(call);
    return reply(call);
  });
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

test("without keys, actions say so and send nothing", async () => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
  expect(await logIn(idle, form(details))).toMatchObject({
    status: "error",
    message: ACCOUNTS_NOT_READY,
  });
  expect(await saveOnboarding({ field: "Nursing", stage: "", room: "" })).toEqual({
    saved: false,
    message: ACCOUNTS_NOT_READY,
  });
  expect(calls).toEqual([]);
});

describe("sign up", () => {
  const valid = { ...details, name: "Test Person", consent: "on" };

  test("sends the name, consent time, and confirmation link", async () => {
    expect((await signUp(idle, form(valid))).status).toBe("done");
    const [call] = sent("POST", "/auth/v1/signup");
    expect(call.body.data).toEqual({
      full_name: "Test Person",
      consent_recorded_at: expect.any(String),
    });
    expect(call.url.searchParams.get("redirect_to")).toBe(
      "http://localhost:3000/auth/confirm?next=%2Fonboarding",
    );
  });

  test("sends nothing without consent", async () => {
    const result = await signUp(idle, form({ ...valid, consent: "" }));
    expect(result.errors).toHaveProperty("consent");
    expect(calls).toEqual([]);
  });
});

describe("log in", () => {
  test("a new user goes to onboarding, with a login that ends with the browser", async () => {
    await expect(logIn(idle, form(details))).rejects.toThrow("redirect:/onboarding");
    expect(loginCookie()?.value).toBeTruthy();
    expect(loginCookie()?.options?.maxAge).toBeUndefined();
    expect(jar.has(KEEP_COOKIE)).toBe(false);
  });

  test("a returning user goes to the Lobby and can stay logged in", async () => {
    profile = { id: USER.id };
    await expect(logIn(idle, form({ ...details, keep: "on" }))).rejects.toThrow(
      /^redirect:\/lobby$/,
    );
    expect(loginCookie()?.options?.maxAge).toBeGreaterThan(0);
    expect(jar.get(KEEP_COOKIE)?.value).toBe("1");
  });

  test("a wrong password sets no cookie and keeps the email", async () => {
    const result = await logIn(idle, form({ ...details, password: "wrong" }));
    expect(result).toMatchObject({ status: "error", values: { email: USER.email } });
    expect(loginCookie()).toBeUndefined();
  });

  test("signing out clears the login", async () => {
    await expect(logIn(idle, form({ ...details, keep: "on" }))).rejects.toThrow("redirect:");
    await expect(logOut()).rejects.toThrow("redirect:/login");
    expect(loginCookie()).toBeUndefined();
    expect(jar.has(KEEP_COOKIE)).toBe(false);
  });
});

describe("continue with Google", () => {
  const start = async (page: "signup" | "login", ticked: boolean) => {
    const error: Error = await continueWithGoogle(idle, { page, ticked }).then(
      () => expect.fail("stayed on the page"),
      (reason) => reason,
    );
    return new URL(error.message.replace("redirect:", ""));
  };
  const comeBack = (query: string) =>
    googleReturn(new NextRequest(`http://localhost:3000/auth/callback?${query}`));

  test("goes to Google with PKCE and returns to the callback", async () => {
    const url = await start("login", false);
    expect(url.origin + url.pathname).toBe("http://supabase.test/auth/v1/authorize");
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      provider: "google",
      redirect_to: "http://localhost:3000/auth/callback",
      code_challenge: expect.any(String),
      code_challenge_method: "s256",
    });
    expect([...jar.keys()].some((name) => name.endsWith("-code-verifier"))).toBe(true);
    expect(jar.has(GOOGLE_SIGN_UP_COOKIE)).toBe(false);
  });

  test("does not start without consent on Sign Up, or without keys", async () => {
    expect((await continueWithGoogle(idle, { page: "signup", ticked: false })).status).toBe(
      "error",
    );
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    expect(await continueWithGoogle(idle, { page: "login", ticked: false })).toMatchObject({
      status: "error",
      message: ACCOUNTS_NOT_READY,
    });
    expect(jar.size).toBe(0);
  });

  test("a new user from Sign Up goes to onboarding with consent recorded", async () => {
    user = { ...USER, user_metadata: { full_name: "Test Person" } };
    await start("signup", true);
    await expect(comeBack("code=good-code")).rejects.toThrow("redirect:/onboarding");
    expect(sent("POST", "/auth/v1/token")[0].body.code_verifier).toEqual(expect.any(String));
    expect(sent("PUT", "/auth/v1/user")[0].body.data).toEqual({
      consent_recorded_at: expect.any(String),
    });
    expect(loginCookie()?.value).toBeTruthy();
    expect(loginCookie()?.options?.maxAge).toBeUndefined();
    expect(jar.has(GOOGLE_SIGN_UP_COOKIE)).toBe(false);
  });

  test("a returning user goes to the Lobby and can stay logged in", async () => {
    profile = { id: USER.id };
    await start("login", true);
    await expect(comeBack("code=good-code")).rejects.toThrow(/^redirect:\/lobby$/);
    expect(sent("PUT", "/auth/v1/user")).toEqual([]);
    expect(loginCookie()?.options?.maxAge).toBeGreaterThan(0);
  });

  test.each(["error=access_denied", "code=bad-code", ""])(
    "a return with %j signs nobody in and goes back to where it started",
    async (query) => {
      await start("login", false);
      await expect(comeBack(query)).rejects.toThrow("redirect:/login?google=failed");
      await start("signup", true);
      await expect(comeBack(query)).rejects.toThrow("redirect:/signup?google=failed");
      expect(loginCookie()).toBeUndefined();
    },
  );

  test("a code from another browser signs nobody in", async () => {
    await expect(comeBack("code=good-code")).rejects.toThrow("redirect:/login?google=failed");
    expect(loginCookie()).toBeUndefined();
  });

  describe("a new user who started from Log In", () => {
    const visit = async (path: string) => {
      const cookie = [...jar].map(([name, { value }]) => `${name}=${value}`).join("; ");
      const response = await proxy(
        new NextRequest(`http://localhost:3000${path}`, { headers: { cookie } }),
      );
      return response.headers.get("location");
    };

    beforeEach(async () => {
      user = { ...USER, user_metadata: { full_name: "Test Person" } };
      await start("login", true);
      await expect(comeBack("code=good-code")).rejects.toThrow(/^redirect:\/consent$/);
    });

    test("cannot go around the consent page", async () => {
      for (const path of ["/lobby", "/onboarding", "/setup/interview", "/profile"]) {
        expect(await visit(path)).toBe("http://localhost:3000/consent");
      }
      for (const path of ["/consent", "/privacy", "/login"]) expect(await visit(path)).toBeNull();
      expect((await saveOnboarding({ field: "Nursing", stage: "", room: "" })).saved).toBe(false);
      expect(sent("POST", "/rest/v1/profiles")).toEqual([]);
    });

    test("is asked again if the box is not ticked", async () => {
      expect((await agreeToConsent(idle, form({}))).errors).toHaveProperty("consent");
      expect(sent("PUT", "/auth/v1/user")).toEqual([]);
    });

    test("goes on to onboarding after agreeing, with the time recorded", async () => {
      await expect(agreeToConsent(idle, form({ consent: "on" }))).rejects.toThrow(
        /^redirect:\/onboarding$/,
      );
      expect(user.user_metadata.consent_recorded_at).toEqual(expect.any(String));
      expect(await visit("/onboarding")).toBeNull();
      expect(await visit("/lobby")).toBeNull();
    });

    test("is signed out after declining", async () => {
      await expect(declineConsent()).rejects.toThrow("redirect:/login?consent=declined");
      expect(loginCookie()).toBeUndefined();
      expect(jar.has(KEEP_COOKIE)).toBe(false);
      expect(sent("PUT", "/auth/v1/user")).toEqual([]);
    });

    test.each(["GET /auth/v1/user", "PUT /auth/v1/user", "POST /auth/v1/token"])(
      "is signed out if agreeing fails at %s",
      async (request) => {
        broken = request;
        await expect(agreeToConsent(idle, form({ consent: "on" }))).rejects.toThrow(
          "redirect:/login?consent=failed",
        );
        expect(loginCookie()).toBeUndefined();
        expect(jar.has(KEEP_COOKIE)).toBe(false);
      },
    );
  });

  test("if consent cannot be recorded, nobody stays signed in", async () => {
    user = { ...USER, user_metadata: {} };
    consentFails = true;
    await start("signup", true);
    await expect(comeBack("code=good-code")).rejects.toThrow("redirect:/signup?google=failed");
    expect(loginCookie()).toBeUndefined();
  });
});

describe("when logged in", () => {
  beforeEach(async () => {
    await expect(logIn(idle, form(details))).rejects.toThrow("redirect:");
    calls = [];
  });

  test("onboarding saves only the answers that were given", async () => {
    expect(await saveOnboarding({ field: "Nursing", stage: "graduate", room: "" })).toEqual({
      saved: true,
    });
    expect(sent("POST", "/rest/v1/profiles")[0].body).toEqual({
      id: USER.id,
      ...USER.user_metadata,
      field: "Nursing",
      career_stage: "graduate",
    });
  });

  test("a new password logs out other browsers only", async () => {
    const result = await updatePassword(idle, form({ password: "a-new-password" }));
    expect(result.status).toBe("done");
    expect(sent("POST", "/auth/v1/logout")[0].url.searchParams.get("scope")).toBe("others");
    expect(loginCookie()?.value).toBeTruthy();
  });
});

test("a password cannot be changed, or choices saved, when logged out", async () => {
  expect((await updatePassword(idle, form({ password: "a-new-password" }))).status).toBe("error");
  expect((await saveOnboarding({ field: "Nursing", stage: "", room: "" })).saved).toBe(false);
  expect(sent("PUT", "/auth/v1/user")).toEqual([]);
  expect(sent("POST", "/rest/v1/profiles")).toEqual([]);
});
