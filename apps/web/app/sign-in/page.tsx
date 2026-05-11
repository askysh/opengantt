import Link from "next/link";
import { redirect } from "next/navigation";
import { getSignInUrl, getSignUpUrl, withAuth } from "@workos-inc/authkit-nextjs";
import { snapshot } from "@/lib/capacity";
import { Bolt, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SignInPage() {
  const auth = await withAuth();
  if (auth.user) redirect("/");

  const [signInUrl, signUpUrl, cap] = await Promise.all([
    getSignInUrl(),
    getSignUpUrl(),
    snapshot()
  ]);

  if (cap.full) redirect("/full");

  return (
    <main className="auth-shell">
      <div className="auth-grid">
        <div className="auth-grid-pattern" aria-hidden="true" />
        <span className="auth-badge">
          <Bolt size={13} aria-hidden="true" /> Precision Project Scheduling
        </span>
        <h1>OpenGantt</h1>
        <p className="auth-tagline">
          High-performance planning for leads and engineers. Powerful complexity, simplified into a
          beautiful visual timeline.
        </p>

        <div className="auth-actions">
          <Link className="auth-button auth-button--primary" href={signInUrl}>
            Continue with WorkOS
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link className="auth-button" href={signUpUrl}>
            Create an account
          </Link>
        </div>

        <p className="auth-fineprint">
          {cap.count.toLocaleString()} / {cap.cap.toLocaleString()} seats taken.{" "}
          <Link href="/full">What happens at capacity?</Link>
        </p>
      </div>
    </main>
  );
}
