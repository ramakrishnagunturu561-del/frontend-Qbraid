import { useState } from 'react'
import { money, col } from '../utils'

const PRESETS = [
  ['Normal Treasury Wire', { from: 'NT-TR-1042', to: 'VEND-US-88', amount: 450000, corridor: 'US Domestic', rail: 'Fedwire', newCp: false }],
  ['Suspected Wire Redirect (BEC)', { from: 'NT-TR-5520', to: 'CY-ML-802', amount: 9100000, corridor: 'US → CY Offshore', rail: 'Fedwire', newCp: true }],
  ['Cross-Border Layering Hop', { from: 'NT-PB-7710', to: 'AE-TX-91', amount: 4800000, corridor: 'US → LU → AE', rail: 'SWIFT MT103', newCp: true }],
]

export default function Score({ source }) {
  const [f, setF] = useState(PRESETS[1][1])
  const [r, setR] = useState(null)
  const [history, setHistory] = useState([])

  const set = k => e => setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })

  const submit = async e => {
    e.preventDefault()
    setR({ busy: true })
    try {
      const o = await source.score({
        from_account: f.from,
        to_account: f.to,
        amount: +f.amount,
        corridor: f.corridor,
        rail: f.rail,
        new_counterparty: f.newCp,
      })
      const result = {
        s: o.score,
        c: o.classical_score,
        label: o.label,
        factors: o.factors || [],
      }
      setR(result)
      setHistory(prev => [
        { ...f, ...result, ts: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }) },
        ...prev.slice(0, 4),
      ])
    } catch (er) {
      setR({ err: er.message })
    }
  }

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div>
            <h2>Score an Individual High-Value Payment</h2>
            <p className="sub">
              Dispatches transaction telemetry to <code>POST /api/score</code> and returns classical vs. quantum-hybrid risk scoring.
            </p>
          </div>
        </div>

        <div className="presets">
          {PRESETS.map(([name, vals]) => (
            <button
              key={name}
              type="button"
              className="btn sm"
              onClick={() => { setF(vals); setR(null) }}
            >
              Preset: {name}
            </button>
          ))}
        </div>

        <form className="sc" onSubmit={submit}>
          <label>
            Originating Account
            <input value={f.from} onChange={set('from')} required />
          </label>
          <label>
            Beneficiary Account
            <input value={f.to} onChange={set('to')} required />
          </label>
          <label>
            Amount (USD)
            <input type="number" min="1" value={f.amount} onChange={set('amount')} required />
          </label>
          <label>
            Payment Corridor
            <select value={f.corridor} onChange={set('corridor')}>
              <option>US Domestic</option>
              <option>US → UK / EU</option>
              <option>US → LU → AE</option>
              <option>US → CY Offshore</option>
            </select>
          </label>
          <label>
            Settlement Rail
            <select value={f.rail} onChange={set('rail')}>
              <option>Fedwire</option>
              <option>CHIPS</option>
              <option>SWIFT MT103</option>
            </select>
          </label>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 7, cursor: 'pointer' }}>
              <input type="checkbox" checked={f.newCp} onChange={set('newCp')} />
              New counterparty
            </label>
            <button className="btn pri" type="submit">Score Wire</button>
          </div>
        </form>

        {r && (
          <div className="res" aria-live="polite">
            {r.busy ? (
              'Evaluating classical baseline & quantum kernel…'
            ) : r.err ? (
              <><b>Scoring failed</b><br />{r.err}</>
            ) : (
              <div className="res-grid">
                <div className="score-dial">
                  <small style={{ color: 'var(--mute)', fontSize: 11, textTransform: 'uppercase' }}>Hybrid Score</small>
                  <b className="num" style={{ color: col(r.s) }}>{r.s.toFixed(2)}</b>
                  <span className="tag" style={{ marginTop: 6 }}>{r.label}</span>
                </div>
                <div>
                  <div style={{ marginBottom: 8 }}>
                    <strong>{f.from} → {f.to}</strong> · {money(+f.amount)} via {f.rail} ({f.corridor})
                    {r.c != null && (
                      <span className="lift" style={{ marginLeft: 10 }}>
                        Classical {r.c.toFixed(2)} → Hybrid {r.s.toFixed(2)}
                      </span>
                    )}
                  </div>
                  {r.factors.length > 0 && (
                    <div className="bars">
                      {r.factors.map(x => (
                        <div className="br" key={x.name}>
                          <span>{x.name}</span>
                          <div className="tr">
                            <u style={{ width: Math.min(100, x.value * 100) + '%', background: col(r.s) }} />
                          </div>
                          <b>{Math.round(x.value * 100)}%</b>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {history.length > 0 && (
        <div className="card">
          <h2>Recent Scored Wires</h2>
          <p className="sub">Session audit log comparing submitted wires.</p>
          <div className="tw">
            <table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Flow</th>
                  <th>Rail / Corridor</th>
                  <th>Amount</th>
                  <th>Classical</th>
                  <th>Hybrid</th>
                  <th>Verdict</th>
                </tr>
              </thead>
              <tbody>
                {history.map((h, i) => (
                  <tr key={i}>
                    <td>{h.ts}</td>
                    <td><b>{h.from}</b> → {h.to}</td>
                    <td>{h.rail} · {h.corridor}</td>
                    <td><b>{money(+h.amount)}</b></td>
                    <td>{h.c != null ? h.c.toFixed(2) : '—'}</td>
                    <td><b style={{ color: col(h.s) }}>{h.s.toFixed(2)}</b></td>
                    <td><span className="tag">{h.label}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
