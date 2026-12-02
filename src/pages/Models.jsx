export default function Models({ metrics, demo }) {
  const steps = [
    [
      '01 · Classical Pre-Filter',
      'Classical',
      'Rules and gradient-boosted trees reduce millions of daily Fedwire/SWIFT events to high-risk k-hop neighborhoods.',
      0,
    ],
    [
      '02 · Quantum Data Augmentation',
      'Quantum GenAI',
      'Quantum Circuit Born Machine (QCBM) generates synthetic rare-event motifs to address extreme imbalance & incomplete labels.',
      1,
    ],
    [
      '03 · Subgraph Optimization',
      'QUBO / QAOA',
      'Formulates densest suspicious motif search (cycles, fan-out, fan-in, layering) as QUBO solved via QAOA.',
      1,
    ],
    [
      '04 · Rare-Event Classifier',
      'Quantum VQC',
      'Variational quantum classifier / kernel separates elusive laundering & wire-redirect boundaries from legitimate treasury flows.',
      1,
    ],
  ]

  const roadmap = [
    ['Phase 1 · Prototype & Sim', 'Current', 'IBM AML & wire benchmark, QAOA subgraph solver + VQC feature selection on statevector simulator.'],
    ['Phase 2 · GenAI & Imbalance', 'Q1 2027', 'QCBM synthetic positive generation + PU-learning calibration for incomplete SAR labels on qBraid GPUs/QPUs.'],
    ['Phase 3 · Institutional Pilot', '2027+', 'Shadow deployment alongside Northern Trust transaction-monitoring queues with sub-second QUBO batch triage.'],
  ]

  return (
    <>
      <div className="card" style={{ marginBottom: 16 }}>
        <div className="card-head">
          <div>
            <h2>End-to-End Quantum-Classical Detection Pipeline</h2>
            <p className="sub">
              Classical screening handles global transaction throughput; quantum subroutines solve the hardest graph &amp; rare-event bottlenecks.
            </p>
          </div>
          <span className="tag q">Challenge 3 · Northern Trust</span>
        </div>

        <div className="flow">
          {steps.map(([num, badge, desc, q]) => (
            <div className={'st' + (q ? ' q' : '')} key={num}>
              <div className="st-top">
                <span className="st-num">{num}</span>
                {q ? <em>{badge}</em> : <span className="tag">{badge}</span>}
              </div>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="two-col" style={{ marginBottom: 16 }}>
        <div className="card">
          <div className="card-head">
            <div>
              <h2>Rare-Event Recall at Fixed 1% False-Alert Rate</h2>
              <p className="sub">
                {demo
                  ? 'Illustrative benchmark values (demo mode) calibrated for <0.1% positive class prevalence.'
                  : 'Live benchmark metrics reported by your backend.'}
              </p>
            </div>
          </div>

          <div className="bars">
            {metrics.models.length ? (
              metrics.models.map(x => (
                <div className="br" key={x.name}>
                  <span>{x.name}</span>
                  <div className="tr">
                    <u style={{ width: Math.min(100, x.recall * 100) + '%', background: x.q ? 'var(--q)' : 'var(--mute)' }} />
                  </div>
                  <b>{Math.round(x.recall * 100)}%</b>
                </div>
              ))
            ) : (
              <div className="msg">No model metrics returned.</div>
            )}
          </div>
        </div>

        <div className="card">
          <h2>Imbalance &amp; Calibration Summary</h2>
          <p className="sub">Key evaluation metrics for extreme class imbalance and incomplete labels.</p>
          <div className="meta-grid" style={{ marginBottom: 0 }}>
            <div className="meta-box">
              <small>Illicit Event Base Rate</small>
              <strong className="num">{((metrics.rareRate ?? 0.0008) * 100).toFixed(2)}%</strong>
            </div>
            <div className="meta-box">
              <small>PR-AUC Lift vs. GBDT</small>
              <strong className="num" style={{ color: 'var(--q)' }}>
                +{Math.round((metrics.prAucLift ?? 0.21) * 100)}%
              </strong>
            </div>
            <div className="meta-box">
              <small>Primary Benchmark Dataset</small>
              <strong>IBM AML + Wire</strong>
            </div>
            <div className="meta-box">
              <small>Operating False-Positive Cap</small>
              <strong className="num">1.0% FPR</strong>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Development &amp; Scaling Roadmap</h2>
        <p className="sub">Phased validation from IBM AML simulation to hardware-backed institutional screening.</p>
        <div className="flow" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          {roadmap.map(([phase, tag, desc]) => (
            <div className="st" key={phase}>
              <div className="st-top">
                <span className="st-num">{phase}</span>
                <span className="tag q">{tag}</span>
              </div>
              <p>{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
