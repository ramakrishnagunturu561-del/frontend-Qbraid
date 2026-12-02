// ===== Edit ENDPOINTS and the map* functions to match your backend =====
const BASE = import.meta.env.VITE_API_URL || ''

export const ENDPOINTS = {
  alerts: '/api/alerts',
  graph: id => `/api/alerts/${id}/graph`,
  metrics: '/api/metrics',
  score: '/api/score',
  updateStatus: id => `/api/alerts/${id}/status`,
}

export const mapAlert = a => {
  const pattern = a.pattern || a.type || a.motif || 'Unknown'
  return {
    id: a.id,
    pattern,
    category:
      a.category ||
      (String(pattern).toLowerCase().includes('wire') || String(pattern).toLowerCase().includes('bec')
        ? 'Payment Fraud'
        : 'Money Laundering'),
    amount: +(a.amount ?? a.amount_usd ?? a.exposure ?? 0),
    c: +(a.classical_score ?? a.baseline_score ?? a.c ?? 0),
    h: +(a.hybrid_score ?? a.quantum_score ?? a.score ?? a.risk ?? 0),
    status: a.status || 'Open',
    accounts: a.accounts || [],
    corridor: a.corridor || 'Cross-border',
    rail: a.rail || 'Fedwire / SWIFT',
    detectedAt: a.detected_at || a.timestamp || 'Live',
  }
}

export const mapGraph = g => ({
  nodes: (g.nodes || []).map(n => ({
    id: n.id,
    s: !!(n.suspicious ?? n.flagged ?? n.in_subgraph),
    role: n.role || n.label || (n.suspicious || n.flagged ? 'Flagged Entity' : 'Counterparty'),
  })),
  edges: (g.edges || g.links || []).map(e => ({
    a: e.source ?? e.from ?? e.from_account,
    b: e.target ?? e.to ?? e.to_account,
    amt: +(e.amount ?? e.amt ?? 0),
    s: !!(e.suspicious ?? e.flagged ?? e.in_subgraph),
  })),
  factors: (g.factors || g.explanation || []).map(f => ({
    name: f.name || f.feature || 'Signal',
    value: +(f.value ?? f.weight ?? f.importance ?? 0),
  })),
  summary: g.summary || '',
})

export const mapMetrics = m => ({
  screened: +(m.screened ?? m.transactions_screened ?? 0),
  open: m.open_alerts ?? m.open,
  exposure: +(m.exposure ?? m.exposure_usd ?? 0),
  precision: +(m.precision ?? m.precision_at_50 ?? 0),
  rareRate: +(m.rare_event_rate ?? m.base_rate ?? 0.0008),
  prAucLift: +(m.pr_auc_lift ?? 0.21),
  models: (m.models || []).map(x => ({
    name: x.name,
    recall: +(x.recall ?? 0),
    prAuc: x.pr_auc ?? x.prAuc ?? null,
    fpr: x.fpr || '1.0%',
    q: !!(x.q ?? x.quantum),
  })),
})

export const mapScore = o => {
  const s = +(o.score ?? o.hybrid_score ?? o.quantum_score ?? o.risk ?? 0)
  const c = o.classical_score ?? o.baseline_score
  return {
    score: s,
    classical_score: c != null ? +c : null,
    label: o.label || (s >= 0.8 ? 'Critical Risk' : s >= 0.65 ? 'High Risk' : s >= 0.45 ? 'Elevated' : 'Low Risk'),
    factors: (o.factors || o.explanation || []).map(f => ({
      name: f.name || f.feature || 'Signal',
      value: +(f.value ?? f.weight ?? 0),
    })),
  }
}
// ======================================================================

async function req(path, opt) {
  const r = await fetch(BASE + path, opt)
  if (!r.ok) throw new Error(`${r.status} ${r.statusText}`)
  return r.json()
}

export const live = {
  alerts: async () => {
    const d = await req(ENDPOINTS.alerts)
    return (Array.isArray(d) ? d : d.alerts || []).map(mapAlert)
  },
  graph: async id => mapGraph(await req(ENDPOINTS.graph(id))),
  metrics: async () => {
    try { return mapMetrics(await req(ENDPOINTS.metrics)) } catch { return mapMetrics({}) }
  },
  score: async b => mapScore(await req(ENDPOINTS.score, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(b),
  })),
  updateStatus: async (id, status) => {
    try {
      await req(ENDPOINTS.updateStatus(id), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      })
      return { synced: true }
    } catch {
      return { synced: false }
    }
  },
}

