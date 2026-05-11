import { promises as fs } from "node:fs";
import path from "node:path";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function RoadmapPage() {
  const file = path.join(process.cwd(), "..", "..", "docs", "plans", "roadmap.md");
  let body = "";
  try {
    body = await fs.readFile(file, "utf8");
  } catch {
    body = "_Roadmap doc not found at `docs/plans/roadmap.md`._";
  }
  return (
    <main className="auth-shell">
      <article className="auth-card auth-card--wide" style={{ width: 760, maxWidth: "100%" }}>
        <Link href="/" className="popover-link" style={{ marginBottom: 8 }}>
          ← Back to workspace
        </Link>
        <h1>OpenGantt Roadmap</h1>
        <pre
          style={{
            whiteSpace: "pre-wrap",
            wordBreak: "break-word",
            fontFamily: "ui-monospace, SFMono-Regular, monospace",
            fontSize: 12.5,
            lineHeight: 1.6,
            color: "var(--text)",
            background: "var(--surface-soft)",
            padding: 18,
            borderRadius: 12,
            border: "1px solid var(--line)",
            maxHeight: "70vh",
            overflow: "auto"
          }}
        >
          {body}
        </pre>
      </article>
    </main>
  );
}
