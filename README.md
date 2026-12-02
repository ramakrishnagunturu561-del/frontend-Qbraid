# LedgerLine Frontend

React + Vite surveillance console for **Northern Trust Challenge 3** (detecting illicit money movement & payment fraud in high-value payment flows with quantum-hybrid models).

## Quick Start
```bash
npm install
cp .env.example .env     # set VITE_PROXY_TARGET=http://localhost:8000 (your backend)
npm run dev              # http://localhost:5173
```
If no backend is running yet, click **Use Demo Data** in the top bar.

## Connect Your Backend
All endpoint paths and payload mappers live in `src/api.js`.

### Expected Endpoints
- `GET /api/alerts` — returns an array (or `{ alerts: [...] }`) of alert objects:
  ```json
  [
    {
      "id": "AL-4812",
      "pattern": "Cycle",
      "category": "Money Laundering",
      "amount": 6400000,
      "classical_score": 0.58,
      "hybrid_score": 0.91,
      "status": "Open",
      "corridor": "US -> KY -> CH -> US",
      "rail": "CHIPS / SWIFT",
      "accounts": ["NT-TR-1042", "KY-SH-881"]
    }
  ]
  ```
- `GET /api/alerts/{id}/graph` — returns subgraph nodes, edges, and attribution factors:
  ```json
  {
    "summary": "Cycle motif isolated via QAOA solver.",
    "nodes": [{ "id": "NT-TR-1042", "suspicious": true, "role": "Origin" }],
    "edges": [{ "source": "NT-TR-1042", "target": "KY-SH-881", "amount": 1500000, "suspicious": true }],
    "factors": [{ "name": "QAOA Subgraph Density", "value": 0.92 }]
  }
  ```
- `GET /api/metrics` — returns KPI & benchmark metrics:
  ```json
  {
    "screened": 1240000,
    "open_alerts": 4,
    "exposure": 48600000,
    "precision": 0.74,
    "rare_event_rate": 0.0008,
    "pr_auc_lift": 0.21,
    "models": [
      { "name": "Rules only", "recall": 0.31 },
      { "name": "Hybrid quantum (QAOA + VQC)", "recall": 0.78, "q": true }
    ]
  }
  ```
- `POST /api/score` — accepts `{ from_account, to_account, amount, corridor, rail, new_counterparty }` and returns:
  ```json
  {
    "score": 0.91,
    "classical_score": 0.56,
    "label": "Critical Risk",
    "factors": [{ "name": "Wire Magnitude & Velocity", "value": 0.88 }]
  }
  ```
- `POST /api/alerts/{id}/status` *(optional)* — accepts `{ status }` (`"Escalated"`, `"Reviewed"`, or `"Open"`). If omitted on the backend, status updates gracefully in the local session.

## Production Build
```bash
npm run build            # output in dist/
```
