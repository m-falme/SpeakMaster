"use client";

import Link from "next/link";
import {
  startTransition,
  useActionState,
  useId,
  useRef,
  useState,
  type FormEvent,
  type Ref,
  type RefObject,
} from "react";
import {
  agreeToConsent,
  continueWithGoogle,
  declineConsent,
  logIn,
  requestPasswordReset,
  signUp,
  updatePassword,
  type FormState,
} from "@/app/actions";
import { Arrow } from "./arrow";

type Action = (state: FormState, form: FormData) => Promise<FormState>;

/**
 * Submitting through `onSubmit` keeps what was typed when an attempt fails.
 * Without JavaScript the form still posts to the same server action.
 */
function useAuthForm(action: Action) {
  const [state, send, sending] = useActionState(action, { status: "idle" });
  const form = {
    action: send,
    noValidate: true,
    className: "auth-form",
    onSubmit(event: FormEvent<HTMLFormElement>) {
      event.preventDefault();
      const data = new FormData(event.currentTarget);
      startTransition(() => send(data));
    },
  };
  return { state, sending, form };
}

export function SignUpForm() {
  const { state, sending, form } = useAuthForm(signUp);
  const consent = useRef<HTMLInputElement>(null);
  if (state.status === "done") return <Message state={state} />;

  return (
    <>
      <form {...form}>
        <Field
          label="Full Name"
          name="name"
          autoComplete="name"
          defaultValue={state.values?.name}
          error={state.errors?.name}
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.errors?.email}
        />
        <PasswordField autoComplete="new-password" error={state.errors?.password} />
        <ConsentBox ref={consent} error={state.errors?.consent} />
        <Message state={state} />
        <Submit sending={sending}>
          Create Account <Arrow />
        </Submit>
      </form>
      <GoogleButton page="signup" checkbox={consent} />
    </>
  );
}

export function ConsentForm() {
  const { state, sending, form } = useAuthForm(agreeToConsent);

  return (
    <>
      <form {...form}>
        <ConsentBox error={state.errors?.consent} />
        <Message state={state} />
        <Submit sending={sending}>
          Agree and Continue <Arrow />
        </Submit>
      </form>
      <form action={declineConsent} className="note-gap">
        <button type="submit" className="btn btn-secondary btn-wide" disabled={sending}>
          I Do Not Agree
        </button>
      </form>
    </>
  );
}

export function LogInForm() {
  const { state, sending, form } = useAuthForm(logIn);
  const keep = useRef<HTMLInputElement>(null);

  return (
    <>
      <form {...form}>
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.values?.email}
          error={state.errors?.email}
        />
        <PasswordField
          autoComplete="current-password"
          error={state.errors?.password}
          aside={
            <Link className="text-link" href="/forgot-password">
              Forgot Password?
            </Link>
          }
        />
        <label className="check-row">
          <input ref={keep} type="checkbox" name="keep" />
          <span>Keep me logged in on this desktop browser</span>
        </label>
        <Message state={state} />
        <Submit sending={sending}>
          Log In <Arrow />
        </Submit>
      </form>
      <GoogleButton page="login" checkbox={keep} />
    </>
  );
}

export function ForgotPasswordForm() {
  const { state, sending, form } = useAuthForm(requestPasswordReset);
  if (state.status === "done") return <Message state={state} />;

  return (
    <form {...form}>
      <Field
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        defaultValue={state.values?.email}
        error={state.errors?.email}
      />
      <Message state={state} />
      <Submit sending={sending}>
        Send Reset Link <Arrow />
      </Submit>
    </form>
  );
}

export function UpdatePasswordForm() {
  const { state, sending, form } = useAuthForm(updatePassword);

  if (state.status === "done") {
    return (
      <div className="auth-form">
        <Message state={state} />
        <Link className="btn btn-primary" href="/lobby">
          Go to the Lobby <Arrow />
        </Link>
      </div>
    );
  }

  return (
    <form {...form}>
      <PasswordField
        label="New Password"
        autoComplete="new-password"
        error={state.errors?.password}
      />
      <Message state={state} />
      <Submit sending={sending}>
        Save New Password <Arrow />
      </Submit>
    </form>
  );
}

