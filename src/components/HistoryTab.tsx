import { useMemo, useState } from 'react'
import type { SessionRecord } from '../types'
import { formatDuration } from '../lib/phases'

interface Props {
  history: SessionRecord[]
  onDelete: (id: string) => void
  onClear: () => void
}

const dateFmt = new Intl.DateTimeFormat('pl-PL', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
const timeFmt = new Intl.DateTimeFormat('pl-PL', { hour: '2-digit', minute: '2-digit' })

export default function HistoryTab({ history, onDelete, onClear }: Props) {
  const [confirmClear, setConfirmClear] = useState(false)

  const stats = useMemo(() => {
    const weekAgo = Date.now() - 7 * 864e5
    return {
      count: history.length,
      total: history.reduce((a, r) => a + r.durationSec, 0),
      week: history.filter((r) => new Date(r.date).getTime() >= weekAgo).length,
    }
  }, [history])

  const groups = useMemo(() => {
    const map = new Map<string, SessionRecord[]>()
    for (const r of history) {
      const key = dateFmt.format(new Date(r.date))
      map.set(key, [...(map.get(key) ?? []), r])
    }
    return [...map.entries()]
  }, [history])

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-3 gap-3 text-center">
        <Stat label="Sesje" value={String(stats.count)} />
        <Stat label="Ostatnie 7 dni" value={String(stats.week)} />
        <Stat label="Łącznie" value={formatDuration(stats.total)} />
      </div>

      {history.length === 0 && (
        <p className="py-10 text-center text-lg text-neutral-500">Brak sesji. Uruchom dowolny protokół, a pojawi się tutaj.</p>
      )}

      {groups.map(([day, items]) => (
        <section key={day}>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-neutral-500">{day}</h2>
          <div className="space-y-2">
            {items.map((r) => (
              <div key={r.id} className="flex items-center gap-3 rounded-2xl bg-neutral-900 p-4">
                <div className="min-w-0 flex-1">
                  <div className="truncate text-lg font-bold">{r.protocolName}</div>
                  <div className="text-sm text-neutral-400">
                    {timeFmt.format(new Date(r.date))} · {formatDuration(r.durationSec)} · zwisy {r.hangsDone}/{r.hangsTotal}
                  </div>
                </div>
                <span
                  className={`rounded-lg px-2 py-1 text-xs font-bold ${r.completed ? 'bg-emerald-500/15 text-emerald-400' : 'bg-amber-500/15 text-amber-400'}`}
                >
                  {r.completed ? 'UKOŃCZONA' : 'PRZERWANA'}
                </span>
                <button
                  onClick={() => onDelete(r.id)}
                  className="h-12 w-12 rounded-xl bg-neutral-800 text-xl text-neutral-400 active:scale-95"
                  aria-label="Usuń wpis"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </section>
      ))}

      {history.length > 0 &&
        (confirmClear ? (
          <div className="grid grid-cols-2 gap-3">
            <button className="min-h-16 rounded-2xl bg-red-600 text-xl font-bold" onClick={() => { onClear(); setConfirmClear(false) }}>
              Tak, wyczyść
            </button>
            <button className="min-h-16 rounded-2xl bg-neutral-800 text-xl font-bold" onClick={() => setConfirmClear(false)}>
              Anuluj
            </button>
          </div>
        ) : (
          <button className="min-h-16 w-full rounded-2xl bg-neutral-900 text-lg font-semibold text-red-400" onClick={() => setConfirmClear(true)}>
            Wyczyść historię
          </button>
        ))}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-neutral-900 p-3">
      <div className="text-xs text-neutral-400">{label}</div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  )
}
