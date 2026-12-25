import { useState, type ReactNode } from 'react'
import type { Protocol, Settings } from '../types'
import { formatDuration, protocolSummary, totalSeconds } from '../lib/phases'
import { uid } from '../lib/storage'
import { vibrationSupported } from '../lib/device'
import ProtocolEditor from './ProtocolEditor'

interface Props {
  presets: Protocol[]
  custom: Protocol[]
  recentIds: string[]
  settings: Settings
  onSettings: (s: Settings) => void
  onStart: (p: Protocol) => void
  onSaveProtocol: (p: Protocol) => void
  onDeleteProtocol: (id: string) => void
}

export default function TimerTab({
  presets,
  custom,
  recentIds,
  settings,
  onSettings,
  onStart,
  onSaveProtocol,
  onDeleteProtocol,
}: Props) {
  const [editing, setEditing] = useState<Protocol | 'new' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Protocol | null>(null)

  const all = [...presets, ...custom]
  const recent = recentIds.map((id) => all.find((p) => p.id === id)).filter((p): p is Protocol => !!p).slice(0, 3)

  const duplicate = (p: Protocol) =>
    setEditing({ ...p, id: uid(), builtIn: false, name: `${p.name} (kopia)` })

  return (
    <div className="space-y-7">
      <div className="flex gap-2">
        <Toggle on={settings.sound} onClick={() => onSettings({ ...settings, sound: !settings.sound })}>
          {settings.sound ? '🔊 Dźwięk' : '🔇 Dźwięk'}
        </Toggle>
        {vibrationSupported && (
          <Toggle on={settings.vibration} onClick={() => onSettings({ ...settings, vibration: !settings.vibration })}>
            📳 Wibracje
          </Toggle>
        )}
      </div>

      {recent.length > 0 && (
        <Section title="Ostatnio używane">
          {recent.map((p) => (
            <ProtocolCard key={`r-${p.id}`} p={p} compact onStart={() => onStart(p)} />
          ))}
        </Section>
      )}

      <Section title="Gotowe protokoły">
        {presets.map((p) => (
          <ProtocolCard key={p.id} p={p} onStart={() => onStart(p)} onDuplicate={() => duplicate(p)} />
        ))}
      </Section>

      <Section title="Twoje protokoły">
        {custom.length === 0 && (
          <p className="text-neutral-500">Nie masz jeszcze własnych protokołów. Dodaj nowy albo zduplikuj gotowy.</p>
        )}
        {custom.map((p) => (
          <ProtocolCard
            key={p.id}
            p={p}
            onStart={() => onStart(p)}
            onEdit={() => setEditing(p)}
            onDuplicate={() => duplicate(p)}
            onDelete={() => setConfirmDelete(p)}
          />
        ))}
        <button
          onClick={() => setEditing('new')}
          className="min-h-[4.5rem] w-full rounded-2xl border-2 border-dashed border-neutral-700 text-xl font-bold text-neutral-300 active:scale-[0.98]"
        >
          + Nowy protokół
        </button>
      </Section>

      {editing && (
        <ProtocolEditor
          initial={editing === 'new' ? undefined : editing}
          onCancel={() => setEditing(null)}
          onSave={(p) => {
            onSaveProtocol(p)
            setEditing(null)
          }}
        />
      )}

      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 p-4 sm:items-center sm:justify-center">
          <div className="w-full max-w-md rounded-3xl bg-neutral-900 p-5">
            <h3 className="text-2xl font-bold">Usunąć „{confirmDelete.name}”?</h3>
            <p className="mt-2 text-neutral-400">Historia sesji zostanie zachowana.</p>
            <div className="mt-5 grid gap-3">
              <button
                className="min-h-[4.5rem] rounded-2xl bg-red-600 text-2xl font-black"
                onClick={() => {
                  onDeleteProtocol(confirmDelete.id)
                  setConfirmDelete(null)
                }}
              >
                Usuń
              </button>
              <button className="min-h-[4.5rem] rounded-2xl bg-neutral-800 text-2xl font-black" onClick={() => setConfirmDelete(null)}>
                Anuluj
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-neutral-500">{title}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`min-h-14 flex-1 rounded-2xl px-4 text-lg font-bold ${on ? 'bg-neutral-100 text-neutral-950' : 'bg-neutral-900 text-neutral-500 line-through'}`}
    >
      {children}
    </button>
  )
}

function ProtocolCard({
  p,
  compact,
  onStart,
  onEdit,
  onDuplicate,
  onDelete,
}: {
  p: Protocol
  compact?: boolean
  onStart: () => void
  onEdit?: () => void
  onDuplicate?: () => void
  onDelete?: () => void
}) {
  const [open, setOpen] = useState(false)
  return (
    <div className="overflow-hidden rounded-3xl bg-neutral-900">
      <div className="flex items-stretch">
        <button onClick={() => setOpen((o) => !o)} className="min-w-0 flex-1 p-4 text-left">
          <div className="flex items-center gap-2">
            {p.builtIn && <span className="rounded-md bg-orange-500/15 px-1.5 py-0.5 text-xs font-bold text-orange-400">PRESET</span>}
            <span className="text-sm text-neutral-500">{formatDuration(totalSeconds(p))}</span>
          </div>
          <div className="mt-1 text-xl font-bold leading-tight">{p.name}</div>
          {!compact && <div className="mt-1 text-sm text-neutral-400">{protocolSummary(p)}</div>}
        </button>
        <button
          onClick={onStart}
          className="m-2 flex w-24 shrink-0 items-center justify-center rounded-2xl bg-orange-500 text-xl font-black text-neutral-950 active:scale-95"
          aria-label={`Start: ${p.name}`}
        >
          ▶
        </button>
      </div>
      {open && !compact && (
        <div className="space-y-3 border-t border-neutral-800 p-4">
          {p.description && <p className="leading-relaxed text-neutral-300">{p.description}</p>}
          {p.setNames && <p className="text-sm text-neutral-400">Serie: {p.setNames.join(' → ')}</p>}
          {p.finisher && p.finisher.length > 0 && (
            <ul className="list-inside list-disc text-sm text-neutral-400">
              {p.finisher.map((f, i) => (
                <li key={i}>
                  {f.label} ({f.seconds} s)
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap gap-2">
            {onEdit && <SmallBtn onClick={onEdit}>✏️ Edytuj</SmallBtn>}
            {onDuplicate && <SmallBtn onClick={onDuplicate}>⧉ Duplikuj</SmallBtn>}
            {onDelete && (
              <SmallBtn onClick={onDelete} danger>
                🗑 Usuń
              </SmallBtn>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function SmallBtn({ onClick, danger, children }: { onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`min-h-14 flex-1 rounded-xl bg-neutral-800 px-4 text-lg font-semibold active:scale-95 ${danger ? 'text-red-400' : ''}`}
    >
      {children}
    </button>
  )
}
