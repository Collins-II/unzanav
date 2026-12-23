"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowUpRight, ChevronDown, Menu, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import BrandLogo from "@/components/brand-logo";
import { NotificationBell } from "@/components/notifications";
import { useNotifications } from "@/lib/useNotifications";
import { useChatUnread } from "@/lib/ChatUnreadContext";
import { navigationGroups, publicNavigationLinks } from "@/components/navigation-links";
import { UserMenu } from "@/components/ui/UserMenu";

function Notifications() {
  const { unreadCount } = useNotifications();
  return <NotificationBell unreadCount={unreadCount} />;
}

export default function Navbar() {
  const pathname = usePathname();
  const { status } = useSession();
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
    <header ref={headerRef} className="relative z-[1200] bg-transparent">
      <div className="bg-transparent">
        <div className="campus-container flex items-center justify-between gap-3 py-2 text-[10px] font-semibold text-slate-600">
          <span>UNIVERSITY OF ZAMBIA <span className="mx-2 text-slate-300">/</span> YOUR CAMPUS, CONNECTED.</span>
          <span className="hidden sm:block">Lusaka, Zambia</span>
        </div>
      </div>
      <div className="campus-container flex h-20 items-center justify-between gap-4">
       <Link
        href="/"
        aria-label="UNZA Navigator home"
        className="shrink-0 border-b-[5px] border-emerald-700 bg-transparent py-0 pl-1.5 pr-4 shadow-lg shadow-black/30 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 max-[359px]:pr-2"
      >
        <BrandLogo />
      </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-1 rounded-full bg-white/90 p-1 shadow-lg shadow-black/10 backdrop-blur-md xl:flex">
          {authenticated ? <>
            <Link href="/dashboard" aria-current={isActive("/dashboard") ? "page" : undefined} onClick={closeMenus} className={`campus-nav-link rounded-full px-4 py-2 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600 ${isActive("/dashboard") ? "is-active bg-emerald-50" : ""}`}>Dashboard</Link>
            {navigationGroups.map(group => <div key={group.label} className="relative">
              <button type="button" className={`campus-nav-link rounded-full px-4 py-2 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600 ${group.links.some(link => isActive(link.href)) ? "is-active bg-emerald-50" : ""}`} aria-expanded={openDropdown === group.label} onClick={() => setOpenDropdown(openDropdown === group.label ? null : group.label)}>
                {group.label}<ChevronDown size={14} />
              </button>
              {openDropdown === group.label && <div className="campus-dropdown rounded-2xl border-emerald-100">
                <p>{group.label}</p>
                {group.links.map(link => <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? "page" : undefined} onClick={closeMenus}>
                  {link.label}{link.href === "/chat" && unread > 0 && <span className="campus-nav-count">{unread > 99 ? "99+" : unread}</span>}
                </Link>)}
              </div>}
            </div>)}
          </> : publicNavigationLinks.map(link => <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? "page" : undefined} className={`campus-nav-link rounded-full px-4 py-2 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600 ${isActive(link.href) ? "is-active bg-emerald-50" : ""}`}>{link.label}</Link>)}
        </nav>
        <div className="flex items-center gap-2">
          {authenticated && <div className="rounded-full bg-white shadow-lg shadow-black/10"><Notifications /></div>}
          {authenticated ? <UserMenu
            open={openDropdown === "account"}
            onToggle={() => {
              setMenuOpen(false);
              setOpenDropdown(openDropdown === "account" ? null : "account");
            }}
            onNavigate={closeMenus}
          /> : <div className="hidden gap-2 sm:flex">
            <Link href="/login" className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white/90 px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-lg shadow-black/10 transition hover:bg-emerald-50"><User size={14} />Sign in</Link>
            <Link href="/login?mode=register" className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-emerald-800">Register<ArrowUpRight size={15} /></Link>
          </div>}
          <button type="button" aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="campus-menu" onClick={() => { setOpenDropdown(null); setMenuOpen(!menuOpen); }} className="grid h-11 w-11 place-items-center rounded-full bg-white text-emerald-800 shadow-lg shadow-black/10 focus-visible:outline-2 focus-visible:outline-emerald-600 xl:hidden">
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
      {menuOpen && <nav id="campus-menu" aria-label="More navigation" className="campus-mobile-menu rounded-2xl border border-emerald-100 xl:hidden">
        {authenticated ? <>
          <Link href="/dashboard" aria-current={isActive("/dashboard") ? "page" : undefined} onClick={closeMenus} className={`campus-mobile-link rounded-xl border-b-0 transition-colors hover:bg-emerald-50 ${isActive("/dashboard") ? "bg-emerald-50 text-emerald-800" : ""}`}>Dashboard <ArrowUpRight size={15} /></Link>
          {navigationGroups.map(group => <div key={group.label} className="campus-mobile-group">
            <p>{group.label}</p>
            {group.links.map(link => <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? "page" : undefined} onClick={closeMenus} className={`campus-mobile-link rounded-xl border-b-0 transition-colors hover:bg-emerald-50 ${isActive(link.href) ? "bg-emerald-50 text-emerald-800" : ""}`}>{link.label}{link.href === "/chat" && unread > 0 ? <span className="campus-nav-count">{unread > 99 ? "99+" : unread}</span> : <ArrowUpRight size={15} />}</Link>)}
          </div>)}
        </> : <>
          {publicNavigationLinks.map(link => <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? "page" : undefined} onClick={closeMenus} className={`campus-mobile-link rounded-xl border-b-0 transition-colors hover:bg-emerald-50 ${isActive(link.href) ? "bg-emerald-50 text-emerald-800" : ""}`}>{link.label}<ArrowUpRight size={15} /></Link>)}
          <div className="mt-4 flex flex-col gap-2">
            <Link href="/login" onClick={closeMenus} className="w-full rounded-full border border-emerald-100 bg-white py-2.5 text-center text-sm font-semibold text-slate-700">Student Sign in</Link>
            <Link href="/login?mode=register" onClick={closeMenus} className="w-full rounded-full bg-emerald-700 py-2.5 text-center text-sm font-semibold text-white">Create Student Account</Link>
          </div>
        </>}
      </nav>}
    </header>
  );
}
