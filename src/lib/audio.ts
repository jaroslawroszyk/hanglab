// Dźwięki generowane przez Web Audio API, bez plików audio.
// iOS Safari wymaga utworzenia/wznowienia AudioContext w obsłudze gestu użytkownika,
// stąd unlockAudio() wywoływane z przycisku.

type AC = typeof AudioContext
let ctx: AudioContext | null = null

function getCtx(): AudioContext | null {
  if (ctx) return ctx
  const Ctor: AC | undefined =
    window.AudioContext ?? (window as unknown as { webkitAudioContext?: AC }).webkitAudioContext
  if (!Ctor) return null
  ctx = new Ctor()
  return ctx
}

/** Wywołuj synchronicznie w handlerze kliknięcia. */
export function unlockAudio(): Promise<boolean> {
  const c = getCtx()
  if (!c) return Promise.resolve(false)
  // pusty bufor – klasyczny trik odblokowujący iOS
  const buf = c.createBuffer(1, 1, 22050)
  const src = c.createBufferSource()
  src.buffer = buf
  src.connect(c.destination)
  src.start(0)
  const p = c.state === 'running' ? Promise.resolve() : c.resume()
  return p.then(() => c.state === 'running').catch(() => false)
}

export function isAudioUnlocked(): boolean {
  return ctx?.state === 'running'
}

function tone(freq: number, duration: number, delay = 0, type: OscillatorType = 'square', volume = 0.45) {
  const c = getCtx()
  if (!c) return
  if (c.state !== 'running') void c.resume().catch(() => {})
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const gain = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  gain.gain.setValueAtTime(0.0001, t0)
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.01)
  gain.gain.setValueAtTime(volume, t0 + Math.max(0.02, duration - 0.04))
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + duration)
  osc.connect(gain).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + duration + 0.02)
}

export const sounds = {
  /** 3-2-1 przed startem zwisu */
  countdown: () => tone(880, 0.13),
  /** 3-2-1 przed końcem zwisu (niższy) */
  countdownLow: () => tone(660, 0.13),
  /** START zwisu */
  start: () => tone(1320, 0.55, 0, 'square', 0.55),
  /** STOP / przerwa */
  stop: () => {
    tone(587, 0.2)
    tone(440, 0.45, 0.2)
  },
  /** koniec sesji */
  done: () => {
    tone(784, 0.18)
    tone(988, 0.18, 0.2)
    tone(1319, 0.5, 0.4)
  },
  test: () => tone(1046, 0.2, 0, 'sine', 0.5),
}
