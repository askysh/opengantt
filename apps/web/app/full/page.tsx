import Link from "next/link";
import { snapshot } from "@/lib/capacity";

export const dynamic = "force-dynamic";

export default async function FullPage() {
  const { count, cap } = await snapshot();
  return (
    <main className="auth-shell">
      <div className="auth-card auth-card--wide">
        <div className="auth-badge">Waitlist</div>
        <h1>OpenGantt is at capacity right now</h1>
        <p>
          We're holding the free tier at <strong>{cap.toLocaleString()}</strong> active accounts so we
          don't get surprised by a bill. You're seeing this because we've already onboarded{" "}
          <strong>{count.toLocaleString()}</strong> people.
        </p>
        <p>
          Pop us a note and we'll let you in as soon as a seat opens up. Existing accounts keep
          working as normal.
        </p>
        <div className="auth-actions">
          <a className="auth-button auth-button--primary" href="mailto:waitlist@opengantt.dev">
            Join the waitlist
          </a>
          <Link className="auth-button" href="/sign-in">
            Back to sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
