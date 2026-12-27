import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { supabaseConfig } from "./config";
import { KEEP_COOKIE, sessionCookieOptions } from "./session-cookies";

/** A client for one request, or null when the project's keys are not set. */
export async function createSupabaseClient(options: { keepLoggedIn?: boolean } = {}) {
  const config = supabaseConfig();
  if (!config.ready) return null;

  const store = await cookies();
  const keep = options.keepLoggedIn ?? store.get(KEEP_COOKIE)?.value === "1";

  return createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(changes) {
        try {
          for (const { name, value, options } of changes) {
            store.set(name, value, sessionCookieOptions(name, options, keep));
          }
        } catch {
          // Pages cannot set cookies. The proxy refreshes the login instead.
        }
      },
    },
  });
}
