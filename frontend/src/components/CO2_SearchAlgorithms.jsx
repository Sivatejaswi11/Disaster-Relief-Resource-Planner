import React, { useState, useEffect, useRef } from 'react';
import { Play, Pause, ChevronRight, ChevronLeft, RotateCcw, AlertTriangle, BarChart3, HelpCircle, ToggleLeft, ShieldAlert } from 'lucide-react';

export default function CO2_SearchAlgorithms() {
  // Graph State
  const [nodes, setNodes] = useState([]);
  const [edges, setEdges] = useState([]);
  const [startNode, setStartNode] = useState('A');
  const [goalNode, setGoalNode] = useState('F');
  
  // Graph Editor Controls
  const [editorMode, setEditorMode] = useState('select'); // 'select', 'addNode', 'addEdge'
  const [riskLevel, setRiskLevel] = useState('Low');
  const [edgeCost, setEdgeCost] = useState('5');
  const [selectedNode, setSelectedNode] = useState(null);
  const [selectedEdge, setSelectedEdge] = useState(null);
  
  // Drag Edge state
  const [edgeSource, setEdgeSource] = useState(null);
  
  // Search Simulation States
  const [algorithm, setAlgorithm] = useState('A*');
  const [heuristicType, setHeuristicType] = useState('euclidean');
  const [steps, setSteps] = useState([]);
  const [currentStepIdx, setCurrentStepIdx] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSpeed, setPlaybackSpeed] = useState(600); // ms per step
  const [finalPath, setFinalPath] = useState([]);
  const [finalCost, setFinalCost] = useState(0);
  const [profiling, setProfiling] = useState(null);
  const [heuristicProfile, setHeuristicProfile] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  
  // 8-Puzzle States
  const [puzzleStart, setPuzzleStart] = useState([
    [1, 2, 3],
    [0, 4, 6],
    [7, 5, 8]
  ]);
  const [puzzleSteps, setPuzzleSteps] = useState([]);
  const [puzzleStepIdx, setPuzzleStepIdx] = useState(-1);
  const [puzzleIsPlaying, setPuzzleIsPlaying] = useState(false);
  const [puzzleStats, setPuzzleStats] = useState(null);

  // Playback timer ref
  const playbackTimerRef = useRef(null);
  const puzzleTimerRef = useRef(null);
  const canvasRef = useRef(null);

  // Load default graph on mount
  useEffect(() => {
    fetchDefaultGraph();
  }, []);

  const fetchDefaultGraph = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8001/api/default-graph');
      const data = await res.json();
      setNodes(data.nodes);
      setEdges(data.edges);
      setStartNode('A');
      setGoalNode('F');
    } catch (e) {
      console.error("Failed to load default graph:", e);
      // Hardcoded fallback if server not running yet
      setNodes([
        { id: "A", label: "Warehouse A", x: 80, y: 180, risk_level: "Low" },
        { id: "B", label: "Logistics B", x: 260, y: 100, risk_level: "Medium" },
        { id: "C", label: "Medical C", x: 220, y: 320, risk_level: "Low" },
        { id: "D", label: "Affected D", x: 480, y: 120, risk_level: "High" },
        { id: "E", label: "Camp E", x: 440, y: 340, risk_level: "Low" },
        { id: "F", label: "Crisis F", x: 620, y: 220, risk_level: "High" }
      ]);
      setEdges([
        { source: "A", target: "B", cost: 5, blocked: false },
        { source: "A", target: "C", cost: 3, blocked: false },
        { source: "B", target: "C", cost: 2, blocked: false },
        { source: "B", target: "D", cost: 6, blocked: false },
        { source: "C", target: "D", cost: 8, blocked: true },
        { source: "C", target: "E", cost: 4, blocked: false },
        { source: "D", target: "E", cost: 3, blocked: false },
        { source: "D", target: "F", cost: 7, blocked: false },
        { source: "E", target: "F", cost: 5, blocked: false }
      ]);
    }
  };

  // Run pathfinder search on backend
  const runPathfinder = async () => {
    setIsPlaying(false);
    setErrorMsg('');
    try {
      const res = await fetch('http://127.0.0.1:8001/api/co2/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nodes,
          edges,
          start_id: startNode,
          goal_id: goalNode,
          algorithm,
          heuristic_type: heuristicType
        })
      });
      const data = await res.json();
      if (res.status !== 200) {
        throw new Error(data.detail || "Search failed");
      }
      setSteps(data.steps || []);
      setFinalPath(data.path || []);
      setFinalCost(data.cost || 0);
      setProfiling(data.profiling || null);
      setHeuristicProfile(data.heuristic_profile || {});
      setCurrentStepIdx(0);
    } catch (e) {
      setErrorMsg(e.message);
    }
  };

  // Simulation step playback timer
  useEffect(() => {
    if (isPlaying) {
      playbackTimerRef.current = setInterval(() => {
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
      clearInterval(playbackTimerRef.current);
    }
    return () => clearInterval(playbackTimerRef.current);
  }, [isPlaying, steps, playbackSpeed]);

  // Click on SVG Canvas
  const handleCanvasClick = (e) => {
    if (editorMode === 'addNode') {
      const rect = e.currentTarget.getBoundingClientRect();
      const x = Math.round(e.clientX - rect.left);
      const y = Math.round(e.clientY - rect.top);
      // Generate a new ID (A, B, C, D...)
      const existingIds = nodes.map(n => n.id);
      let newId = 'A';
      for (let i = 65; i < 90; i++) {
        const letter = String.fromCharCode(i);
        if (!existingIds.includes(letter)) {
          newId = letter;
          break;
        }
      }
      const newNode = {
        id: newId,
        label: `Location ${newId}`,
        x,
        y,
        risk_level: riskLevel
      };
      setNodes([...nodes, newNode]);
      setEditorMode('select');
    }
  };

  // Node Dragging & Selection
  const handleNodeClick = (node, e) => {
    e.stopPropagation();
    if (editorMode === 'addEdge') {
      if (!edgeSource) {
        setEdgeSource(node.id);
      } else {
        if (edgeSource !== node.id) {
          // Check if edge already exists
          const edgeExists = edges.some(edge => 
            (edge.source === edgeSource && edge.target === node.id) ||
            (edge.source === node.id && edge.target === edgeSource)
          );
          if (!edgeExists) {
            const newEdge = {
              source: edgeSource,
              target: node.id,
              cost: parseFloat(edgeCost) || 1.0,
              blocked: false
            };
            setEdges([...edges, newEdge]);
          }
        }
        setEdgeSource(null);
        setEditorMode('select');
      }
    } else {
      setSelectedNode(node);
      setSelectedEdge(null);
    }
  };

  const deleteNode = (id) => {
    setNodes(nodes.filter(n => n.id !== id));
    setEdges(edges.filter(e => e.source !== id && e.target !== id));
    setSelectedNode(null);
    if (startNode === id) setStartNode('');
    if (goalNode === id) setGoalNode('');
  };

  const deleteEdge = (src, tgt) => {
    setEdges(edges.filter(e => !(e.source === src && e.target === tgt)));
    setSelectedEdge(null);
  };

  // Solver for sliding 8-puzzle
  const solvePuzzle = async () => {
    setPuzzleIsPlaying(false);
    try {
      const res = await fetch('http://127.0.0.1:8001/api/co2/puzzle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          start_grid: puzzleStart,
          goal_grid: [
            [1, 2, 3],
            [4, 5, 6],
            [7, 8, 0]
          ]
        })
      });
      const data = await res.json();
      if (data.success) {
        setPuzzleSteps(data.steps || []);
        setPuzzleStats(data.profiling || null);
        setPuzzleStepIdx(0);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    if (puzzleIsPlaying) {
      puzzleTimerRef.current = setInterval(() => {
        setPuzzleStepIdx(prev => {
          if (prev < puzzleSteps.length - 1) {
            return prev + 1;
          } else {
            setPuzzleIsPlaying(false);
            return prev;
          }
        });
      }, 300);
    } else {
      clearInterval(puzzleTimerRef.current);
    }
    return () => clearInterval(puzzleTimerRef.current);
  }, [puzzleIsPlaying, puzzleSteps]);

  // Determine highlight state of graph nodes for Step-by-Step visualization
  const getVisualStates = () => {
    if (steps.length === 0 || currentStepIdx < 0) return { current: null, visited: new Set(), frontier: [] };
    const step = steps[currentStepIdx];
    const visited = new Set(step.visited || []);
    
    let frontier = [];
    if (Array.isArray(step.frontier)) {
      frontier = step.frontier.map(f => typeof f === 'object' ? f.node : f);
    }
    
    return {
      current: step.current,
      visited,
      frontier
    };
  };

  const { current: activeNode, visited: visitedSet, frontier: frontierList } = getVisualStates();
  const currentStep = steps[currentStepIdx] || null;

  return (
    <div className="co2-container fade-in">
      <header className="co-header">
        <span className="badge">CO-2 & CO-3</span>
        <h2>Search Algorithms, Heuristics & Profiling</h2>
        <p className="subtitle">Visualizing path search frontiers, tracking queues and stacks, and analyzing runtime metrics.</p>
      </header>

      <div className="search-layout">
        {/* Editor & Configuration Panel */}
        <section className="glass-card config-panel">
          <h3>Algorithm Settings</h3>
          <div className="form-group">
            <label>Select Search Solver</label>
            <select value={algorithm} onChange={e => { setAlgorithm(e.target.value); setSteps([]); }}>
              <option value="BFS">Breadth First Search (BFS)</option>
              <option value="DFS">Depth First Search (DFS)</option>
              <option value="UCS">Uniform Cost Search (Dijkstra)</option>
              <option value="Greedy">Greedy Best-First Search</option>
              <option value="A*">A* Search Algorithm</option>
            </select>
          </div>

          {algorithm === 'A*' || algorithm === 'Greedy' ? (
            <div className="form-group">
              <label>Heuristic Metric</label>
              <select value={heuristicType} onChange={e => setHeuristicType(e.target.value)}>
                <option value="euclidean">Euclidean Straight-Line</option>
                <option value="manhattan">Manhattan Distance</option>
              </select>
            </div>
          ) : null}

          <div className="node-select-row">
            <div className="form-group half">
              <label>Start Node</label>
              <select value={startNode} onChange={e => { setStartNode(e.target.value); setSteps([]); }}>
                {nodes.map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
              </select>
            </div>
            <div className="form-group half">
              <label>Goal Node</label>
              <select value={goalNode} onChange={e => { setGoalNode(e.target.value); setSteps([]); }}>
                {nodes.map(n => <option key={n.id} value={n.id}>{n.label}</option>)}
              </select>
            </div>
          </div>

          <button onClick={runPathfinder} className="btn btn-blue full-width">Compute & Trace Search</button>
          
          {errorMsg && <div className="error-box"><AlertTriangle size={16} /> {errorMsg}</div>}

          <div className="editor-controls">
            <h4>Map Editor Tools</h4>
            <div className="editor-modes">
              <button 
                onClick={() => { setEditorMode('addNode'); setEdgeSource(null); }} 
                className={`btn btn-sm ${editorMode === 'addNode' ? 'active' : ''}`}
              >
                + Place Location Node
              </button>
              <button 
                onClick={() => { setEditorMode('addEdge'); setEdgeSource(null); }} 
                className={`btn btn-sm ${editorMode === 'addEdge' ? 'active' : ''}`}
              >
                + Draw Route Edge
              </button>
              <button 
                onClick={() => { setEditorMode('select'); setEdgeSource(null); }} 
                className={`btn btn-sm ${editorMode === 'select' ? 'active' : ''}`}
              >
                Inspect/Select
              </button>
            </div>

            {editorMode === 'addNode' && (
              <div className="editor-options fade-in">
                <label>Default Risk Level:</label>
                <select value={riskLevel} onChange={e => setRiskLevel(e.target.value)}>
                  <option value="Low">Low Risk</option>
                  <option value="Medium">Medium Risk</option>
                  <option value="High">High Risk</option>
                </select>
              </div>
            )}

            {editorMode === 'addEdge' && (
              <div className="editor-options fade-in">
                <label>Route Weight (Hours):</label>
                <input type="number" value={edgeCost} onChange={e => setEdgeCost(e.target.value)} />
                {edgeSource && <p className="hint-text">Click target node to connect from {edgeSource}</p>}
              </div>
            )}
            
            {/* Selected Node Details */}
            {selectedNode && (
              <div className="inspector-panel fade-in">
                <h5>Location Inspector ({selectedNode.id})</h5>
                <label>Label</label>
                <input 
                  type="text" 
                  value={selectedNode.label} 
                  onChange={e => {
                    const nextNodes = nodes.map(n => n.id === selectedNode.id ? { ...n, label: e.target.value } : n);
                    setNodes(nextNodes);
                    setSelectedNode({ ...selectedNode, label: e.target.value });
                  }}
                />
                <label>Risk Rating</label>
                <select 
                  value={selectedNode.risk_level} 
                  onChange={e => {
                    const nextNodes = nodes.map(n => n.id === selectedNode.id ? { ...n, risk_level: e.target.value } : n);
                    setNodes(nextNodes);
                    setSelectedNode({ ...selectedNode, risk_level: e.target.value });
                  }}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>
                <button onClick={() => deleteNode(selectedNode.id)} className="btn btn-sm btn-crimson">Delete Location</button>
              </div>
            )}

            {/* Selected Edge Details */}
            {selectedEdge && (
              <div className="inspector-panel fade-in">
                <h5>Route Inspector</h5>
                <p>Route: {selectedEdge.source} &harr; {selectedEdge.target}</p>
                <label>Travel Cost (Hours)</label>
                <input 
                  type="number" 
                  value={selectedEdge.cost} 
                  onChange={e => {
                    const cost = parseFloat(e.target.value) || 1.0;
                    const nextEdges = edges.map(edge => 
                      (edge.source === selectedEdge.source && edge.target === selectedEdge.target) 
                      ? { ...edge, cost } : edge
                    );
                    setEdges(nextEdges);
                    setSelectedEdge({ ...selectedEdge, cost });
                  }}
                />
                <div className="checkbox-row">
                  <input 
                    type="checkbox" 
                    id="blockedChk"
                    checked={selectedEdge.blocked} 
                    onChange={e => {
                      const nextEdges = edges.map(edge => 
                        (edge.source === selectedEdge.source && edge.target === selectedEdge.target) 
                        ? { ...edge, blocked: e.target.checked } : edge
                      );
                      setEdges(nextEdges);
                      setSelectedEdge({ ...selectedEdge, blocked: e.target.checked });
                    }}
                  />
                  <label htmlFor="blockedChk">Is Blocked / Flooded</label>
                </div>
                <button onClick={() => deleteEdge(selectedEdge.source, selectedEdge.target)} className="btn btn-sm btn-crimson">Delete Route</button>
              </div>
            )}
          </div>
        </section>

        {/* Visual Map Canvas Card */}
        <section className="glass-card canvas-card">
          <div className="canvas-header">
            <h3>Disaster Environment Graph</h3>
            <span className="info-badge">Mode: {editorMode.toUpperCase()}</span>
          </div>

          <svg 
            className="graph-canvas"
            onClick={handleCanvasClick}
            ref={canvasRef}
          >
            {/* Draw Edges */}
            {edges.map((edge, idx) => {
              const src = nodes.find(n => n.id === edge.source);
              const tgt = nodes.find(n => n.id === edge.target);
              if (!src || !tgt) return null;
              
              // Check if edge is in the current playback step path
              let isHighlighted = false;
              if (currentStep && currentStep.parent_map) {
                // Walk parent map to draw the current path
                let pathNodes = [];
                let curr = currentStep.current;
                while (curr) {
                  pathNodes.push(curr);
                  curr = currentStep.parent_map[curr];
                }
                for (let i = 0; i < pathNodes.length - 1; i++) {
                  if (
                    (pathNodes[i] === edge.source && pathNodes[i+1] === edge.target) ||
                    (pathNodes[i] === edge.target && pathNodes[i+1] === edge.source)
                  ) {
                    isHighlighted = true;
                  }
                }
              }
              
              // If finished playback and path found, highlight it
              const isFinalPathEdge = finalPath.length > 0 && currentStepIdx === steps.length - 1 &&
                finalPath.some((n, i) => i < finalPath.length - 1 && 
                  ((n === edge.source && finalPath[i+1] === edge.target) || 
                   (n === edge.target && finalPath[i+1] === edge.source))
                );

              let strokeColor = "rgba(255, 255, 255, 0.15)";
              let strokeWidth = 3;
              let dashArray = edge.blocked ? "5, 5" : "none";
              
              if (edge.blocked) {
                strokeColor = "var(--accent-crimson)";
              } else if (isFinalPathEdge) {
                strokeColor = "var(--accent-emerald)";
                strokeWidth = 6;
              } else if (isHighlighted) {
                strokeColor = "var(--accent-blue)";
                strokeWidth = 5;
              }

              const midX = (src.x + tgt.x) / 2;
              const midY = (src.y + tgt.y) / 2;

              return (
                <g key={idx} onClick={() => setSelectedEdge(edge)}>
                  <line 
                    x1={src.x} 
                    y1={src.y} 
                    x2={tgt.x} 
                    y2={tgt.y} 
                    stroke={strokeColor} 
                    strokeWidth={strokeWidth} 
                    strokeDasharray={dashArray}
                    className="canvas-line"
                  />
                  {/* Cost Label */}
                  <rect 
                    x={midX - 14} 
                    y={midY - 10} 
                    width={28} 
                    height={20} 
                    rx={4} 
                    fill="var(--bg-secondary)" 
                    stroke="rgba(255,255,255,0.05)"
                  />
                  <text 
                    x={midX} 
                    y={midY + 4} 
                    fill="var(--text-secondary)" 
                    fontSize={10} 
                    textAnchor="middle"
                    fontWeight="bold"
                  >
                    {edge.cost}h
                  </text>
                </g>
              );
            })}

            {/* Draw Nodes */}
            {nodes.map(node => {
              const isActive = activeNode === node.id;
              const isVisited = visitedSet.has(node.id);
              const isFrontier = frontierList.includes(node.id);
              const isStart = startNode === node.id;
              const isGoal = goalNode === node.id;
              
              let fill = "var(--bg-card)";
              let stroke = "var(--border-color)";
              let borderThickness = 2;
              
              if (isActive) {
                fill = "var(--accent-blue)";
                stroke = "white";
                borderThickness = 3;
              } else if (isGoal) {
                fill = "var(--accent-emerald)";
                stroke = "white";
              } else if (isStart) {
                fill = "var(--accent-cyan)";
                stroke = "white";
              } else if (isFrontier) {
                stroke = "var(--accent-cyan)";
                borderThickness = 3;
              } else if (isVisited) {
                fill = "rgba(37, 99, 235, 0.2)";
                stroke = "rgba(37, 99, 235, 0.6)";
              }

              // Risk indicators
              let riskColor = "none";
              if (node.risk_level === 'High') riskColor = "var(--accent-crimson)";
              if (node.risk_level === 'Medium') riskColor = "var(--accent-amber)";

              return (
                <g 
                  key={node.id} 
                  transform={`translate(${node.x}, ${node.y})`}
                  onClick={(e) => handleNodeClick(node, e)}
                  style={{ cursor: 'pointer' }}
                >
                  <circle 
                    r={22} 
                    fill={fill} 
                    stroke={stroke} 
                    strokeWidth={borderThickness} 
                    className="canvas-node"
                  />
                  {riskColor !== 'none' && (
                    <circle 
                      r={26} 
                      fill="none" 
                      stroke={riskColor} 
                      strokeWidth={2} 
                      strokeDasharray="4, 4"
                    />
                  )}
                  <text 
                    dy={4} 
                    fill="var(--text-primary)" 
                    textAnchor="middle" 
                    fontSize={14} 
                    fontWeight="bold"
                  >
                    {node.id}
                  </text>
                  <text 
                    dy={38} 
                    fill="var(--text-secondary)" 
                    textAnchor="middle" 
                    fontSize={11}
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </section>
      </div>

      {/* Playback & Visualization Metrics Section */}
      {steps.length > 0 && (
        <div className="playback-section fade-in">
          <div className="playback-panel glass-card">
            <h4>Simulation Tracing controls: {algorithm} Search</h4>
            
            {/* Playback HUD */}
            <div className="playback-bar">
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
              
              <div className="playback-progress">
                <span>Step {currentStepIdx + 1} / {steps.length}</span>
                <input 
                  type="range" 
                  min={0} 
                  max={steps.length - 1} 
                  value={currentStepIdx} 
                  onChange={e => setCurrentStepIdx(parseInt(e.target.value))} 
                />
              </div>

              <div className="playback-speed">
                <label>Delay ({playbackSpeed}ms)</label>
                <input 
                  type="range" 
                  min={100} 
                  max={2000} 
                  step={100}
                  value={playbackSpeed} 
                  onChange={e => setPlaybackSpeed(parseInt(e.target.value))} 
                />
              </div>
            </div>

            {/* Current Step Description */}
            {currentStep && (
              <div className="step-details flex-row">
                <div className="panel-half">
                  <h5>Active Node Evaluation</h5>
                  <div className="hud-metric">
                    <span className="lbl">Current Node:</span>
                    <span className="val highlight">{currentStep.current}</span>
                  </div>
                  <div className="hud-metric">
                    <span className="lbl">Accumulated Path Cost:</span>
                    <span className="val">{currentStep.current_cost} hours</span>
                  </div>
                  
                  {algorithm === 'A*' && (
                    <div className="hud-metric formula-hud">
                      <span className="lbl">Heuristic $f(n) = g(n) + h(n)$ Calculation:</span>
                      <span className="val text-emerald">
                        {currentStep.g_score?.toFixed(1)} + {currentStep.h_score?.toFixed(1)} = <strong>{currentStep.f_score?.toFixed(1)}</strong>
                      </span>
                    </div>
                  )}
                </div>

                {/* Queue/Stack visualization panel */}
                <div className="panel-half">
                  <h5>
                    {algorithm === 'BFS' ? 'Queue (FIFO) State' : 
                     algorithm === 'DFS' ? 'Stack (LIFO) State' : 
                     'Priority Queue (Open Set)'}
                  </h5>
                  <div className="datastructure-visualizer">
                    {currentStep.frontier.length === 0 ? (
                      <span className="empty-text">Empty frontier</span>
                    ) : (
                      currentStep.frontier.map((item, index) => {
                        const label = typeof item === 'object' ? `${item.node}(f:${item.f})` : item;
                        return (
                          <div 
                            key={index} 
                            className={`ds-node ${index === 0 ? 'head' : ''} ${index === currentStep.frontier.length - 1 ? 'tail' : ''}`}
                          >
                            {label}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            )}
            
            {/* Show final result if complete */}
            {currentStepIdx === steps.length - 1 && (
              <div className="final-result-hud fade-in">
                {finalPath.length > 0 ? (
                  <div className="success-banner">
                    <h4>Path Successfully Found!</h4>
                    <p>Optimal Route: <strong>{finalPath.join(" &rarr; ")}</strong> | Total Trip Time: <strong>{finalCost} hours</strong></p>
                  </div>
                ) : (
                  <div className="failure-banner">
                    <h4>No Path Found</h4>
                    <p>Start and goal locations are disconnected (potentially due to road blockages).</p>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Heuristic Evaluation and Admissibility (Module 5) */}
          {(algorithm === 'A*' || algorithm === 'Greedy') && Object.keys(heuristicProfile).length > 0 && (
            <div className="glass-card heuristics-table-card">
              <h3>Heuristic Admissibility & Consistency Check</h3>
              <p className="card-desc">An admissible heuristic never overestimates the actual cost to the goal ($h(n) \le h^*(n)$). Consistent heuristics satisfy triangle inequality.</p>
              
              <table className="interactive-table">
                <thead>
                  <tr>
                    <th>Node ID</th>
                    <th>Estimated Cost $h(n)$</th>
                    <th>Actual Cost $h^*(n)$</th>
                    <th>Admissible?</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(heuristicProfile).map(([nodeId, profile]) => (
                    <tr key={nodeId} className={nodeId === activeNode ? 'active-row' : ''}>
                      <td>{nodeId}</td>
                      <td>{profile.h_val}</td>
                      <td>{profile.h_star}</td>
                      <td>
                        {profile.admissible ? (
                          <span className="badge badge-emerald">Yes: {profile.h_val} &le; {profile.h_star}</span>
                        ) : (
                          <span className="badge badge-crimson">No: {profile.h_val} &gt; {profile.h_star}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Empirical Profiling Dashboard (Module 9 / CO5) */}
          {profiling && (
            <div className="glass-card metrics-card">
              <h3><BarChart3 size={18} /> Empirical Profiling & Performance Analysis</h3>
              <p className="card-desc">Comparative analysis of search workload running on the Python runtime.</p>
              
              <div className="bar-charts-grid">
                <div className="bar-chart-item">
                  <span className="lbl">Node Expansions</span>
                  <div className="bar-wrapper">
                    <div className="bar fill-blue" style={{ width: `${Math.min(100, (profiling.node_expansions / 15) * 100)}%` }}></div>
                    <span className="val-lbl">{profiling.node_expansions} expanded</span>
                  </div>
                </div>

                <div className="bar-chart-item">
                  <span className="lbl">Execution Speed</span>
                  <div className="bar-wrapper">
                    <div className="bar fill-purple" style={{ width: `${Math.min(100, (profiling.execution_time_us / 800) * 100)}%` }}></div>
                    <span className="val-lbl">{profiling.execution_time_us} &mu;s</span>
                  </div>
                </div>

                <div className="bar-chart-item">
                  <span className="lbl">Total Trip Cost</span>
                  <div className="bar-wrapper">
                    <div className="bar fill-emerald" style={{ width: `${Math.min(100, (finalCost / 25) * 100)}%` }}></div>
                    <span className="val-lbl">{finalCost} hours</span>
                  </div>
                </div>

                <div className="bar-chart-item">
                  <span className="lbl">Estimated Memory Peak</span>
                  <div className="bar-wrapper">
                    <div className="bar fill-amber" style={{ width: `${Math.min(100, (profiling.peak_memory_bytes / 2048) * 100)}%` }}></div>
                    <span className="val-lbl">{profiling.peak_memory_bytes} Bytes</span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Implicit State Space - 8-Puzzle Section */}
      <section className="glass-card puzzle-section">
        <h3>Implicit State Space Search: Sliding 8-Puzzle</h3>
        <p className="card-desc">Simulating state exploration in an implicit state space (such as sorting road debris blocks into place) using A* with Manhattan heuristics.</p>
        
        <div className="puzzle-layout">
          <div className="puzzle-board-wrapper">
            <div className="puzzle-board">
              {(puzzleSteps[puzzleStepIdx]?.grid || puzzleStart).map((row, r) => 
                row.map((val, c) => (
                  <div key={`${r}-${c}`} className={`puzzle-tile ${val === 0 ? 'empty' : ''}`}>
                    {val !== 0 ? val : ''}
                  </div>
                ))
              )}
            </div>
            
            <div className="puzzle-actions">
              <button onClick={solvePuzzle} className="btn btn-blue">Compute A* Solution</button>
              {puzzleSteps.length > 0 && (
                <div className="puzzle-play-controls fade-in">
                  <button className="btn btn-icon btn-sm" onClick={() => setPuzzleStepIdx(0)}>
                    <RotateCcw size={14} />
                  </button>
                  {puzzleIsPlaying ? (
                    <button className="btn btn-icon btn-sm btn-blue" onClick={() => setPuzzleIsPlaying(false)}>
                      <Pause size={14} />
                    </button>
                  ) : (
                    <button className="btn btn-icon btn-sm btn-blue" onClick={() => setPuzzleIsPlaying(true)} disabled={puzzleStepIdx === puzzleSteps.length - 1}>
                      <Play size={14} />
                    </button>
                  )}
                  <span className="step-indicator">Step {puzzleStepIdx} / {puzzleSteps.length - 1}</span>
                </div>
              )}
            </div>
          </div>

          <div className="puzzle-info">
            {puzzleStats ? (
              <div className="puzzle-stats fade-in">
                <h5>Search Performance Summary</h5>
                <div className="hud-metric"><span className="lbl">Solution Moves:</span> <span className="val highlight">{puzzleStats.solution_length} moves</span></div>
                <div className="hud-metric"><span className="lbl">Moves Sequence:</span> <span className="val text-muted">{puzzleSteps[puzzleSteps.length-1]?.last_move ? puzzleSteps.map(s => s.last_move).filter(m => m !== 'Start').join(', ') : 'None'}</span></div>
                <div className="hud-metric"><span className="lbl">Nodes Expanded:</span> <span className="val">{puzzleStats.node_expansions} states</span></div>
                <div className="hud-metric"><span className="lbl">Solver Time:</span> <span className="val">{puzzleStats.execution_time_us} &mu;s</span></div>
              </div>
            ) : (
              <p className="placeholder-text">Click 'Compute A* Solution' to solve. Goal is to sort tiles 1-8 with empty space at bottom-right.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
