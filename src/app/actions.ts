"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  authErrorMessage,
  checkEmail,
  checkNewPassword,
  checkSignUp,
  hasConsent,
  type FieldErrors,
} from "@/lib/auth-rules";
import { cleanOnboarding } from "@/lib/profile";
import { pageAfterLogin, recordConsent } from "@/lib/supabase/after-login";
import { ACCOUNTS_NOT_READY } from "@/lib/supabase/config";
import { createSupabaseClient } from "@/lib/supabase/server";
import {
  GOOGLE_SIGN_UP_COOKIE,
  GOOGLE_SIGN_UP_SECONDS,
  KEEP_COOKIE,
  KEEP_SECONDS,
} from "@/lib/supabase/session-cookies";

export type FormState = {
  status: "idle" | "error" | "done";
  message?: string;
  errors?: FieldErrors;
  /** Sent back so a failed attempt does not clear what was typed. */
  values?: { name?: string; email?: string };
};

const text = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value : "";
};

const failed = (message: string, values?: FormState["values"]): FormState => ({
  status: "error",
  message,
  values,
});

/** Remembers, or forgets, a yes in a cookie that page scripts cannot read. */
async function setFlag(name: string, on: boolean, maxAge: number) {
  const store = await cookies();
  if (!on) {
    store.delete(name);
    return;
  }
  store.set(name, "1", {
    path: "/",
    sameSite: "lax",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    maxAge,
  });
}

/** Only in this browser. Other computers stay logged in. */
async function endLogin() {
  const supabase = await createSupabaseClient();
  await supabase?.auth.signOut({ scope: "local" });
  (await cookies()).delete(KEEP_COOKIE);
}

async function emailLink(next: "/onboarding" | "/update-password") {
  const origin = (await headers()).get("origin");
  return origin ? `${origin}/auth/confirm?next=${encodeURIComponent(next)}` : undefined;
}

export async function signUp(_: FormState, form: FormData): Promise<FormState> {
  const name = text(form, "name").trim();
  const email = text(form, "email").trim();
  const password = text(form, "password");
  const values = { name, email };

  const errors = checkSignUp({ name, email, password, consent: form.get("consent") === "on" });
  if (Object.keys(errors).length > 0) return { status: "error", errors, values };

  const supabase = await createSupabaseClient({ keepLoggedIn: false });
  if (!supabase) return failed(ACCOUNTS_NOT_READY, values);

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name, consent_recorded_at: new Date().toISOString() },
      emailRedirectTo: await emailLink("/onboarding"),
    },
  });
  if (error) return failed(authErrorMessage(error.code), values);
  if (data.session) redirect("/onboarding");

  return {
    status: "done",
    message: `Check your email. If ${email} can be registered, we have sent a link to confirm it.`,
  };
}

export async function logIn(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").trim();
  const password = text(form, "password");
  const keepLoggedIn = form.get("keep") === "on";
  const values = { email };

  const errors: FieldErrors = {};
  const emailError = checkEmail(email);
  if (emailError) errors.email = emailError;
  if (!password) errors.password = "Enter your password.";
  if (Object.keys(errors).length > 0) return { status: "error", errors, values };

  const supabase = await createSupabaseClient({ keepLoggedIn });
  if (!supabase) return failed(ACCOUNTS_NOT_READY, values);

  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return failed(authErrorMessage(error.code), values);

  await setFlag(KEEP_COOKIE, keepLoggedIn, KEEP_SECONDS);
  redirect(await pageAfterLogin(supabase, data.user));
}

/**
 * Sends the browser to Google. The login finishes in `/auth/callback`.
 * `ticked` is the page's own checkbox: consent on Sign Up, keep on Log In.
 */
