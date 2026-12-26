"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { MessageSquareText, Send } from "lucide-react";
import { feedbackCategories } from "@/lib/feedback-validation";

const categoryLabels: Record<(typeof feedbackCategories)[number], string> = {
  data_accuracy: "Data accuracy",
  source_quality: "Source quality",
  ai_analysis: "AI analysis",
  missing_event: "Missing event",
  usability: "Usability",
  bug: "Bug report",
  other: "Other",
};

export function BetaFeedbackForm({ eventId = null }: { eventId?: string | null }) {
  const [category, setCategory] = useState<(typeof feedbackCategories)[number]>("data_accuracy");
  const [rating, setRating] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error" | "sign_in">("idle");
  const [feedbackMessage, setFeedbackMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || message.trim().length < 5) return;
    setStatus("sending");
    setFeedbackMessage("");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          rating: rating ? Number(rating) : null,
          message,
          eventId,
        }),
      });
      const payload = await response.json();

      if (response.status === 401) {
        setStatus("sign_in");
        return;
      }
      if (!response.ok) throw new Error(payload.error ?? "Feedback could not be submitted.");

      setMessage("");
      setRating("");
      setStatus("sent");
      setFeedbackMessage("Thank you. Your feedback has been recorded.");
    } catch (error) {
      setStatus("error");
      setFeedbackMessage(error instanceof Error ? error.message : "Feedback could not be submitted.");
    }
  }

  return (
    <details className="beta-feedback" id="beta-feedback">
      <summary><MessageSquareText size={14} /> Share beta feedback</summary>
      <p>Tell us what is inaccurate, missing, unclear or useful. Feedback is private to the MarketPulse team. Do not include passwords, API keys or account credentials.</p>
      <form onSubmit={submit}>
        <label>
          What is this about?
          <select value={category} onChange={(event) => setCategory(event.target.value as (typeof feedbackCategories)[number])}>
            {feedbackCategories.map((item) => <option value={item} key={item}>{categoryLabels[item]}</option>)}
          </select>
        </label>
        <label>
          How useful was this part? (optional)
          <select value={rating} onChange={(event) => setRating(event.target.value)}>
            <option value="">No rating</option>
            <option value="1">1 — Not useful</option>
            <option value="2">2 — Slightly useful</option>
            <option value="3">3 — Adequate</option>
            <option value="4">4 — Useful</option>
            <option value="5">5 — Very useful</option>
          </select>
        </label>
        <label>
          Your feedback
          <textarea
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            rows={4}
            maxLength={4000}
            minLength={5}
            required
            placeholder="Describe what you noticed and what would make MarketPulse more useful…"
          />
        </label>
        <button type="submit" disabled={status === "sending" || message.trim().length < 5}>
          <Send size={12} /> {status === "sending" ? "Sending…" : "Submit feedback"}
        </button>
      </form>
      {status === "sign_in" ? (
        <p className="beta-feedback-message"><Link href="/sign-in">Sign in</Link> to submit feedback.</p>
      ) : feedbackMessage ? (
        <p className="beta-feedback-message" role={status === "error" ? "alert" : "status"}>{feedbackMessage}</p>
      ) : null}
    </details>
  );
}
