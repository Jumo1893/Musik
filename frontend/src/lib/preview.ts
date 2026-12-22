// Reinhören: die 30-Sekunden-Hörprobe von Apple oder – in Listen – ein Video von YouTube. In der
// ganzen App läuft immer nur eines davon; was neu startet, hält das andere an. Abgespielt wird
// direkt von Apple bzw. YouTube, nichts wird gespeichert. Die Knöpfe dazu stehen in
// components/PreviewPlayer.tsx.

import type { PreviewSource } from './links.ts';

let audio: HTMLAudioElement | null = null;
/** Adresse der Hörprobe, die gerade läuft */
let playing: string | null = null;
/** Video, dessen Player in einer Liste gerade offen ist; steht derselbe Song mehrfach da, samt der Stelle */
let video: string | null = null;
/** Apple-Music-Link, dessen Hörprobe gesucht wird und danach starten soll */
let wanted: string | null = null;
/** Gefundene Hörproben je Apple-Music-Link; null: Apple hat zu diesem Song keine. */
const found = new Map<string, string | null>();
const listeners = new Set<() => void>();

function update(next: { playing: string | null; video: string | null }): void {
  if (next.playing === playing && next.video === video) return;
  playing = next.playing;
  video = next.video;
  for (const listener of listeners) listener();
}

function ended(): void {
  update({ playing: null, video });
}

function player(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio();
    audio.preload = 'none';
    audio.addEventListener('ended', ended);
    audio.addEventListener('error', ended);
  }
  return audio;
}

/** Meldet jede Änderung; gibt die Funktion zum Abmelden zurück. */
export function subscribePreview(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function playingPreview(): string | null {
  return playing;
}

export function openPreviewVideo(): string | null {
  return video;
}

/** Die schon gefundene Hörprobe zu einem Apple-Music-Link; undefined, solange nicht gesucht wurde. */
export function knownPreview(appleMusicUrl: string): string | null | undefined {
  return found.get(appleMusicUrl);
}

function startPreview(url: string): void {
  wanted = null;
  const element = player();
  element.src = url;
  update({ playing: url, video: null });
  element.play().catch(() => {
    if (playing === url) ended();
  });
}

/** Spielt eine Hörprobe ab; läuft sie schon, hält ein zweiter Aufruf sie an. */
export function togglePreview(url: string): void {
  if (playing === url) stopPreview();
  else startPreview(url);
}

/**
 * Sucht die Hörprobe zu einem Apple-Music-Link und spielt sie ab – es sei denn, inzwischen wurde
 * etwas anderes gestartet oder angehalten (der nächste Song angeklickt, die Seite verlassen).
 * Was gefunden wurde, sagt danach `knownPreview`.
 */
export async function findAndPlayPreview(
  appleMusicUrl: string,
  lookup: (appleMusicUrl: string) => Promise<string | null>,
): Promise<void> {
  wanted = appleMusicUrl;
  const url = await lookup(appleMusicUrl);
  found.set(appleMusicUrl, url);
  if (url !== null && wanted === appleMusicUrl) startPreview(url);
}

/** Öffnet den Player zu einem YouTube-Video in einer Liste bzw. schließt ihn wieder. */
export function togglePreviewVideo(videoId: string): void {
  const next = video === videoId ? null : videoId;
  stopPreview();
  update({ playing: null, video: next });
}

/** Hält alles an (etwa beim Schließen des Dialogs oder Verlassen der Seite). */
export function stopPreview(): void {
  wanted = null;
  if (audio) {
    audio.pause();
    audio.removeAttribute('src');
  }
  update({ playing: null, video: null });
}

/** Läuft oder startet gerade dieser Song, wird er angehalten – etwa wenn seine Zeile verschwindet. */
export function stopPreviewOf(source: PreviewSource | null): void {
  if (source === null) return;
  const active =
    'videoId' in source
      ? video === source.videoId
      : wanted === source.appleMusicUrl || (playing !== null && playing === found.get(source.appleMusicUrl));
  if (active) stopPreview();
}
