/** Session flag + replay channel for the launch intro film. */

export const INTRO_SEEN_KEY = 'carvia_intro_seen';
export const INTRO_REPLAY_EVENT = 'carvia:intro-replay';

export function hasSeenIntro(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

export function markIntroSeen(): void {
  try {
    window.sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    /* private mode: the intro simply plays again next navigation */
  }
}

/** Clears the flag and asks the mounted splash to play again. */
export function replayIntro(): void {
  try {
    window.sessionStorage.removeItem(INTRO_SEEN_KEY);
  } catch {
    /* ignore */
  }
  window.dispatchEvent(new Event(INTRO_REPLAY_EVENT));
}
