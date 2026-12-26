"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";

type Props = { configured: boolean };

export function SignInForm({ configured }: Props) {
  const router = useRouter();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [legalAccepted, setLegalAccepted] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!configured || busy) return;
    if (mode === "sign-up" && !legalAccepted) {
      setMessage("Please accept the Terms and Privacy Policy to create an account.");
      return;
    }

    setBusy(true);
    setMessage("");

    try {
      const supabase = createClient();
      if (mode === "sign-in") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace("/account");
        router.refresh();
      } else {
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin + "/auth/callback?next=/account",
            data: {
              terms_accepted_at: new Date().toISOString(),
              terms_version: "beta-draft-2026-12-26",
              privacy_version: "beta-draft-2026-12-26",
            },
          },
        });
        if (error) throw error;
        if (data.session) {
          router.replace("/");
          router.refresh();
        } else {
          setMessage("Check your email for the confirmation link to finish creating your account.");
        }
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication could not be completed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <Link className="auth-brand" href="/">marketpulse <span>BETA</span></Link>
      <section className="auth-card">
        <div className="eyebrow">MARKETPULSE ACCOUNT</div>
        <h1>{mode === "sign-in" ? "Welcome back" : "Create your account"}</h1>
        <p className="auth-intro">
          {mode === "sign-in"
            ? "Sign in to access your saved events and personal workspace."
            : "Create an account to save events and configure your watchlist."}
        </p>

        {!configured ? (
          <div className="auth-config-notice" role="status">
            Account access is being prepared. Supabase project credentials have not been connected yet.
            The public market intelligence pages remain available without an account.
          </div>
        ) : (
          <form className="auth-form" onSubmit={handleSubmit}>
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
              />
            </label>
            <label>
              Password
              <input
                type="password"
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                minLength={8}
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="At least 8 characters"
              />
            </label>
            {mode === "sign-up" && (
              <label className="auth-legal">
                <input
                  type="checkbox"
                  checked={legalAccepted}
                  onChange={(event) => setLegalAccepted(event.target.checked)}
                  required
                />
                <span>
                  I agree to the <Link href="/terms">Terms of Use</Link> and have read the <Link href="/privacy">Privacy Policy</Link>.
                </span>
              </label>
            )}
            <button type="submit" disabled={busy}>
              {busy ? "Please wait…" : mode === "sign-in" ? "Sign in" : "Create account"}
            </button>
            {message && <p className="auth-message" role="status">{message}</p>}
          </form>
        )}

        <div className="auth-switch">
          {mode === "sign-in" ? "New to MarketPulse?" : "Already have an account?"}
          {" "}
          <button
            type="button"
            onClick={() => {
              setMode(mode === "sign-in" ? "sign-up" : "sign-in");
              setLegalAccepted(false);
              setMessage("");
            }}
          >
            {mode === "sign-in" ? "Create an account" : "Sign in"}
          </button>
        </div>
      </section>
      <p className="auth-footer">MarketPulse is an informational research workspace, not a trading signal service.</p>
    </main>
  );
}
