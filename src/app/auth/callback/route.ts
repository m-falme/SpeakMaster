import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { pageAfterLogin, recordConsent } from "@/lib/supabase/after-login";
import { createSupabaseClient } from "@/lib/supabase/server";
import { GOOGLE_SIGN_UP_COOKIE } from "@/lib/supabase/session-cookies";

/**
 * Where Google sign-in returns, through Supabase. Only the `code` can finish a
 * login, and only in the browser that started it. Anything else, such as a
 * cancelled sign-in, goes back to the page it started from.
 */
export async function GET(request: NextRequest) {
  const store = await cookies();
  const signingUp = store.get(GOOGLE_SIGN_UP_COOKIE)?.value === "1";
  store.delete(GOOGLE_SIGN_UP_COOKIE);
  const failedPage = signingUp ? "/signup?google=failed" : "/login?google=failed";

  const code = request.nextUrl.searchParams.get("code");
  const supabase = await createSupabaseClient();
  if (!supabase || !code) redirect(failedPage);

  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) redirect(failedPage);

  // Sign Up only starts Google once its consent box is ticked, so record it.
  // Log In has no box, so a new person is asked on the consent page instead.
  if (signingUp) {
    if (!(await recordConsent(supabase, data.user))) redirect(failedPage);
    redirect(await pageAfterLogin(supabase, data.user, true));
  }
  redirect(await pageAfterLogin(supabase, data.user));
}