const DEMO_ALERTS = [
  {
    id: 'AL-4812',
    pattern: 'Cycle',
    category: 'Money Laundering',
    amount: 6.4e6,
    c: 0.58,
    h: 0.91,
    status: 'Open',
    accounts: ['NT-TR-1042', 'KY-SH-881', 'CH-PB-229'],
    corridor: 'US → KY → CH → US',
    rail: 'CHIPS / SWIFT',
    detectedAt: '14:18 UTC',
  },
  {
    id: 'AL-4807',
    pattern: 'Fan-out',
    category: 'Money Laundering',
    amount: 12.1e6,
    c: 0.64,
    h: 0.88,
    status: 'Open',
    accounts: ['NT-CM-3301', 'SG-ML-19', 'HK-ML-44'],
    corridor: 'US → SG / HK (7 hops)',
    rail: 'SWIFT MT103',
    detectedAt: '13:55 UTC',
  },
  {
    id: 'AL-4799',
    pattern: 'Layering',
    category: 'Money Laundering',
    amount: 9.8e6,
    c: 0.41,
    h: 0.85,
    status: 'Open',
    accounts: ['NT-PB-7710', 'LU-FD-04', 'AE-TX-91'],
    corridor: 'US → LU → AE → PA',
    rail: 'Fedwire / SWIFT',
    detectedAt: '13:21 UTC',
  },
  {
    id: 'AL-4795',
    pattern: 'Wire redirect',
    category: 'Payment Fraud',
    amount: 9.1e6,
    c: 0.52,
    h: 0.83,
    status: 'Escalated',
    accounts: ['NT-TR-5520', 'BEC-SPOOF', 'CY-ML-802'],
    corridor: 'US → CY (BEC Redirect)',
    rail: 'Fedwire',
    detectedAt: '12:47 UTC',
  },
  {
    id: 'AL-4788',
    pattern: 'Fan-in',
    category: 'Money Laundering',
    amount: 7.3e6,
    c: 0.55,
    h: 0.76,
    status: 'Open',
    accounts: ['AGG-BVI-90', 'UK-AC-11', 'DE-AC-42'],
    corridor: 'EU / UK → VG',
    rail: 'SWIFT MT103',
    detectedAt: '11:39 UTC',
  },
  {
    id: 'AL-4781',
    pattern: 'Cycle',
    category: 'Money Laundering',
    amount: 3.9e6,
    c: 0.33,
    h: 0.69,
    status: 'Reviewed',
    accounts: ['NT-CB-4109', 'MX-FX-12'],
    corridor: 'US → MX → PA → US',
    rail: 'CHIPS',
    detectedAt: '10:15 UTC',
  },
]

