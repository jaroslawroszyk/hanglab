import { useCallback, useEffect, useMemo, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { KnowledgeEntry, Protocol, SessionRecord, Settings } from '../types'
import { buildPhases, formatClock, formatDuration, hangCount, type Phase, type PhaseKind } from '../lib/phases'
import { isAudioUnlocked, sounds, unlockAudio } from '../lib/audio'
import { releaseWakeLock, requestWakeLock, vibrate, wakeLockSupported } from '../lib/device'
import { uid } from '../lib/storage'

type Status = 'ready' | 'running' | 'paused' | 'done'

interface Props {
  protocol: Protocol
  settings: Settings
  knowledge: KnowledgeEntry[]
  onSave: (r: SessionRecord) => void
  onExit: () => void
}

const LONG_REST = 60

const PHASE_STYLE: Record<PhaseKind, { bg: string; text: string; bar: string }> = {
  prep: { bg: 'bg-amber-950', text: 'text-amber-300', bar: 'bg-amber-400' },
  hang: { bg: 'bg-red-700', text: 'text-white', bar: 'bg-white' },
  rest: { bg: 'bg-emerald-950', text: 'text-emerald-300', bar: 'bg-emerald-400' },
  setRest: { bg: 'bg-sky-950', text: 'text-sky-300', bar: 'bg-sky-400' },
  extra: { bg: 'bg-violet-950', text: 'text-violet-300', bar: 'bg-violet-400' },
}

interface RunState {
  status: Status
  index: number
  endAt: number
  remainingMs: number
  startedAt: number
  pausedAt: number
  pausedTotal: number
  lastSec: number
  hangsDone: number
  finalDuration: number
  completed: boolean
}

export default function SessionRunner({ protocol, settings, knowledge, onSave, onExit }: Props) {
  const phases = useMemo(() => buildPhases(protocol), [protocol])
  const total = useMemo(() => phases.reduce((a, p) => a + p.duration, 0), [phases])
  const hangsTotal = hangCount(protocol)

  const initial = (): RunState => ({
    status: 'ready',
    index: 0,
    endAt: 0,
    remainingMs: phases[0].duration * 1000,
    startedAt: 0,
    pausedAt: 0,
    pausedTotal: 0,
    lastSec: phases[0].duration,
    hangsDone: 0,
    finalDuration: 0,
    completed: false,
  })

  const st = useRef<RunState>(initial())
  const [, setFrame] = useState(0)
  const rerender = useCallback(() => setFrame((f) => (f + 1) % 1_000_000), [])
  const [audioOk, setAudioOk] = useState(isAudioUnlocked())
  const [tip, setTip] = useState<KnowledgeEntry | null>(null)
  const [confirmStop, setConfirmStop] = useState(false)

  const settingsRef = useRef(settings)
  settingsRef.current = settings
  const onSaveRef = useRef(onSave)
  onSaveRef.current = onSave

  const play = (fn: () => void) => {
    if (settingsRef.current.sound) fn()
  }
  const buzz = (p: number | number[]) => {
    if (settingsRef.current.vibration) vibrate(p)
  }

  const enterPhase = (ph: Phase) => {
    if (ph.kind === 'hang') {
      play(sounds.start)
      buzz(400)
    } else if (ph.kind !== 'prep') {
      play(sounds.stop)
      buzz([150, 80, 150])
    }
    if ((ph.kind === 'rest' || ph.kind === 'setRest') && ph.duration >= LONG_REST && knowledge.length) {
      setTip(knowledge[Math.floor(Math.random() * knowledge.length)])
    } else {
      setTip(null)
    }
  }

  const finish = (completed: boolean) => {
    const s = st.current
    const now = performance.now()
    const paused = s.status === 'paused' ? now - s.pausedAt : 0
    const elapsed = s.startedAt ? (now - s.startedAt - s.pausedTotal - paused) / 1000 : 0
    s.status = 'done'
    s.completed = completed
    s.finalDuration = elapsed
    setTip(null)
    void releaseWakeLock()
    if (completed) {
      play(sounds.done)
      buzz([200, 100, 200, 100, 400])
    }
    if (elapsed >= 5) {
      onSaveRef.current({
        id: uid(),
        date: new Date().toISOString(),
        protocolId: protocol.id,
        protocolName: protocol.name,
        durationSec: Math.round(elapsed),
        completed,
        hangsDone: s.hangsDone,
        hangsTotal,
      })
    }
    rerender()
  }

  /** przejście do następnej fazy; endAt liczony od poprzedniego endAt, żeby nie gubić czasu */
  const advance = (fromEndAt: number, countHang: boolean): boolean => {
    const s = st.current
    if (countHang && phases[s.index].kind === 'hang') s.hangsDone++
    if (s.index >= phases.length - 1) {
      finish(true)
      return false
    }
    s.index++
    s.endAt = fromEndAt + phases[s.index].duration * 1000
    s.lastSec = phases[s.index].duration
    return true
  }

  const tick = () => {
    const s = st.current
    if (s.status !== 'running') return
    const now = performance.now()
    const startIndex = s.index
    while (s.endAt - now <= 0) {
      if (!advance(s.endAt, true)) return
    }
    if (s.index !== startIndex) enterPhase(phases[s.index])

    const ph = phases[s.index]
    const sec = Math.ceil((s.endAt - now) / 1000)
    if (sec !== s.lastSec) {
      s.lastSec = sec
      if (sec >= 1 && sec <= 3 && ph.duration >= 4) {
        play(ph.kind === 'hang' ? sounds.countdownLow : sounds.countdown)
        buzz(60)
      }
    }
    rerender()
  }

  // pętla zegara – liczona względem performance.now(), więc odporna na dławienie timerów
  useEffect(() => {
    const id = window.setInterval(tick, 100)
    return () => window.clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // ponowne przejęcie wake locka po powrocie do karty (system zwalnia go przy ukryciu)
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        const s = st.current.status
        if (s === 'running' || s === 'paused') void requestWakeLock()
        tick()
      }
    }
    document.addEventListener('visibilitychange', onVis)
    return () => {
      document.removeEventListener('visibilitychange', onVis)
      void releaseWakeLock()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleUnlock = () => {
    void unlockAudio().then((ok) => {
      setAudioOk(ok)
      if (ok) sounds.test()
    })
    buzz(50)
  }

  const start = () => {
    if (settings.sound) void unlockAudio().then(setAudioOk)
    void requestWakeLock()
    st.current = initial()
    const s = st.current
    const now = performance.now()
    s.status = 'running'
    s.startedAt = now
    s.endAt = now + phases[0].duration * 1000
    enterPhase(phases[0])
    rerender()
  }

  const pause = () => {
    const s = st.current
    if (s.status !== 'running') return
    const now = performance.now()
    s.remainingMs = s.endAt - now
    s.pausedAt = now
    s.status = 'paused'
    rerender()
  }

  const resume = () => {
    const s = st.current
    if (s.status !== 'paused') return
    if (settings.sound) void unlockAudio()
    const now = performance.now()
    s.pausedTotal += now - s.pausedAt
    s.endAt = now + s.remainingMs
    s.status = 'running'
    rerender()
  }

  const skip = () => {
    const s = st.current
    if (s.status !== 'running' && s.status !== 'paused') return
    const now = performance.now()
    if (s.status === 'paused') {
      s.pausedTotal += now - s.pausedAt
      s.pausedAt = now
    }
    if (advance(now, false)) {
      if (s.status === 'paused') s.remainingMs = phases[s.index].duration * 1000
      enterPhase(phases[s.index])
    }
    rerender()
  }

  const stop = () => {
    setConfirmStop(false)
    finish(false)
  }

  // ---------- render ----------
  const s = st.current
  const ph = phases[Math.min(s.index, phases.length - 1)]
  const next = phases[s.index + 1]
  const now = performance.now()
  const remainingMs = s.status === 'running' ? Math.max(0, s.endAt - now) : s.status === 'paused' ? s.remainingMs : ph.duration * 1000
  const phaseProgress = 1 - remainingMs / (ph.duration * 1000)
  const elapsedPlanned = phases.slice(0, s.index).reduce((a, p) => a + p.duration, 0) + (ph.duration - remainingMs / 1000)
  const overall = s.status === 'ready' ? 0 : Math.min(1, elapsedPlanned / total)
  const style = PHASE_STYLE[ph.kind]
  const secLeft = Math.ceil(remainingMs / 1000)

  if (s.status === 'ready') {
    return (
      <Screen className="bg-neutral-950">
        <Header title={protocol.name} onClose={onExit} />
        <div className="flex flex-1 flex-col justify-center gap-6 px-5">
          <div className="grid grid-cols-3 gap-3 text-center">
            <Stat label="Czas" value={formatDuration(total)} />
            <Stat label="Zwisy" value={String(hangsTotal)} />
            <Stat label="Serie" value={String(protocol.sets)} />
          </div>
          {protocol.description && <p className="text-lg leading-relaxed text-neutral-300">{protocol.description}</p>}
          {!wakeLockSupported && (
            <p className="rounded-xl bg-neutral-900 p-3 text-sm text-neutral-400">
              Ta przeglądarka nie obsługuje blokady wygaszania ekranu. Wydłuż czas autoblokady w ustawieniach telefonu.
            </p>
          )}
        </div>
        <div className="flex flex-col gap-3 p-5">
          {settings.sound && !audioOk && (
            <BigButton className="bg-neutral-800 text-white" onClick={handleUnlock}>
              🔊 Odblokuj dźwięk
            </BigButton>
          )}
          {settings.sound && audioOk && <p className="text-center text-emerald-400">🔊 Dźwięk odblokowany</p>}
          <BigButton className="bg-orange-500 text-neutral-950" onClick={start}>
            START
          </BigButton>
        </div>
      </Screen>
    )
  }

  if (s.status === 'done') {
    return (
      <Screen className="bg-neutral-950">
        <Header title={protocol.name} onClose={onExit} />
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
          <div className="text-7xl">{s.completed ? '💪' : '⏹️'}</div>
          <h2 className="text-4xl font-black">{s.completed ? 'Sesja zakończona!' : 'Sesja przerwana'}</h2>
          <p className="text-xl text-neutral-300">
            {formatDuration(s.finalDuration)} · zwisy {s.hangsDone}/{hangsTotal}
          </p>
          {s.finalDuration >= 5 ? (
            <p className="text-neutral-500">Zapisano w historii.</p>
          ) : (
            <p className="text-neutral-500">Zbyt krótka, żeby ją zapisać.</p>
          )}
        </div>
        <div className="flex flex-col gap-3 p-5">
          <BigButton className="bg-orange-500 text-neutral-950" onClick={start}>
            Powtórz
          </BigButton>
          <BigButton className="bg-neutral-800 text-white" onClick={onExit}>
            Wróć
          </BigButton>
        </div>
      </Screen>
    )
  }

  const isHang = ph.kind === 'hang'
  return (
    <Screen className={`${style.bg} transition-colors duration-300`}>
      <div className="h-2 w-full bg-black/30">
        <div className="h-full bg-orange-400" style={{ width: `${overall * 100}%` }} />
      </div>
      <Header title={protocol.name} onClose={() => setConfirmStop(true)} />

      <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
        <div className={`text-4xl font-black uppercase tracking-wide sm:text-5xl ${style.text}`}>{ph.label}</div>
        {ph.kind !== 'extra' && (
          <div className="mt-2 text-xl font-semibold text-white/80">
            Seria {ph.set}/{protocol.sets}
            {protocol.reps > 1 && ph.kind !== 'setRest' && <> · Powt. {ph.rep}/{protocol.reps}</>}
          </div>
        )}
        {ph.setName && ph.kind !== 'extra' && <div className="mt-1 text-lg text-white/70">{ph.setName}</div>}

        <div
          className={`my-2 font-black tabular-nums leading-none ${isHang ? 'text-white' : 'text-neutral-50'} ${
            secLeft >= 600 ? 'text-[7rem]' : secLeft >= 60 ? 'text-[8.5rem]' : 'text-[11rem]'
          } ${s.status === 'paused' ? 'opacity-40' : ''}`}
          aria-live="off"
        >
          {formatClock(secLeft)}
        </div>

        <div className="h-3 w-full max-w-md overflow-hidden rounded-full bg-black/30">
          <div className={`h-full ${style.bar}`} style={{ width: `${Math.min(1, phaseProgress) * 100}%` }} />
        </div>

        {next && (
          <div className="mt-4 text-lg text-white/70">
            Dalej: <span className="font-bold text-white">{next.label}</span> · {formatClock(next.duration)}
            {next.duration < 60 ? ' s' : ''}
          </div>
        )}
        {s.status === 'paused' && <div className="mt-3 text-2xl font-bold text-amber-300">PAUZA</div>}

        {tip && (
          <div className="mt-5 w-full max-w-md rounded-2xl bg-black/35 p-4 text-left">
            <div className="text-xs font-bold uppercase tracking-wider text-orange-300">💡 Wskazówka · {tip.category}</div>
            <div className="mt-1 font-semibold">{tip.title}</div>
            <p className="mt-1 text-neutral-200">{tip.tip}</p>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 p-4">
        {s.status === 'running' ? (
          <BigButton className="col-span-2 bg-white text-neutral-950" onClick={pause}>
            ❚❚ Pauza
          </BigButton>
        ) : (
          <BigButton className="col-span-2 bg-orange-500 text-neutral-950" onClick={resume}>
            ▶ Wznów
          </BigButton>
        )}
        <BigButton className="bg-black/40 text-white" onClick={skip}>
          ⏭ Pomiń
        </BigButton>
        <BigButton className="bg-black/40 text-white" onClick={() => setConfirmStop(true)}>
          ⏹ Zakończ
        </BigButton>
      </div>

      {confirmStop && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 p-4 sm:items-center sm:justify-center">
          <div className="w-full max-w-md rounded-3xl bg-neutral-900 p-5">
            <h3 className="text-2xl font-bold">Zakończyć sesję?</h3>
            <p className="mt-2 text-neutral-400">Sesja zostanie zapisana w historii jako przerwana.</p>
            <div className="mt-5 grid gap-3">
              <BigButton className="bg-red-600 text-white" onClick={stop}>
                Tak, zakończ
              </BigButton>
              <BigButton className="bg-neutral-800 text-white" onClick={() => setConfirmStop(false)}>
                Kontynuuj
              </BigButton>
            </div>
          </div>
        </div>
      )}
    </Screen>
  )
}

function Screen({ className, children }: { className: string; children: ReactNode }) {
  return <div className={`fixed inset-0 z-40 flex flex-col safe-pad ${className}`}>{children}</div>
}

function Header({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="flex items-center gap-3 px-4 pt-3">
      <div className="flex-1 truncate text-lg font-semibold text-white/80">{title}</div>
      <button
        onClick={onClose}
        aria-label="Zamknij"
        className="flex h-14 w-14 items-center justify-center rounded-2xl bg-black/30 text-3xl text-white active:scale-95"
      >
        ×
      </button>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-neutral-900 p-3">
      <div className="text-sm text-neutral-400">{label}</div>
      <div className="text-xl font-bold">{value}</div>
    </div>
  )
}

export function BigButton({
  className = '',
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...rest}
      className={`min-h-[4.5rem] rounded-2xl px-5 text-2xl font-black transition-transform select-none active:scale-[0.97] disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  )
}
