/** Extra scroll before pinning (avoids flicker at the threshold). */
export const HOME_SEARCH_PIN_ENTER_PX = 12;

/** Scroll back above threshold before unpinning (header height shrinks when pinned). */
export const HOME_SEARCH_PIN_EXIT_PX = 40;

export function resolveHomeSearchPinned(
  scrollY: number,
  pinAt: number,
  wasPinned: boolean,
  enterPx: number = HOME_SEARCH_PIN_ENTER_PX,
  exitPx: number = HOME_SEARCH_PIN_EXIT_PX
): boolean {
  if (wasPinned) return scrollY > pinAt - exitPx;
  return scrollY > pinAt + enterPx;
}