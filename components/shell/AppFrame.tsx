"use client";

import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import type { ReactNode } from "react";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";
import { MobileNav } from "@/components/MobileNav";

const PUBLIC_CHROME = new Set(["/contact"]);

function PublicFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col pb-20 lg:pb-0">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar />
      <div id="main-content" className="flex-1">{children}</div>
      <Footer />
      <MobileNav />
    </div>
  );
}

function StudentWorkspace({ children }: { children: ReactNode }) {
  const { data: session } = useSession();
  return (
    <div className="student-app">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <Navbar />
      <div className="app-workspace">
        <main id="main-content" className="app-main">{children}</main>
        <footer className="app-footer">
          <span>&copy; {new Date().getFullYear()} University of Zambia · UNZA Navigator</span>
          <span><i /> Signed in as {session?.user?.studentId || session?.user?.name || "Student"}</span>
        </footer>
      </div>
    </div>
  );
}

export function AppFrame({ children }: { children: ReactNode }) {
  const pathname = usePathname() || "/";
  const { status } = useSession();
  if (pathname === "/login" || pathname === "/employer" || pathname.startsWith("/employer/")) return <>{children}</>;
  if (pathname === "/") {
    return (
      <>
        <a href="#main-content" className="skip-link">Skip to content</a>
        {children}
        <MobileNav className="xl:hidden" />
      </>
    );
  }
  const publicChrome = PUBLIC_CHROME.has(pathname) || (pathname === "/navigation" && status !== "authenticated");
  if (publicChrome) return <PublicFrame>{children}</PublicFrame>;
  return <StudentWorkspace>{children}</StudentWorkspace>;
}
