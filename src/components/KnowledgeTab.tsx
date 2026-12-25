import { useState } from 'react'
import type { KnowledgeCategory, KnowledgeEntry } from '../types'

interface Props {
  entries: KnowledgeEntry[]
  recentIds: string[]
  onView: (id: string) => void
}

const CATEGORIES: KnowledgeCategory[] = ['Badania', 'Książki', 'Regeneracja', 'Trening']
const CAT_COLOR: Record<KnowledgeCategory, string> = {
  Badania: 'bg-sky-500/15 text-sky-300',
  Książki: 'bg-amber-500/15 text-amber-300',
  Regeneracja: 'bg-emerald-500/15 text-emerald-300',
  Trening: 'bg-orange-500/15 text-orange-300',
}

export default function KnowledgeTab({ entries, recentIds, onView }: Props) {
  const [filter, setFilter] = useState<KnowledgeCategory | 'all'>('all')
  const [openId, setOpenId] = useState<string | null>(null)

  const visible = filter === 'all' ? entries : entries.filter((e) => e.category === filter)
  const recent = recentIds.map((id) => entries.find((e) => e.id === id)).filter((e): e is KnowledgeEntry => !!e)

  const toggle = (id: string) => {
    setOpenId((cur) => (cur === id ? null : id))
    onView(id)
  }

  return (
    <div className="space-y-5">
      <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        <Chip active={filter === 'all'} onClick={() => setFilter('all')}>
          Wszystkie
        </Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c} active={filter === c} onClick={() => setFilter(c)}>
            {c}
          </Chip>
        ))}
      </div>

      {filter === 'all' && recent.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wider text-neutral-500">Ostatnio przeglądane</h2>
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
            {recent.map((e) => (
              <button
                key={e.id}
                onClick={() => {
                  setOpenId(e.id)
                  onView(e.id)
                  document.getElementById(`k-${e.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
                }}
                className="w-52 shrink-0 rounded-2xl bg-neutral-900 p-3 text-left text-sm font-semibold leading-snug"
              >
                {e.title}
              </button>
            ))}
          </div>
        </section>
      )}

      <div className="space-y-3">
        {visible.map((e) => {
          const open = openId === e.id
          return (
            <article key={e.id} id={`k-${e.id}`} className="scroll-mt-4 overflow-hidden rounded-3xl bg-neutral-900">
              <button onClick={() => toggle(e.id)} className="w-full p-4 text-left" aria-expanded={open}>
                <span className={`rounded-md px-2 py-0.5 text-xs font-bold ${CAT_COLOR[e.category]}`}>{e.category}</span>
                <h3 className="mt-2 text-xl font-bold leading-tight">{e.title}</h3>
                {!open && <p className="mt-1 line-clamp-2 text-neutral-400">{e.tldr}</p>}
              </button>
              {open && (
                <div className="space-y-4 px-4 pb-5">
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-neutral-500">TL;DR</div>
                    <p className="mt-1 text-lg leading-relaxed text-neutral-200">{e.tldr}</p>
                  </div>
                  <div className="rounded-2xl bg-orange-500/10 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-orange-300">🧗 Na ścianie</div>
                    <p className="mt-1 text-lg leading-relaxed">{e.tip}</p>
                  </div>
                  <p className="text-sm text-neutral-500">
                    Źródło: {e.source}
                    {e.url && (
                      <>
                        {' '}
                        <a href={e.url} target="_blank" rel="noopener noreferrer" className="text-orange-400 underline">
                          link
                        </a>
                      </>
                    )}
                  </p>
                </div>
              )}
            </article>
          )
        })}
      </div>
    </div>
  )
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      onClick={onClick}
      className={`min-h-12 shrink-0 rounded-full px-5 text-lg font-semibold ${active ? 'bg-neutral-100 text-neutral-950' : 'bg-neutral-900 text-neutral-300'}`}
    >
      {children}
    </button>
  )
}
