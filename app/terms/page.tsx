import type { Metadata } from "next";
import { LegalLayout } from "@/components/legal-layout";

export const metadata: Metadata = {
  title: "Terms | MarketPulse",
  description: "Terms for using the MarketPulse beta event-intelligence workspace.",
};

export default function TermsPage() {
  return (
    <LegalLayout
      title="Terms of use"
      description="Conditions for accessing the MarketPulse research and event-intelligence beta."
    >
      <p><strong>Operator:</strong> [Operator legal name] · <strong>Contact:</strong> [Contact email] · <strong>Effective date:</strong> [Launch date] · <strong>Governing jurisdiction:</strong> [Jurisdiction]</p>

      <h2>1. Beta service</h2>
      <p>MarketPulse is an evolving beta research workspace. Features, data sources, availability and limits may change. The service may be interrupted, delayed or withdrawn while it is developed.</p>

      <h2>2. Informational use only</h2>
      <p>MarketPulse provides source-linked economic, policy and geopolitical information, daily market context and AI-generated explanations. It does not provide investment, financial, legal or tax advice, and it is not a broker, exchange, portfolio manager or trade-execution service.</p>
      <p>Nothing in MarketPulse is a recommendation to buy, sell or hold an instrument. You are responsible for your own research, decisions and risk management.</p>

      <h2>3. Data and AI limitations</h2>
      <p>Sources may publish corrections, delays or incomplete information. A verified publication does not necessarily verify every underlying claim. Daily Treasury yields are not intraday quotes. Embedded charts are supplied by third parties and may have different sessions, prices and delays from your broker.</p>
      <p>AI-generated interpretations can be wrong, omit relevant context or misread source material. They must not be treated as verified facts, predictions or trading signals. MarketPulse does not guarantee accuracy, completeness, timeliness or uninterrupted access.</p>

      <h2>4. Accounts and user content</h2>
      <p>You are responsible for protecting your account credentials and for content you add to your private workspace. Do not submit passwords, API keys, payment credentials or information you are not authorised to store. You retain responsibility for ensuring your content is lawful and does not infringe another person&apos;s rights.</p>

      <h2>5. Acceptable use</h2>
      <p>You must not attempt to disrupt the service, bypass access controls, probe systems without permission, misuse provider APIs, redistribute third-party data contrary to its licence, or use the service for unlawful activity.</p>

      <h2>6. Third-party services</h2>
      <p>MarketPulse may link to or embed third-party services, including official publishers, TradingView/OANDA, Supabase, Vercel and Google Gemini. Their content, availability and terms are controlled by those providers. You are responsible for reviewing applicable third-party terms.</p>

      <h2>7. Intellectual property</h2>
      <p>MarketPulse software, branding and original interface content belong to the operator or their respective licensors. Official-source material and third-party chart content remain subject to their publishers&apos; rights and terms.</p>

      <h2>8. Suspension and termination</h2>
      <p>The operator may suspend access where necessary to protect the service, comply with law or address misuse. Signed-in users can permanently delete their account and associated personal workspace data from the Account page.</p>

      <h2>9. Disclaimers and liability</h2>
      <p>To the extent permitted by applicable law, the beta is provided on an “as is” and “as available” basis without warranties. The operator must have this section reviewed and adapted to the governing jurisdiction before public launch; it does not replace mandatory consumer or data-protection rights.</p>

      <h2>10. Changes and contact</h2>
      <p>Terms may change as the beta evolves. Continued use after a revised version takes effect constitutes acceptance only where permitted by applicable law. Contact [Contact email] with questions.</p>
    </LegalLayout>
  );
}
