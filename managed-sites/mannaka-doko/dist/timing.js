export const REVEAL_SECONDS = 5

export function revealProgress(elapsed) {
  return Math.max(0, Math.min(1, elapsed/REVEAL_SECONDS))
}
