import { redirect } from "next/navigation";
import { getCurrentUser, userDisplayName, userInitials } from "@/lib/workos";
import { WorkspaceShell } from "@/components/WorkspaceShell";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  if (!user.onboarded) redirect("/onboarding");

  return (
    <WorkspaceShell
      userId={user.id}
      displayName={userDisplayName(user)}
      initials={userInitials(user)}
      email={user.email}
      avatarUrl={user.avatarUrl}
      signOutUrl="/sign-out"
    />
  );
}
