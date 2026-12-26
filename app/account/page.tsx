import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { WatchlistEditor } from "./watchlist-editor";
import { SavedEventsPanel } from "./saved-events";
import { DeleteAccountPanel } from "@/components/delete-account-panel";

async function signOut() {
  "use server";
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

export default async function AccountPage() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY) {
    redirect("/sign-in");
  }

  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const userId = typeof claims?.sub === "string" ? claims.sub : null;
  if (!userId) redirect("/sign-in");

  const email = typeof claims?.email === "string" ? claims.email : "Signed-in account";

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("display_name,timezone")
    .eq("user_id", userId)
    .maybeSingle();

  const { count: savedCount } = await supabase
    .from("saved_events")
    .select("event_id", { count: "exact", head: true })
    .eq("user_id", userId);

  return (
    <main className="account-page">
      <header className="account-header">
        <Link className="auth-brand" href="/">marketpulse <span>BETA</span></Link>
        <form action={signOut}>
          <button className="sign-out-button" type="submit">Sign out</button>
        </form>
      </header>

      <div className="account-content">
        <div className="eyebrow">PERSONAL WORKSPACE</div>
        <h1>Account</h1>
        <p className="account-email">{email}</p>

        <div className="account-summary">
          <div><span>Display name</span><strong>{profile?.display_name || "Not set"}</strong></div>
          <div><span>Timezone</span><strong>{profile?.timezone || "UTC"}</strong></div>
          <div><span>Saved events</span><strong>{savedCount ?? 0}</strong></div>
        </div>

        <WatchlistEditor />
        <SavedEventsPanel />
        <DeleteAccountPanel />

        <div className="account-back-link"><Link href="/">← Back to MarketPulse terminal</Link></div>
      </div>
    </main>
  );
}
