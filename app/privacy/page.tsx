import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal-layout";

export const metadata: Metadata = {
  title: "Privacy | MarketPulse",
  description: "How MarketPulse handles account data, private research notes and event-analysis requests.",
};

export default function PrivacyPage() {
  return (
    <LegalLayout
      title="Privacy policy"
      description="What MarketPulse processes, why it is needed, and how private workspace data is handled."
    >
      <p><strong>Operator:</strong> [Operator legal name] · <strong>Privacy contact:</strong> [Privacy contact email] · <strong>Effective date:</strong> [Launch date]</p>

      <h2>1. Information we process</h2>
      <ul>
        <li><strong>Account information:</strong> email address and account identifier used by Supabase authentication.</li>
        <li><strong>Workspace information:</strong> watchlist selections, saved event references, private research notes and beta feedback submissions you create.</li>
        <li><strong>Service information:</strong> event-source requests, timestamps, error information and basic operational logs required to operate and secure the service. For AI abuse prevention, MarketPulse stores a keyed hash of the requester network address for short-lived usage limits; the application rate-limit table does not store raw IP addresses. Expired keyed entries older than two days are pruned when the rate limiter next runs. Hosting and infrastructure providers may process network identifiers in their own operational logs.</li>
        <li><strong>Public source information:</strong> official economic releases, government statements, sanctions notices and daily Treasury yield observations.</li>
      </ul>

      <h2>2. Private workspace content</h2>
      <p>Your research notes are stored as private account data. Row Level Security restricts note access to the account that created them. Research notes are not included in Gemini analysis requests and are not shown to other users.</p>

      <h2>3. AI analysis requests</h2>
      <p>When you request an AI interpretation, MarketPulse sends the selected public event&apos;s title, publisher, source timestamps, source URL, summary, extracted facts, verification state and uncertainty notes to Google&apos;s Gemini API. For OFAC notices, the server extracts introductory context and section headings while excluding individual sanctions-list personal identifiers from the AI prompt. Your private research notes are not sent.</p>
      <p>AI output may be inaccurate or incomplete. It is an informational interpretation, not financial advice or a trading instruction.</p>

      <h2>4. Service providers</h2>
      <p>MarketPulse uses Supabase for authentication and database services, Vercel for hosting, Google for requested AI analysis, GitHub Actions for scheduled source ingestion, and TradingView/OANDA reference widgets for external chart displays. These providers process information under their own terms and privacy policies.</p>

      <h2>5. Cookies and storage</h2>
      <p>Authentication cookies are used to maintain your signed-in session. MarketPulse does not intentionally use advertising cookies or sell personal information.</p>

      <h2>6. Sharing and retention</h2>
      <p>We do not sell private workspace content. Account data and private notes are retained while the account is active and for the period needed to provide, secure or resolve issues with the service. Operational logs may be retained separately for security and reliability. Complete retention periods must be set by the operator before launch.</p>

      <h2>7. Your choices</h2>
      <p>You can remove saved events and private notes from the workspace. Signed-in users can permanently delete their account and associated personal workspace data from the Account page. To request account-data access or raise a privacy concern, contact [Privacy contact email].</p>

      <h2>8. International processing and security</h2>
      <p>Service providers may process information in countries other than your own. Database access controls and server-side secret handling are used to reduce risk, but no online service can guarantee absolute security.</p>

      <h2>9. Changes and contact</h2>
      <p>This policy may change as the beta develops. For privacy questions or requests, contact [Privacy contact email].</p>
    </LegalLayout>
  );
}
