import { formatTime, useTimers } from '../timers.jsx'

const PRESETS = [60, 90, 120, 180]

/** Cronómetro libre: iniciar / pausar / reiniciar. */
export function Stopwatch() {
  const t = useTimers()
  return (
    <div className="card">
      <div className="card-title">⏱️ Cronómetro</div>
      <div className="big-time">{formatTime(t.watchElapsed)}</div>
      <div className="row">
        {t.watchRunning ? (
          <button className="btn" onClick={t.pauseWatch}>Pausar</button>
        ) : (
          <button className="btn primary" onClick={t.startWatch}>
            {t.watchElapsed > 0 ? 'Reanudar' : 'Iniciar cronómetro'}
          </button>
        )}
        <button className="btn ghost" onClick={t.resetWatch} disabled={t.watchElapsed === 0}>Reiniciar</button>
      </div>
    </div>
  )
}

/** Panel de descanso: elegir duración e iniciar la cuenta regresiva. */
export function RestTimerCard() {
  const t = useTimers()
  return (
    <div className="card">
      <div className="card-title">😮‍💨 Descanso</div>
      <div className="chips">
        {PRESETS.map((s) => (
          <button
            key={s}
            className={`chip ${t.restDefault === s ? 'active' : ''}`}
            onClick={() => t.setRestDefault(s)}
          >
            {s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : `${s / 60} min`}
          </button>
        ))}
      </div>
      <button className="btn primary block" onClick={() => t.startRest()}>
        Iniciar descanso ({formatTime(t.restDefault * 1000)})
      </button>
    </div>
  )
}

/** Barra flotante que aparece mientras corre el descanso (en cualquier pestaña). */
export function RestBar() {
  const t = useTimers()
  if (!t.restRunning && !t.restFinished) return null
  const pct = t.restDuration ? Math.max(0, Math.min(100, (t.restRemaining / t.restDuration) * 100)) : 0
  return (
    <div className={`rest-bar ${t.restFinished ? 'done' : ''}`}>
      <div className="rest-progress" style={{ width: `${pct}%` }} />
      <div className="rest-content">
        <span className="rest-label">{t.restFinished ? '¡A la siguiente serie! 💪' : 'Descanso'}</span>
        {!t.restFinished && <span className="rest-time">{formatTime(t.restRemaining + 999)}</span>}
        <div className="row tight">
          {!t.restFinished && <button className="btn small" onClick={() => t.addRest(15)}>+15s</button>}
          <button className="btn small" onClick={t.stopRest}>{t.restFinished ? 'OK' : 'Saltar'}</button>
        </div>
      </div>
    </div>
  )
}
