"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChevronDown, LogOut, Settings as SettingsIcon, User as UserIcon } from "lucide-react";

interface Props {
  initials: string;
  displayName: string;
  email: string;
  avatarUrl: string | null;
  signOutUrl: string;
}

export function AccountMenu({ initials, displayName, email, avatarUrl, signOutUrl }: Props) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <div className="account-menu" ref={ref}>
      <button className="account-trigger" onClick={() => setOpen((v) => !v)} aria-label="Account menu">
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="account-avatar account-avatar--img" />
        ) : (
          <span className="account-avatar">{initials}</span>
        )}
        <ChevronDown size={13} aria-hidden="true" />
      </button>
      {open && (
        <div className="account-popover" role="menu">
          <div className="account-identity">
            {avatarUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatarUrl} alt="" className="account-avatar account-avatar--img account-avatar--lg" />
            ) : (
              <span className="account-avatar account-avatar--lg">{initials}</span>
            )}
            <div>
              <strong>{displayName}</strong>
              <small>{email}</small>
            </div>
          </div>
          <div className="account-actions">
            <Link href="/settings" className="account-action" onClick={() => setOpen(false)}>
              <UserIcon size={14} aria-hidden="true" /> Profile
            </Link>
            <Link href="/settings" className="account-action" onClick={() => setOpen(false)}>
              <SettingsIcon size={14} aria-hidden="true" /> Settings
            </Link>
            <a href={signOutUrl} className="account-action account-action--danger">
              <LogOut size={14} aria-hidden="true" /> Sign out
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
