// Knöpfe zum Reinhören – im Song-Dialog, beim Vergleichen und in den Top 5: die
// 30-Sekunden-Hörprobe von Apple oder der eingebettete YouTube-Player. Was gerade läuft,
// hält lib/preview.ts fest.

import { useState, useSyncExternalStore } from 'react';
import { Pause, Play, X } from 'lucide-react';
import { api, errorMessage } from '../api.ts';
import { previewSourceOf } from '../lib/links.ts';
import {
  findAndPlayPreview,
  knownPreview,
  openPreviewVideo,
  playingPreview,
  stopPreview,
  subscribePreview,
  togglePreview,
  togglePreviewVideo,
} from '../lib/preview.ts';
import type { Song } from '../types.ts';

/** Fragt die Hörprobe über die Track-ID aus dem Apple-Music-Link ab. */
async function lookupPreview(appleMusicUrl: string): Promise<string | null> {
  const found = await api.lookupLink(appleMusicUrl);
  return found.kind === 'apple' ? found.result.previewUrl : null;
}

interface PreviewButtonProps {
  /** Hörprobe; fehlt sie, holt `appleMusicUrl` sie beim ersten Klick über die Track-ID. */
  url: string | null;
  appleMusicUrl?: string | null;
  /** Für Screenreader, z. B. „Hurt von Johnny Cash“ */
  label: string;
  compact?: boolean;
}

/** Knopf zum Anhören der Hörprobe von Apple. */
export function PreviewButton({ url, appleMusicUrl, label, compact = false }: PreviewButtonProps) {
  const current = useSyncExternalStore(subscribePreview, playingPreview);
  const [state, setState] = useState<'idle' | 'loading' | 'error'>('idle');
  // undefined: noch nicht gesucht; null: gesucht, aber Apple hat keine
  const previewUrl = url ?? (appleMusicUrl ? knownPreview(appleMusicUrl) : undefined);
  const missing = previewUrl === null;
  const active = !!previewUrl && current === previewUrl;

  async function click() {
    if (previewUrl) {
      togglePreview(previewUrl);
      return;
    }
    if (!appleMusicUrl) return;
    setState('loading');
    try {
      await findAndPlayPreview(appleMusicUrl, lookupPreview);
      setState('idle');
    } catch (err) {
      console.warn('Hörprobe nicht gefunden:', errorMessage(err));
      setState('error');
    }
  }

  const title = missing
    ? 'Für diesen Song gibt es bei Apple keine Hörprobe.'
    : state === 'error'
      ? 'Die Hörprobe ließ sich gerade nicht laden.'
      : active
        ? 'Hörprobe anhalten'
        : 'Hörprobe von Apple Music anhören (30 Sekunden)';
  return (
    <button
      type="button"
      className={`preview-button ${compact ? 'preview-button-compact' : ''} ${active ? 'preview-button-active' : ''}`}
      aria-label={`${active ? 'Hörprobe anhalten' : 'Hörprobe anhören'}: ${label}`}
      aria-pressed={active}
      title={title}
      disabled={state === 'loading' || missing}
      onClick={(event) => {
        // In der Trefferliste soll der Klick nicht den Treffer übernehmen.
        event.stopPropagation();
        void click();
      }}
    >
      {active ? <Pause size={compact ? 14 : 16} aria-hidden /> : <Play size={compact ? 14 : 16} aria-hidden />}
      {!compact && (state === 'loading' ? 'Lade …' : missing ? 'Keine Hörprobe' : active ? 'Anhalten' : 'Anhören')}
    </button>
  );
}

interface SongPreviewProps {
  song: Song;
  /**
   * Kennung der Stelle, nötig, wenn derselbe Song mehrfach zu sehen ist (etwa in einem Dialog über
   * der Liste): Das Video öffnet sich dann nur hier.
   */
  spot?: string;
}

/**
 * Reinhören in einen Song der Bibliothek, als runder Knopf für Listen: die Hörprobe von Apple,
 * sonst das YouTube-Video, das dann `SongPreviewVideo` zeigt. Ohne beides gibt es keinen Knopf.
 */
export function SongPreviewButton({ song, spot = '' }: SongPreviewProps) {
  const openVideo = useSyncExternalStore(subscribePreview, openPreviewVideo);
  const source = previewSourceOf(song);
  if (!source) return null;
  const label = `${song.title} von ${song.artist}`;
  if ('appleMusicUrl' in source) {
    return <PreviewButton url={null} appleMusicUrl={source.appleMusicUrl} label={label} compact />;
  }
  const open = openVideo === spot + source.videoId;
  return (
    <button
      type="button"
      className={`preview-button preview-button-compact ${open ? 'preview-button-active' : ''}`}
      aria-label={`${open ? 'Video schließen' : 'Video abspielen'}: ${label}`}
      aria-expanded={open}
      title={open ? 'Video schließen' : 'Video von YouTube abspielen'}
      onClick={() => togglePreviewVideo(spot + source.videoId)}
    >
      {open ? <X size={14} aria-hidden /> : <Play size={14} aria-hidden />}
    </button>
  );
}

/** Der YouTube-Player zu `SongPreviewButton`, solange das Video dieses Songs offen ist. */
export function SongPreviewVideo({ song, spot = '' }: SongPreviewProps) {
  const openVideo = useSyncExternalStore(subscribePreview, openPreviewVideo);
  const source = previewSourceOf(song);
  if (!source || !('videoId' in source) || openVideo !== spot + source.videoId) return null;
  return <YoutubeEmbed videoId={source.videoId} title={`${song.title} von ${song.artist}`} onClose={stopPreview} />;
}

/**
 * Datensparsamer YouTube-Player (youtube-nocookie.com) in einem einklappbaren Bereich. Weil die
 * App sonst keinen Referrer schickt, braucht der Player ihn hier ausdrücklich (sonst „Error 153“);
 * YouTube erfährt dabei nur die Adresse der App, nicht die Seite.
 */
export function YoutubeEmbed({ videoId, title, onClose }: { videoId: string; title: string; onClose: () => void }) {
  return (
    <div className="youtube-embed">
      <div className="youtube-embed-head">
        <span className="field-hint">Abgespielt von youtube-nocookie.com</span>
        <button type="button" className="icon-button" aria-label="Player schließen" onClick={onClose}>
          <X size={16} aria-hidden />
        </button>
      </div>
      <iframe
        className="youtube-embed-frame"
        src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?autoplay=1&rel=0`}
        title={`YouTube-Video: ${title}`}
        allow="autoplay; encrypted-media; picture-in-picture"
        allowFullScreen
        referrerPolicy="strict-origin-when-cross-origin"
      />
    </div>
  );
}
