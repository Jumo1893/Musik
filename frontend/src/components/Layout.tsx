import { Bookmark, ChartColumn, Library, ListMusic, Music, Scale, Tags, Trophy, TvMinimalPlay } from 'lucide-react';
import { NavLink, Outlet } from 'react-router';
import { weekStartOf } from '../lib/weeks.ts';
import { useMerkliste, useTop5Weeks } from '../queries.ts';

const NAVIGATION = [
  { to: '/songs', label: 'Songs', icon: Library },
  { to: '/merkliste', label: 'Merkliste', icon: Bookmark },
  { to: '/vergleichen', label: 'Vergleichen', icon: Scale },
  { to: '/top5', label: 'Top 5', icon: Trophy },
  { to: '/kategorien', label: 'Kategorien', icon: Tags },
  { to: '/playlists', label: 'Playlists', icon: ListMusic },
  { to: '/auswertung', label: 'Auswertung', icon: ChartColumn },
  { to: '/youtube', label: 'YouTube', icon: TvMinimalPlay },
] as const;

/**
 * Erinnert an die Top 5: Ist für die laufende Woche noch nichts gewählt, aber für eine frühere,
 * steht ein Punkt am Menüpunkt. Wer die Top 5 nie benutzt, sieht ihn nicht.
 */
function useTop5Open(): boolean {
  const weeks = useTop5Weeks().data ?? [];
  const currentWeek = weekStartOf(new Date());
  return weeks.length > 0 && !weeks.some((week) => week.weekStart === currentWeek);
}

export function Layout() {
  // Offene Einträge der Merkliste stehen als Zahl in der Navigation.
  const openNotes = useMerkliste().data?.length ?? 0;
  const top5Open = useTop5Open();
  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-mark" aria-hidden>
            <Music size={18} />
          </span>
          <span className="brand-name">Musik</span>
        </div>
        <nav className="nav" aria-label="Hauptnavigation">
          {NAVIGATION.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`}>
              <Icon size={18} aria-hidden />
              {label}
              {to === '/merkliste' && openNotes > 0 && (
                <span className="nav-count" aria-label={`${openNotes} offen`}>
                  {openNotes}
                </span>
              )}
              {to === '/top5' && top5Open && (
                <span className="nav-dot" role="img" aria-label="für diese Woche noch offen" title="Für diese Woche noch offen" />
              )}
            </NavLink>
          ))}
        </nav>
        <p className="sidebar-note">Gespeichert werden nur Angaben und Links zu deinen Songs – keine Audiodateien.</p>
      </aside>
      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}
