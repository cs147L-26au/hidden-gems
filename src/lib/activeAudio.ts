/**
 * Only one clip should play at a time, and nothing should play while a voice
 * memo records. Players register their pause function here when they start.
 */
let pauseCurrent: (() => void) | null = null;

export function pauseActiveAudio(): void {
  try {
    pauseCurrent?.();
  } catch {
    // The player was already released with its screen.
  }
  pauseCurrent = null;
}

export function setActiveAudio(pause: () => void): void {
  if (pauseCurrent !== pause) pauseActiveAudio();
  pauseCurrent = pause;
}
