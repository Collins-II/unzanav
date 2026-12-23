'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ArrowUpRight, ChevronDown, Menu, User, X } from 'lucide-react';
import BrandLogo from '@/components/brand-logo';
import { NotificationBell } from '@/components/notifications';
import { useNotifications } from '@/lib/useNotifications';
import { useChatUnread } from '@/lib/ChatUnreadContext';
import { navigationGroups, publicNavigationLinks } from '@/components/navigation-links';
import { UserMenu } from '@/components/ui/UserMenu';

function NavbarNotifications() {
  const { unreadCount } = useNotifications();
  return (
    <div className="rounded-full bg-white shadow-lg shadow-black/10">
      <NotificationBell unreadCount={unreadCount} />
    </div>
  );
}

export function CampusNavbar() {
  const { status } = useSession();
  const pathname = usePathname();
  const { unread } = useChatUnread();
  const [menuOpen, setMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const navbarRef = useRef<HTMLDivElement>(null);
  const isAuthenticated = status === 'authenticated';
  const isActive = (href: string) => href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`);
  const closeMenus = () => {
    setMenuOpen(false);
    setOpenDropdown(null);
  };

  useEffect(() => {
    function onPointerDown(event: PointerEvent) {
      if (!navbarRef.current?.contains(event.target as Node)) closeMenus();
    }

    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, []);

  return (
    <div
      ref={navbarRef}
      className="pointer-events-auto relative flex min-w-0 h-20 items-center justify-between gap-3 max-[359px]:gap-2"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && (menuOpen || openDropdown)) {
          const trigger = navbarRef.current?.querySelector<HTMLButtonElement>('button[aria-expanded="true"]');
          closeMenus();
          trigger?.focus();
          if (menuOpen) menuButtonRef.current?.focus();
        }
      }}
    >
      <Link
        href="/"
        aria-label="UNZA Navigator home"
        className="shrink-0 border-b-[5px] border-emerald-700 bg-transparent py-0 pl-1.5 pr-4 shadow-lg shadow-black/30 backdrop-blur-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 max-[359px]:pr-2"
      >
        <BrandLogo />
      </Link>
      <div className="flex min-w-0 flex-nowrap items-center gap-2 max-[359px]:gap-1">
        <nav aria-label="Campus navigation" className="hidden items-center gap-1 rounded-full bg-white/90 p-1 shadow-lg shadow-black/10 backdrop-blur-md xl:flex">
          {isAuthenticated ? <>
            <Link href="/dashboard" aria-current={isActive('/dashboard') ? 'page' : undefined} onClick={closeMenus} className={`campus-nav-link rounded-full px-4 py-2 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600 ${isActive('/dashboard') ? 'is-active bg-emerald-50' : ''}`}>
              Dashboard
            </Link>
            {navigationGroups.map((group) => (
              <div key={group.label} className="relative">
                <button
                  type="button"
                  className={`campus-nav-link rounded-full px-4 py-2 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600 ${group.links.some((link) => isActive(link.href)) ? 'is-active bg-emerald-50' : ''}`}
                  aria-expanded={openDropdown === group.label}
                  onClick={() => setOpenDropdown(openDropdown === group.label ? null : group.label)}
                >
                  {group.label}<ChevronDown size={14} />
                </button>
                {openDropdown === group.label && (
                  <div className="campus-dropdown rounded-2xl border-emerald-100">
                    <p>{group.label}</p>
                    {group.links.map((link) => (
                      <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined} onClick={closeMenus}>
                        {link.label}
                        {link.href === '/chat' && unread > 0 && <span className="campus-nav-count">{unread > 99 ? '99+' : unread}</span>}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </> : publicNavigationLinks.map((link) => (
            <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined} className={`campus-nav-link rounded-full px-4 py-2 transition-colors hover:bg-emerald-50 focus-visible:outline-2 focus-visible:outline-emerald-600 ${isActive(link.href) ? 'is-active bg-emerald-50' : ''}`}>
              {link.label}
            </Link>
          ))}
        </nav>
        {isAuthenticated && <NavbarNotifications />}
        {isAuthenticated ? (
          <UserMenu
            open={openDropdown === 'account'}
            onToggle={() => {
              setMenuOpen(false);
              setOpenDropdown(openDropdown === 'account' ? null : 'account');
            }}
            onNavigate={closeMenus}
          />
        ) : status === 'unauthenticated' && pathname !== '/login' ? (
          <div className="hidden gap-2 sm:flex">
            <Link href="/login" className="inline-flex items-center gap-2 rounded-full border border-emerald-100 bg-white/90 px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-lg shadow-black/10 transition hover:bg-emerald-50">
              <User size={14} />Sign in
            </Link>
            <Link href="/login?mode=register" className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white shadow-lg shadow-emerald-900/15 transition hover:bg-emerald-800">
              Register<ArrowUpRight size={15} />
            </Link>
          </div>
        ) : null}
        <button
          ref={menuButtonRef}
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          aria-controls="home-navigation"
          onClick={() => {
            setOpenDropdown(null);
            setMenuOpen((open) => !open);
          }}
          className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-white text-emerald-800 shadow-lg shadow-black/10 xl:hidden max-[359px]:h-10 max-[359px]:w-10"
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>
      {menuOpen && (
        <nav id="home-navigation" aria-label="More campus navigation" className="absolute inset-x-0 top-full mt-3 max-h-[60dvh] overflow-y-auto rounded-2xl border border-emerald-100 bg-white p-2 shadow-xl xl:hidden">
          {isAuthenticated ? <>
            <Link href="/dashboard" aria-current={isActive('/dashboard') ? 'page' : undefined} onClick={closeMenus} className={`campus-mobile-link rounded-xl border-b-0 transition-colors hover:bg-emerald-50 ${isActive('/dashboard') ? 'bg-emerald-50 text-emerald-800' : ''}`}>
              Dashboard<ArrowUpRight size={15} />
            </Link>
            {navigationGroups.map((group) => (
              <div key={group.label} className="campus-mobile-group">
                <p>{group.label}</p>
                {group.links.map((link) => (
                  <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined} onClick={closeMenus} className={`campus-mobile-link rounded-xl border-b-0 transition-colors hover:bg-emerald-50 ${isActive(link.href) ? 'bg-emerald-50 text-emerald-800' : ''}`}>
                    {link.label}
                    {link.href === '/chat' && unread > 0 ? <span className="campus-nav-count">{unread > 99 ? '99+' : unread}</span> : <ArrowUpRight size={15} />}
                  </Link>
                ))}
              </div>
            ))}
          </> : <>
            {publicNavigationLinks.map((link) => (
              <Link key={link.href} href={link.href} aria-current={isActive(link.href) ? 'page' : undefined} onClick={closeMenus} className={`campus-mobile-link rounded-xl border-b-0 transition-colors hover:bg-emerald-50 ${isActive(link.href) ? 'bg-emerald-50 text-emerald-800' : ''}`}>
                {link.label}<ArrowUpRight size={15} />
              </Link>
            ))}
            <div className="mt-4 flex flex-col gap-2">
              <Link href="/login" onClick={closeMenus} className="w-full rounded-full border border-emerald-100 bg-white py-2.5 text-center text-sm font-semibold text-slate-700">
                Student Sign in
              </Link>
              <Link href="/login?mode=register" onClick={closeMenus} className="w-full rounded-full bg-emerald-700 py-2.5 text-center text-sm font-semibold text-white">
                Create Student Account
              </Link>
            </div>
          </>}
        </nav>
      )}
    </div>
  );
}
