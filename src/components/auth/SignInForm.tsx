"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type MagicLinkStatus = "idle" | "sending" | "sent" | "error";

export function SignInForm() {
  const [email, setEmail] = useState("");
  const [magicLinkStatus, setMagicLinkStatus] =
    useState<MagicLinkStatus>("idle");
  const [googlePending, setGooglePending] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleGoogleSignIn() {
    setErrorMessage(null);
    setGooglePending(true);
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setErrorMessage(error.message);
      setGooglePending(false);
    }
    // On success the browser is redirected to Google, so there's nothing
    // else to do here.
  }

  async function handleMagicLinkSubmit(event: React.FormEvent) {
    event.preventDefault();
    setErrorMessage(null);
    setMagicLinkStatus("sending");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });
    if (error) {
      setErrorMessage(error.message);
      setMagicLinkStatus("error");
      return;
    }
    setMagicLinkStatus("sent");
  }

  return (
    <div className="flex flex-col gap-6">
      <button
        type="button"
        onClick={handleGoogleSignIn}
        disabled={googlePending}
        className="rounded-md border border-[var(--color-paper-dot)] bg-white px-4 py-2 font-medium text-[var(--color-ink)] disabled:opacity-50"
      >
        {googlePending ? "Redirecting…" : "Continue with Google"}
      </button>

      <div className="flex items-center gap-2 text-sm text-[var(--color-ink-muted)]">
        <div className="h-px flex-1 bg-[var(--color-paper-dot)]" />
        or
        <div className="h-px flex-1 bg-[var(--color-paper-dot)]" />
      </div>

      {magicLinkStatus === "sent" ? (
        <p className="text-sm text-[var(--color-ink)]">
          Check <strong>{email}</strong> for a sign-in link.
        </p>
      ) : (
        <form
          onSubmit={handleMagicLinkSubmit}
          className="flex flex-col gap-3"
        >
          <label htmlFor="email" className="text-sm font-medium text-[var(--color-ink)]">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="rounded-md border border-[var(--color-paper-dot)] bg-white px-3 py-2 text-[var(--color-ink)]"
          />
          <button
            type="submit"
            disabled={magicLinkStatus === "sending"}
            className="rounded-md bg-[var(--color-ink)] px-4 py-2 font-medium text-white disabled:opacity-50"
          >
            {magicLinkStatus === "sending"
              ? "Sending…"
              : "Send me a sign-in link"}
          </button>
        </form>
      )}

      {errorMessage ? (
        <p className="text-sm text-red-600">{errorMessage}</p>
      ) : null}
    </div>
  );
}
