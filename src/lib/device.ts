// Screen Wake Lock + wibracje – z łagodnym fallbackiem tam, gdzie brak wsparcia.

let sentinel: WakeLockSentinel | null = null

export const wakeLockSupported = typeof navigator !== 'undefined' && 'wakeLock' in navigator
export const vibrationSupported = typeof navigator !== 'undefined' && 'vibrate' in navigator

export async function requestWakeLock(): Promise<boolean> {
  if (!wakeLockSupported) return false
  try {
    if (sentinel && !sentinel.released) return true
    sentinel = await navigator.wakeLock.request('screen')
    return true
  } catch {
    return false
  }
}

export async function releaseWakeLock(): Promise<void> {
  try {
    await sentinel?.release()
  } catch {
    /* ignoruj */
  }
  sentinel = null
}

export function vibrate(pattern: number | number[]) {
  if (!vibrationSupported) return
  try {
    navigator.vibrate(pattern)
  } catch {
    /* ignoruj */
  }
}