function Message({ state }: { state: FormState }) {
  const failed = state.status === "error";
  return (
    <div role={failed ? "alert" : "status"}>
      {state.message && (
        <p className={failed ? "note note-error" : "note"}>{state.message}</p>
      )}
    </div>
  );
}

function Submit({ sending, children }: { sending: boolean; children: React.ReactNode }) {
  return (
    <button type="submit" className="btn btn-primary btn-wide" disabled={sending}>
      {sending ? "One moment…" : children}
    </button>
  );
}

/** The one consent sentence, on Sign Up and on the consent page. */
function ConsentBox({ ref, error }: { ref?: Ref<HTMLInputElement>; error?: string }) {
  return (
    <div>
      <label className="check-row">
        <input
          ref={ref}
          type="checkbox"
          name="consent"
          aria-invalid={Boolean(error)}
          aria-describedby={error && "consent-error"}
        />
        <span>
          I understand SpeakMaster stores my session metrics and transcripts, never raw audio or
          video.{" "}
          <Link className="text-link" href="/privacy" target="_blank">
            Privacy Policy
          </Link>
        </span>
      </label>
      {error && (
        <p className="field-error" id="consent-error">
          {error}
        </p>
      )}
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type?: "text" | "email";
  autoComplete: string;
  defaultValue?: string;
  error?: string;
};

function Field({ label, error, type = "text", ...input }: FieldProps) {
  const id = useId();
  return (
    <div>
      <div className="field-head">
        <label htmlFor={id}>{label}</label>
      </div>
      <input
        {...input}
        id={id}
        type={type}
        className="input"
        aria-invalid={Boolean(error)}
        aria-describedby={error && `${id}-error`}
      />
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function PasswordField({
  label = "Password",
  autoComplete,
  error,
  aside,
}: {
  label?: string;
  autoComplete: "new-password" | "current-password";
  error?: string;
  aside?: React.ReactNode;
}) {
  const id = useId();
  const [shown, setShown] = useState(false);

  return (
    <div>
      <div className="field-head">
        <label htmlFor={id}>{label}</label>
        {aside}
      </div>
      <div className="password">
        <input
          id={id}
          name="password"
          type={shown ? "text" : "password"}
          className="input"
          autoComplete={autoComplete}
          aria-invalid={Boolean(error)}
          aria-describedby={error && `${id}-error`}
        />
        <button
          type="button"
          aria-label={shown ? "Hide password" : "Show password"}
          onClick={() => setShown(!shown)}
        >
          {shown ? "Hide" : "Show"}
        </button>
      </div>
      {error && (
        <p className="field-error" id={`${id}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

function GoogleButton({
  page,
  checkbox,
}: {
  page: "signup" | "login";
  checkbox: RefObject<HTMLInputElement | null>;
}) {
  const [state, start, starting] = useActionState(continueWithGoogle, { status: "idle" });

  function leave() {
    const ticked = checkbox.current?.checked ?? false;
    startTransition(() => start({ page, ticked }));
  }

  return (
    <>
      <div className="divider">or</div>
      <button
        type="button"
        className="btn btn-secondary btn-wide"
        disabled={starting}
        onClick={leave}
      >
        <svg width="16" height="16" viewBox="0 0 48 48" aria-hidden="true">
          <path
            fill="#EA4335"
            d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.4 17.7 9.5 24 9.5z"
          />
          <path
            fill="#4285F4"
            d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"
          />
          <path
            fill="#FBBC05"
            d="M10.5 28.7A14.5 14.5 0 0 1 9.7 24c0-1.6.3-3.2.8-4.7l-7.9-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.9-6.1z"
          />
          <path
            fill="#34A853"
            d="M24 48c6.3 0 11.7-2.1 15.6-5.8l-7.7-6c-2.1 1.4-4.8 2.3-7.9 2.3-6.3 0-11.6-3.9-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"
          />
        </svg>
        Continue with Google
      </button>
      <div role="alert">
        {state.message && <p className="note note-error note-gap">{state.message}</p>}
      </div>
    </>
  );
}
