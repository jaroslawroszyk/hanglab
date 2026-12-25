import type { Protocol } from '../types'

export type PhaseKind = 'prep' | 'hang' | 'rest' | 'setRest' | 'extra'

export interface Phase {
  kind: PhaseKind
  duration: number
  label: string
  set: number
  rep: number
  setName?: string
}

export function buildPhases(p: Protocol): Phase[] {
  const out: Phase[] = []
  const sets = Math.max(1, p.sets)
  const reps = Math.max(1, p.reps)
  if (p.prepTime > 0) {
    out.push({ kind: 'prep', duration: p.prepTime, label: 'Przygotuj się', set: 1, rep: 1, setName: p.setNames?.[0] })
  }
  for (let s = 1; s <= sets; s++) {
    const setName = p.setNames?.[s - 1]
    for (let r = 1; r <= reps; r++) {
      out.push({ kind: 'hang', duration: Math.max(1, p.hangTime), label: p.hangLabel || 'ZWIS', set: s, rep: r, setName })
      if (r < reps && p.restTime > 0) {
        out.push({ kind: 'rest', duration: p.restTime, label: 'Przerwa', set: s, rep: r, setName })
      }
    }
    if (s < sets && p.setRest > 0) {
      out.push({
        kind: 'setRest',
        duration: p.setRest,
        label: 'Przerwa między seriami',
        set: s + 1,
        rep: 1,
        setName: p.setNames?.[s],
      })
    }
  }
  for (const f of p.finisher ?? []) {
    if (f.seconds > 0) out.push({ kind: 'extra', duration: f.seconds, label: f.label, set: sets, rep: reps })
  }
  return out
}

export function totalSeconds(p: Protocol): number {
  return buildPhases(p).reduce((a, ph) => a + ph.duration, 0)
}

export function hangCount(p: Protocol): number {
  return Math.max(1, p.sets) * Math.max(1, p.reps)
}

export function formatClock(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return m > 0 ? `${m}:${String(r).padStart(2, '0')}` : `${r}`
}

export function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  if (h > 0) return `${h} h ${m} min`
  if (m > 0) return r > 0 ? `${m} min ${r} s` : `${m} min`
  return `${r} s`
}

export function protocolSummary(p: Protocol): string {
  const parts = [`${p.hangTime}s zwis`]
  if (p.reps > 1) parts.push(`${p.restTime}s przerwy × ${p.reps}`)
  parts.push(`${p.sets} ${p.sets === 1 ? 'seria' : p.sets < 5 ? 'serie' : 'serii'}`)
  if (p.sets > 1 && p.setRest > 0) parts.push(`${formatDuration(p.setRest)} między seriami`)
  return parts.join(' · ')
}
