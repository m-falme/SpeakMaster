import type { EmailOtpType } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { emailLinkTarget } from "@/lib/auth-rules";
import { createSupabaseClient } from "@/lib/supabase/server";

const EMAIL_TYPES: readonly EmailOtpType[] = ["signup", "email", "recovery"];

/**
 * Where confirmation and password-reset emails land. Supabase's standard email
 * sends a `code`, which works in the browser that asked for it. A customised
 * email can send a `token_hash`, which works in any browser.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const supabase = await createSupabaseClient();
  let confirmed = false;

  if (supabase) {
    const code = params.get("code");
    const tokenHash = params.get("token_hash");
    const type = EMAIL_TYPES.find((known) => known === params.get("type"));

    if (code) {
      confirmed = !(await supabase.auth.exchangeCodeForSession(code)).error;
    } else if (tokenHash && type) {
      confirmed = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;
    }
  }

  redirect(confirmed ? emailLinkTarget(params.get("next")) : "/login?link=invalid");
}
