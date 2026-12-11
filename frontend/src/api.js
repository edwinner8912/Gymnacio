// Cliente del backend. En desarrollo Vite redirige /api a http://localhost:8080.
const BASE = import.meta.env.VITE_API_URL ?? ''

// Clave de acceso (solo se pide cuando la app está en internet). Se guarda en el celular.
const KEY_STORAGE = 'gym.accessKey'
export const getAccessKey = () => localStorage.getItem(KEY_STORAGE) ?? ''
export const setAccessKey = (k) => localStorage.setItem(KEY_STORAGE, k.trim())

async function request(method, path, body) {
  const headers = {}
  if (body !== undefined) headers['Content-Type'] = 'application/json'
  const key = getAccessKey()
  if (key) headers['X-Access-Key'] = key
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
  if (res.status === 401) {
    window.dispatchEvent(new Event('gym:unauthorized'))
  }
  if (res.status === 204) return null
  const text = await res.text()
  const data = text ? JSON.parse(text) : null
  if (!res.ok) {
    throw new Error(data?.detail || data?.message || `Error ${res.status}`)
  }
  return data
}

// Para binarios (fotos): devuelve la Response cruda, con la clave de acceso
async function rawRequest(method, path, body, contentType) {
  const headers = {}
  if (contentType) headers['Content-Type'] = contentType
  const key = getAccessKey()
  if (key) headers['X-Access-Key'] = key
  const res = await fetch(BASE + path, { method, headers, body })
  if (res.status === 401) window.dispatchEvent(new Event('gym:unauthorized'))
  return res
}

const qs = (params) => {
  const p = new URLSearchParams()
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, v)
  })
  const s = p.toString()
  return s ? `?${s}` : ''
}

export const api = {
  // Máquinas
  machines: (onlyAvailable = false) => request('GET', `/api/machines${qs({ onlyAvailable })}`),
  createMachine: (m) => request('POST', '/api/machines', m),
  updateMachine: (id, m) => request('PUT', `/api/machines/${id}`, m),
  setMachineAvailability: (id, available) =>
    request('PATCH', `/api/machines/${id}/availability${qs({ available })}`),
  alternatives: (id) => request('GET', `/api/machines/${id}/alternatives`),
  uploadPhoto: async (id, blob) => {
    const res = await rawRequest('PUT', `/api/machines/${id}/photo`, blob, blob.type || 'image/jpeg')
    if (!res.ok) {
      const data = await res.json().catch(() => null)
      throw new Error(data?.detail || `Error ${res.status}`)
    }
  },
  deletePhoto: (id) => request('DELETE', `/api/machines/${id}/photo`),
  photoBlob: async (id) => {
    const res = await rawRequest('GET', `/api/machines/${id}/photo`)
    return res.ok ? res.blob() : null
  },

  // Rutinas
  routines: () => request('GET', '/api/routines'),
  routine: (day) => request('GET', `/api/routines/${day}`),
  saveRoutineDay: (d) => request('POST', '/api/routines', d),
  deleteRoutineDay: (day) => request('DELETE', `/api/routines/${day}`),
  addExercise: (day, e) => request('POST', `/api/routines/${day}/exercises`, e),
  updateExercise: (day, id, e) => request('PUT', `/api/routines/${day}/exercises/${id}`, e),
  removeExercise: (day, id) => request('DELETE', `/api/routines/${day}/exercises/${id}`),

  // Sesiones
  activeSession: () => request('GET', '/api/sessions/active'),
  nextDay: () => request('GET', '/api/sessions/next-day'),
  sessions: () => request('GET', '/api/sessions'),
  startSession: (dayNumber) => request('POST', `/api/sessions/start${qs({ dayNumber })}`),
  finishSession: (id, bodyWeightKg, notes) =>
    request('POST', `/api/sessions/${id}/finish${qs({ bodyWeightKg, notes })}`),

  // Series
  logSet: (log) => request('POST', '/api/workout-logs', log),
  lastLog: (machineId) => request('GET', `/api/workout-logs/last${qs({ machineId })}`),
  logsByDate: (date) => request('GET', `/api/workout-logs${qs({ date })}`),
  previousSession: (machineId) => request('GET', `/api/workout-logs/previous${qs({ machineId })}`),
  machineHistory: (machineId) => request('GET', `/api/workout-logs/history${qs({ machineId })}`),
  deleteLog: (id) => request('DELETE', `/api/workout-logs/${id}`),

  // Peso corporal
  recordWeight: (weightKg, notes) => request('POST', '/api/body-metrics', { weightKg, notes }),
  weightHistory: () => request('GET', '/api/body-metrics'),
  todayWeight: () => request('GET', '/api/body-metrics/today'),
  deleteWeight: (id) => request('DELETE', `/api/body-metrics/${id}`),
}