export const demo = {
  alerts: async () => DEMO_ALERTS.map(a => ({ ...a })),
  metrics: async () => ({
    screened: 1240000,
    open: 4,
    exposure: 48.6e6,
    precision: 0.74,
    rareRate: 0.0008,
    prAucLift: 0.21,
    models: [
      { name: 'Rules only', recall: 0.31, prAuc: 0.24, fpr: '1.0%' },
      { name: 'Gradient boosting', recall: 0.52, prAuc: 0.43, fpr: '1.0%' },
      { name: 'Boosting + graph features', recall: 0.63, prAuc: 0.54, fpr: '1.0%' },
      { name: 'Hybrid quantum (QAOA + VQC)', recall: 0.78, prAuc: 0.75, fpr: '1.0%', q: 1 },
    ],
  }),
  graph: async id => {
    const alert = DEMO_ALERTS.find(x => x.id === id) || DEMO_ALERTS[0]
    const p = alert.pattern
    const nodes = []
    const edges = []

    if (p === 'Fan-out') {
      nodes.push({ id: 'NT-CM-3301', s: true, role: 'Originating Treasury' })
      for (let i = 1; i <= 7; i++) {
        const nid = `MULE-${i}0${i}`
        nodes.push({ id: nid, s: true, role: 'Rapid Fan-out Mule' })
        edges.push({ a: 'NT-CM-3301', b: nid, s: true, amt: 1.72e6 })
      }
      nodes.push({ id: 'LEGIT-PAY', s: false, role: 'Payroll Vendor' })
      edges.push({ a: 'NT-CM-3301', b: 'LEGIT-PAY', s: false, amt: 3.1e5 })
    } else if (p === 'Fan-in') {
      nodes.push({ id: 'AGG-BVI-90', s: true, role: 'Offshore Aggregator' })
      for (let i = 1; i <= 6; i++) {
        const nid = `SRC-EU-${i}`
        nodes.push({ id: nid, s: true, role: 'Structuring Feeder' })
        edges.push({ a: nid, b: 'AGG-BVI-90', s: true, amt: 1.21e6 })
      }
      nodes.push({ id: 'CUST-99', s: false, role: 'Custody Clearing' })
      edges.push({ a: 'CUST-99', b: 'AGG-BVI-90', s: false, amt: 4.5e5 })
    } else if (p === 'Wire redirect') {
      nodes.push(
        { id: 'NT-TR-5520', s: true, role: 'Compromised Client' },
        { id: 'BEC-SPOOF', s: true, role: 'Impersonated Advisor' },
        { id: 'CY-ML-802', s: true, role: 'Beneficiary Mule' },
        { id: 'OFFSHORE-X', s: true, role: 'Exit Wallet / FX' },
        { id: 'HIST-VEND', s: false, role: 'Expected Counterparty' },
        { id: 'CORP-OPS', s: false, role: 'Routine Operating' },
      )
      edges.push(
        { a: 'CORP-OPS', b: 'NT-TR-5520', s: false, amt: 9.5e6 },
        { a: 'NT-TR-5520', b: 'HIST-VEND', s: false, amt: 4.2e5 },
        { a: 'NT-TR-5520', b: 'BEC-SPOOF', s: true, amt: 9.1e6 },
        { a: 'BEC-SPOOF', b: 'CY-ML-802', s: true, amt: 9.05e6 },
        { a: 'CY-ML-802', b: 'OFFSHORE-X', s: true, amt: 8.95e6 },
      )
    } else if (p === 'Layering') {
      const chain = ['NT-PB-7710', 'LU-FD-04', 'CH-SH-18', 'AE-TX-91', 'PA-HOLD-7']
      const roles = ['Origin Account', 'Shell Hop 1', 'FX Intermediary', 'Shell Hop 2', 'Final Layer']
      chain.forEach((cid, i) => nodes.push({ id: cid, s: true, role: roles[i] }))
      for (let i = 0; i < chain.length - 1; i++) {
        edges.push({ a: chain[i], b: chain[i + 1], s: true, amt: 9.8e6 - i * 1.4e5 })
      }
      nodes.push({ id: 'CLEAR-A', s: false, role: 'Clearing Bank' }, { id: 'CLEAR-B', s: false, role: 'Custody Trust' })
      edges.push({ a: 'CLEAR-A', b: 'NT-PB-7710', s: false, amt: 1.4e6 }, { a: 'CH-SH-18', b: 'CLEAR-B', s: false, amt: 2.2e5 })
    } else {
      const ring = ['NT-TR-1042', 'KY-SH-881', 'LU-SPV-3', 'CH-PB-229', 'SG-FX-55']
      ring.forEach((rid, i) => nodes.push({ id: rid, s: true, role: i === 0 ? 'Origin / Return' : 'Cycle Node' }))
      for (let i = 0; i < ring.length; i++) {
        edges.push({ a: ring[i], b: ring[(i + 1) % ring.length], s: true, amt: alert.amount / ring.length + (ring.length - i) * 7e4 })
      }
      nodes.push({ id: 'TR-CORE', s: false, role: 'Treasury Core' }, { id: 'INST-MM', s: false, role: 'Money Market' })
      edges.push({ a: 'TR-CORE', b: 'NT-TR-1042', s: false, amt: 2.1e6 }, { a: 'CH-PB-229', b: 'INST-MM', s: false, amt: 6.0e5 })
    }

    const factorsByPattern = {
      'Wire redirect': [
        { name: 'Callback / Beneficiary Anomaly', value: 0.94 },
        { name: 'Quantum Kernel Margin', value: 0.87 },
        { name: 'Time-to-Exit Compression', value: 0.84 },
        { name: 'First-Time Corridor', value: 0.78 },
      ],
      Layering: [
        { name: 'QAOA Subgraph Density', value: 0.91 },
        { name: 'Cross-Border Hop Count', value: 0.89 },
        { name: 'Amount Conservation Ratio', value: 0.86 },
        { name: 'Time Compression', value: 0.77 },
      ],
    }

    return {
      nodes,
      edges,
      factors: factorsByPattern[p] || [
        { name: 'QAOA Subgraph Density', value: 0.92 },
        { name: 'Time Compression', value: 0.86 },
        { name: 'Cross-Border Velocity', value: 0.79 },
        { name: 'Quantum Kernel Margin', value: 0.74 },
      ],
      summary: `${p} motif isolated from k-hop neighborhood via QUBO/QAOA solver.`,
    }
  },
  score: async b => {
    const amt = Number(b.amount || 0)
    const crossBorder = b.corridor && b.corridor !== 'US Domestic' ? 0.16 : 0.03
    const newCp = b.new_counterparty ? 0.14 : 0.02
    const railBoost = b.rail === 'SWIFT MT103' ? 0.08 : 0.04
    const classical = Math.min(0.89, 0.24 + Math.min(0.35, amt / 1e7 * 0.28) + crossBorder * 0.6)
    const hybrid = Math.min(0.97, classical + crossBorder * 0.5 + newCp + railBoost)
    return {
      score: hybrid,
      classical_score: classical,
      label: hybrid >= 0.8 ? 'Critical Risk' : hybrid >= 0.65 ? 'High Risk' : hybrid >= 0.45 ? 'Elevated' : 'Low Risk',
      factors: [
        { name: 'Wire Magnitude & Velocity', value: Math.min(0.95, 0.35 + amt / 1e7 * 0.45) },
        { name: 'Corridor Jurisdictional Risk', value: crossBorder * 4.8 },
        { name: 'Counterparty Graph Novelty', value: newCp * 5.2 },
      ],
    }
  },
  updateStatus: async () => ({ synced: true }),
}
