"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, Check, Bolt, Sparkles } from "lucide-react";

type Step = 0 | 1 | 2;

interface Props {
  defaultWorkspaceName: string;
}

export function OnboardingClient({ defaultWorkspaceName }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<Step>(0);
  const [workspaceName, setWorkspaceName] = useState(defaultWorkspaceName);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [loadSampleData, setLoadSampleData] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit() {
    setError(null);
    startTransition(async () => {
      try {
        const res = await fetch("/api/onboarding/complete", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ workspaceName: workspaceName.trim(), theme, loadSampleData })
        });
        if (!res.ok) {
          const body = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(body.error ?? `Failed (${res.status})`);
        }
        router.replace("/");
        router.refresh();
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  return (
    <div className="auth-card">
      <div className="onboarding-progress">
        {[0, 1, 2].map((i) => (
          <span key={i} className={`dot ${step >= i ? "active" : ""} ${step === i ? "current" : ""}`} />
        ))}
      </div>

      {step === 0 && (
        <>
          <span className="auth-badge">
            <Bolt size={13} aria-hidden="true" /> Step 1 of 3
          </span>
          <h2>Name your workspace</h2>
          <p>This is where your gantts, resources, and risks will live. You can rename it any time.</p>
          <label className="auth-field">
            <span>Workspace name</span>
            <input
              autoFocus
              value={workspaceName}
              onChange={(e) => setWorkspaceName(e.target.value)}
              placeholder="Acme Q3 Programs"
            />
          </label>
          <div className="auth-actions">
            <button
              className="auth-button auth-button--primary"
              disabled={!workspaceName.trim()}
              onClick={() => setStep(1)}
            >
              Continue <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </>
      )}

      {step === 1 && (
        <>
          <span className="auth-badge">
            <Sparkles size={13} aria-hidden="true" /> Step 2 of 3
          </span>
          <h2>Pick a theme</h2>
          <p>You can switch later from Settings.</p>
          <div className="theme-grid">
            <button
              type="button"
              className={`theme-card theme-card--light ${theme === "light" ? "selected" : ""}`}
              onClick={() => setTheme("light")}
            >
              <div className="theme-preview theme-preview--light" aria-hidden="true">
                <span /><span /><span />
              </div>
              <strong>Light</strong>
              <small>Calm whites and soft slate</small>
              {theme === "light" && <Check size={14} className="theme-check" />}
            </button>
            <button
              type="button"
              className={`theme-card theme-card--dark ${theme === "dark" ? "selected" : ""}`}
              onClick={() => setTheme("dark")}
            >
              <div className="theme-preview theme-preview--dark" aria-hidden="true">
                <span /><span /><span />
              </div>
              <strong>Dark</strong>
              <small>Deep slate with neon accents</small>
              {theme === "dark" && <Check size={14} className="theme-check" />}
            </button>
          </div>
          <div className="auth-actions">
            <button className="auth-button" onClick={() => setStep(0)}>
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
            <button className="auth-button auth-button--primary" onClick={() => setStep(2)}>
              Continue <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </>
      )}

      {step === 2 && (
        <>
          <span className="auth-badge">Step 3 of 3</span>
          <h2>Start with a sample, or a blank slate?</h2>
          <p>
            The sample portfolio gives you four programs (Platform, Portal, Data, Mobile) so you can
            click around immediately. You can delete it any time.
          </p>
          <div className="theme-grid">
            <button
              type="button"
              className={`theme-card ${loadSampleData ? "selected" : ""}`}
              onClick={() => setLoadSampleData(true)}
            >
              <strong>Load the sample portfolio</strong>
              <small>4 gantts, 30+ tasks, sample resources and risks</small>
              {loadSampleData && <Check size={14} className="theme-check" />}
            </button>
            <button
              type="button"
              className={`theme-card ${!loadSampleData ? "selected" : ""}`}
              onClick={() => setLoadSampleData(false)}
            >
              <strong>Start blank</strong>
              <small>Empty workspace, ready to import</small>
              {!loadSampleData && <Check size={14} className="theme-check" />}
            </button>
          </div>
          {error && <div className="auth-error">{error}</div>}
          <div className="auth-actions">
            <button className="auth-button" onClick={() => setStep(1)} disabled={pending}>
              <ArrowLeft size={16} aria-hidden="true" /> Back
            </button>
            <button
              className="auth-button auth-button--primary"
              onClick={submit}
              disabled={pending}
            >
              {pending ? "Setting up…" : "Enter OpenGantt"} <ArrowRight size={16} aria-hidden="true" />
            </button>
          </div>
        </>
      )}
    </div>
  );
}
