import { createContext, useContext, useEffect, useRef, useState } from 'react'

// Los cronómetros se basan en marcas de tiempo (Date.now), así no se desfasan si el
// celular bloquea la pantalla, y se guardan en localStorage para sobrevivir recargas.

const TimersContext = createContext(null)

const load = (key, fallback) => {
  try {
    const v = localStorage.getItem(key)
    return v ? JSON.parse(v) : fallback
  } catch {
    return fallback
  }
}

export function formatTime(ms) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

function beep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)()
    ;[0, 0.35, 0.7].forEach((t) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.frequency.value = 880
      g.gain.setValueAtTime(0.3, ctx.currentTime + t)
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + t + 0.25)
      o.connect(g).connect(ctx.destination)
      o.start(ctx.currentTime + t)
      o.stop(ctx.currentTime + t + 0.3)
    })
  } catch {
    /* sin audio */
  }
  navigator.vibrate?.([300, 150, 300, 150, 300])
}

export function TimersProvider({ children }) {
  const [now, setNow] = useState(Date.now())
  // Cronómetro: { startedAt: number|null, accumulated: ms }
  const [watch, setWatch] = useState(() => load('gym.stopwatch', { startedAt: null, accumulated: 0 }))
  // Descanso: { endsAt: number|null, duration: ms }
  const [rest, setRest] = useState(() => load('gym.rest', { endsAt: null, duration: 90000 }))
  const [restDefault, setRestDefault] = useState(() => load('gym.restDefault', 90))
  const firedRef = useRef(false)

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [])

  useEffect(() => localStorage.setItem('gym.stopwatch', JSON.stringify(watch)), [watch])
  useEffect(() => localStorage.setItem('gym.rest', JSON.stringify(rest)), [rest])
  useEffect(() => localStorage.setItem('gym.restDefault', JSON.stringify(restDefault)), [restDefault])

  const watchElapsed = watch.accumulated + (watch.startedAt ? now - watch.startedAt : 0)
  const restRemaining = rest.endsAt ? rest.endsAt - now : 0
  const restRunning = rest.endsAt !== null && restRemaining > 0
  const restFinished = rest.endsAt !== null && restRemaining <= 0

  useEffect(() => {
    if (restFinished && !firedRef.current) {
      firedRef.current = true
      beep()
    }
    if (!restFinished) firedRef.current = false
  }, [restFinished])

  const value = {
    // Cronómetro
    watchElapsed,
    watchRunning: watch.startedAt !== null,
    startWatch: () => setWatch((w) => (w.startedAt ? w : { ...w, startedAt: Date.now() })),
    pauseWatch: () =>
      setWatch((w) => (w.startedAt ? { startedAt: null, accumulated: w.accumulated + Date.now() - w.startedAt } : w)),
    resetWatch: () => setWatch({ startedAt: null, accumulated: 0 }),

    // Descanso
    restRemaining,
    restRunning,
    restFinished,
    restDuration: rest.duration,
    restDefault,
    setRestDefault,
    startRest: (seconds = restDefault) => setRest({ endsAt: Date.now() + seconds * 1000, duration: seconds * 1000 }),
    addRest: (seconds) =>
      setRest((r) => (r.endsAt ? { endsAt: r.endsAt + seconds * 1000, duration: r.duration + seconds * 1000 } : r)),
    stopRest: () => setRest((r) => ({ ...r, endsAt: null })),
  }

  return <TimersContext.Provider value={value}>{children}</TimersContext.Provider>
}

export const useTimers = () => useContext(TimersContext)
