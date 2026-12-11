import { useCallback, useEffect, useState } from 'react'
import { TimersProvider } from './timers.jsx'
import { RestBar } from './components/Timers.jsx'
import { getAccessKey, setAccessKey } from './api.js'
import Train from './pages/Train.jsx'
import Machines from './pages/Machines.jsx'
import Routines from './pages/Routines.jsx'
import Weight from './pages/Weight.jsx'

const TABS = [
  { id: 'train', label: 'Entrenar', icon: '🏋️' },
  { id: 'routines', label: 'Rutinas', icon: '📋' },
  { id: 'machines', label: 'Máquinas', icon: '⚙️' },
  { id: 'weight', label: 'Progreso', icon: '📈' },
]

export default function App() {
  const [tab, setTab] = useState('train')
  const [toast, setToast] = useState(null)
  const [locked, setLocked] = useState(false)

  useEffect(() => {
    const onUnauthorized = () => setLocked(true)
    window.addEventListener('gym:unauthorized', onUnauthorized)
    return () => window.removeEventListener('gym:unauthorized', onUnauthorized)
  }, [])

  const notify = useCallback((message, type = 'ok') => {
    const id = Date.now()
    setToast({ id, message, type })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2600)
  }, [])

  if (locked) return <LockScreen />

  return (
    <TimersProvider>
      <div className="app">
        <header className="topbar">
          <span className="logo">🦍 Gymnacio</span>
        </header>
        <main>
          {tab === 'train' && <Train notify={notify} />}
          {tab === 'routines' && <Routines notify={notify} />}
          {tab === 'machines' && <Machines notify={notify} />}
          {tab === 'weight' && <Weight notify={notify} />}
        </main>
        <RestBar />
        {toast && <div className={`toast ${toast.type}`}>{toast.message}</div>}
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'active' : ''} onClick={() => setTab(t.id)}>
              <span className="tab-icon">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </TimersProvider>
  )
}

function LockScreen() {
  const [key, setKey] = useState('')
  const hadKey = !!getAccessKey()
  const submit = (e) => {
    e.preventDefault()
    if (!key.trim()) return
    setAccessKey(key)
    window.location.reload()
  }
  return (
    <div className="app">
      <div className="page lock">
        <form className="card hero" onSubmit={submit}>
          <div className="big-emoji center-text">🦍</div>
          <div className="card-title center-text">Gymnacio</div>
          <p className="muted center-text">
            {hadKey ? 'La clave guardada no es correcta. Escríbela de nuevo.' : 'Escribe tu clave de acceso (solo la primera vez).'}
          </p>
          <input
            className="input big"
            type="password"
            autoFocus
            autoComplete="current-password"
            value={key}
            onChange={(e) => setKey(e.target.value)}
          />
          <button className="btn primary block big" disabled={!key.trim()}>Entrar</button>
        </form>
      </div>
    </div>
  )
}
