from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Dict, Any, Optional

from algorithms.base import (
    Node, Edge, GraphData, get_peas_description
)
from algorithms.search import (
    run_search_pathfinder, solve_8_puzzle
)
from algorithms.csp import (
    DisasterResourceCSP, BacktrackingCSPSolver, MinConflictsSolver
)
from algorithms.multiagent import (
    TacticalDecisionTree, run_minimax, run_expectimax
)
from algorithms.probabilistic import (
    BayesianNetwork, run_sensor_fusion, run_expected_utility
)

app = FastAPI(title="Disaster Relief Resource Planner - AI Backend", version="1.0.0")

# Enable CORS for frontend integration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Allow all origins in local dev environment
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- API Data Schemas ---
class NodeSchema(BaseModel):
    id: str
    label: str
    x: int
    y: int
    risk_level: str

class EdgeSchema(BaseModel):
    source: str
    target: str
    cost: float
    blocked: bool

class SearchRequest(BaseModel):
    nodes: List[NodeSchema]
    edges: List[EdgeSchema]
    start_id: str
    goal_id: str
    algorithm: str # BFS, DFS, UCS, Greedy, A*
    heuristic_type: str = "euclidean"

class PuzzleSolveRequest(BaseModel):
    start_grid: List[List[int]]
    goal_grid: List[List[int]]

class MultiagentMinimaxRequest(BaseModel):
    use_pruning: bool

class BayesQueryRequest(BaseModel):
    query_var: str
    evidence: Dict[str, bool]

class SensorFusionRequest(BaseModel):
    satellite_reading: str # Blocked or Open
    ground_reading: str # Blocked or Open

class ExpectedUtilityRequest(BaseModel):
    p_landslide: float

# --- CO1 API Endpoints ---
@app.get("/api/co1/peas")
def api_get_peas():
    peas = get_peas_description()
    return {
        "performance_measure": peas.performance_measure,
        "environment": peas.environment,
        "actuators": peas.actuators,
        "sensors": peas.sensors
    }

@app.get("/api/default-graph")
def api_get_default_graph():
    """
    Returns the standard default disaster relief network.
    """
    nodes = [
        {"id": "A", "label": "Warehouse A", "x": 100, "y": 150, "risk_level": "Low"},
        {"id": "B", "label": "Logistics B", "x": 300, "y": 100, "risk_level": "Medium"},
        {"id": "C", "label": "Medical C", "x": 250, "y": 300, "risk_level": "Low"},
        {"id": "D", "label": "Affected D", "x": 500, "y": 120, "risk_level": "High"},
        {"id": "E", "label": "Camp E", "x": 480, "y": 350, "risk_level": "Low"},
        {"id": "F", "label": "Crisis F", "x": 700, "y": 200, "risk_level": "High"}
    ]
    edges = [
        {"source": "A", "target": "B", "cost": 5.0, "blocked": False},
        {"source": "A", "target": "C", "cost": 3.0, "blocked": False},
        {"source": "B", "target": "C", "cost": 2.0, "blocked": False},
        {"source": "B", "target": "D", "cost": 6.0, "blocked": False},
        {"source": "C", "target": "D", "cost": 8.0, "blocked": True}, # Blocked route!
        {"source": "C", "target": "E", "cost": 4.0, "blocked": False},
        {"source": "D", "target": "E", "cost": 3.0, "blocked": False},
        {"source": "D", "target": "F", "cost": 7.0, "blocked": False},
        {"source": "E", "target": "F", "cost": 5.0, "blocked": False}
    ]
    return {"nodes": nodes, "edges": edges}

# --- CO2 API Endpoints ---
@app.post("/api/co2/search")
def api_run_search(req: SearchRequest):
    # Convert request schema to local algorithm classes
    nodes = [Node(n.id, n.label, n.x, n.y, n.risk_level) for n in req.nodes]
    edges = [Edge(e.source, e.target, e.cost, e.blocked) for e in req.edges]
    
    try:
        result = run_search_pathfinder(
            nodes, edges, req.start_id, req.goal_id, req.algorithm, req.heuristic_type
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/co2/puzzle")
def api_solve_puzzle(req: PuzzleSolveRequest):
    result = solve_8_puzzle(req.start_grid, req.goal_grid)
    return result

# --- CO3 API Endpoints ---
@app.post("/api/co3/csp/backtrack")
def api_csp_backtrack():
    csp = DisasterResourceCSP()
    solver = BacktrackingCSPSolver(csp)
    assignment, steps = solver.solve()
    return {
        "success": assignment is not None,
        "assignment": assignment,
        "steps": steps,
        "variables": csp.variables,
        "risks": csp.risks,
        "adj": csp.adj
    }

@app.post("/api/co3/csp/min-conflicts")
def api_csp_min_conflicts():
    csp = DisasterResourceCSP()
    solver = MinConflictsSolver(csp, max_steps=50)
    assignment, steps = solver.solve()
    return {
        "success": assignment is not None,
        "assignment": assignment,
        "steps": steps,
        "variables": csp.variables,
        "risks": csp.risks,
        "adj": csp.adj
    }

# --- CO4 API Endpoints ---
@app.post("/api/co4/multiagent/minimax")
def api_multiagent_minimax(req: MultiagentMinimaxRequest):
    tree = TacticalDecisionTree()
    result = run_minimax(tree.nodes, use_pruning=req.use_pruning)
    return {
        "tree": tree.nodes,
        "result": result
    }

@app.post("/api/co4/multiagent/expectimax")
def api_multiagent_expectimax():
    tree = TacticalDecisionTree()
    result = run_expectimax(tree.nodes)
    return {
        "tree": tree.nodes,
        "result": result
    }

# --- CO5 API Endpoints ---
@app.post("/api/co5/bayes/query")
def api_bayes_query(req: BayesQueryRequest):
    net = BayesianNetwork()
    if req.query_var not in ["Storm", "Landslide", "RoadBlock", "PowerOutage"]:
        raise HTTPException(status_code=400, detail="Invalid query variable")
    result = net.variable_elimination(req.query_var, req.evidence)
    return result

@app.post("/api/co5/bayes/sensor-fusion")
def api_sensor_fusion(req: SensorFusionRequest):
    result = run_sensor_fusion(req.satellite_reading, req.ground_reading)
    return result

@app.post("/api/co5/expected-utility")
def api_expected_utility(req: ExpectedUtilityRequest):
    result = run_expected_utility(req.p_landslide)
    return result

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
