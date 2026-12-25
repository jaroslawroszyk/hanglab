import { useState } from 'react'
import type { FinisherItem, Protocol } from '../types'
import { formatDuration, totalSeconds } from '../lib/phases'
import { uid } from '../lib/storage'
import { BigButton } from './SessionRunner'

interface Props {
  initial?: Protocol
  onSave: (p: Protocol) => void
  onCancel: () => void
}

const EMPTY: Omit<Protocol, 'id'> = {
  name: '',
  description: '',
  prepTime: 10,
  hangTime: 10,
  restTime: 5,
  reps: 5,
  sets: 3,
  setRest: 120,
}

export default function ProtocolEditor({ initial, onSave, onCancel }: Props) {
  const [p, setP] = useState<Protocol>(() =>
    initial
      ? { ...initial, setNames: initial.setNames ? [...initial.setNames] : undefined, finisher: initial.finisher?.map((f) => ({ ...f })) }
      : { ...EMPTY, id: uid() },
  )
  const set = <K extends keyof Protocol>(k: K, v: Protocol[K]) => setP((prev) => ({ ...prev, [k]: v }))

  const setNames = p.setNames ?? []
  const finisher = p.finisher ?? []
  const updateFinisher = (i: number, patch: Partial<FinisherItem>) =>
    set(
      'finisher',
      finisher.map((f, j) => (j === i ? { ...f, ...patch } : f)),
    )

  const valid = p.name.trim().length > 0 && p.hangTime > 0 && p.sets > 0 && p.reps > 0

  const save = () => {
    if (!valid) return
    const names = setNames.slice(0, p.sets).map((n) => n.trim())
    onSave({
      ...p,
      name: p.name.trim(),
      builtIn: false,
      setNames: names.some(Boolean) ? names : undefined,
      finisher: finisher.filter((f) => f.label.trim() && f.seconds > 0),
    })
  }

  return (
    <div className="fixed inset-0 z-40 flex flex-col bg-neutral-950 safe-pad">
      <div className="flex items-center gap-3 border-b border-neutral-800 px-4 py-3">
        <h2 className="flex-1 text-2xl font-black">{initial ? 'Edytuj protokół' : 'Nowy protokół'}</h2>
        <button onClick={onCancel} aria-label="Anuluj" className="h-14 w-14 rounded-2xl bg-neutral-800 text-3xl active:scale-95">
          ×
        </button>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-5">
        <label className="block">
          <span className="text-neutral-400">Nazwa</span>
          <input
            value={p.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder="np. Repeaters 20 mm"
            className="mt-1 w-full rounded-2xl bg-neutral-900 p-4 text-xl outline-none focus:ring-2 focus:ring-orange-500"
          />
        </label>
        <label className="block">
          <span className="text-neutral-400">Opis (opcjonalnie)</span>
          <textarea
            value={p.description ?? ''}
            onChange={(e) => set('description', e.target.value)}
            rows={2}
            className="mt-1 w-full rounded-2xl bg-neutral-900 p-4 text-lg outline-none focus:ring-2 focus:ring-orange-500"
          />
        </label>

        <div className="grid gap-3">
          <Stepper label="Przygotowanie" unit="s" value={p.prepTime} min={0} step={5} onChange={(v) => set('prepTime', v)} />
          <Stepper label="Czas zwisu" unit="s" value={p.hangTime} min={1} step={1} onChange={(v) => set('hangTime', v)} />
          <Stepper label="Przerwa między powt." unit="s" value={p.restTime} min={0} step={1} onChange={(v) => set('restTime', v)} />
          <Stepper label="Powtórzenia" value={p.reps} min={1} step={1} onChange={(v) => set('reps', v)} />
          <Stepper label="Serie" value={p.sets} min={1} step={1} onChange={(v) => set('sets', v)} />
          <Stepper label="Przerwa między seriami" unit="s" value={p.setRest} min={0} step={15} onChange={(v) => set('setRest', v)} />
        </div>

        <details className="rounded-2xl bg-neutral-900 p-4">
          <summary className="cursor-pointer text-lg font-semibold">Nazwy serii / chwytów (opcjonalnie)</summary>
          <div className="mt-3 space-y-2">
            {Array.from({ length: p.sets }, (_, i) => (
              <input
                key={i}
                value={setNames[i] ?? ''}
                placeholder={`Seria ${i + 1}, np. half crimp 20 mm`}
                onChange={(e) => {
                  const next = [...setNames]
                  next[i] = e.target.value
                  set('setNames', next)
                }}
                className="w-full rounded-xl bg-neutral-800 p-3 text-lg outline-none focus:ring-2 focus:ring-orange-500"
              />
            ))}
          </div>
        </details>

        <details className="rounded-2xl bg-neutral-900 p-4" open={finisher.length > 0}>
          <summary className="cursor-pointer text-lg font-semibold">Bloki końcowe: mobilizacja, rozciąganie</summary>
          <div className="mt-3 space-y-3">
            {finisher.map((f, i) => (
              <div key={i} className="flex gap-2">
                <input
                  value={f.label}
                  placeholder="Ćwiczenie"
                  onChange={(e) => updateFinisher(i, { label: e.target.value })}
                  className="min-w-0 flex-1 rounded-xl bg-neutral-800 p-3 text-lg outline-none focus:ring-2 focus:ring-orange-500"
                />
                <input
                  type="number"
                  inputMode="numeric"
                  value={f.seconds}
                  min={1}
                  onChange={(e) => updateFinisher(i, { seconds: Math.max(0, Number(e.target.value) || 0) })}
                  className="w-20 rounded-xl bg-neutral-800 p-3 text-center text-lg outline-none focus:ring-2 focus:ring-orange-500"
                  aria-label="Sekundy"
                />
                <button
                  onClick={() => set('finisher', finisher.filter((_, j) => j !== i))}
                  className="w-12 rounded-xl bg-neutral-800 text-xl text-red-400"
                  aria-label="Usuń blok"
                >
                  ×
                </button>
              </div>
            ))}
            <button
              onClick={() => set('finisher', [...finisher, { label: '', seconds: 60 }])}
              className="w-full rounded-xl border border-dashed border-neutral-600 p-3 text-lg text-neutral-300"
            >
              + Dodaj blok
            </button>
          </div>
        </details>

        <p className="text-center text-neutral-400">Łączny czas: {formatDuration(totalSeconds(p))}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 border-t border-neutral-800 p-4">
        <BigButton className="bg-neutral-800 text-white" onClick={onCancel}>
          Anuluj
        </BigButton>
        <BigButton className="bg-orange-500 text-neutral-950" onClick={save} disabled={!valid}>
          Zapisz
        </BigButton>
      </div>
    </div>
  )
}

function Stepper({
  label,
  unit,
  value,
  min,
  step,
  onChange,
}: {
  label: string
  unit?: string
  value: number
  min: number
  step: number
  onChange: (v: number) => void
}) {
  const clamp = (v: number) => Math.max(min, Math.min(3600, Math.round(v)))
  return (
    <div className="flex items-center gap-2 rounded-2xl bg-neutral-900 p-2 pl-4">
      <span className="flex-1 text-lg">{label}</span>
      <button
        onClick={() => onChange(clamp(value - step))}
        className="h-14 w-14 rounded-xl bg-neutral-800 text-3xl font-bold active:scale-95"
        aria-label={`${label}: mniej`}
      >
        −
      </button>
      <div className="flex w-20 items-baseline justify-center">
        <input
          type="number"
          inputMode="numeric"
          value={value}
          onChange={(e) => onChange(clamp(Number(e.target.value) || 0))}
          className="w-14 bg-transparent text-center text-2xl font-bold tabular-nums outline-none"
          aria-label={label}
        />
        {unit && <span className="text-neutral-500">{unit}</span>}
      </div>
      <button
        onClick={() => onChange(clamp(value + step))}
        className="h-14 w-14 rounded-xl bg-neutral-800 text-3xl font-bold active:scale-95"
        aria-label={`${label}: więcej`}
      >
        +
      </button>
    </div>
  )
}
