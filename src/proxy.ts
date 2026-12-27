import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { hasConsent, isOpenBeforeConsent } from "@/lib/auth-rules";
import { supabaseConfig } from "@/lib/supabase/config";
import { KEEP_COOKIE, sessionCookieOptions } from "@/lib/supabase/session-cookies";

/**
 * Refreshes an expiring login before the page renders, and holds a login that
 * has not agreed to the consent sentence at the consent page.
 */
export async function proxy(request: NextRequest) {
  const config = supabaseConfig();
  if (!config.ready) return NextResponse.next();

  let response = NextResponse.next({ request });
  const keep = request.cookies.get(KEEP_COOKIE)?.value === "1";

  const supabase = createServerClient(config.url, config.publishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(changes, headers) {
        for (const { name, value } of changes) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of changes) {
          response.cookies.set(name, value, sessionCookieOptions(name, options, keep));
        }
        for (const [name, value] of Object.entries(headers)) {
          response.headers.set(name, value);
        }
      },
    },
  });

  try {
    const claims = (await supabase.auth.getClaims()).data?.claims;
    if (
      claims &&
      !hasConsent(claims.user_metadata) &&
      request.method === "GET" &&
      !isOpenBeforeConsent(request.nextUrl.pathname)
    ) {
      const held = NextResponse.redirect(new URL("/consent", request.url));
      // A refreshed login must still reach the browser.
      for (const cookie of response.cookies.getAll()) held.cookies.set(cookie);
      return held;
    }
  } catch {
    // Supabase could not be reached. The page still loads, as signed out.
  }
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.(?:ico|svg|png|txt)$).*)"],
};
