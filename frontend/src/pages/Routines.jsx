import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import Modal from '../components/Modal.jsx'
import MachinePhoto from '../components/MachinePhoto.jsx'
import { fmtKg, shortDate } from '../format.js'

const EMPTY_EX = { machineId: '', targetSets: 3, repRange: '10-12', targetWeightKg: '' }

export default function Routines({ notify }) {
  const [routines, setRoutines] = useState([])
  const [machines, setMachines] = useState([])
  const [dayForm, setDayForm] = useState(null)
  const [exForm, setExForm] = useState(null) // { dayNumber, id?, machineId, targetSets, repRange, targetWeightKg }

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

  const saveExercise = async (e) => {
    e.preventDefault()
    const kg = parseFloat(String(exForm.targetWeightKg).replace(',', '.'))
    const body = {
      machineId: Number(exForm.machineId),
      targetSets: Number(exForm.targetSets) || 3,
      repRange: exForm.repRange,
      // Al editar, 0 = quitar el peso; al agregar, vacío = sin peso
      targetWeightKg: isNaN(kg) ? (exForm.id ? 0 : null) : kg,
    }
    try {
      if (exForm.id) await api.updateExercise(exForm.dayNumber, exForm.id, body)
      else await api.addExercise(exForm.dayNumber, body)
      notify(exForm.id ? 'Ejercicio actualizado' : 'Ejercicio agregado')
      setExForm(null)
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const removeExercise = async () => {
    if (!confirm('¿Quitar este ejercicio del día?')) return
    try {
      await api.removeExercise(exForm.dayNumber, exForm.id)
      setExForm(null)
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
              <button className="btn small ghost" onClick={() => deleteDay(d)} aria-label="Eliminar día">🗑</button>
            </div>
          </div>
          <div className="ex-rows">
            {d.exercises.map((ex) => (
              <button
                key={ex.id}
                className="ex-row"
                onClick={() => setExForm({
                  dayNumber: d.dayNumber,
                  id: ex.id,
                  machineId: ex.machineId,
                  targetSets: ex.targetSets,
                  repRange: ex.repRange,
                  targetWeightKg: ex.targetWeightKg ?? '',
                  last: ex,
                })}
              >
                <MachinePhoto machineId={ex.machineId} hasPhoto={ex.machineHasPhoto} muscleGroup={ex.muscleGroup} size={44} />
                <div className="ex-row-main">
                  <b className={ex.machineAvailable ? '' : 'strike'}>{ex.machineName}</b>
                  <span className="muted small">
                    {ex.targetSets}×{ex.repRange}
                    {ex.lastWeightKg != null && ` · Anterior: ${fmtKg(ex.lastWeightKg)}`}
                  </span>
                </div>
                <div className={`kg-pill ${ex.targetWeightKg == null ? 'empty' : ''}`}>
                  {ex.targetWeightKg != null ? fmtKg(ex.targetWeightKg) : '+ kg'}
                </div>
              </button>
            ))}
          </div>
          <button className="btn ghost block" onClick={() => setExForm({ ...EMPTY_EX, dayNumber: d.dayNumber })}>
            + Agregar ejercicio
          </button>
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

      {exForm && (
        <Modal title={exForm.id ? 'Editar ejercicio' : `Agregar al Día ${exForm.dayNumber}`} onClose={() => setExForm(null)}>
          {machines.length === 0 ? (
            <p className="muted">Primero registra máquinas en la pestaña Máquinas.</p>
          ) : (
            <form className="stack" onSubmit={saveExercise}>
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
              <label className="field">
                <span>Peso para este día (kg)</span>
                <input className="input big" inputMode="decimal" placeholder="Ej: 40"
                  value={exForm.targetWeightKg}
                  onChange={(e) => setExForm({ ...exForm, targetWeightKg: e.target.value })} />
              </label>
              {exForm.last?.lastWeightKg != null && (
                <p className="muted small">
                  Sesión anterior ({shortDate(exForm.last.lastDate)}): <b>{fmtKg(exForm.last.lastWeightKg)} × {exForm.last.lastReps}</b>
                </p>
              )}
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
              <button className="btn primary block big">{exForm.id ? 'Guardar' : 'Agregar'}</button>
              {exForm.id && (
                <button type="button" className="btn ghost block" onClick={removeExercise}>Quitar del día</button>
              )}
            </form>
          )}
        </Modal>
      )}
    </div>
  )
}
