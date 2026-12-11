import { useCallback, useState } from 'react'
import { TimersProvider } from './timers.jsx'
import { RestBar } from './components/Timers.jsx'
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

  const notify = useCallback((message, type = 'ok') => {
    const id = Date.now()
    setToast({ id, message, type })
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 2600)
  }, [])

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
