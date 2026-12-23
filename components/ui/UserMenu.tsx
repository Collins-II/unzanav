"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";
import { ChevronDown, LogOut } from "lucide-react";
import { accountNavigationLinks } from "@/components/navigation-links";

type UserMenuProps = {
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
};

export function UserMenu({ open, onToggle, onNavigate }: UserMenuProps) {
  const { data: session } = useSession();
  const name = session?.user?.name || "Student";
  const initials = String(name)
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "ST";

  return (
    <div className="relative">
      <button
        type="button"
        aria-label="User menu"
        aria-expanded={open}
        onClick={onToggle}
        className="campus-user-button rounded-full border-emerald-100 bg-white/90 shadow-lg shadow-black/10 focus-visible:outline-2 focus-visible:outline-emerald-600"
      >
        <span className="campus-user-avatar rounded-full bg-emerald-800">{initials}</span>
        <span className="hidden max-w-32 truncate sm:inline">{name}</span>
        <ChevronDown size={14} />
      </button>
      {open && (
        <div className="campus-dropdown campus-account-dropdown rounded-2xl border-emerald-100">
          <p>YOUR ACCOUNT</p>
          {accountNavigationLinks.map((link) => (
            <Link key={link.href} href={link.href} onClick={onNavigate}>
              {link.label}
            </Link>
          ))}
          <button type="button" onClick={() => void signOut({ callbackUrl: "/login" })}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}
