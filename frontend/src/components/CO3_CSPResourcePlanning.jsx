import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, ChevronRight, ChevronLeft, RotateCcw, AlertOctagon, HelpCircle, RefreshCw } from 'lucide-react';

export default function CO3_CSPResourcePlanning() {
  const [solverType, setSolverType] = useState('backtrack'); // 'backtrack', 'min-conflicts'
  const [steps, setSteps] = useState([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(800);
  const [variables, setVariables] = useState([]);
  const [risks, setRisks] = useState({});
  const [adj, setAdj] = useState({});
  const [success, setSuccess] = useState(false);
  const [finalAssignment, setFinalAssignment] = useState(null);
  
  const timerRef = useRef(null);

  // Run CSP Solver on mount or type change
  useEffect(() => {
    runCspSolver();
  }, [solverType]);

  const runCspSolver = async () => {
    setIsPlaying(false);
    try {
      const url = solverType === 'backtrack' 
        ? 'http://127.0.0.1:8001/api/co3/csp/backtrack' 
        : 'http://127.0.0.1:8001/api/co3/csp/min-conflicts';
      
      const res = await fetch(url, { method: 'POST' });
      const data = await res.json();
      
      setSteps(data.steps || []);
      setVariables(data.variables || []);
      setRisks(data.risks || {});
      setAdj(data.adj || {});
      setSuccess(data.success);
      setFinalAssignment(data.assignment);
      setCurrentStepIdx(0);
    } catch (e) {
      console.error("Failed to run CSP solver:", e);
      // Mock Fallback
      setVariables(["Area_A", "Area_B", "Area_C", "Area_D", "Area_E"]);
      setRisks({
        "Area_A": "High", "Area_B": "Medium", "Area_C": "Low", "Area_D": "High", "Area_E": "Low"
      });
      setAdj({
        "Area_A": ["Area_B", "Area_C"], "Area_B": ["Area_A", "Area_D"],
        "Area_C": ["Area_A", "Area_D", "Area_E"], "Area_D": ["Area_B", "Area_C", "Area_E"],
        "Area_E": ["Area_C", "Area_D"]
      });
    }
  };

  useEffect(() => {
    if (isPlaying) {
      timerRef.current = setInterval(() => {
        setCurrentStepIdx(prev => {
          if (prev < steps.length - 1) {
            return prev + 1;
          } else {
            setIsPlaying(false);
            return prev;
          }
        });
      }, playbackSpeed);
    } else {
      clearInterval(timerRef.current);
    }
    return () => clearInterval(timerRef.current);
  }, [isPlaying, steps, playbackSpeed]);

  const currentStep = steps[currentStepIdx] || null;

  return (
    <div className="co3-container fade-in">
      <header className="co-header">
        <span className="badge">CO-3</span>
        <h2>Constraint Satisfaction Problem (CSP)</h2>
        <p className="subtitle">Allocating relief resources under adjacency limits, capacity constraints, and risk-matching requirements.</p>
      </header>

      {/* CSP Variables and Formulation Description */}
      <section className="glass-card info-card">
        <h3>CSP Formulation Details</h3>
        <div className="csp-formulation-grid">
          <div>
            <strong>Variables (Locations)</strong>
            <p>5 areas: Area A, B, C, D, E. Risks: High (A, D), Medium (B), Low (C, E).</p>
          </div>
          <div>
            <strong>Domains (Resources)</strong>
            <p>Supply Truck, Medical Team, Shelter Kit, Power Generator.</p>
          </div>
          <div>
            <strong>Constraints</strong>
            <ul>
              <li><strong>Adjacency:</strong> Neighbors cannot share the same resource team.</li>
              <li><strong>Risk Priority:</strong> HIGH risk areas must receive 'Medical_Team'.</li>
              <li><strong>Resource Limits:</strong> Max 2 units of each resource type.</li>
            </ul>
          </div>
        </div>
      </section>

      <div className="co-grid">
        {/* Solver Selector & Playback */}
        <section className="glass-card csp-controls-panel">
          <h3>Solver Control Center</h3>
          
          <div className="form-group">
            <label>Select CSP Solver</label>
            <select value={solverType} onChange={e => setSolverType(e.target.value)}>
              <option value="backtrack">Backtracking Search (with MRV, Degree, LCV, Forward Checking)</option>
              <option value="min-conflicts">Min-Conflicts Local Search (Heuristic Repair)</option>
            </select>
          </div>

          <button onClick={runCspSolver} className="btn btn-blue full-width">
            <RefreshCw size={16} /> Re-initialize & Solve
          </button>

          {steps.length > 0 && (
            <div className="playback-controls-row">
              <button className="btn btn-icon" onClick={() => setCurrentStepIdx(0)} disabled={currentStepIdx <= 0}>
                <RotateCcw size={16} />
              </button>
              <button className="btn btn-icon" onClick={() => setCurrentStepIdx(prev => Math.max(0, prev - 1))} disabled={currentStepIdx <= 0}>
                <ChevronLeft size={18} />
              </button>
              
              {isPlaying ? (
                <button className="btn btn-icon btn-blue" onClick={() => setIsPlaying(false)}>
                  <Pause size={18} />
                </button>
              ) : (
                <button className="btn btn-icon btn-blue" onClick={() => setIsPlaying(true)} disabled={currentStepIdx === steps.length - 1}>
                  <Play size={18} />
                </button>
              )}
              
              <button className="btn btn-icon" onClick={() => setCurrentStepIdx(prev => Math.min(steps.length - 1, prev + 1))} disabled={currentStepIdx >= steps.length - 1}>
                <ChevronRight size={18} />
              </button>
              
              <div className="step-label">
                Step {currentStepIdx + 1} / {steps.length}
              </div>
            </div>
          )}

          {currentStep && (
            <div className="csp-trace-log">
              <h5>Execution Trace Log</h5>
              <div className="trace-action-text">{currentStep.action}</div>
              {currentStep.reason && (
                <div className={`trace-reason ${currentStep.valid === false ? 'text-crimson' : 'text-emerald'}`}>
                  {currentStep.reason}
                </div>
              )}
            </div>
          )}
        </section>

        {/* Visual Variables Assignment State */}
        <section className="glass-card assignment-panel">
          <h3>Variables Map & Assignment States</h3>
          <p className="card-desc">Current value assignments and remaining domains for each disaster area.</p>

          <div className="variables-list">
            {variables.map(varName => {
              const assignedVal = currentStep?.assignment?.[varName] || null;
              const domainVals = currentStep?.domains?.[varName] || [];
              const risk = risks[varName] || 'Low';
              
              // Find node color based on assignment status
              let statusClass = 'unassigned';
              if (assignedVal) {
                statusClass = 'assigned-valid';
                if (currentStep?.variable === varName && currentStep?.valid === false) {
                  statusClass = 'assigned-invalid';
                }
              }

              return (
                <div key={varName} className={`var-item ${statusClass}`}>
                  <div className="var-header-row">
                    <span className="var-name">{varName}</span>
                    <span className={`risk-badge ${risk.toLowerCase()}`}>Risk: {risk}</span>
                  </div>
                  
                  <div className="assigned-val-row">
                    <span className="lbl">Assigned:</span>
                    <span className="val">{assignedVal ? assignedVal.replace('_', ' ') : 'None'}</span>
                  </div>

                  {solverType === 'backtrack' && (
                    <div className="domains-row">
                      <span className="lbl">Domain:</span>
                      <span className="domain-tags">
                        {domainVals.map(d => (
                          <span key={d} className="domain-tag">{d.replace('_', ' ')}</span>
                        ))}
                        {domainVals.length === 0 && <span className="wipeout-tag">WIPEOUT</span>}
                      </span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Constraint Propagation & Explainability Dashboard */}
      {currentStep && (
        <div className="co-grid">
          {/* Explainability Panel */}
          <section className="glass-card explainability-card">
            <h3><AlertOctagon size={20} className="icon-crimson" /> Explainability: Constraint Failure Logs</h3>
            <p className="card-desc">Explaining the theoretical reason why specific choices violate constraints during search.</p>
            
            <div className="explainability-console">
              {currentStep.valid === false ? (
                <div className="failure-reason-entry">
                  <span className="reason-header">Violation Detected on Variable {currentStep.variable}:</span>
                  <p className="reason-body">{currentStep.reason}</p>
                </div>
              ) : solverType === 'min-conflicts' && currentStep.explainability ? (
                <div className="min-conflicts-eval">
                  <h5>Evaluated Moves for Variable '{currentStep.variable}':</h5>
                  <ul>
                    {currentStep.explainability.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <div className="console-idle">No constraint failures in current step. System is consistent.</div>
              )}
            </div>
          </section>

          {/* CSP Convergence Diagnostics (Local search tracking) */}
          <section className="glass-card diagnostics-card">
            <h3>CSP Solver Diagnostics</h3>
            
            {solverType === 'min-conflicts' ? (
              <div className="min-conflicts-diag">
                <h5>Min-Conflicts Energy Optimization</h5>
                <div className="metrics-box">
                  <div className="metric">
                    <span className="lbl">Remaining Conflicts:</span>
                    <span className="val highlight">{currentStep.conflicts}</span>
                  </div>
                  <div className="metric">
                    <span className="lbl">Current Step:</span>
                    <span className="val">{currentStep.step}</span>
                  </div>
                </div>
                <div className="conflict-progress-bar">
                  <div 
                    className="progress-fill" 
                    style={{ width: `${Math.max(0, 100 - (currentStep.conflicts * 25))}%`, backgroundColor: 'var(--accent-emerald)' }}
                  ></div>
                </div>
                <p className="hint-text">Local search evaluates all possible resource changes for the chosen location and picks the one minimizing conflicts, converging rapidly.</p>
              </div>
            ) : (
              <div className="backtrack-diag">
                <h5>Backtracking Tree Metrics</h5>
                <div className="metrics-box">
                  <div className="metric">
                    <span className="lbl">Assigned Variables:</span>
                    <span className="val highlight">{Object.keys(currentStep.assignment).length} / 5</span>
                  </div>
                  <div className="metric">
                    <span className="lbl">MRV Target:</span>
                    <span className="val">{currentStep.variable || 'None'}</span>
                  </div>
                </div>
                <div className="info-notes">
                  <p><strong>MRV (Minimum Remaining Values)</strong> ensures we assign the variables with the fewest possibilities first, minimizing search tree depth.</p>
                  <p><strong>Degree Heuristic</strong> acts as a tie-breaker, picking the location with the most adjacency constraints to prune early.</p>
                </div>
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
