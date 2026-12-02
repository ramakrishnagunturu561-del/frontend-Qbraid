import { useCallback, useEffect, useMemo, useState } from 'react'
import { live, demo as demoApi, ENDPOINTS } from './api'
import Alerts from './pages/Alerts'
import GraphView from './pages/GraphView'
import Models from './pages/Models'
import Score from './pages/Score'

const NAV = [
  ['alerts', 'Surveillance Queue', 'M3 4h14M3 10h14M3 16h9', 'SURVEILLANCE'],
  ['graph', 'Subgraph Inspector', 'M5 10l9-5M5 10l9 5M4 8a2 2 0 100 4 2 2 0 000-4zM16 3a2 2 0 100 4 2 2 0 000-4zM16 13a2 2 0 100 4 2 2 0 000-4z', 'SURVEILLANCE'],
  ['models', 'Quantum Pipeline', 'M4 16V10M9 16V5M14 16V8M19 16V3', 'QUANTUM ENGINE'],
  ['score', 'Live Wire Scorer', 'M10 2l2.3 5.2 5.7.6-4.2 3.8 1.2 5.4L10 14.2 5 17l1.2-5.4L2 7.8l5.7-.6z', 'QUANTUM ENGINE'],
]

const PAGE_META = {
  alerts: ['High-Value Payment Surveillance', 'Quantum-hybrid triage across Fedwire, CHIPS & SWIFT flows'],
  graph: ['Suspicious Subgraph Inspector', 'QUBO / QAOA motif isolation and explainable risk attribution'],
  models: ['Hybrid Quantum-Classical Architecture', 'Rare-event detection under extreme class imbalance & incomplete labels'],
  score: ['Real-Time Wire Scoring', 'Compare classical baseline vs. hybrid quantum kernel scoring'],
}

export default function App() {
  const [view, setView] = useState('alerts')
  const [demo, setDemo] = useState(false)
  const [alerts, setAlerts] = useState([])
  const [metrics, setMetrics] = useState({ screened: 0, exposure: 0, precision: 0, models: [] })
  const [sel, setSel] = useState(null)
  const [state, setState] = useState('loading')
  const [err, setErr] = useState('')
  const source = demo ? demoApi : live

  const load = useCallback(() => {
    setState('loading')
    Promise.all([source.alerts(), source.metrics()])
      .then(([a, m]) => {
        setAlerts(a)
        setMetrics(m)
        setSel(prev => (prev && a.some(x => x.id === prev) ? prev : a[0]?.id || null))
        setState('ok')
      })
      .catch(e => {
        setErr(e.message)
        setState('error')
      })
  }, [source])

  useEffect(load, [load])

  const open = id => { setSel(id); setView('graph') }

  const updateAlertStatus = async (id, status) => {
    setAlerts(prev => prev.map(a => (a.id === id ? { ...a, status } : a)))
    return source.updateStatus(id, status)
  }

  const openCount = useMemo(
    () => alerts.filter(a => String(a.status).toLowerCase() === 'open').length,
    [alerts],
  )

  const toggleTheme = () => {
    const r = document.documentElement
    const dark = r.dataset.theme
      ? r.dataset.theme === 'dark'
      : matchMedia('(prefers-color-scheme:dark)').matches
    r.dataset.theme = dark ? 'light' : 'dark'
  }

  const [title, subtitle] = PAGE_META[view]

  return (
    <div className="shell">
      <aside className="rail" aria-label="Main navigation">
        <div className="brand">
          <div className="logo">LL</div>
          <div className="brand-txt">
            <strong>LedgerLine</strong>
            <span>Treasury AML · Q-Hybrid</span>
          </div>
        </div>

        <div className="nav-sec">Surveillance</div>
        <div className="rail-nav">
          {NAV.filter(x => x[3] === 'SURVEILLANCE').map(([k, label, d]) => (
            <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={d} />
              </svg>
              <span>{label}</span>
              {k === 'alerts' && state === 'ok' && <span className="nav-badge">{openCount}</span>}
            </button>
          ))}
        </div>

        <div className="nav-sec">Quantum Engine</div>
        <div className="rail-nav">
          {NAV.filter(x => x[3] === 'QUANTUM ENGINE').map(([k, label, d]) => (
            <button key={k} className={view === k ? 'on' : ''} onClick={() => setView(k)}>
              <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                <path d={d} />
              </svg>
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="rail-foot">
          <strong><span className="q-dot" /> QAOA + VQC Active</strong>
          Northern Trust Challenge 3<br />
          IBM AML &amp; High-Value Wires
        </div>
      </aside>

      <div>
        <header className="top">
          <div className="top-title">
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>
          <div className="top-actions">
            <span className="pill q">IBM AML + Wire Graph</span>
            <span className="pill">
              <span className={'dot ' + (state === 'ok' ? 'ok' : state === 'error' ? 'err' : '')} />
              {demo ? 'Demo Sandbox' : state === 'ok' ? 'Backend Connected' : state === 'error' ? 'Backend Offline' : 'Connecting'}
            </span>
            <button className={'btn' + (demo ? '' : ' pri')} onClick={() => setDemo(!demo)}>
              {demo ? 'Connect Backend' : 'Use Demo Data'}
            </button>
            <button className="btn" onClick={toggleTheme} title="Toggle light or dark theme">
              Theme
            </button>
          </div>
        </header>

        <main>
          {state === 'loading' ? (
            <div className="card">
              <div className="sk" />
              <div className="sk" />
              <div className="sk" />
            </div>
          ) : state === 'error' ? (
            <div className="card msg">
              <b>Backend API Unreachable</b>
              {err}. Expecting JSON responses from <code>{ENDPOINTS.alerts}</code> and <code>{ENDPOINTS.metrics}</code> (proxied via <code>VITE_PROXY_TARGET</code>).
              <div style={{ marginTop: 14, display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button className="btn pri" onClick={() => setDemo(true)}>Load Demo Data</button>
                <button className="btn" onClick={load}>Retry Connection</button>
              </div>
            </div>
          ) : view === 'alerts' ? (
            <Alerts alerts={alerts} metrics={metrics} onOpen={open} selected={sel} onRefresh={load} />
          ) : view === 'graph' ? (
            <GraphView id={sel} alerts={alerts} source={source} onSelect={setSel} onStatus={updateAlertStatus} onBack={() => setView('alerts')} />
          ) : view === 'models' ? (
            <Models metrics={metrics} demo={demo} />
          ) : (
            <Score source={source} />
          )}
        </main>
      </div>
    </div>
  )
}
