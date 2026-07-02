import React, { useState, useEffect } from 'react';
import { Network, HelpCircle, AlertTriangle, ShieldAlert, Cpu } from 'lucide-react';

export default function CO5_UncertaintyDecisions() {
  // Bayesian Network States
  const [queryVar, setQueryVar] = useState('Landslide');
  const [evidenceStorm, setEvidenceStorm] = useState('None'); // 'None', 'True', 'False'
  const [evidenceRoadBlock, setEvidenceRoadBlock] = useState('None');
  const [evidencePowerOutage, setEvidencePowerOutage] = useState('None');
  
  const [bayesResult, setBayesResult] = useState(null);
  const [bayesSteps, setBayesSteps] = useState([]);
  
  // Sensor Fusion States
  const [satReading, setSatReading] = useState('Blocked');
  const [grReading, setGrReading] = useState('Open');
  const [sensorResult, setSensorResult] = useState(null);
  
  // Expected Utility States
  const [pLandslide, setPLandslide] = useState(0.25);
  const [euResult, setEuResult] = useState(null);

  // Trigger Bayesian Network query
  const runBayesQuery = async () => {
    // Construct evidence dict
    const evidence = {};
    if (evidenceStorm !== 'None') evidence["Storm"] = evidenceStorm === 'True';
    if (evidenceRoadBlock !== 'None') evidence["RoadBlock"] = evidenceRoadBlock === 'True';
    if (evidencePowerOutage !== 'None') evidence["PowerOutage"] = evidencePowerOutage === 'True';

    try {
      const res = await fetch('http://127.0.0.1:8001/api/co5/bayes/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query_var: queryVar,
          evidence
        })
      });
      const data = await res.json();
      setBayesResult(data.result || null);
      setBayesSteps(data.steps || []);
    } catch (e) {
      console.error(e);
      // Mock fallback
      setBayesResult({ "True": 0.32, "False": 0.68 });
    }
  };

  // Trigger Sensor Fusion
  const runSensorFusionQuery = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8001/api/co5/bayes/sensor-fusion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          satellite_reading: satReading,
          ground_reading: grReading
        })
      });
      const data = await res.json();
      setSensorResult(data);
    } catch (e) {
      console.error(e);
    }
  };

  // Trigger Expected Utility calculation
  const runExpectedUtilityQuery = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8001/api/co5/expected-utility', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          p_landslide: parseFloat(pLandslide)
        })
      });
      const data = await res.json();
      setEuResult(data);
    } catch (e) {
      console.error(e);
    }
  };

  // Run on mount
  useEffect(() => {
    runBayesQuery();
  }, [queryVar, evidenceStorm, evidenceRoadBlock, evidencePowerOutage]);

  useEffect(() => {
    runSensorFusionQuery();
  }, [satReading, grReading]);

  useEffect(() => {
    runExpectedUtilityQuery();
  }, [pLandslide]);

  return (
    <div className="co5-container fade-in">
      <header className="co-header">
        <span className="badge">CO-5</span>
        <h2>Probability, Sensor Fusion & Expected Utility</h2>
        <p className="subtitle">Diagnosing blockages using Bayesian Networks, combining sensor data, and making optimal choices under risk.</p>
      </header>

      {/* Bayesian Network Section */}
      <section className="glass-card bayes-net-section">
        <h3>Bayesian Network Diagnosis (Variable Elimination)</h3>
        <p className="card-desc">Represents causal links: Storm &rarr; Landslide &rarr; Road Blocked, and Storm &rarr; Power Outage. Select evidence to query probabilities.</p>
        
        <div className="bayes-layout">
          {/* Network Diagram */}
          <div className="bayes-diagram-panel">
            <svg viewBox="0 0 450 180" className="bayes-svg">
              <defs>
                <marker id="arrow" markerWidth="10" markerHeight="10" refX="24" refY="3" orient="auto" markerUnits="strokeWidth">
                  <path d="M0,0 L0,6 L9,3 z" fill="rgba(255, 255, 255, 0.4)" />
                </marker>
              </defs>
              
              {/* Connections */}
              <line x1={100} y1={90} x2={220} y2={40} stroke="rgba(255,255,255,0.2)" strokeWidth={2} markerEnd="url(#arrow)" />
              <line x1={100} y1={90} x2={220} y2={140} stroke="rgba(255,255,255,0.2)" strokeWidth={2} markerEnd="url(#arrow)" />
              <line x1={220} y1={40} x2={340} y2={40} stroke="rgba(255,255,255,0.2)" strokeWidth={2} markerEnd="url(#arrow)" />
              
              {/* Nodes */}
              <g transform="translate(100, 90)">
                <circle r={22} fill="rgba(37, 99, 235, 0.2)" stroke="var(--accent-blue)" strokeWidth={2} />
                <text dy={4} textAnchor="middle" fill="white" fontSize={10} fontWeight="bold">Storm</text>
              </g>
              <g transform="translate(220, 40)">
                <circle r={22} fill="rgba(245, 158, 11, 0.2)" stroke="var(--accent-amber)" strokeWidth={2} />
                <text dy={4} textAnchor="middle" fill="white" fontSize={10} fontWeight="bold">Landslide</text>
              </g>
              <g transform="translate(220, 140)">
                <circle r={22} fill="rgba(139, 92, 246, 0.2)" stroke="var(--accent-purple)" strokeWidth={2} />
                <text dy={4} textAnchor="middle" fill="white" fontSize={10} fontWeight="bold">Outage</text>
              </g>
              <g transform="translate(340, 40)">
                <circle r={22} fill="rgba(244, 63, 94, 0.2)" stroke="var(--accent-crimson)" strokeWidth={2} />
                <text dy={4} textAnchor="middle" fill="white" fontSize={10} fontWeight="bold">RoadBlock</text>
              </g>
            </svg>

            {/* Query Controls */}
            <div className="bayes-controls">
              <div className="form-group">
                <label>Query Node</label>
                <select value={queryVar} onChange={e => setQueryVar(e.target.value)}>
                  <option value="Storm">Storm</option>
                  <option value="Landslide">Landslide</option>
                  <option value="RoadBlock">Road Blocked</option>
                  <option value="PowerOutage">Power Outage</option>
                </select>
              </div>

              <div className="evidence-controls">
                <h5>Set Observations (Evidence)</h5>
                <div className="evidence-selectors">
                  <div className="form-group inline">
                    <label>Storm:</label>
                    <select value={evidenceStorm} onChange={e => setEvidenceStorm(e.target.value)}>
                      <option value="None">None</option>
                      <option value="True">True (Observed)</option>
                      <option value="False">False (Observed)</option>
                    </select>
                  </div>
                  <div className="form-group inline">
                    <label>Road Block:</label>
                    <select value={evidenceRoadBlock} onChange={e => setEvidenceRoadBlock(e.target.value)}>
                      <option value="None">None</option>
                      <option value="True">True</option>
                      <option value="False">False</option>
                    </select>
                  </div>
                  <div className="form-group inline">
                    <label>Outage:</label>
                    <select value={evidencePowerOutage} onChange={e => setEvidencePowerOutage(e.target.value)}>
                      <option value="None">None</option>
                      <option value="True">True</option>
                      <option value="False">False</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Results & Variable Elimination Steps */}
          <div className="bayes-results-panel">
            {bayesResult && (
              <div className="bayes-output-hud">
                <h5>Query Output: P({queryVar} | Evidence)</h5>
                <div className="probability-bar-row">
                  <div className="p-bar-wrapper">
                    <span className="p-val-lbl">TRUE: {(bayesResult["True"] * 100).toFixed(2)}%</span>
                    <div className="bar fill-blue" style={{ width: `${bayesResult["True"] * 100}%` }}></div>
                  </div>
                  <div className="p-bar-wrapper">
                    <span className="p-val-lbl">FALSE: {(bayesResult["False"] * 100).toFixed(2)}%</span>
                    <div className="bar fill-muted" style={{ width: `${bayesResult["False"] * 100}%` }}></div>
                  </div>
                </div>
              </div>
            )}

            <div className="math-derivations-card">
              <h5>Worked Mathematical Steps (Variable Elimination)</h5>
              <div className="math-console">
                {bayesSteps.map((step, idx) => (
                  <div key={idx} className="math-step-entry">
                    <span className="math-action">&bull; {step.action}</span>
                    <p className="math-details">{step.details}</p>
                    {step.factors && (
                      <div className="math-factor-preview">
                        <strong>Active Factors:</strong>
                        <div className="factors-flex">
                          {step.factors.map((f, fidx) => (
                            <div key={fidx} className="factor-tag">
                              f({f.vars.join(',')})
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sensor Fusion Section */}
      <div className="co-grid">
        <section className="glass-card sensor-fusion-card">
          <h3><Cpu size={20} className="icon-cyan" /> Noisy Sensor Fusion (Bayes Rule)</h3>
          <p className="card-desc">Combining noisy reports from satellites and ground crews to assess if a highway is blocked. Assumes conditional independence.</p>
          
          <div className="fusion-controls">
            <div className="form-group">
              <label>Satellite Reading</label>
              <select value={satReading} onChange={e => setSatReading(e.target.value)}>
                <option value="Blocked">Reports: BLOCKED</option>
                <option value="Open">Reports: OPEN</option>
              </select>
            </div>
            
            <div className="form-group">
              <label>Ground Sensor Reading</label>
              <select value={grReading} onChange={e => setGrReading(e.target.value)}>
                <option value="Blocked">Reports: BLOCKED</option>
                <option value="Open">Reports: OPEN</option>
              </select>
            </div>
          </div>

          {sensorResult && (
            <div className="fusion-output fade-in">
              <div className="fusion-hud">
                <span className="lbl">Fused Highway Risk:</span>
                <span className="val highlight">{(sensorResult.posterior_blocked * 100).toFixed(1)}% Blocked</span>
              </div>
              <div className="fusion-formula-steps">
                <h5>Bayesian Inference Process:</h5>
                <ul>
                  {sensorResult.math_steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Expected Utility Decision Making */}
        <section className="glass-card expected-utility-card">
          <h3>Expected Utility Decisions</h3>
          <p className="card-desc">Deciding between two routes under uncertainty: Route A is fast but goes through a landslide path; Route B is slow but completely safe.</p>
          
          <div className="eu-controls">
            <div className="form-group">
              <label>Estimated Landslide Risk: {(pLandslide * 100).toFixed(0)}%</label>
              <input 
                type="range" 
                min={0} 
                max={1} 
                step={0.05} 
                value={pLandslide} 
                onChange={e => setPLandslide(parseFloat(e.target.value))} 
              />
            </div>
          </div>

          {euResult && (
            <div className="eu-output fade-in">
              <div className="eu-hud flex-row">
                <div className="eu-metric">
                  <span className="lbl">EU of Route A (Risky):</span>
                  <span className="val text-crimson">{euResult.eu_a} utils</span>
                </div>
                <div className="eu-metric">
                  <span className="lbl">EU of Route B (Safe):</span>
                  <span className="val text-emerald">{euResult.eu_b} utils</span>
                </div>
              </div>
              
              <div className="decision-banner">
                <span>Recommended Routing Choice:</span>
                <strong className={euResult.best_route.includes('Safe') ? 'text-emerald' : 'text-cyan'}>
                  {euResult.best_route}
                </strong>
              </div>

              <div className="eu-threshold-hint">
                <AlertTriangle size={14} className="icon-amber" /> 
                Decision Threshold is <strong>33.3%</strong> risk. If risk is higher, safe Route B maximizes expected utility.
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
