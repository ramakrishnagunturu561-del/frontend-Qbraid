import { useEffect, useState } from 'react'
import Graph from '../components/Graph'
import { money, statusClass } from '../utils'

export default function GraphView({ id, alerts, source, onSelect, onStatus, onBack }) {
  const [g, setG] = useState(null)
  const [err, setErr] = useState('')
  const [onlySub, setOnlySub] = useState(false)
  const [note, setNote] = useState('')
  const a = alerts.find(x => x.id === id) || alerts[0]

  useEffect(() => {
    if (!a?.id) return
    setG(null)
    setErr('')
    setNote('')
    source.graph(a.id).then(setG).catch(e => setErr(e.message))
  }, [a?.id, source])

  if (!a) {
    return (
      <div className="card msg">
        <b>No alerts available</b>
        Return to the surveillance queue to select an alert.
      </div>
    )
  }

  const lift = a.h - a.c

  const handleStatus = async nextStatus => {
    const res = await onStatus(a.id, nextStatus)
    setNote(
      res?.synced
        ? `Status updated to ${nextStatus} and synced with backend.`
        : `Status updated to ${nextStatus} in local session.`,
    )
  }

  const downloadPacket = () => {
    const packet = { alert: a, subgraph: g, exported_at: new Date().toISOString() }
    const blob = new Blob([JSON.stringify(packet, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${a.id}-sar-packet.json`
    link.click()
    URL.revokeObjectURL(url)
  }

  return (
    <>
      <div className="card" style={{ marginBottom: 16, padding: '12px 18px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button className="btn sm" onClick={onBack}>← Queue</button>
            <select aria-label="Switch alert" value={a.id} onChange={e => onSelect(e.target.value)}>
              {alerts.map(x => (
                <option key={x.id} value={x.id}>
                  {x.id} — {x.pattern} ({money(x.amount)})
                </option>
              ))}
            </select>
            <span className="tag">{a.category}</span>
            <span className={'tag ' + statusClass(a.status)}>{a.status}</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="btn sm" onClick={downloadPacket} disabled={!g}>
              Export SAR JSON
            </button>
            <button className="btn bad sm" onClick={() => handleStatus('Escalated')}>
              Escalate to SAR
            </button>
            <button className="btn pri sm" onClick={() => handleStatus('Reviewed')}>
              Mark Reviewed
            </button>
            {a.status !== 'Open' && (
              <button className="btn sm" onClick={() => handleStatus('Open')}>
                Reopen
              </button>
            )}
          </div>
        </div>
        {note && (
          <div style={{ marginTop: 10, fontSize: 12.5, color: 'var(--acc)', fontWeight: 550 }}>
            {note}
          </div>
        )}
      </div>

      <div className="split">
        <div className="card">
          <div className="card-head">
            <div>
              <h2>{a.id}: {a.pattern} Motif</h2>
              <p className="sub">
                {g?.summary || `${money(a.amount)} across ${a.corridor} (${a.rail}). Click any node to inspect flows.`}
              </p>
            </div>
            <button className={'btn sm' + (onlySub ? ' pri' : '')} onClick={() => setOnlySub(!onlySub)}>
              {onlySub ? 'Showing Flagged Only' : 'Isolate QAOA Subgraph'}
            </button>
          </div>

          {err ? (
            <div className="msg"><b>Could not load graph</b>{err}</div>
          ) : g ? (
            <Graph graph={g} onlySubgraph={onlySub} />
          ) : (
            <>
              <div className="sk" />
              <div className="sk" />
              <div className="sk" />
            </>
          )}
        </div>

        <div className="card">
          <h2>Case Attribution &amp; Risk Signals</h2>
          <p className="sub">Why the hybrid quantum-classical model escalated this cluster.</p>

          <div className="meta-grid">
            <div className="meta-box">
              <small>Exposure</small>
              <strong className="num">{money(a.amount)}</strong>
            </div>
            <div className="meta-box">
              <small>Corridor &amp; Rail</small>
              <strong>{a.corridor}</strong>
            </div>
            <div className="meta-box">
              <small>Classical Baseline</small>
              <strong className="num">{a.c.toFixed(2)}</strong>
            </div>
            <div className="meta-box">
              <small>Hybrid Score (Lift)</small>
              <strong className="num" style={{ color: 'var(--q)' }}>
                {a.h.toFixed(2)} (+{lift.toFixed(2)})
              </strong>
            </div>
          </div>

          <div className="bars">
            {g?.factors?.length ? (
              g.factors.map(f => (
                <div className="br" key={f.name}>
                  <span>{f.name}</span>
                  <div className="tr">
                    <u style={{ width: Math.min(100, f.value * 100) + '%', background: 'var(--acc)' }} />
                  </div>
                  <b>{Math.round(f.value * 100)}%</b>
                </div>
              ))
            ) : (
              <div className="msg">No attribution signals returned.</div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
