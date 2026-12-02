"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { ArrowUpRight, ChevronDown, LogOut, Menu, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import BrandLogo from "@/components/brand-logo";
import { NotificationBell } from "@/components/notifications";
import { useNotifications } from "@/lib/useNotifications";
import { useChatUnread } from "@/lib/ChatUnreadContext";

const publicLinks = [
  { label: "Explore campus", href: "/" },
  { label: "Navigate", href: "/navigation" },
  { label: "Room bookings", href: "/bookings" },
  { label: "Timetable", href: "/timetable" },
  { label: "Study circles", href: "/chat" },
];

const groups = [
  { label: "Campus", links: [
    { label: "Explore campus", href: "/" },
    { label: "Navigate", href: "/navigation" },
    { label: "Room bookings", href: "/bookings" },
    { label: "Timetable", href: "/timetable" },
    { label: "Quizzes, tests & exams", href: "/assessments" },
    { label: "Exam-prep resources", href: "/exam-prep" },
    { label: "Campus services", href: "/commerce" },
  ] },
  { label: "Community", links: [
    { label: "Study circles", href: "/chat" },
    { label: "Discover students", href: "/students" },
    { label: "Connections", href: "/connections" },
    { label: "Mentorship", href: "/mentorship" },
    { label: "Alumni", href: "/alumni" },
    { label: "Leaderboard", href: "/leaderboard" },
  ] },
  { label: "Careers", links: [
    { label: "Internships", href: "/internships" },
    { label: "Graduate opportunities & bursaries", href: "/opportunities" },
    { label: "Companies", href: "/companies" },
    { label: "Career advisor", href: "/career-advisor" },
    { label: "Training & workshops", href: "/training" },
  ] },
];

const accountLinks = [
  { label: "Dashboard", href: "/dashboard" },
  { label: "Professional profile", href: "/profile" },
  { label: "Academic results", href: "/academic" },
  { label: "My applications", href: "/my-applications" },
  { label: "Account settings & payments", href: "/dashboard#account" },
  { label: "Analytics privacy", href: "/analytics-privacy" },
  { label: "Notifications", href: "/notifications" },
];

function Notifications() {
  const { unreadCount } = useNotifications();
  return <NotificationBell unreadCount={unreadCount} />;
}

export default function Navbar() {
  const pathname = usePathname();
  const { status, data: session } = useSession();
  const { unread } = useChatUnread();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const authenticated = status === "authenticated";
  const isActive = (href: string) => href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  const closeMenus = () => { setMenuOpen(false); setOpenDropdown(null); };

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!headerRef.current?.contains(event.target as Node)) closeMenus();
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        const trigger = headerRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]');
        closeMenus();
        trigger?.focus();
      }
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return (
    <header ref={headerRef} className="relative z-[1200] border-b border-border bg-white">
      <div className="border-b border-border bg-[var(--brand-soft)]">
        <div className="campus-container flex items-center justify-between gap-3 py-2 text-[10px] font-semibold text-slate-600">
          <span>UNIVERSITY OF ZAMBIA <span className="mx-2 text-slate-300">/</span> YOUR CAMPUS, CONNECTED.</span>
          <span className="hidden sm:block">Lusaka, Zambia</span>
        </div>
      </div>
      <div className="campus-container flex h-20 items-center justify-between gap-4">
        <Link href="/" aria-label="UNZA Navigator home" onClick={closeMenus}><BrandLogo /></Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-7 xl:flex">
          {authenticated ? <>
            <Link href="/dashboard" aria-current={isActive("/dashboard") ? "page" : undefined} onClick={closeMenus} className={`campus-nav-link ${isActive("/dashboard") ? "is-active" : ""}`}>Dashboard</Link>
            {groups.map(group => <div key={group.label} className="relative">
              <button type="button" className={`campus-nav-link ${group.links.some(link => isActive(link.href)) ? "is-active" : ""}`} aria-expanded={openDropdown === group.label} onClick={() => setOpenDropdown(openDropdown === group.label ? null : group.label)}>
                {group.label}<ChevronDown size={14} />
              </button>
              {openDropdown === group.label && <div className="campus-dropdown">
                <p>{group.label}</p>
                {group.links.map(link => <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? "page" : undefined} onClick={closeMenus}>
                  {link.label}{link.href === "/chat" && unread > 0 && <span className="campus-nav-count">{unread > 99 ? "99+" : unread}</span>}
                </Link>)}
              </div>}
            </div>)}
          </> : publicLinks.map(link => <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? "page" : undefined} className={`campus-nav-link ${isActive(link.href) ? "is-active" : ""}`}>{link.label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          {authenticated && <Notifications />}
          {authenticated ? <div className="relative">
            <button type="button" aria-label="User menu" aria-expanded={openDropdown === "account"} onClick={() => { setMenuOpen(false); setOpenDropdown(openDropdown === "account" ? null : "account"); }} className="campus-user-button">
              <span className="campus-user-avatar">{String(session?.user?.name || "Student").split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]?.toUpperCase()).join("") || "ST"}</span>
              <span className="hidden max-w-32 truncate sm:inline">{session?.user?.name || "Student"}</span>
              <ChevronDown size={14} />
            </button>
            {openDropdown === "account" && <div className="campus-dropdown campus-account-dropdown">
              <p>YOUR ACCOUNT</p>
              {accountLinks.map(link => <Link key={link.href} href={link.href} onClick={closeMenus}>{link.label}</Link>)}
              <button type="button" onClick={() => void signOut({ callbackUrl: "/login" })}><LogOut size={15} /> Sign out</button>
            </div>}
          </div> : <div className="hidden gap-2 sm:flex">
            <Link href="/login" className="inline-flex items-center gap-2 rounded border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"><User size={14} />Sign in</Link>
            <Link href="/login?mode=register" className="inline-flex items-center gap-2 rounded bg-[var(--brand-ink)] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-primary">Register<ArrowUpRight size={15} /></Link>
          </div>}
          <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="campus-menu" onClick={() => { setOpenDropdown(null); setMenuOpen(!menuOpen); }} className="grid h-11 w-11 place-items-center rounded-lg border border-border xl:hidden">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {menuOpen && <nav id="campus-menu" aria-label="More navigation" className="campus-mobile-menu xl:hidden">
        {authenticated ? <>
          <Link href="/dashboard" onClick={closeMenus} className="campus-mobile-link">Dashboard <ArrowUpRight size={15} /></Link>
          {groups.map(group => <div key={group.label} className="campus-mobile-group">
            <p>{group.label}</p>
            {group.links.map(link => <Link key={link.href} href={link.href} onClick={closeMenus} className="campus-mobile-link">{link.label}{link.href === "/chat" && unread > 0 ? <span className="campus-nav-count">{unread > 99 ? "99+" : unread}</span> : <ArrowUpRight size={15} />}</Link>)}
          </div>)}
        </> : <>
          {publicLinks.map(link => <Link key={link.href} href={link.href} onClick={closeMenus} className="campus-mobile-link">{link.label}<ArrowUpRight size={15} /></Link>)}
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/login" onClick={closeMenus} className="w-full rounded border border-slate-200 py-2.5 text-center text-sm font-semibold text-slate-700">Student Sign in</Link>
            <Link href="/login?mode=register" onClick={closeMenus} className="w-full rounded bg-[var(--brand-ink)] py-2.5 text-center text-sm font-semibold text-white">Create Student Account</Link>
          </div>
        </>}
      </nav>}
    </header>
  );
}
