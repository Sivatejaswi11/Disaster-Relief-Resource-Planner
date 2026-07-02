from algorithms.base import Node, Edge, get_peas_description
from algorithms.search import run_search_pathfinder, solve_8_puzzle
from algorithms.csp import DisasterResourceCSP, BacktrackingCSPSolver, MinConflictsSolver
from algorithms.multiagent import TacticalDecisionTree, run_minimax, run_expectimax
from algorithms.probabilistic import BayesianNetwork, run_sensor_fusion, run_expected_utility

def test_peas():
    peas = get_peas_description()
    assert "minimiz" in peas.performance_measure
    print("[OK] PEAS tests passed.")

def test_pathfinding():
    nodes = [
        Node("A", "Warehouse A", 100, 150, "Low"),
        Node("B", "Logistics B", 300, 100, "Medium"),
        Node("C", "Medical C", 250, 300, "Low"),
        Node("D", "Affected D", 500, 120, "High")
    ]
    edges = [
        Edge("A", "B", 5.0, False),
        Edge("A", "C", 3.0, False),
        Edge("B", "C", 2.0, False),
        Edge("B", "D", 6.0, False),
        Edge("C", "D", 8.0, False)
    ]
    
    # Test BFS
    res_bfs = run_search_pathfinder(nodes, edges, "A", "D", "BFS")
    assert len(res_bfs["path"]) > 0
    assert res_bfs["path"][-1] == "D"
    
    # Test A*
    res_astar = run_search_pathfinder(nodes, edges, "A", "D", "A*", "euclidean")
    assert len(res_astar["path"]) > 0
    assert res_astar["path"][-1] == "D"
    print("[OK] Pathfinding tests (BFS, A*) passed.")

def test_puzzle():
    start = [[1, 2, 3], [0, 4, 6], [7, 5, 8]]
    goal = [[1, 2, 3], [4, 5, 6], [7, 8, 0]]
    res = solve_8_puzzle(start, goal)
    assert res["success"] is True
    print("[OK] sliding 8-puzzle tests passed.")

def test_csp():
    csp = DisasterResourceCSP()
    solver = BacktrackingCSPSolver(csp)
    assignment, steps = solver.solve()
    assert assignment is not None
    # Verify risk constraint: High risk locations must get Medical_Team
    for var, val in assignment.items():
        if csp.risks[var] == "High":
            assert val == "Medical_Team"
    print("[OK] CSP Backtracking tests passed.")

def test_multiagent():
    tree = TacticalDecisionTree()
    res = run_minimax(tree.nodes, use_pruning=True)
    assert res["final_value"] == 6.0 # True minimax value of the specified tree
    print("[OK] Multi-agent minimax alpha-beta tests passed.")

def test_bayes():
    net = BayesianNetwork()
    res = net.variable_elimination("Landslide", {"Storm": True})
    # Landslide is highly likely if Storm is True
    assert float(res["result"]["True"]) > 0.5
    print("[OK] Bayesian network tests passed.")

if __name__ == "__main__":
    print("Running AI algorithm unit tests...")
    test_peas()
    test_pathfinding()
    test_puzzle()
    test_csp()
    test_multiagent()
    test_bayes()
    print("All unit tests passed successfully!")
