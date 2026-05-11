import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/workos";
import { OnboardingClient } from "./OnboardingClient";

export const dynamic = "force-dynamic";

export default async function OnboardingPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (user.onboarded) redirect("/");

  return (
    <main className="auth-shell">
      <OnboardingClient
        defaultWorkspaceName={`${user.firstName ?? user.email.split("@")[0] ?? "My"}'s workspace`}
      />
    </main>
  );
}
