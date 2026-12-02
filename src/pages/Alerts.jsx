import { useMemo, useState } from 'react'
import { money, col, statusClass } from '../utils'

const Meter = ({ v, c }) => (
  <span className="meter">
    <i><u style={{ width: Math.min(100, Math.max(0, v * 100)) + '%', background: c }} /></i>
    {v.toFixed(2)}
  </span>
)

export default function Alerts({ alerts, metrics, onOpen, selected, onRefresh }) {
  const [q, setQ] = useState('')
  const [p, setP] = useState('')
  const [st, setSt] = useState('')
  const [s, setS] = useState('h')

  const patterns = useMemo(() => [...new Set(alerts.map(a => a.pattern))], [alerts])
  const openCount = useMemo(() => alerts.filter(a => String(a.status).toLowerCase() === 'open').length, [alerts])
  const qCatches = useMemo(() => alerts.filter(a => a.c < 0.6 && a.h >= 0.75).length, [alerts])

  const rows = useMemo(() => {
    return alerts
      .filter(a =>
        (!p || a.pattern === p) &&
        (!st || a.status === st) &&
        (!q || (a.id + ' ' + a.pattern + ' ' + a.corridor + ' ' + a.accounts.join(' ')).toLowerCase().includes(q.toLowerCase()))
      )
      .sort((x, y) => {
        if (s === 'a') return y.amount - x.amount
        if (s === 'd') return (y.h - y.c) - (x.h - x.c)
        return y.h - x.h
      })
  }, [alerts, q, p, st, s])

  const exportCsv = () => {
    const header = ['id', 'pattern', 'category', 'corridor', 'rail', 'amount_usd', 'classical_score', 'hybrid_score', 'status']
    const lines = [
      header.join(','),
      ...rows.map(a =>
        [a.id, a.pattern, a.category, a.corridor, a.rail, a.amount, a.c.toFixed(3), a.h.toFixed(3), a.status]
          .map(v => `"${String(v ?? '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ]
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'ledgerline-alerts.csv'
    link.click()
    URL.revokeObjectURL(url)
  }

  const kpis = [
    ['Payments Screened', (metrics.screened / 1e6).toFixed(2) + 'M', 'Last 24h institutional flow', `${((metrics.rareRate ?? 0.0008) * 100).toFixed(2)}% illicit base`, ''],
    ['Open Investigations', openCount, 'High-value priority queue', `${qCatches} quantum-only catches`, 'warn'],
    ['Exposure at Risk', money(metrics.exposure), 'Flagged across active clusters', `${alerts.length} clustered alerts`, ''],
    ['Hybrid Precision@50', Math.round(metrics.precision * 100) + '%', 'QAOA + VQC vs. classical', `+${Math.round((metrics.prAucLift ?? 0.21) * 100)}% PR-AUC lift`, 'q'],
  ]

  return (
    <>
      <div className="kpis">
        {kpis.map(([label, val, note, badge, tone]) => (
          <div className="card kpi" key={label}>
            <div className="kpi-head">
              <small>{label}</small>
              <span className={'delta ' + tone}>{badge}</span>
            </div>
            <b>{val}</b>
            <i>{note}</i>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <h2>Prioritized Surveillance Queue</h2>
            <p className="sub">
              Ranked by quantum-hybrid risk score. Click any cluster to inspect its directed transaction subgraph.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn sm" onClick={exportCsv} disabled={!rows.length}>Export CSV</button>
            <button className="btn sm" onClick={onRefresh}>Refresh</button>
          </div>
        </div>

        <div className="tools">
          <input
            type="search"
            placeholder="Search alert ID, account, or corridor (e.g. KY, SWIFT, AL-4812)…"
            aria-label="Search alerts"
            value={q}
            onChange={e => setQ(e.target.value)}
          />
          <select aria-label="Filter by pattern" value={p} onChange={e => setP(e.target.value)}>
            <option value="">All patterns</option>
            {patterns.map(x => <option key={x}>{x}</option>)}
          </select>
          <select aria-label="Filter by status" value={st} onChange={e => setSt(e.target.value)}>
            <option value="">All statuses</option>
            <option value="Open">Open</option>
            <option value="Escalated">Escalated</option>
            <option value="Reviewed">Reviewed</option>
          </select>
          <select aria-label="Sort alerts" value={s} onChange={e => setS(e.target.value)}>
            <option value="h">Sort: Hybrid score</option>
            <option value="d">Sort: Quantum lift (Δ)</option>
            <option value="a">Sort: Dollar exposure</option>
          </select>
        </div>

        <div className="tw">
          <table>
            <thead>
              <tr>
                <th>Alert / Corridor</th>
                <th>Threat Motif</th>
                <th>Exposure</th>
                <th>Classical</th>
                <th>Hybrid Quantum</th>
                <th>Q-Lift</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {rows.map(a => {
                const lift = a.h - a.c
                const qCatch = a.c < 0.6 && a.h >= 0.75
                return (
                  <tr
                    key={a.id}
                    tabIndex={0}
                    className={selected === a.id ? 'sel' : ''}
                    onClick={() => onOpen(a.id)}
                    onKeyDown={e => e.key === 'Enter' && onOpen(a.id)}
                  >
                    <td>
                      <b>{a.id}</b>
                      {qCatch && <span className="tag q" style={{ marginLeft: 7 }}>Q-Catch</span>}
                      <span className="acct-sub">{a.corridor} · {a.rail}</span>
                    </td>
                    <td>
                      <span className="tag">{a.pattern}</span>
                      <span className="acct-sub">{a.category}</span>
                    </td>
                    <td><b>{money(a.amount)}</b></td>
                    <td><Meter v={a.c} c="var(--mute)" /></td>
                    <td><Meter v={a.h} c={col(a.h)} /></td>
                    <td><span className="lift">{lift >= 0 ? '+' : ''}{lift.toFixed(2)}</span></td>
                    <td><span className={'tag ' + statusClass(a.status)}>{a.status}</span></td>
                    <td style={{ textAlign: 'right' }}>
                      <button
                        className="btn sm"
                        onClick={e => { e.stopPropagation(); onOpen(a.id) }}
                      >
                        Inspect →
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        {!rows.length && (
          <div className="msg">
            <b>No matching alerts</b>
            Adjust your search query or clear the pattern/status filters.
          </div>
        )}
      </div>
    </>
  )
}
