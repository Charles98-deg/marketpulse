"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Trash2 } from "lucide-react";

export function DeleteAccountPanel() {
  const router = useRouter();
  const [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function deleteAccount() {
    if (confirmation !== "DELETE" || busy) return;
    setBusy(true);
    setMessage("");

    try {
      const response = await fetch("/api/account", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmation }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error ?? "Account deletion failed.");

      router.replace("/?accountDeleted=1");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Account deletion failed.");
      setBusy(false);
    }
  }

  return (
    <section className="delete-account-panel" aria-labelledby="delete-account-title">
      <div className="delete-account-heading">
        <AlertTriangle size={15} />
        <h2 id="delete-account-title">Delete account</h2>
      </div>
      <p>This permanently deletes your account, watchlist, saved events, private research notes and beta feedback submissions. This action cannot be undone.</p>
      <label>
        Type DELETE to confirm
        <input
          value={confirmation}
          onChange={(event) => setConfirmation(event.target.value)}
          autoComplete="off"
          spellCheck={false}
        />
      </label>
      <button
        type="button"
        onClick={() => void deleteAccount()}
        disabled={busy || confirmation !== "DELETE"}
      >
        <Trash2 size={13} />
        {busy ? "Deleting account…" : "Permanently delete account"}
      </button>
      {message && <p className="delete-account-message" role="alert">{message}</p>}
    </section>
  );
}
