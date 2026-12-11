import { useCallback, useEffect, useState } from 'react'
import { api } from '../api.js'
import Modal from '../components/Modal.jsx'
import MachinePhoto, { invalidatePhoto, resizeImage } from '../components/MachinePhoto.jsx'

const GROUPS = ['Pecho', 'Espalda', 'Pierna', 'Hombro', 'Bíceps', 'Tríceps', 'Abdomen', 'Glúteo', 'Cardio']
const EMPTY = { name: '', muscleGroup: '', notes: '', available: true }

export default function Machines({ notify }) {
  const [machines, setMachines] = useState([])
  const [editing, setEditing] = useState(null) // null | {id?, ...form}
  const [history, setHistory] = useState(null) // {machine, logs}
  const [saving, setSaving] = useState(false)
  const [addedCount, setAddedCount] = useState(0) // máquinas registradas seguidas con "registrar otra"

  const load = useCallback(() => api.machines().then(setMachines).catch((e) => notify(e.message, 'error')), [notify])
  useEffect(() => {
    load()
  }, [load])

  const save = async (e) => {
    e.preventDefault()
    if (saving) return
    // "Guardar y registrar otra": deja el formulario abierto y vacío, con el mismo grupo muscular
    const again = e.nativeEvent.submitter?.name === 'again'
    const body = { name: editing.name, muscleGroup: editing.muscleGroup, notes: editing.notes || null, available: editing.available }
    const isNew = !editing.id
    setSaving(true)
    let saved = null
    try {
      saved = isNew ? await api.createMachine(body) : await api.updateMachine(editing.id, body)
      if (editing.photoBlob) {
        await api.uploadPhoto(saved.id, editing.photoBlob)
        invalidatePhoto(saved.id)
      } else if (editing.removePhoto) {
        await api.deletePhoto(saved.id)
        invalidatePhoto(saved.id)
      }
      if (editing.photoPreview) URL.revokeObjectURL(editing.photoPreview)
      if (again) {
        setAddedCount((n) => n + 1)
        setEditing({ ...EMPTY, muscleGroup: editing.muscleGroup })
        notify(`✅ ${saved.name} registrada. Sigue con la próxima`)
      } else {
        setEditing(null)
        notify(isNew ? 'Máquina registrada ✅' : 'Máquina actualizada')
      }
      load()
    } catch (err) {
      // Si la máquina se creó pero la foto no subió (mala señal), quedarse editando esa máquina
      // con la foto pendiente: al reintentar no se duplica la máquina.
      if (saved && isNew) {
        setEditing((ed) => ({ ...ed, id: saved.id, hasPhoto: false }))
        load()
        notify(`La máquina se guardó, pero la foto no subió (${err.message}). Toca Guardar para reintentar.`, 'error')
      } else {
        notify(err.message, 'error')
      }
    } finally {
      setSaving(false)
    }
  }

  const pickPhoto = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return
    try {
      const blob = await resizeImage(file)
      if (editing.photoPreview) URL.revokeObjectURL(editing.photoPreview)
      setEditing((ed) => ({ ...ed, photoBlob: blob, photoPreview: URL.createObjectURL(blob), removePhoto: false }))
    } catch (err) {
      notify(err.message || 'No se pudo leer la foto', 'error')
    }
  }

  const toggle = async (m) => {
    try {
      await api.setMachineAvailability(m.id, !m.available)
      load()
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const showHistory = async (m) => {
    try {
      setHistory({ machine: m, logs: await api.machineHistory(m.id) })
    } catch (err) {
      notify(err.message, 'error')
    }
  }

  const groups = [...new Set(machines.map((m) => m.muscleGroup))]

  return (
    <div className="page">
      <button className="btn primary block big" onClick={() => setEditing({ ...EMPTY })}>➕ Registrar máquina</button>

      {machines.length === 0 && <div className="empty">Todavía no hay máquinas registradas.</div>}

      {groups.map((g) => (
        <div className="card" key={g}>
          <div className="card-title">{g}</div>
          <ul className="machine-list">
            {machines.filter((m) => m.muscleGroup === g).map((m) => (
              <li key={m.id} className={m.available ? '' : 'off'}>
                <MachinePhoto machineId={m.id} hasPhoto={m.hasPhoto} muscleGroup={m.muscleGroup} size={52} />
                <button className="machine-main" onClick={() => showHistory(m)}>
                  <b>{m.name}</b>
                  {m.notes && <span className="muted small">{m.notes}</span>}
                  {!m.available && <span className="tag">Fuera de servicio</span>}
                </button>
                <div className="row tight">
                  <button className="btn small ghost" onClick={() => toggle(m)}>{m.available ? 'Dañada' : 'Disponible'}</button>
                  <button className="btn small ghost" onClick={() => setEditing({ ...m, notes: m.notes ?? '' })}>Editar</button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}

      {editing && (
        <Modal title={editing.id ? 'Editar máquina' : 'Registrar máquina'} onClose={() => { setEditing(null); setAddedCount(0) }}>
          <form className="stack" onSubmit={save}>
            <div className="photo-edit">
              {editing.photoPreview ? (
                <img src={editing.photoPreview} alt="" className="machine-photo" style={{ width: 96, height: 96 }} />
              ) : (
                <MachinePhoto
                  machineId={editing.id}
                  hasPhoto={editing.hasPhoto && !editing.removePhoto}
                  muscleGroup={editing.muscleGroup}
                  size={96}
                />
              )}
              <div className="stack tight-stack">
                <label className="btn small">
                  📷 {editing.photoPreview || (editing.hasPhoto && !editing.removePhoto) ? 'Cambiar foto' : 'Agregar foto'}
                  <input type="file" accept="image/*" capture="environment" hidden onChange={pickPhoto} />
                </label>
                {(editing.photoPreview || (editing.hasPhoto && !editing.removePhoto)) && (
                  <button type="button" className="btn small ghost"
                    onClick={() => setEditing({ ...editing, photoBlob: null, photoPreview: null, removePhoto: !!editing.hasPhoto })}>
                    Quitar foto
                  </button>
                )}
              </div>
            </div>
            <label className="field">
              <span>Nombre</span>
              <input className="input" autoFocus required maxLength={120} placeholder="Ej: Press pecho sentado"
                value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} />
            </label>
            <label className="field">
              <span>Grupo muscular</span>
              <input className="input" required maxLength={60} list="muscle-groups" placeholder="Ej: Pecho"
                value={editing.muscleGroup} onChange={(e) => setEditing({ ...editing, muscleGroup: e.target.value })} />
              <datalist id="muscle-groups">
                {[...new Set([...GROUPS, ...groups])].map((g) => <option key={g} value={g} />)}
              </datalist>
            </label>
            <label className="field">
              <span>Notas (altura de asiento, agarre…)</span>
              <textarea className="input" rows={2} maxLength={500}
                value={editing.notes} onChange={(e) => setEditing({ ...editing, notes: e.target.value })} />
            </label>
            <label className="check">
              <input type="checkbox" checked={editing.available}
                onChange={(e) => setEditing({ ...editing, available: e.target.checked })} />
              Disponible
            </label>
            <button className="btn primary block big" name="save" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar'}
            </button>
            {!editing.id && (
              <button className="btn ghost block" name="again" disabled={saving}>
                ➕ Guardar y registrar otra
              </button>
            )}
            {addedCount > 0 && !editing.id && (
              <p className="muted small center-text">Llevas {addedCount} máquina(s) registradas seguidas.</p>
            )}
          </form>
        </Modal>
      )}

      {history && (
        <Modal title={`📈 ${history.machine.name}`} onClose={() => setHistory(null)}>
          {history.machine.hasPhoto && (
            <MachinePhoto machineId={history.machine.id} hasPhoto muscleGroup={history.machine.muscleGroup} size={220} className="hero-photo" />
          )}
          {history.logs.length === 0 ? (
            <p className="muted">Sin registros todavía.</p>
          ) : (
            <ul className="log-list">
              {history.logs.map((l) => (
                <li key={l.id}>
                  <span className="muted">{l.workoutDate} · #{l.setNumber}</span>
                  <b>{l.weightKg} kg × {l.repsCompleted}</b>
                </li>
              ))}
            </ul>
          )}
        </Modal>
      )}
    </div>
  )
}
