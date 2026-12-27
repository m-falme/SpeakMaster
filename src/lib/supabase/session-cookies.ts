import type { CookieOptions } from "@supabase/ssr";

/** Set to "1" when the user ticks "Keep me logged in on this desktop browser". */
export const KEEP_COOKIE = "speakmaster-keep";
export const KEEP_SECONDS = 60 * 60 * 24 * 365;

/** Set to "1" while someone who ticked the consent box on Sign Up is at Google. */
export const GOOGLE_SIGN_UP_COOKIE = "speakmaster-google-sign-up";
export const GOOGLE_SIGN_UP_SECONDS = 60 * 60;

/**
 * Without "keep me logged in", the login ends when the browser closes, so the
 * lifetime is dropped. Deletions, and the short-lived code that an emailed link
 * needs, keep theirs.
 */
export function sessionCookieOptions(
  name: string,
  options: CookieOptions,
  keepLoggedIn: boolean,
): CookieOptions {
  if (keepLoggedIn || options.maxAge === 0 || name.includes("-code-verifier")) {
    return options;
  }
  const sessionOnly = { ...options };
  delete sessionOnly.maxAge;
  delete sessionOnly.expires;
  return sessionOnly;
}
