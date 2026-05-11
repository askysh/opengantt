"use client";

import { useEffect, useRef, useState } from "react";
import { Bell, ChevronDown, CircleHelp, Filter, Search, Sheet } from "lucide-react";
import Link from "next/link";
import { useStore, useActions } from "@/lib/store";
import { AccountMenu } from "@/components/AccountMenu";
import type { SessionInfo } from "@/components/WorkspaceShell";

interface TopbarProps {
  onSheetSync: () => void;
  session: SessionInfo;
}

const viewTitles: Record<string, string> = {
  projects: "Gantts",
  planner: "Planner",
  resources: "Resources",
  risks: "Risks",
  reports: "Portfolio Reports",
  settings: "Settings"
};

export function Topbar({ onSheetSync, session }: TopbarProps) {
  const { state, workspace, activeProject } = useStore();
  const { setSearch, setFilter } = useActions();

  const subtitle =
    state.view === "planner" && activeProject
      ? activeProject.name
      : state.view === "projects"
      ? `${workspace.gantts.length} gantts`
      : state.view === "resources"
      ? `${workspace.resources.length} resources`
      : state.view === "risks"
      ? `${workspace.risks.length} tracked risks`
      : workspace.name;

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="brand-meta">
          <strong>OpenGantt</strong>
          <span>{viewTitles[state.view] ?? "Workspace"} · {subtitle}</span>
        </div>
      </div>

      <label className="searchbox">
        <Search size={16} />
        <input
          aria-label="Search"
          placeholder="Search tasks, gantts, owners..."
          value={state.searchText}
          onChange={(event) => setSearch(event.target.value)}
        />
        <kbd>/</kbd>
      </label>
      <button className={`filter-button ${state.filterOn ? "active" : ""}`} onClick={() => setFilter(!state.filterOn)}>
        <Filter size={15} />
        Filter
        {state.filterOn && <span>on</span>}
      </button>

      <div className="sync-state" title="Sheets sync ships in M2">
        <span />
        <strong>Sheets sync</strong>
        <small>Local · ships in M2</small>
      </div>

      <button
        className="sheet-button"
        onClick={onSheetSync}
        title="Sheets sync ships in M2 — click for details"
      >
        <Sheet size={15} />
        Connect Sheet
        <ChevronDown size={13} />
      </button>

      <NotificationsButton />
      <HelpButton />
      <AccountMenu
        initials={session.initials}
        displayName={session.displayName}
        email={session.email}
        avatarUrl={session.avatarUrl}
        signOutUrl={session.signOutUrl}
      />
    </header>
  );
}

function NotificationsButton() {
  const { open, ref, toggle, close } = usePopover();
  return (
    <div className="topbar-popover" ref={ref}>
      <button
        className={`icon-button ${open ? "active" : ""}`}
        aria-label="Notifications"
        onClick={toggle}
      >
        <Bell size={16} />
      </button>
      {open && (
        <div className="popover-panel" role="dialog">
          <div className="popover-header">
            <strong>Notifications</strong>
            <button className="popover-close" onClick={close} aria-label="Close">×</button>
          </div>
          <div className="popover-body popover-empty">
            <strong>You&apos;re all caught up</strong>
            <span>Real-time notifications turn on when Sheets sync ships (M2).</span>
          </div>
        </div>
      )}
    </div>
  );
}

function HelpButton() {
  const { open, ref, toggle, close } = usePopover();
  return (
    <div className="topbar-popover" ref={ref}>
      <button
        className={`icon-button ${open ? "active" : ""}`}
        aria-label="Help"
        onClick={toggle}
      >
        <CircleHelp size={16} />
      </button>
      {open && (
        <div className="popover-panel" role="dialog">
          <div className="popover-header">
            <strong>Help</strong>
            <button className="popover-close" onClick={close} aria-label="Close">×</button>
          </div>
          <div className="popover-body">
            <ul className="popover-list">
              <li>
                <kbd>/</kbd>
                <span>Search the workspace</span>
              </li>
              <li>
                <kbd>Tab</kbd>
                <span>Indent task in Planner</span>
              </li>
              <li>
                <kbd>Shift+Tab</kbd>
                <span>Outdent task</span>
              </li>
              <li>
                <kbd>Esc</kbd>
                <span>Close inspector / dialog</span>
              </li>
            </ul>
            <hr />
            <Link href="/docs/roadmap" onClick={close} className="popover-link">
              View product roadmap →
            </Link>
            <a
              className="popover-link"
              href="https://github.com/opengantt/opengantt"
              target="_blank"
              rel="noreferrer"
            >
              GitHub repository →
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

function usePopover() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    if (open) {
      document.addEventListener("mousedown", onDoc);
      document.addEventListener("keydown", onKey);
    }
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return {
    open,
    ref,
    toggle: () => setOpen((v) => !v),
    close: () => setOpen(false)
  };
}
