import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

/** Nachgebautes Audio-Element: merkt sich, was läuft, und lässt sich von Hand zu Ende bringen. */
class FakeAudio {
  static last: FakeAudio;
  preload = '';
  src = '';
  paused = true;
  readonly #listeners = new Map<string, () => void>();

  constructor() {
    FakeAudio.last = this;
  }

  addEventListener(type: string, listener: () => void) {
    this.#listeners.set(type, listener);
  }

  play() {
    this.paused = false;
    return Promise.resolve();
  }

  pause() {
    this.paused = true;
  }

  removeAttribute() {
    this.src = '';
  }

  emit(type: string) {
    this.#listeners.get(type)?.();
  }
}

const APPLE_A = 'https://music.apple.com/de/album/a/1?i=11';
const APPLE_B = 'https://music.apple.com/de/album/b/2?i=22';
const PREVIEW_A = 'https://audio-ssl.itunes.apple.com/a.m4a';
const PREVIEW_B = 'https://audio-ssl.itunes.apple.com/b.m4a';

/** Eine Suche, die erst antwortet, wenn der Test es sagt */
function pendingLookup() {
  let answer: (url: string | null) => void = () => undefined;
  const promise = new Promise<string | null>((resolve) => (answer = resolve));
  return { lookup: () => promise, answer };
}

describe('Reinhören', () => {
  let preview: typeof import('./preview.ts');

  beforeEach(async () => {
    vi.stubGlobal('Audio', FakeAudio);
    // Das Modul merkt sich den Stand; jeder Test bekommt ein frisches.
    vi.resetModules();
    preview = await import('./preview.ts');
  });

  afterEach(() => vi.unstubAllGlobals());

  test('es läuft immer nur eine Hörprobe; ein zweiter Klick hält sie an', () => {
    const changes = vi.fn();
    const unsubscribe = preview.subscribePreview(changes);
    preview.togglePreview(PREVIEW_A);
    expect(preview.playingPreview()).toBe(PREVIEW_A);
    preview.togglePreview(PREVIEW_B);
    expect(preview.playingPreview()).toBe(PREVIEW_B);
    expect(FakeAudio.last.src).toBe(PREVIEW_B);
    preview.togglePreview(PREVIEW_B);
    expect(preview.playingPreview()).toBeNull();
    expect(FakeAudio.last.paused).toBe(true);
    expect(changes).toHaveBeenCalledTimes(3);
    unsubscribe();

    preview.togglePreview(PREVIEW_A);
    FakeAudio.last.emit('ended');
    expect(preview.playingPreview()).toBeNull();
    expect(changes).toHaveBeenCalledTimes(3);
  });

  test('sucht die Hörprobe eines gespeicherten Songs und merkt sie sich', async () => {
    expect(preview.knownPreview(APPLE_A)).toBeUndefined();
    await preview.findAndPlayPreview(APPLE_A, async () => PREVIEW_A);
    expect(preview.playingPreview()).toBe(PREVIEW_A);
    expect(preview.knownPreview(APPLE_A)).toBe(PREVIEW_A);

    await preview.findAndPlayPreview(APPLE_B, async () => null);
    expect(preview.knownPreview(APPLE_B)).toBeNull();
  });

  test('klickt man schnell zwei Songs an, zählt der zweite – egal, wessen Suche länger dauert', async () => {
    const slow = pendingLookup();
    const first = preview.findAndPlayPreview(APPLE_A, slow.lookup);
    await preview.findAndPlayPreview(APPLE_B, async () => PREVIEW_B);
    slow.answer(PREVIEW_A);
    await first;
    expect(preview.playingPreview()).toBe(PREVIEW_B);
    // Gefunden ist gefunden: Beim nächsten Klick muss nicht noch einmal gesucht werden.
    expect(preview.knownPreview(APPLE_A)).toBe(PREVIEW_A);
  });

  test('wer die Seite verlässt oder den Song herausnimmt, hört ihn nicht mehr anlaufen', async () => {
    const leaving = pendingLookup();
    const left = preview.findAndPlayPreview(APPLE_A, leaving.lookup);
    preview.stopPreview();
    leaving.answer(PREVIEW_A);
    await left;
    expect(preview.playingPreview()).toBeNull();

    const removing = pendingLookup();
    const removed = preview.findAndPlayPreview(APPLE_B, removing.lookup);
    preview.stopPreviewOf({ appleMusicUrl: APPLE_B });
    removing.answer(PREVIEW_B);
    await removed;
    expect(preview.playingPreview()).toBeNull();
  });

  test('stopPreviewOf hält nur den genannten Song an', async () => {
    await preview.findAndPlayPreview(APPLE_A, async () => PREVIEW_A);
    preview.stopPreviewOf(null);
    preview.stopPreviewOf({ appleMusicUrl: APPLE_B });
    preview.stopPreviewOf({ videoId: 'dQw4w9WgXcQ' });
    expect(preview.playingPreview()).toBe(PREVIEW_A);
    preview.stopPreviewOf({ appleMusicUrl: APPLE_A });
    expect(preview.playingPreview()).toBeNull();
  });

  test('Hörprobe und YouTube-Video lösen einander ab', () => {
    preview.togglePreview(PREVIEW_A);
    preview.togglePreviewVideo('dQw4w9WgXcQ');
    expect([preview.playingPreview(), preview.openPreviewVideo()]).toEqual([null, 'dQw4w9WgXcQ']);
    preview.togglePreview(PREVIEW_A);
    expect([preview.playingPreview(), preview.openPreviewVideo()]).toEqual([PREVIEW_A, null]);
    preview.togglePreviewVideo('dQw4w9WgXcQ');
    preview.togglePreviewVideo('dQw4w9WgXcQ');
    expect([preview.playingPreview(), preview.openPreviewVideo()]).toEqual([null, null]);
  });
});
