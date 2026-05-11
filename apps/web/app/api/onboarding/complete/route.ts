import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, users } from "@opengantt/db";
import { getCurrentUser } from "@/lib/workos";
import { createWorkspaceForUser } from "@/lib/server/seedWorkspace";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as
    | { workspaceName?: string; theme?: "light" | "dark"; loadSampleData?: boolean }
    | null;
  if (!body) return NextResponse.json({ error: "Invalid body" }, { status: 400 });

  const workspaceName = (body.workspaceName ?? "").trim();
  if (!workspaceName) {
    return NextResponse.json({ error: "Workspace name is required" }, { status: 400 });
  }
  const theme = body.theme === "dark" ? "dark" : "light";
  const loadSampleData = body.loadSampleData !== false;

  if (user.onboarded) {
    return NextResponse.json({ ok: true, alreadyOnboarded: true });
  }

  const db = getDb();
  await createWorkspaceForUser({
    userId: user.id,
    workspaceName,
    loadSampleData
  });

  await db
    .update(users)
    .set({ onboarded: true, themePreference: theme, updatedAt: new Date() })
    .where(eq(users.id, user.id));

  return NextResponse.json({ ok: true });
}
