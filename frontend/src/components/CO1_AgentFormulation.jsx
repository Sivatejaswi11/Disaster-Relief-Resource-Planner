import React, { useState } from 'react';
import { Shield, MapPin, Truck, Zap, Activity, Code, HelpCircle } from 'lucide-react';

export default function CO1_AgentFormulation() {
  const [heap, setHeap] = useState([12, 18, 25, 30, 45, 27, 40]);
  const [insertVal, setInsertVal] = useState('');
  const [activeCodeTab, setActiveCodeTab] = useState('base');

  // Insert value into Min-Heap
  const handleInsert = (e) => {
    e.preventDefault();
    const val = parseInt(insertVal);
    if (isNaN(val)) return;

    const newHeap = [...heap, val];
    // Bubble up logic (visual swap helper)
    let idx = newHeap.length - 1;
    while (idx > 0) {
      let parentIdx = Math.floor((idx - 1) / 2);
      if (newHeap[parentIdx] <= newHeap[idx]) break;
      // Swap
      let temp = newHeap[parentIdx];
      newHeap[parentIdx] = newHeap[idx];
      newHeap[idx] = temp;
      idx = parentIdx;
    }
    setHeap(newHeap);
    setInsertVal('');
  };

  // Extract Min from Heap
  const handleExtractMin = () => {
    if (heap.length === 0) return;
    const newHeap = [...heap];
    if (newHeap.length === 1) {
      setHeap([]);
      return;
    }
    // Swap root and last
    newHeap[0] = newHeap.pop();
    // Bubble down
    let idx = 0;
    const length = newHeap.length;
    while (true) {
      let leftChildIdx = 2 * idx + 1;
      let rightChildIdx = 2 * idx + 2;
      let swapIdx = null;

      if (leftChildIdx < length) {
        if (newHeap[leftChildIdx] < newHeap[idx]) {
          swapIdx = leftChildIdx;
        }
      }

      if (rightChildIdx < length) {
        if (
          (swapIdx === null && newHeap[rightChildIdx] < newHeap[idx]) ||
          (swapIdx !== null && newHeap[rightChildIdx] < newHeap[swapIdx])
        ) {
          swapIdx = rightChildIdx;
        }
      }

      if (swapIdx === null) break;
      // Swap
      let temp = newHeap[idx];
      newHeap[idx] = newHeap[swapIdx];
      newHeap[swapIdx] = temp;
      idx = swapIdx;
    }
    setHeap(newHeap);
  };

  const codeSnippets = {
    base: `from dataclasses import dataclass
from typing import List, Dict, Any, Tuple, Optional

# --- CO1: State Representation & Formulation ---
@dataclass(frozen=True)
class State:
    current_node: str

@dataclass(frozen=True)
class Action:
    target_node: str
    cost: float

class ProblemFormulation:
    def __init__(self, initial_state: State, goal_state: State):
        self.initial_state = initial_state
        self.goal_state = goal_state
        
    def transition(self, state: State, action: Action) -> State:
        return State(current_node=action.target_node)
        
    def step_cost(self, state: State, action: Action) -> float:
        return action.cost`,
    heap: `import heapq

# --- CO1/CO2: Core Heap (Priority Queue) in Python ---
# Python's 'heapq' is a binary heap implementation supporting O(log N) push/pop.
# Used in Dijkstra (UCS) and A* search.

priority_queue = []
# Push elements as (priority, tie_breaker, node_id)
heapq.heappush(priority_queue, (5.4, 0, "Warehouse_A"))
heapq.heappush(priority_queue, (2.1, 1, "Logistics_B"))

# Pop highest-priority (minimum f(n) value)
best_node = heapq.heappop(priority_queue)
# returns: (2.1, 1, "Logistics_B")`
  };

  return (
    <div className="co1-container fade-in">
      <header className="co-header">
        <span className="badge">CO-1</span>
        <h2>Agent Formulation & Knowledge Representation</h2>
        <p className="subtitle">Defining the PEAS agent model, search space transitions, and core Python data structures.</p>
      </header>

      <div className="co-grid">
        {/* PEAS Model Card */}
        <section className="glass-card peas-section">
          <h3><Shield size={20} className="icon-cyan" /> PEAS Agent Specification</h3>
          <div className="peas-grid">
            <div className="peas-item">
              <span className="peas-lbl">P</span>
              <div>
                <strong>Performance Measure</strong>
                <p>Path cost minimization, zero constraint failures, rapid search expansions, supply-demand matching accuracy.</p>
              </div>
            </div>
            <div className="peas-item">
              <span className="peas-lbl">E</span>
              <div>
                <strong>Environment</strong>
                <p>Disaster zones (grid nodes), blocked roads (broken edges), weather storm patterns, risk profiles.</p>
              </div>
            </div>
            <div className="peas-item">
              <span className="peas-lbl">A</span>
              <div>
                <strong>Actuators</strong>
                <p>Deploying medical units, dispatching trucks, routing rescue plans, clearing blocks.</p>
              </div>
            </div>
            <div className="peas-item">
              <span className="peas-lbl">S</span>
              <div>
                <strong>Sensors</strong>
                <p>Satellite photos, road hazard logs, emergency weather signals, resource inventory database.</p>
              </div>
            </div>
          </div>
        </section>

        {/* State Formulation Card */}
        <section className="glass-card state-section">
          <h3><MapPin size={20} className="icon-emerald" /> Problem Formulation Model</h3>
          <div className="formulation-list">
            <div className="formulation-item">
              <span className="bullet">1</span>
              <div>
                <strong>State Space</strong>
                <p>The location coordinates (x, y) where the rescue agent is currently positioned: <code>State(current_node="Warehouse_A")</code>.</p>
              </div>
            </div>
            <div className="formulation-item">
              <span className="bullet">2</span>
              <div>
                <strong>Action Space</strong>
                <p>Moving along open (unblocked) highways to adjacent nodes: <code>Action(target_node="Logistics_B", cost=5.0)</code>.</p>
              </div>
            </div>
            <div className="formulation-item">
              <span className="bullet">3</span>
              <div>
                <strong>Transition Model</strong>
                <p>Applying Action onto State returns a new state: $f(s, a) \rightarrow s'$ (updates current location).</p>
              </div>
            </div>
            <div className="formulation-item">
              <span className="bullet">4</span>
              <div>
                <strong>Step Cost</strong>
                <p>Represented by highway distance, hazard multiplier, or road roughness rating.</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      <div className="co-grid">
        {/* Interactive Binary Heap Visualizer */}
        <section className="glass-card heap-section">
          <h3><Activity size={20} className="icon-purple" /> Priority Queue: Binary Heap Visualizer</h3>
          <p className="card-desc">Under the hood, A* and UCS rely on binary heaps for $O(\log N)$ extraction. Insert values to see the min-heap adjust.</p>
          
          <form onSubmit={handleInsert} className="heap-controls">
            <input 
              type="number" 
              placeholder="Enter number (e.g. 15)" 
              value={insertVal} 
              onChange={e => setInsertVal(e.target.value)}
              className="number-input"
            />
            <button type="submit" className="btn btn-blue">Push Value</button>
            <button type="button" onClick={handleExtractMin} className="btn btn-crimson" disabled={heap.length === 0}>
              Extract Min (Root)
            </button>
          </form>

          {/* Visual Heap Nodes */}
          <div className="heap-tree-view">
            {heap.length === 0 ? (
              <div className="empty-msg">Queue is empty.</div>
            ) : (
              <div className="heap-nodes-list">
                {heap.map((val, idx) => (
                  <div key={idx} className="heap-node">
                    <span className="heap-idx">{idx}</span>
                    <span className="heap-val">{val}</span>
                    {idx === 0 && <span className="heap-root-lbl">Root (Min)</span>}
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="heap-math-hint">
            <HelpCircle size={14} /> Parents and Children Indices: Parent of index $i$ is $\lfloor(i-1)/2\rfloor$. Children are at $2i+1$ and $2i+2$.
          </div>
        </section>

        {/* Python Essentials Code Panel */}
        <section className="glass-card code-section">
          <h3><Code size={20} className="icon-amber" /> Python Essentials for AI Algorithms</h3>
          <div className="code-tabs">
            <button 
              className={`code-tab-btn ${activeCodeTab === 'base' ? 'active' : ''}`}
              onClick={() => setActiveCodeTab('base')}
            >
              base.py (State Dataclasses)
            </button>
            <button 
              className={`code-tab-btn ${activeCodeTab === 'heap' ? 'active' : ''}`}
              onClick={() => setActiveCodeTab('heap')}
            >
              search.py (Priority Heap)
            </button>
          </div>
          <div className="code-viewport">
            <pre><code>{codeSnippets[activeCodeTab]}</code></pre>
          </div>
        </section>
      </div>
    </div>
  );
}
