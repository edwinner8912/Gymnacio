import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from '../api.js'
import { formatTime, useTimers } from '../timers.jsx'
import { RestTimerCard, Stopwatch } from '../components/Timers.jsx'
import Modal from '../components/Modal.jsx'

// Estado local de la sesión (orden de la cola, series hechas, sustituciones por máquina ocupada)
const stateKey = (sessionId) => `gym.session.${sessionId}`
const loadState = (sessionId) => {
  try {
    return JSON.parse(localStorage.getItem(stateKey(sessionId))) ?? null
  } catch {
    return null
  }
}

// El backend envía LocalDateTime sin zona: se interpreta como hora local
const parseLocal = (s) => (s ? new Date(s).getTime() : null)

export default function Train({ notify }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState(null)
  const [routines, setRoutines] = useState([])
  const [selectedDay, setSelectedDay] = useState(1)
  const [todayWeight, setTodayWeight] = useState(null)
  const [summary, setSummary] = useState(null)

  const reload = useCallback(async () => {
    try {
      const [active, days, next, weight] = await Promise.all([
        api.activeSession(),
        api.routines(),
        api.nextDay(),
        api.todayWeight(),
      ])
      setSession(active)
      setRoutines(days)
      setTodayWeight(weight)
      const nextDay = next?.dayNumber ?? 1
      setSelectedDay(days.some((d) => d.dayNumber === nextDay) ? nextDay : days[0]?.dayNumber ?? 1)
    } catch (e) {
      notify(e.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [notify])

  useEffect(() => {
    reload()
  }, [reload])

  if (loading) return <div className="empty">Cargando…</div>

  if (summary) {
    return <Summary summary={summary} onClose={() => { setSummary(null); reload() }} />
  }

  if (session) {
    const routine = routines.find((r) => r.dayNumber === session.dayNumber)
    return (
      <ActiveSession
        session={session}
        routine={routine}
        todayWeight={todayWeight}
        notify={notify}
        onFinished={(s) => setSummary(s)}
      />
    )
  }

  const selected = routines.find((r) => r.dayNumber === selectedDay)

  const start = async () => {
    try {
      const s = await api.startSession(selectedDay)
      localStorage.removeItem(stateKey(s.id))
      setSession(s)
      notify('¡Rutina iniciada! 💪')
    } catch (e) {
      notify(e.message, 'error')
    }
  }

  return (
    <div className="page">
      <div className="card hero">
        <div className="card-title">🏋️ Empezar rutina</div>
        {routines.length === 0 ? (
          <p className="muted">
            Aún no tienes días de rutina. Puedes crearlos en la pestaña <b>Rutinas</b>, o empezar en modo libre.
          </p>
        ) : (
          <>
            <div className="chips">
              {routines.map((r) => (
                <button
                  key={r.dayNumber}
                  className={`chip ${selectedDay === r.dayNumber ? 'active' : ''}`}
                  onClick={() => setSelectedDay(r.dayNumber)}
                >
                  Día {r.dayNumber}
                </button>
              ))}
            </div>
            {selected && (
              <div className="preview">
                <div className="preview-title">{selected.title}</div>
                <div className="muted small">
                  {selected.exercises.length} ejercicios · ~{selected.estimatedMinutes ?? 50} min
                </div>
                <ol className="preview-list">
                  {selected.exercises.map((e) => (
                    <li key={e.id} className={e.machineAvailable ? '' : 'strike'}>
                      {e.machineName} <span className="muted">· {e.targetSets}×{e.repRange}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}
          </>
        )}
        <button className="btn primary block big" onClick={start}>
          {routines.length === 0 ? 'Empezar en modo libre' : `Empezar Día ${selectedDay}`}
        </button>
      </div>

      <QuickWeight todayWeight={todayWeight} onSaved={setTodayWeight} notify={notify} />
      <Stopwatch />
      <RestTimerCard />
    </div>
  )
}

/** Registrar peso de hoy (tarjeta rápida). */
export function QuickWeight({ todayWeight, onSaved, notify }) {
  const [value, setValue] = useState('')
  const save = async (e) => {
    e.preventDefault()
    const kg = parseFloat(String(value).replace(',', '.'))
    if (!kg) return
    try {
      const saved = await api.recordWeight(kg)
      onSaved?.(saved)
      setValue('')
      notify('Peso de hoy registrado ⚖️')
    } catch (err) {
      notify(err.message, 'error')
    }
  }
  return (
    <form className="card" onSubmit={save}>
      <div className="card-title">⚖️ Registrar peso de hoy</div>
      {todayWeight && <p className="muted">Hoy: <b>{todayWeight.weightKg} kg</b></p>}
      <div className="row">
        <input
          className="input"
          inputMode="decimal"
          placeholder={todayWeight ? `${todayWeight.weightKg}` : 'kg'}
          value={value}
          onChange={(e) => setValue(e.target.value)}
        />
        <button className="btn primary" disabled={!value}>{todayWeight ? 'Actualizar' : 'Guardar'}</button>
      </div>
    </form>
  )
}

function ActiveSession({ session, routine, todayWeight, notify, onFinished }) {
  const timers = useTimers()
  const exercises = useMemo(() => routine?.exercises ?? [], [routine])
  const freeMode = exercises.length === 0

  const [state, setState] = useState(() => {
    const saved = loadState(session.id)
    if (saved) return saved
    return {
      queue: exercises.map((e) => e.id), // ids pendientes en orden
      done: [], // ids terminados
      sets: {}, // id -> series hechas
      subs: {}, // id -> máquina sustituta {id, name, muscleGroup}
      freeMachineId: null,
    }
  })
  useEffect(() => localStorage.setItem(stateKey(session.id), JSON.stringify(state)), [state, session.id])

  const [machines, setMachines] = useState([])
  const [todayLogs, setTodayLogs] = useState([])
  const [last, setLast] = useState(null)
  const [weight, setWeight] = useState('')
  const [reps, setReps] = useState('')
  const [busyOpen, setBusyOpen] = useState(false)
  const [finishOpen, setFinishOpen] = useState(false)
  const [saving, setSaving] = useState(false)

  const current = freeMode ? null : exercises.find((e) => e.id === state.queue[0])
  const sub = current ? state.subs[current.id] : null

  const machine = freeMode
    ? machines.find((m) => m.id === state.freeMachineId)
    : current && (sub ?? { id: current.machineId, name: current.machineName, muscleGroup: current.muscleGroup, notes: current.machineNotes })

  const setsDoneForCurrent = current ? state.sets[current.id] ?? 0 : todayLogs.filter((l) => l.machineId === machine?.id).length
  const nextSetNumber = setsDoneForCurrent + 1

  const refreshLogs = useCallback(() => api.logsByDate(session.workoutDate).then(setTodayLogs).catch(() => {}), [session.workoutDate])

  useEffect(() => {
    api.machines(true).then(setMachines).catch(() => {})
    refreshLogs()
  }, [refreshLogs])

  // Al cambiar de máquina, traer lo último que se hizo en ella para precargar
  useEffect(() => {
    setLast(null)
    if (!machine?.id) return
    api.lastLog(machine.id).then((l) => {
      setLast(l)
      setWeight(l ? String(l.weightKg) : '')
      setReps(l ? String(l.repsCompleted) : '')
    }).catch(() => {})
  }, [machine?.id])

  const elapsed = Date.now() - (parseLocal(session.startedAt) ?? Date.now())
  void timers.restRemaining // re-render con el tick de los cronómetros

  const logSet = async (e) => {
    e.preventDefault()
    if (!machine) return
    const kg = parseFloat(String(weight).replace(',', '.'))
    const r = parseInt(reps, 10)
    if (isNaN(kg) || isNaN(r)) {
      notify('Pon peso y repeticiones', 'error')
      return
    }
    setSaving(true)
    try {
      await api.logSet({
        machineId: machine.id,
        setNumber: nextSetNumber,
        weightKg: kg,
        repsCompleted: r,
        workoutDate: session.workoutDate,
      })
      refreshLogs()
      setLast({ weightKg: kg, repsCompleted: r, workoutDate: session.workoutDate })
      if (current) {
        const doneSets = (state.sets[current.id] ?? 0) + 1
        const finishedExercise = doneSets >= current.targetSets
        setState((s) => ({
          ...s,
          sets: { ...s.sets, [current.id]: doneSets },
          ...(finishedExercise ? { queue: s.queue.slice(1), done: [...s.done, current.id] } : {}),
        }))
        notify(finishedExercise ? `✅ ${machine.name} terminado` : `Serie ${doneSets}/${current.targetSets} guardada`)
      } else {
        notify(`Serie ${nextSetNumber} guardada`)
      }
      timers.startRest()
    } catch (err) {
      notify(err.message, 'error')
    } finally {
      setSaving(false)
    }
  }

  const postpone = () => {
    setState((s) => ({ ...s, queue: [...s.queue.slice(1), s.queue[0]] }))
    setBusyOpen(false)
    notify('La dejamos para después ⏭️')
  }

  const substitute = (alt) => {
    setState((s) => ({ ...s, subs: { ...s.subs, [current.id]: alt } }))
    setBusyOpen(false)
    notify(`Cambiado a ${alt.name}`)
  }

  const skip = () => {
    setState((s) => ({ ...s, queue: s.queue.slice(1), done: [...s.done, s.queue[0]] }))
  }

  const removeLog = async (log) => {
    if (!confirm(`¿Borrar ${log.machineName} serie ${log.setNumber}?`)) return
    try {
      await api.deleteLog(log.id)
      const ex = exercises.find((e) => (state.subs[e.id]?.id ?? e.machineId) === log.machineId)
      if (ex) setState((s) => ({ ...s, sets: { ...s.sets, [ex.id]: Math.max(0, (s.sets[ex.id] ?? 1) - 1) } }))
      refreshLogs()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const finish = async (bodyWeight, notes) => {
    try {
      const done = await api.finishSession(session.id, bodyWeight || undefined, notes || undefined)
      localStorage.removeItem(stateKey(session.id))
      timers.stopRest()
      const logs = await api.logsByDate(session.workoutDate)
      onFinished({ session: done, logs, title: routine?.title })
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const allDone = !freeMode && state.queue.length === 0
  const progress = exercises.length ? Math.round((state.done.length / exercises.length) * 100) : 0

  return (
    <div className="page">
      <div className="session-head">
        <div>
          <div className="muted small">Día {session.dayNumber}</div>
          <div className="session-title">{routine?.title ?? 'Modo libre'}</div>
        </div>
        <div className="session-time">{formatTime(elapsed)}</div>
      </div>
      {!freeMode && (
        <div className="progress"><div style={{ width: `${progress}%` }} /></div>
      )}

      {freeMode && (
        <div className="card">
          <div className="card-title">Elige máquina</div>
          <select
            className="input"
            value={state.freeMachineId ?? ''}
            onChange={(e) => setState((s) => ({ ...s, freeMachineId: Number(e.target.value) || null }))}
          >
            <option value="">— Selecciona —</option>
            {machines.map((m) => (
              <option key={m.id} value={m.id}>{m.name} ({m.muscleGroup})</option>
            ))}
          </select>
          {machines.length === 0 && <p className="muted small">Registra máquinas en la pestaña Máquinas.</p>}
        </div>
      )}

      {allDone && (
        <div className="card hero center">
          <div className="big-emoji">🎉</div>
          <div className="card-title">¡Terminaste todos los ejercicios!</div>
          <button className="btn primary block big" onClick={() => setFinishOpen(true)}>Se acabó por hoy</button>
        </div>
      )}

      {machine && (
        <form className="card exercise" onSubmit={logSet}>
          <div className="exercise-head">
            <div>
              <div className="muted small">{machine.muscleGroup}{sub ? ' · sustituta' : ''}</div>
              <div className="exercise-name">{machine.name}</div>
              {current && (
                <div className="muted">Meta: {current.targetSets} series × {current.repRange} reps</div>
              )}
            </div>
            <div className="set-badge">
              Serie<br /><b>{nextSetNumber}{current ? `/${current.targetSets}` : ''}</b>
            </div>
          </div>
          {machine.notes && <div className="note">📝 {machine.notes}</div>}
          <div className="last">
            {last ? (
              <>Última vez ({last.workoutDate}): <b>{last.weightKg} kg × {last.repsCompleted}</b></>
            ) : (
              'Primera vez en esta máquina'
            )}
          </div>
          <div className="row">
            <label className="field">
              <span>Peso (kg)</span>
              <input className="input big" inputMode="decimal" value={weight} onChange={(e) => setWeight(e.target.value)} />
            </label>
            <label className="field">
              <span>Reps</span>
              <input className="input big" inputMode="numeric" value={reps} onChange={(e) => setReps(e.target.value)} />
            </label>
          </div>
          <button className="btn primary block big" disabled={saving}>
            {saving ? 'Guardando…' : 'Registrar serie y descansar'}
          </button>
          {current && (
            <div className="row">
              <button type="button" className="btn warn" onClick={() => setBusyOpen(true)}>🚫 Máquina ocupada</button>
              <button type="button" className="btn ghost" onClick={skip}>Saltar ⏭️</button>
            </div>
          )}
        </form>
      )}

      {!freeMode && state.queue.length > 1 && (
        <div className="card">
          <div className="card-title">Siguen</div>
          <ol className="preview-list">
            {state.queue.slice(1).map((id) => {
              const e = exercises.find((x) => x.id === id)
              if (!e) return null
              return (
                <li key={id}>
                  {state.subs[id]?.name ?? e.machineName}{' '}
                  <span className="muted">· {state.sets[id] ?? 0}/{e.targetSets}</span>
                </li>
              )
            })}
          </ol>
        </div>
      )}

      <RestTimerCard />
      <Stopwatch />

      {todayLogs.length > 0 && (
        <div className="card">
          <div className="card-title">Series de hoy ({todayLogs.length})</div>
          <ul className="log-list">
            {todayLogs.map((l) => (
              <li key={l.id}>
                <span>{l.machineName} <span className="muted">#{l.setNumber}</span></span>
                <span>
                  <b>{l.weightKg} kg × {l.repsCompleted}</b>
                  <button className="icon-btn" onClick={() => removeLog(l)} aria-label="Borrar">✕</button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {!allDone && (
        <button className="btn danger block big" onClick={() => setFinishOpen(true)}>🏁 Se acabó por hoy</button>
      )}

      {busyOpen && current && (
        <BusyModal
          machineId={current.machineId}
          machineName={current.machineName}
          canPostpone={state.queue.length > 1}
          onPostpone={postpone}
          onSubstitute={substitute}
          onClose={() => setBusyOpen(false)}
        />
      )}
      {finishOpen && (
        <FinishModal
          todayWeight={todayWeight}
          pending={state.queue.length}
          onConfirm={finish}
          onClose={() => setFinishOpen(false)}
        />
      )}
    </div>
  )
}

function BusyModal({ machineId, machineName, canPostpone, onPostpone, onSubstitute, onClose }) {
  const [alts, setAlts] = useState(null)
  useEffect(() => {
    api.alternatives(machineId).then(setAlts).catch(() => setAlts([]))
  }, [machineId])
  return (
    <Modal title={`🚫 ${machineName} ocupada`} onClose={onClose}>
      {canPostpone && (
        <button className="btn primary block" onClick={onPostpone}>Hacerla más tarde (pasar a la siguiente)</button>
      )}
      <div className="card-title small-title">O usar otra máquina del mismo músculo:</div>
      {alts === null && <p className="muted">Buscando…</p>}
      {alts?.length === 0 && <p className="muted">No hay alternativas disponibles registradas.</p>}
      <div className="list">
        {alts?.map((a) => (
          <button key={a.id} className="list-item" onClick={() => onSubstitute(a)}>
            <b>{a.name}</b> <span className="muted">{a.muscleGroup}</span>
          </button>
        ))}
      </div>
    </Modal>
  )
}

function FinishModal({ todayWeight, pending, onConfirm, onClose }) {
  const [weight, setWeight] = useState(todayWeight ? String(todayWeight.weightKg) : '')
  const [notes, setNotes] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    await onConfirm(parseFloat(String(weight).replace(',', '.')) || null, notes.trim())
    setBusy(false)
  }
  return (
    <Modal title="🏁 Se acabó por hoy" onClose={onClose}>
      <form onSubmit={submit} className="stack">
        {pending > 0 && <p className="warn-text">Te quedan {pending} ejercicio(s) sin terminar.</p>}
        <label className="field">
          <span>Peso corporal de hoy (opcional)</span>
          <input className="input" inputMode="decimal" placeholder="kg" value={weight} onChange={(e) => setWeight(e.target.value)} />
        </label>
        <label className="field">
          <span>Notas (opcional)</span>
          <textarea className="input" rows={3} maxLength={300} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="¿Cómo te sentiste?" />
        </label>
        <button className="btn danger block big" disabled={busy}>{busy ? 'Terminando…' : 'Terminar entrenamiento'}</button>
      </form>
    </Modal>
  )
}

function Summary({ summary, onClose }) {
  const { session, logs, title } = summary
  const volume = logs.reduce((acc, l) => acc + l.weightKg * l.repsCompleted, 0)
  const machinesUsed = new Set(logs.map((l) => l.machineId)).size
  return (
    <div className="page">
      <div className="card hero center">
        <div className="big-emoji">🏆</div>
        <div className="card-title">¡Buen trabajo!</div>
        <div className="muted">{title ?? `Día ${session.dayNumber}`}</div>
        <div className="stats">
          <div><b>{session.durationMinutes ?? '-'}</b><span>min</span></div>
          <div><b>{logs.length}</b><span>series</span></div>
          <div><b>{machinesUsed}</b><span>máquinas</span></div>
          <div><b>{Math.round(volume).toLocaleString('es')}</b><span>kg movidos</span></div>
        </div>
        {session.bodyWeightKg && <p>Peso corporal: <b>{session.bodyWeightKg} kg</b></p>}
        <button className="btn primary block" onClick={onClose}>Listo</button>
      </div>
    </div>
  )
}
