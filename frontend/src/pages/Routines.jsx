import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import Modal from '../components/Modal.jsx'

export default function Routines({ notify }) {
  const [routines, setRoutines] = useState([])
  const [machines, setMachines] = useState([])
  const [dayForm, setDayForm] = useState(null)
  const [exerciseFor, setExerciseFor] = useState(null) // dayNumber
  const [exForm, setExForm] = useState({ machineId: '', targetSets: 3, repRange: '10-12' })

  const load = useCallback(async () => {
    try {
      const [r, m] = await Promise.all([api.routines(), api.machines()])
      setRoutines(r)
      setMachines(m)
    } catch (e) {
      notify(e.message, 'error')
    }
  }, [notify])
  useEffect(() => {
    load()
  }, [load])

  const saveDay = async (e) => {
    e.preventDefault()
    try {
      await api.saveRoutineDay({
        dayNumber: Number(dayForm.dayNumber),
        title: dayForm.title,
        estimatedMinutes: Number(dayForm.estimatedMinutes) || null,
      })
      setDayForm(null)
      notify('Día guardado')
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const deleteDay = async (d) => {
    if (!confirm(`¿Eliminar el Día ${d.dayNumber} y sus ejercicios?`)) return
    try {
      await api.deleteRoutineDay(d.dayNumber)
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const addExercise = async (e) => {
    e.preventDefault()
    try {
      await api.addExercise(exerciseFor, {
        machineId: Number(exForm.machineId),
        targetSets: Number(exForm.targetSets) || 3,
        repRange: exForm.repRange,
      })
      setExerciseFor(null)
      setExForm({ machineId: '', targetSets: 3, repRange: '10-12' })
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const removeExercise = async (day, ex) => {
    try {
      await api.removeExercise(day, ex.id)
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const nextDayNumber = (routines.at(-1)?.dayNumber ?? 0) + 1

  return (
    <div className="page">
      <button className="btn primary block big"
        onClick={() => setDayForm({ dayNumber: nextDayNumber, title: `Día ${nextDayNumber}: `, estimatedMinutes: 50 })}>
        ➕ Nuevo día de rutina
      </button>

      {routines.length === 0 && <div className="empty">Crea tus días (por ejemplo Día 1 Empuje, Día 2 Tirón…).</div>}

      {routines.map((d) => (
        <div className="card" key={d.id}>
          <div className="exercise-head">
            <div>
              <div className="muted small">Día {d.dayNumber} · ~{d.estimatedMinutes ?? 50} min</div>
              <div className="card-title">{d.title}</div>
            </div>
            <div className="row tight">
              <button className="btn small ghost" onClick={() => setDayForm({ ...d })}>Editar</button>
              <button className="btn small ghost" onClick={() => deleteDay(d)}>🗑</button>
            </div>
          </div>
          <ol className="exercise-list">
            {d.exercises.map((ex) => (
              <li key={ex.id}>
                <span className={ex.machineAvailable ? '' : 'strike'}>
                  {ex.machineName} <span className="muted">· {ex.targetSets}×{ex.repRange}</span>
                </span>
                <button className="icon-btn" onClick={() => removeExercise(d.dayNumber, ex)} aria-label="Quitar">✕</button>
              </li>
            ))}
          </ol>
          <button className="btn ghost block" onClick={() => setExerciseFor(d.dayNumber)}>+ Agregar ejercicio</button>
        </div>
      ))}

      {dayForm && (
        <Modal title="Día de rutina" onClose={() => setDayForm(null)}>
          <form className="stack" onSubmit={saveDay}>
            <label className="field">
              <span>Número de día</span>
              <input className="input" type="number" min={1} required value={dayForm.dayNumber}
                disabled={!!dayForm.id}
                onChange={(e) => setDayForm({ ...dayForm, dayNumber: e.target.value })} />
            </label>
            <label className="field">
              <span>Título</span>
              <input className="input" required maxLength={120} value={dayForm.title}
                onChange={(e) => setDayForm({ ...dayForm, title: e.target.value })} />
            </label>
            <label className="field">
              <span>Minutos estimados</span>
              <input className="input" type="number" min={1} value={dayForm.estimatedMinutes ?? ''}
                onChange={(e) => setDayForm({ ...dayForm, estimatedMinutes: e.target.value })} />
            </label>
            <button className="btn primary block big">Guardar</button>
          </form>
        </Modal>
      )}

      {exerciseFor && (
        <Modal title={`Agregar al Día ${exerciseFor}`} onClose={() => setExerciseFor(null)}>
          {machines.length === 0 ? (
            <p className="muted">Primero registra máquinas en la pestaña Máquinas.</p>
          ) : (
            <form className="stack" onSubmit={addExercise}>
              <label className="field">
                <span>Máquina</span>
                <select className="input" required value={exForm.machineId}
                  onChange={(e) => setExForm({ ...exForm, machineId: e.target.value })}>
                  <option value="">— Selecciona —</option>
                  {machines.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.muscleGroup})</option>
                  ))}
                </select>
              </label>
              <div className="row">
                <label className="field">
                  <span>Series</span>
                  <input className="input" type="number" min={1} max={10} value={exForm.targetSets}
                    onChange={(e) => setExForm({ ...exForm, targetSets: e.target.value })} />
                </label>
                <label className="field">
                  <span>Reps</span>
                  <input className="input" maxLength={20} value={exForm.repRange}
                    onChange={(e) => setExForm({ ...exForm, repRange: e.target.value })} />
                </label>
              </div>
              <button className="btn primary block big">Agregar</button>
            </form>
          )}
        </Modal>
      )}
    </div>
  )
}
