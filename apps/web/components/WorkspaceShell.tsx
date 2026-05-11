"use client";

import { useEffect, useState } from "react";
import { ToastProvider, useToast } from "@/components/Toast";
import { StoreProvider, useStore, useActions } from "@/lib/store";
import { SidebarNav } from "@/components/SidebarNav";
import { Topbar } from "@/components/Topbar";
import { ProjectsView } from "@/components/views/ProjectsView";
import { PlannerView } from "@/components/views/PlannerView";
import { ResourcesView } from "@/components/views/ResourcesView";
import { RisksView } from "@/components/views/RisksView";
import { ReportsView } from "@/components/views/ReportsView";
import { SettingsView } from "@/components/views/SettingsView";

export interface SessionInfo {
  userId: string;
  displayName: string;
  initials: string;
  email: string;
  avatarUrl: string | null;
  signOutUrl: string;
}

export function WorkspaceShell(props: SessionInfo) {
  return (
    <ToastProvider>
      <StoreProvider userId={props.userId}>
        <Workspace session={props} />
      </StoreProvider>
    </ToastProvider>
  );
}

function Workspace({ session }: { session: SessionInfo }) {
  const { state } = useStore();
  const { setThemeMode: _setThemeMode } = useActions();
  const toast = useToast();
  const [todayLabel, setTodayLabel] = useState("");
  const [sheetModalOpen, setSheetModalOpen] = useState(false);

  useEffect(() => {
    document.documentElement.dataset.theme = state.themeMode;
  }, [state.themeMode]);

  useEffect(() => {
    setTodayLabel(new Date().toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }));
  }, []);

  return (
    <main className="app-shell">
      <Topbar
        session={session}
        onSheetSync={() => setSheetModalOpen(true)}
      />
      <div className="workspace">
        <SidebarNav />
        <div className="view-wrap">
          {state.view === "projects" && <ProjectsView />}
          {state.view === "planner" && <PlannerView />}
          {state.view === "resources" && <ResourcesView />}
          {state.view === "risks" && <RisksView />}
          {state.view === "reports" && <ReportsView />}
          {state.view === "settings" && <SettingsView />}
        </div>
      </div>
      <footer className="statusbar">
        <span>OpenGantt · {state.themeMode} mode</span>
        <span>Postgres · workspace persisted</span>
        <span suppressHydrationWarning>Today: {todayLabel}</span>
        <span style={{ marginLeft: "auto" }}>Signed in as {session.email}</span>
      </footer>

      {sheetModalOpen && (
        <div className="sheet-modal-backdrop" onClick={() => setSheetModalOpen(false)}>
          <div className="sheet-modal" onClick={(e) => e.stopPropagation()}>
            <strong>Sheets sync ships in M2</strong>
            <p>
              Two-way Google Sheets sync is the next milestone. The schema is already in place
              (<code>sheet_connections</code>, <code>sync_jobs</code>, <code>sync_conflicts</code>).
            </p>
            <p>
              See the <a href="/docs/roadmap">roadmap</a> for what&apos;s next.
            </p>
            <div className="auth-actions">
              <button
                className="auth-button"
                onClick={() => {
                  setSheetModalOpen(false);
                  toast.notify("We'll ping you when Sheets sync lands.", "info");
                }}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
