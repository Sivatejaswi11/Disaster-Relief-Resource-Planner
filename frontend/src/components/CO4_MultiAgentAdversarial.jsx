import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, ChevronRight, ChevronLeft, RotateCcw, AlertTriangle } from 'lucide-react';

export default function CO4_MultiAgentAdversarial() {
  const [mode, setMode] = useState('minimax_pruning'); // 'minimax_normal', 'minimax_pruning', 'expectimax'
  const [tree, setTree] = useState({});
  const [steps, setSteps] = useState([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(1000);
  const [prunedList, setPrunedList] = useState([]);
  const [nodeVals, setNodeVals] = useState({});

  const timerRef = useRef(null);

  // Trigger tree solve when mode changes
  useEffect(() => {
    solveMultiagentTree();
  }, [mode]);

  const solveMultiagentTree = async () => {
    setIsPlaying(false);
    try {
      const isPruning = mode === 'minimax_pruning';
      const url = mode === 'expectimax' 
        ? 'http://127.0.0.1:8001/api/co4/multiagent/expectimax'
        : 'http://127.0.0.1:8001/api/co4/multiagent/minimax';
      
      const body = mode === 'expectimax' ? {} : { use_pruning: isPruning };
      
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: Object.keys(body).length > 0 ? JSON.stringify(body) : undefined
      });
      const data = await res.json();
      
      setTree(data.tree || {});
      setSteps(data.result?.steps || []);
      setPrunedList(data.result?.pruned || []);
      setNodeVals({});
      setCurrentStepIdx(0);
    } catch (e) {
      console.error("Failed to run multiagent tree solver:", e);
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

  // Update node values visible in the tree up to the current step
  const getVisibleValues = () => {
    const vals = {};
    const pruned = new Set();
    let currentActive = null;
    let alphaVal = -Infinity;
    let betaVal = Infinity;
    
    for (let i = 0; i <= currentStepIdx; i++) {
      const step = steps[i];
      if (step) {
        currentActive = step.node;
        if (step.value !== undefined) {
          vals[step.node] = step.value;
        }
        if (step.alpha !== undefined) alphaVal = step.alpha;
        if (step.beta !== undefined) betaVal = step.beta;
        if (step.pruned) {
          pruned.add(step.node);
        }
      }
    }
    
    return { vals, pruned, currentActive, alphaVal, betaVal };
  };

  const { vals: visibleVals, pruned: prunedSet, currentActive, alphaVal, betaVal } = getVisibleValues();
  const currentStep = steps[currentStepIdx] || null;

  // Predefined screen coordinates to draw nodes in SVG tree layout
  const nodePositions = {
    "root": { x: 350, y: 50 },
    "alpha": { x: 170, y: 150 },
    "beta": { x: 530, y: 150 },
    "alpha_z1": { x: 90, y: 250 },
    "alpha_z2": { x: 250, y: 250 },
    "beta_z3": { x: 450, y: 250 },
    "beta_z4": { x: 610, y: 250 },
    "leaf_1": { x: 50, y: 350 },
    "leaf_2": { x: 130, y: 350 },
    "leaf_3": { x: 210, y: 350 },
    "leaf_4": { x: 290, y: 350 },
    "leaf_5": { x: 410, y: 350 },
    "leaf_6": { x: 490, y: 350 },
    "leaf_7": { x: 570, y: 350 },
    "leaf_8": { x: 650, y: 350 }
  };

  return (
    <div className="co4-container fade-in">
      <header className="co-header">
        <span className="badge">CO-4</span>
        <h2>Adversarial Multi-Agent Planning</h2>
        <p className="subtitle">Determining relief path utilities against hazard obstacles using Minimax, Alpha-Beta pruning, and Expectimax.</p>
      </header>

      <div className="co-grid">
        {/* Mode & Playback Settings */}
        <section className="glass-card config-panel">
          <h3>Simulation Settings</h3>
          
          <div className="form-group">
            <label>Decisions Environment Mode</label>
            <select value={mode} onChange={e => setMode(e.target.value)}>
              <option value="minimax_normal">Minimax Search (Full Tree Evaluation)</option>
              <option value="minimax_pruning">Minimax with Alpha-Beta Pruning (Optimal)</option>
              <option value="expectimax">Expectimax Search (Stochastic Weather Hazards)</option>
            </select>
          </div>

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
            
            <span className="step-label">Step {currentStepIdx + 1} / {steps.length}</span>
          </div>

          {currentStep && (
            <div className="multiagent-hud-console fade-in">
              <h5>Evaluation Status</h5>
              <div className="hud-metric">
                <span className="lbl">Active node:</span>
                <span className="val highlight">{currentStep.label}</span>
              </div>
              
              {mode === 'minimax_pruning' && (
                <div className="alpha-beta-box">
                  <div className="ab-badge"><span className="lbl">&alpha; (Max limit)</span> <span className="val">{alphaVal === -Infinity ? '-&infin;' : alphaVal}</span></div>
                  <div className="ab-badge"><span className="lbl">&beta; (Min limit)</span> <span className="val">{betaVal === Infinity ? '&infin;' : betaVal}</span></div>
                </div>
              )}

              <div className="trace-action-text">{currentStep.action}</div>
            </div>
          )}
        </section>

        {/* Tactical Scenario description */}
        <section className="glass-card scenario-card">
          <h3>Scenario Description</h3>
          <p>
            <strong>MAX level (Agent):</strong> Chooses Route Alpha vs Route Beta.<br />
            <strong>MIN level (Hazard):</strong> Spreads towards Zone 1 vs Zone 2 to block paths.<br />
            <strong>Chance level (Weather):</strong> Represented by probabilities: Storm vs Calm weather.<br />
            <strong>Leaves:</strong> Numbers denote path safety scores (higher is safer).
          </p>
          <div className="legend-row">
            <span className="legend-item"><span className="dot dot-blue"></span> MAX</span>
            <span className="legend-item"><span className="dot dot-crimson"></span> MIN</span>
            {mode === 'expectimax' ? (
              <span className="legend-item"><span className="dot dot-amber"></span> CHANCE</span>
            ) : (
              <span className="legend-item"><span className="dot dot-blue"></span> MAX SUB-CHOICE</span>
            )}
            <span className="legend-item"><span className="dot dot-emerald"></span> LEAF UTILITY</span>
          </div>
        </section>
      </div>

      {/* Decision Tree SVG Visualizer */}
      <section className="glass-card tree-card">
        <h3>Tactical Decision Tree</h3>
        
        <svg viewBox="0 0 700 420" className="tree-svg">
          {/* Draw Connection Edges */}
          {Object.entries(tree).map(([id, node]) => {
            const parentPos = nodePositions[id];
            if (!parentPos || !node.children) return null;
            
            return node.children.map(childId => {
              const childPos = nodePositions[childId];
              if (!childPos) return null;
              
              const isPruned = prunedSet.has(childId);
              const edgeColor = isPruned ? "rgba(244, 63, 94, 0.25)" : "rgba(255, 255, 255, 0.15)";
              const strokeDash = isPruned ? "4, 4" : "none";
              
              return (
                <line 
                  key={`${id}-${childId}`}
                  x1={parentPos.x}
                  y1={parentPos.y}
                  x2={childPos.x}
                  y2={childPos.y}
                  stroke={edgeColor}
                  strokeWidth={2}
                  strokeDasharray={strokeDash}
                />
              );
            });
          })}

          {/* Draw Nodes */}
          {Object.entries(tree).map(([id, node]) => {
            const pos = nodePositions[id];
            if (!pos) return null;

            const isActive = currentActive === id;
            const isPruned = prunedSet.has(id);
            const value = visibleVals[id] !== undefined ? visibleVals[id] : null;
            
            let color = "var(--bg-card)";
            let shape = "circle"; // 'circle', 'square', 'triangle'
            let labelSymbol = node.type.toUpperCase();
            
            if (node.type === 'max') {
              color = "rgba(37, 99, 235, 0.4)";
              shape = "triangle-up";
            } else if (node.type === 'min') {
              color = "rgba(244, 63, 94, 0.4)";
              shape = "triangle-down";
            } else if (node.type === 'chance') {
              color = mode === 'expectimax' ? "rgba(245, 158, 11, 0.4)" : "rgba(37, 99, 235, 0.4)";
              shape = "circle";
            } else {
              color = "rgba(16, 185, 129, 0.2)";
              shape = "leaf-rect";
              labelSymbol = node.value;
            }

            if (isActive) {
              color = "white";
            } else if (isPruned) {
              color = "rgba(255, 255, 255, 0.03)";
            }

            return (
              <g key={id} transform={`translate(${pos.x}, ${pos.y})`}>
                {/* Node Shape */}
                {shape === 'circle' && (
                  <circle r={18} fill={color} stroke={isActive ? "var(--accent-blue)" : "rgba(255,255,255,0.1)"} strokeWidth={2} />
                )}
                {shape === 'triangle-up' && (
                  <polygon points="0,-18 18,14 -18,14" fill={color} stroke={isActive ? "var(--accent-blue)" : "rgba(255,255,255,0.1)"} strokeWidth={2} />
                )}
                {shape === 'triangle-down' && (
                  <polygon points="0,18 18,-14 -18,-14" fill={color} stroke={isActive ? "var(--accent-crimson)" : "rgba(255,255,255,0.1)"} strokeWidth={2} />
                )}
                {shape === 'leaf-rect' && (
                  <rect x={-20} y={-14} width={40} height={28} rx={4} fill={color} stroke={isActive ? "var(--accent-emerald)" : "rgba(255,255,255,0.1)"} strokeWidth={2} />
                )}

                {/* Node ID label */}
                <text 
                  dy={shape === 'triangle-up' ? 8 : shape === 'triangle-down' ? -4 : 4} 
                  fill={isActive ? "var(--bg-primary)" : "var(--text-primary)"} 
                  textAnchor="middle" 
                  fontSize={10} 
                  fontWeight="bold"
                >
                  {value !== null ? value : id.replace('leaf_', '')}
                </text>
                
                {/* Node Text Description */}
                <text dy={shape === 'leaf-rect' ? 24 : 26} fill="var(--text-secondary)" textAnchor="middle" fontSize={9}>
                  {node.type === 'leaf' ? '' : node.label.split(' ')[0]}
                </text>

                {/* Probabilities for Chance nodes */}
                {node.type === 'chance' && mode === 'expectimax' && node.probs && (
                  <g transform="translate(0, -22)">
                    <text fill="var(--accent-amber)" textAnchor="middle" fontSize={8} fontWeight="bold">
                      Chance P
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </section>
    </div>
  );
}
