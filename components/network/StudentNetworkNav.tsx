import Link from 'next/link';
import { Network, Trophy, UserRound, Users } from 'lucide-react';

type Section = 'discover' | 'connections' | 'leaderboard' | 'profile';

const links = [
  { section: 'discover', href: '/students', label: 'Students', icon: Users },
  { section: 'connections', href: '/students?view=connections', label: 'Connections', icon: Network },
  { section: 'leaderboard', href: '/leaderboard', label: 'Leaderboards', icon: Trophy },
  { section: 'profile', href: '/profile', label: 'My profile', icon: UserRound },
] as const;

export function StudentNetworkNav({ active }: { active?: Section }) {
  return (
    <nav aria-label="Student community" className="flex flex-wrap gap-2 rounded-2xl border border-border bg-card p-2">
      {links.map(({ section, href, label, icon: Icon }) => (
        <Link key={section} href={href} aria-current={active === section ? 'page' : undefined}
          className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition-colors ${active === section ? 'bg-emerald-700 text-white' : 'text-muted-foreground hover:bg-emerald-50 hover:text-emerald-900'}`}>
          <Icon size={16} aria-hidden="true" />{label}
        </Link>
      ))}
    </nav>
  );
}