export async function continueWithGoogle(
  _: FormState,
  { page, ticked }: { page: "signup" | "login"; ticked: boolean },
): Promise<FormState> {
  const signingUp = page !== "login";
  if (signingUp && ticked !== true) return failed("Tick the box above to create an account.");

  const supabase = await createSupabaseClient();
  if (!supabase) return failed(ACCOUNTS_NOT_READY);

  const origin = (await headers()).get("origin");
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: origin ? `${origin}/auth/callback` : undefined },
  });
  if (error) return failed(authErrorMessage(error.code));

  await setFlag(GOOGLE_SIGN_UP_COOKIE, signingUp, GOOGLE_SIGN_UP_SECONDS);
  await setFlag(KEEP_COOKIE, !signingUp && ticked === true, KEEP_SECONDS);
  redirect(data.url);
}

/** The answer to the consent page. */
export async function agreeToConsent(_: FormState, form: FormData): Promise<FormState> {
  if (form.get("consent") !== "on") {
    return { status: "error", errors: { consent: "Tick this box to continue." } };
  }
  const supabase = await createSupabaseClient();
  if (!supabase) return failed(ACCOUNTS_NOT_READY);

  const { data } = await supabase.auth.getUser();
  if (!data.user || !(await recordConsent(supabase, data.user))) {
    await endLogin();
    redirect("/login?consent=failed");
  }
  redirect(await pageAfterLogin(supabase, data.user, true));
}

export async function declineConsent(): Promise<void> {
  await endLogin();
  redirect("/login?consent=declined");
}

export async function logOut(): Promise<void> {
  await endLogin();
  redirect("/login");
}

export async function requestPasswordReset(_: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").trim();
  const emailError = checkEmail(email);
  if (emailError) return { status: "error", errors: { email: emailError }, values: { email } };

  const supabase = await createSupabaseClient();
  if (!supabase) return failed(ACCOUNTS_NOT_READY, { email });

  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: await emailLink("/update-password"),
  });
  if (error) return failed(authErrorMessage(error.code), { email });

  // The same answer either way, so this form cannot reveal who has an account.
  return {
    status: "done",
    message: `If an account uses ${email}, a link to set a new password is on its way.`,
  };
}

export async function updatePassword(_: FormState, form: FormData): Promise<FormState> {
  const password = text(form, "password");
  const passwordError = checkNewPassword(password);
  if (passwordError) return { status: "error", errors: { password: passwordError } };

  const supabase = await createSupabaseClient();
  if (!supabase) return failed(ACCOUNTS_NOT_READY);

  const { data } = await supabase.auth.getUser();
  if (!data.user) {
    return failed("This reset link has expired or was already used. Ask for a new one.");
  }

  const { error } = await supabase.auth.updateUser({ password });
  if (error) return failed(authErrorMessage(error.code));

  // Whoever knew the old password should not stay logged in elsewhere.
  await supabase.auth.signOut({ scope: "others" });
  return { status: "done", message: "Your new password is saved." };
}

export type SaveResult = { saved: true } | { saved: false; message: string };

export async function saveOnboarding(input: {
  field: string;
  stage: string;
  room: string;
}): Promise<SaveResult> {
  const choices = cleanOnboarding(input);
  const supabase = await createSupabaseClient();
  if (!supabase) return { saved: false, message: ACCOUNTS_NOT_READY };

  const { data } = await supabase.auth.getUser();
  const user = data.user;
  if (!user || !hasConsent(user.user_metadata)) {
    return { saved: false, message: "Log in to save these choices." };
  }

  const { full_name, consent_recorded_at } = user.user_metadata;
  // Skipped questions are left out, so skipping never erases an earlier answer.
  const { error } = await supabase.from("profiles").upsert({
    id: user.id,
    ...(typeof full_name === "string" && { full_name }),
    ...(typeof consent_recorded_at === "string" && { consent_recorded_at }),
    ...(choices.field && { field: choices.field }),
    ...(choices.stage && { career_stage: choices.stage }),
    ...(choices.room && { preferred_room: choices.room }),
  });
  return error
    ? { saved: false, message: "Your choices could not be saved. Try again in a moment." }
    : { saved: true };
}
