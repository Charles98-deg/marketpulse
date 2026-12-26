import Link from "next/link";
import type { ReactNode } from "react";

export function LegalLayout({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="legal-page">
      <header className="legal-header">
        <Link href="/" className="legal-brand">marketpulse</Link>
        <Link href="/" className="legal-back">Back to terminal</Link>
      </header>
      <article className="legal-content">
        <div className="eyebrow">MARKETPULSE · BETA</div>
        <h1>{title}</h1>
        <p className="legal-description">{description}</p>
        <div className="legal-placeholder-notice">
          Draft for product review. Operator identity, contact details, effective date and governing jurisdiction must be completed and reviewed before public launch.
        </div>
        {children}
      </article>
    </main>
  );
}
