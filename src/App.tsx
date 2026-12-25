import { useState } from 'react'
import type { KnowledgeEntry, Protocol, SessionRecord, Settings } from './types'
import { PRESETS } from './data/presets'
import knowledgeData from './data/knowledge.json'
import { KEYS, pushRecent, useLocalStorage } from './lib/storage'
import TimerTab from './components/TimerTab'
import KnowledgeTab from './components/KnowledgeTab'
import HistoryTab from './components/HistoryTab'
import SessionRunner from './components/SessionRunner'

const knowledge = knowledgeData as KnowledgeEntry[]

type Tab = 'timer' | 'knowledge' | 'history'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'timer', label: 'Timer', icon: '⏱️' },
  { id: 'knowledge', label: 'Wiedza', icon: '📚' },
  { id: 'history', label: 'Historia', icon: '📈' },
]

export default function App() {
  const [tab, setTab] = useState<Tab>('timer')
  const [active, setActive] = useState<Protocol | null>(null)

  const [custom, setCustom] = useLocalStorage<Protocol[]>(KEYS.protocols, [])
  const [history, setHistory] = useLocalStorage<SessionRecord[]>(KEYS.history, [])
  const [recentProtocols, setRecentProtocols] = useLocalStorage<string[]>(KEYS.recentProtocols, [])
  const [recentKnowledge, setRecentKnowledge] = useLocalStorage<string[]>(KEYS.recentKnowledge, [])
  const [settings, setSettings] = useLocalStorage<Settings>(KEYS.settings, { sound: true, vibration: true })

  const start = (p: Protocol) => {
    setRecentProtocols((r) => pushRecent(r, p.id))
    setActive(p)
  }

  const saveProtocol = (p: Protocol) =>
    setCustom((list) => (list.some((x) => x.id === p.id) ? list.map((x) => (x.id === p.id ? p : x)) : [...list, p]))

  if (active) {
    return (
      <SessionRunner
        key={active.id}
        protocol={active}
        settings={settings}
        knowledge={knowledge}
        onSave={(r) => setHistory((h) => [r, ...h])}
        onExit={() => setActive(null)}
      />
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col safe-pad">
      <header className="flex items-center gap-3 px-4 pb-2 pt-4">
        <img src={`${import.meta.env.BASE_URL}icons/icon.svg`} alt="" className="h-10 w-10" />
        <h1 className="text-3xl font-black tracking-tight">
          Hang<span className="text-orange-500">Lab</span>
        </h1>
      </header>

      <main className="flex-1 px-4 pb-32 pt-3">
        {tab === 'timer' && (
          <TimerTab
            presets={PRESETS}
            custom={custom}
            recentIds={recentProtocols}
            settings={settings}
            onSettings={setSettings}
            onStart={start}
            onSaveProtocol={saveProtocol}
            onDeleteProtocol={(id) => {
              setCustom((list) => list.filter((x) => x.id !== id))
              setRecentProtocols((r) => r.filter((x) => x !== id))
            }}
          />
        )}
        {tab === 'knowledge' && (
          <KnowledgeTab
            entries={knowledge}
            recentIds={recentKnowledge}
            onView={(id) => setRecentKnowledge((r) => pushRecent(r, id))}
          />
        )}
        {tab === 'history' && (
          <HistoryTab
            history={history}
            onDelete={(id) => setHistory((h) => h.filter((r) => r.id !== id))}
            onClear={() => setHistory([])}
          />
        )}
      </main>

      <nav
        className="fixed inset-x-0 bottom-0 z-30 border-t border-neutral-800 bg-neutral-950/95 backdrop-blur"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="mx-auto grid max-w-2xl grid-cols-3 gap-2 p-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`flex min-h-16 flex-col items-center justify-center rounded-2xl text-base font-bold ${
                tab === t.id ? 'bg-neutral-100 text-neutral-950' : 'text-neutral-400'
              }`}
            >
              <span className="text-2xl leading-none">{t.icon}</span>
              {t.label}
            </button>
          ))}
        </div>
      </nav>
    </div>
  )
}
