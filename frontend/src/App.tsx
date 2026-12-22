import { Link, Navigate, Route, Routes } from 'react-router';
import { Layout } from './components/Layout.tsx';
import { EmptyState } from './components/ui.tsx';
import { CategoriesPage } from './pages/CategoriesPage.tsx';
import { ComparePage } from './pages/ComparePage.tsx';
import { GeneratorPage } from './pages/GeneratorPage.tsx';
import { MerklistePage } from './pages/MerklistePage.tsx';
import { PlaylistPage } from './pages/PlaylistPage.tsx';
import { PlaylistsPage } from './pages/PlaylistsPage.tsx';
import { ReleaseYearsPage } from './pages/ReleaseYearsPage.tsx';
import { SongsPage } from './pages/SongsPage.tsx';
import { StatsPage } from './pages/StatsPage.tsx';
import { Top5Page } from './pages/Top5Page.tsx';
import { Top5PeriodPage } from './pages/Top5PeriodPage.tsx';
import { YoutubeImportPage } from './pages/YoutubeImportPage.tsx';
import { YoutubePage } from './pages/YoutubePage.tsx';

function NotFoundPage() {
  return (
    <EmptyState title="Diese Seite gibt es nicht">
      <Link to="/songs">Zur Songliste</Link>
    </EmptyState>
  );
}

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/songs" replace />} />
        <Route path="songs" element={<SongsPage />} />
        <Route path="songs/erscheinungsjahre" element={<ReleaseYearsPage />} />
        <Route path="merkliste" element={<MerklistePage />} />
        <Route path="vergleichen/zwischenstand?" element={<ComparePage />} />
        <Route path="top5" element={<Top5Page />} />
        <Route path="top5/:week" element={<Top5Page />} />
        <Route path="top5/monat/:period?" element={<Top5PeriodPage kind="month" />} />
        <Route path="top5/quartal/:period?" element={<Top5PeriodPage kind="quarter" />} />
        <Route path="top5/jahr/:period?" element={<Top5PeriodPage kind="year" />} />
        <Route path="kategorien" element={<CategoriesPage />} />
        <Route path="playlists" element={<PlaylistsPage />} />
        <Route path="playlists/neu" element={<GeneratorPage />} />
        <Route path="playlists/:id" element={<PlaylistPage />} />
        <Route path="auswertung" element={<StatsPage />} />
        <Route path="youtube" element={<YoutubePage />} />
        <Route path="youtube/playlists/:id" element={<YoutubeImportPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
