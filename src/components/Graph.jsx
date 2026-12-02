import { useMemo, useState } from 'react'
import { money } from '../utils'

const W = 620
const H = 370

function layout(N, E) {
  const P = N.map((_, i) => ({
    x: W / 2 + 165 * Math.cos((i / Math.max(1, N.length)) * Math.PI * 2),
    y: H / 2 + 115 * Math.sin((i / Math.max(1, N.length)) * Math.PI * 2),
  }))
  const ix = Object.fromEntries(N.map((n, i) => [n.id, i]))
  for (let t = 0; t < 180; t++) {
    for (let i = 0; i < N.length; i++) {
      for (let j = i + 1; j < N.length; j++) {
        const dx = P[i].x - P[j].x
        const dy = P[i].y - P[j].y
        const d = Math.hypot(dx, dy) || 1
        const f = 2700 / (d * d)
        P[i].x += (dx / d) * f
        P[i].y += (dy / d) * f
        P[j].x -= (dx / d) * f
        P[j].y -= (dy / d) * f
      }
    }
    E.forEach(e => {
      const a = P[ix[e.a]]
      const b = P[ix[e.b]]
      if (!a || !b) return
      const dx = b.x - a.x
      const dy = b.y - a.y
      const d = Math.hypot(dx, dy) || 1
      const f = (d - 108) * 0.024
      a.x += (dx / d) * f
      a.y += (dy / d) * f
      b.x -= (dx / d) * f
      b.y -= (dy / d) * f
    })
    P.forEach(p => {
      p.x = Math.max(46, Math.min(W - 46, p.x))
      p.y = Math.max(38, Math.min(H - 42, p.y))
    })
  }
  return { P, ix }
}

function shortenLine(a, b, r1, r2) {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const d = Math.hypot(dx, dy) || 1
  return {
    x1: a.x + (dx / d) * r1,
    y1: a.y + (dy / d) * r1,
    x2: b.x - (dx / d) * r2,
    y2: b.y - (dy / d) * r2,
  }
}

export default function Graph({ graph, onlySubgraph = false }) {
  const filtered = useMemo(() => {
    if (!onlySubgraph) return graph
    const nodes = graph.nodes.filter(n => n.s)
    const ids = new Set(nodes.map(n => n.id))
    const edges = graph.edges.filter(e => e.s && ids.has(e.a) && ids.has(e.b))
    return { ...graph, nodes, edges }
  }, [graph, onlySubgraph])

  const { P, ix } = useMemo(() => layout(filtered.nodes, filtered.edges), [filtered])
  const [active, setActive] = useState(null)

  if (!filtered.nodes.length) {
    return (
      <div className="msg">
        <b>No subgraph returned</b>
        The backend sent no nodes matching this filter.
      </div>
    )
  }

  const activeNode = filtered.nodes.find(n => n.id === active) || filtered.nodes.find(n => n.s) || filtered.nodes[0]
  const inflow = filtered.edges.filter(e => e.b === activeNode.id).reduce((s, e) => s + Number(e.amt || 0), 0)
  const outflow = filtered.edges.filter(e => e.a === activeNode.id).reduce((s, e) => s + Number(e.amt || 0), 0)

  return (
    <>
      <div className="graph-box">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" aria-label="Directed transaction subgraph">
          <defs>
            <marker id="arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--mute)" opacity="0.6" />
            </marker>
            <marker id="arrow-bad" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--bad)" />
            </marker>
          </defs>

          {filtered.edges.map((e, i) => {
            const a = P[ix[e.a]]
            const b = P[ix[e.b]]
            if (!a || !b) return null
            const na = filtered.nodes[ix[e.a]]
            const nb = filtered.nodes[ix[e.b]]
            const pts = shortenLine(a, b, na?.s ? 15 : 10, nb?.s ? 18 : 13)
            return (
              <g key={i}>
                <line
                  className={'e' + (e.s ? ' s' : '')}
                  x1={pts.x1}
                  y1={pts.y1}
                  x2={pts.x2}
                  y2={pts.y2}
                  markerEnd={e.s ? 'url(#arrow-bad)' : 'url(#arrow-muted)'}
                />
                {e.s && e.amt ? (
                  <text className="amt" x={(a.x + b.x) / 2 + 5} y={(a.y + b.y) / 2 - 6} fontWeight="650">
                    {money(e.amt)}
                  </text>
                ) : null}
              </g>
            )
          })}

          {filtered.nodes.map((n, i) => {
            const isAct = activeNode?.id === n.id
            return (
              <g key={n.id} onClick={() => setActive(n.id)}>
                <circle
                  className={'n' + (n.s ? ' s' : '') + (isAct ? ' act' : '')}
                  cx={P[i].x}
                  cy={P[i].y}
                  r={n.s ? 14 : 9.5}
                >
                  <title>{`${n.id} (${n.role || 'Account'})`}</title>
                </circle>
                {(n.s || isAct) && (
                  <text className="amt" x={P[i].x} y={P[i].y + 27} textAnchor="middle" fontWeight={isAct ? '700' : '600'}>
                    {n.id}
                  </text>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="legend">
        <span><i className="lg-dot s" /> QAOA-flagged entity</span>
        {!onlySubgraph && <span><i className="lg-dot" /> Routine counterparty</span>}
        <span><i className="lg-line" /> Directed illicit flow</span>
      </div>

      {activeNode && (
        <div className="node-info">
          <div>
            <strong>{activeNode.id}</strong> · <span style={{ color: 'var(--mute)' }}>{activeNode.role || 'Account'}</span>
            {activeNode.s && <span className="tag bad" style={{ marginLeft: 8 }}>Subgraph Member</span>}
          </div>
          <div className="num">
            Inflow: <b>{money(inflow)}</b> &nbsp;|&nbsp; Outflow: <b>{money(outflow)}</b>
          </div>
        </div>
      )}
    </>
  )
}
