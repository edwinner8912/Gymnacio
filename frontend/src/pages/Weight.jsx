import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import { QuickWeight } from './Train.jsx'

export default function Weight({ notify }) {
  const [history, setHistory] = useState([])
  const [sessions, setSessions] = useState([])

  const load = useCallback(async () => {
    try {
      const [h, s] = await Promise.all([api.weightHistory(), api.sessions()])
      setHistory(h)
      setSessions(s)
    } catch (e) {
      notify(e.message, 'error')
    }
  }, [notify])
  useEffect(() => {
    load()
  }, [load])

  const today = new Date().toLocaleDateString('en-CA') // YYYY-MM-DD local
  const todayWeight = history.find((h) => h.logDate === today) ?? null

  const remove = async (h) => {
    if (!confirm(`¿Borrar el registro del ${h.logDate}?`)) return
    try {
      await api.deleteWeight(h.id)
      load()
    } catch (e) {
      notify(e.message, 'error')
    }
  }

  // Mini gráfica de los últimos 30 registros
  const points = [...history].slice(0, 30).reverse()
  const min = Math.min(...points.map((p) => p.weightKg))
  const max = Math.max(...points.map((p) => p.weightKg))
  const range = max - min || 1
  const path = points
    .map((p, i) => {
      const x = points.length === 1 ? 50 : (i / (points.length - 1)) * 100
      const y = 90 - ((p.weightKg - min) / range) * 80
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`
    })
    .join(' ')

  const first = points[0]?.weightKg
  const lastW = points.at(-1)?.weightKg
  const diff = first !== undefined && lastW !== undefined ? lastW - first : 0

  return (
    <div className="page">
      <QuickWeight todayWeight={todayWeight} onSaved={load} notify={notify} />

      {points.length > 1 && (
        <div className="card">
          <div className="card-title">Evolución</div>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="chart">
            <path d={path} fill="none" stroke="var(--accent)" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          <div className="row spread muted small">
            <span>{min} kg mín</span>
            <span className={diff < 0 ? 'good' : diff > 0 ? 'warn-text' : ''}>
              {diff > 0 ? '+' : ''}{diff.toFixed(1)} kg
            </span>
            <span>{max} kg máx</span>
          </div>
        </div>
      )}

      <div className="card">
        <div className="card-title">Historial de peso</div>
        {history.length === 0 ? (
          <p className="muted">Sin registros.</p>
        ) : (
          <ul className="log-list">
            {history.map((h) => (
              <li key={h.id}>
                <span className="muted">{h.logDate}</span>
                <span>
                  <b>{h.weightKg} kg</b>
                  <button className="icon-btn" onClick={() => remove(h)} aria-label="Borrar">✕</button>
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="card">
        <div className="card-title">Entrenamientos recientes</div>
        {sessions.length === 0 ? (
          <p className="muted">Aún no hay entrenamientos.</p>
        ) : (
          <ul className="log-list">
            {sessions.map((s) => (
              <li key={s.id}>
                <span>{s.workoutDate} <span className="muted">· Día {s.dayNumber}</span></span>
                <b>{s.finishedAt ? `${s.durationMinutes} min` : 'En curso'}</b>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
