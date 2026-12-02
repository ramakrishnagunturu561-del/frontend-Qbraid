export const money = v => {
  const n = Number(v || 0)
  if (n >= 1e9) return '$' + (n / 1e9).toFixed(2) + 'B'
  if (n >= 1e6) return '$' + (n / 1e6).toFixed(2) + 'M'
  if (n >= 1e3) return '$' + Math.round(n / 1e3) + 'K'
  return '$' + n.toLocaleString('en-US')
}

export const moneyFull = v =>
  '$' + Number(v || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })

export const col = s =>
  s >= 0.8 ? 'var(--bad)' : s >= 0.6 ? 'var(--warn)' : 'var(--acc)'

export const riskLabel = s =>
  s >= 0.8 ? 'Critical' : s >= 0.65 ? 'High' : s >= 0.45 ? 'Elevated' : 'Low'

export const statusClass = st => {
  const v = String(st || 'Open').toLowerCase()
  if (v.includes('escalat')) return 'bad'
  if (v.includes('review')) return 'ok'
  return 'warn'
}
