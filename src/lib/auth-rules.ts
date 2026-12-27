export const MIN_PASSWORD_LENGTH = 8;
export const MAX_NAME_LENGTH = 120;

export type FieldErrors = Partial<Record<"name" | "email" | "password" | "consent", string>>;

export function checkEmail(email: string): string | undefined {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? undefined : "Enter a valid email address.";
}

export function checkNewPassword(password: string): string | undefined {
  return password.length >= MIN_PASSWORD_LENGTH
    ? undefined
    : `Use at least ${MIN_PASSWORD_LENGTH} characters.`;
}

export function checkSignUp(input: {
  name: string;
  email: string;
  password: string;
  consent: boolean;
}): FieldErrors {
  const errors: FieldErrors = {};
  if (!input.name) errors.name = "Enter your full name.";
  else if (input.name.length > MAX_NAME_LENGTH) errors.name = "This name is too long.";

  const email = checkEmail(input.email);
  if (email) errors.email = email;
  const password = checkNewPassword(input.password);
  if (password) errors.password = password;
  if (!input.consent) errors.consent = "Tick this box to create an account.";
  return errors;
}

/** True once the account holds the time its owner agreed to the consent sentence. */
export function hasConsent(metadata: Record<string, unknown> | undefined): boolean {
  const time = metadata?.consent_recorded_at;
  return typeof time === "string" && time !== "";
}

const OPEN_PAGES = [
  "/",
  "/consent",
  "/privacy",
  "/signup",
  "/login",
  "/forgot-password",
  "/update-password",
  "/auth/callback",
  "/auth/confirm",
];

/** Pages someone may see while logged in but not yet agreed. All others wait. */
export function isOpenBeforeConsent(path: string): boolean {
  return OPEN_PAGES.includes(path);
}

/** Plain wording for the errors a person can act on. */
export function authErrorMessage(code: string | undefined): string {
  switch (code) {
    case "invalid_credentials":
      return "That email and password do not match an account.";
    case "email_not_confirmed":
      return "Confirm your email first. Check your inbox for the link we sent.";
    case "user_already_exists":
    case "email_exists":
      return "An account already uses this email. Try logging in instead.";
    case "weak_password":
      return "Choose a stronger password.";
    case "same_password":
      return "Choose a password you have not used here before.";
    case "email_address_invalid":
      return "Enter a valid email address.";
    case "signup_disabled":
      return "New accounts are turned off at the moment.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Wait a few minutes, then try again.";
    default:
      return "Something went wrong and nothing was changed. Try again in a moment.";
  }
}

const EMAIL_LINK_TARGETS = ["/onboarding", "/update-password", "/lobby"] as const;

/** Emailed links may only lead to these pages, never to another site. */
export function emailLinkTarget(next: string | null): string {
  return EMAIL_LINK_TARGETS.find((target) => target === next) ?? "/lobby";
}

export function firstName(fullName: string | null | undefined): string | null {
  return fullName?.trim().split(/\s+/)[0] || null;
}
