import heapq
import time
import math
import sys
from typing import List, Dict, Any, Tuple, Set, Optional
from dataclasses import dataclass

from .base import Node, Edge

# --- Heuristic Distance Functions ---
def compute_heuristic(n1: Node, n2: Node, h_type: str = "euclidean") -> float:
    """
    Computes heuristic value between two nodes.
    Complexity: O(1)
    """
    if h_type == "manhattan":
        return float(abs(n1.x - n2.x) + abs(n1.y - n2.y))
    else:  # default to euclidean
        return float(math.sqrt((n1.x - n2.x)**2 + (n1.y - n2.y)**2))


# --- Actual Shortest Paths for Admissibility Verification ---
def get_actual_shortest_path_costs(nodes: List[Node], edges: List[Edge], goal_id: str) -> Dict[str, float]:
    """
    Computes exact cost to goal using Dijkstra's algorithm from all nodes (on reversed graph).
    Used to verify heuristic admissibility (h(n) <= h*(n)).
    Complexity: O(V log V + E)
    """
    # Build reverse adjacency list
    adj: Dict[str, List[Tuple[str, float]]] = {n.id: [] for n in nodes}
    for edge in edges:
        if not edge.blocked:
            # Graph is undirected or directed, assume undirected for disaster maps
            adj[edge.target].append((edge.source, edge.cost))
            adj[edge.source].append((edge.target, edge.cost))
            
    costs: Dict[str, float] = {n.id: float('inf') for n in nodes}
    costs[goal_id] = 0.0
    
    pq = [(0.0, goal_id)]
    visited = set()
    
    while pq:
        d, curr = heapq.heappop(pq)
        if curr in visited:
            continue
        visited.add(curr)
        
        for neighbor, weight in adj[curr]:
            if d + weight < costs[neighbor]:
                costs[neighbor] = d + weight
                heapq.heappush(pq, (costs[neighbor], neighbor))
                
    return costs


# --- Pathfinding algorithms ---
def run_search_pathfinder(
    nodes: List[Node], 
    edges: List[Edge], 
    start_id: str, 
    goal_id: str, 
    algorithm: str, 
    heuristic_type: str = "euclidean"
) -> Dict[str, Any]:
    """
    Runs the selected search algorithm (BFS, DFS, UCS, Greedy, A*).
    Logs all steps including frontier, explored set, and paths.
    Provides empirical performance profiling.
    """
    node_map = {n.id: n for n in nodes}
    
    # Build normal adjacency list
    adj: Dict[str, List[Tuple[str, float]]] = {n.id: [] for n in nodes}
    for edge in edges:
        if not edge.blocked:
            adj[edge.source].append((edge.target, edge.cost))
            adj[edge.target].append((edge.source, edge.cost)) # Undirected graph
            
    # Verification of heuristics
    actual_costs = get_actual_shortest_path_costs(nodes, edges, goal_id)
    
    steps = []
    explored = []
    path = []
    path_cost = 0.0
    
    start_time = time.perf_counter_ns()
    
    # We estimate memory usage by tracking python object size allocation in frontier/visited
    peak_mem_estimate = 0
    
    if algorithm == "BFS":
        # BFS Queue: elements are (node_id, path_as_list, current_cost)
        queue = [(start_id, [start_id], 0.0)]
        visited = {start_id}
        
        while queue:
            peak_mem_estimate = max(peak_mem_estimate, sys.getsizeof(queue) + sys.getsizeof(visited))
            
            # Step tracing before state change
            frontier_display = [item[0] for item in queue]
            
            curr, curr_path, curr_cost = queue.pop(0)
            explored.append(curr)
            
            steps.append({
                "current": curr,
                "frontier": list(frontier_display),
                "visited": list(explored),
                "parent_map": {p: curr_path[i-1] if i > 0 else None for i, p in enumerate(curr_path)},
                "current_cost": curr_cost
            })
            
            if curr == goal_id:
                path = curr_path
                path_cost = curr_cost
                break
                
            # Tie breaking: Sort neighbors alphabetically or by ID to ensure consistency
            neighbors = sorted(adj[curr], key=lambda x: x[0])
            for neighbor, weight in neighbors:
                if neighbor not in visited:
                    visited.add(neighbor)
                    queue.append((neighbor, curr_path + [neighbor], curr_cost + weight))
                    
    elif algorithm == "DFS":
        # DFS Stack: elements are (node_id, path_as_list, current_cost)
        stack = [(start_id, [start_id], 0.0)]
        visited = set()
        
        while stack:
            peak_mem_estimate = max(peak_mem_estimate, sys.getsizeof(stack) + sys.getsizeof(visited))
            
            frontier_display = [item[0] for item in stack]
            
            curr, curr_path, curr_cost = stack.pop()
            
            # DFS can visit node multiple times, but let's register exploration
            if curr in visited:
                continue
            visited.add(curr)
            explored.append(curr)
            
            steps.append({
                "current": curr,
                "frontier": list(frontier_display),
                "visited": list(explored),
                "parent_map": {p: curr_path[i-1] if i > 0 else None for i, p in enumerate(curr_path)},
                "current_cost": curr_cost
            })
            
            if curr == goal_id:
                path = curr_path
                path_cost = curr_cost
                break
                
            # Stack expands depth first. Tie breaking: Sort reverse-alphabetically so popping gives alphabetical
            neighbors = sorted(adj[curr], key=lambda x: x[0], reverse=True)
            for neighbor, weight in neighbors:
                if neighbor not in visited:
                    stack.append((neighbor, curr_path + [neighbor], curr_cost + weight))
                    
    elif algorithm in ("UCS", "Greedy", "A*"):
        # Priority Queue: heapq. Elements are (f_val, unique_tie_breaker, node_id, path_as_list, current_cost)
        # Tie breaker is a counter to avoid Node object comparison
        counter = 0
        
        # Priority Queue initialization
        g_scores = {n.id: float('inf') for n in nodes}
        g_scores[start_id] = 0.0
        
        start_node = node_map[start_id]
        goal_node = node_map[goal_id]
        
        h_start = compute_heuristic(start_node, goal_node, heuristic_type)
        
        if algorithm == "UCS":
            f_start = 0.0
        elif algorithm == "Greedy":
            f_start = h_start
        else: # A*
            f_start = h_start
            
        pq = [(f_start, counter, start_id, [start_id], 0.0)]
        visited = set()
        
        f_scores_log = {start_id: f_start}
        h_scores_log = {start_id: h_start}
        g_scores_log = {start_id: 0.0}
        
        while pq:
            peak_mem_estimate = max(peak_mem_estimate, sys.getsizeof(pq) + sys.getsizeof(visited))
            
            # Format frontier representation
            frontier_display = [{"node": item[2], "f": round(item[0], 2)} for item in sorted(pq, key=lambda x: x[0])]
            
            f_val, _, curr, curr_path, curr_cost = heapq.heappop(pq)
            
            if curr in visited:
                continue
            visited.add(curr)
            explored.append(curr)
            
            steps.append({
                "current": curr,
                "frontier": frontier_display,
                "visited": list(explored),
                "parent_map": {p: curr_path[i-1] if i > 0 else None for i, p in enumerate(curr_path)},
                "current_cost": curr_cost,
                "f_score": f_val,
                "g_score": g_scores_log.get(curr, 0.0),
                "h_score": h_scores_log.get(curr, 0.0)
            })
            
            if curr == goal_id:
                path = curr_path
                path_cost = curr_cost
                break
                
            neighbors = sorted(adj[curr], key=lambda x: x[0])
            for neighbor, weight in neighbors:
                if neighbor in visited:
                    continue
                    
                g_new = curr_cost + weight
                h_new = compute_heuristic(node_map[neighbor], goal_node, heuristic_type)
                
                if algorithm == "UCS":
                    f_new = g_new
                elif algorithm == "Greedy":
                    f_new = h_new
                else: # A*
                    f_new = g_new + h_new
                    
                if algorithm != "Greedy" and g_new >= g_scores[neighbor]:
                    continue
                    
                g_scores[neighbor] = g_new
                f_scores_log[neighbor] = f_new
                h_scores_log[neighbor] = h_new
                g_scores_log[neighbor] = g_new
                
                counter += 1
                heapq.heappush(pq, (f_new, counter, neighbor, curr_path + [neighbor], g_new))
                
    end_time = time.perf_counter_ns()
    duration_us = (end_time - start_time) / 1000.0
    
    # Heuristics evaluation results (CO3 Module 5 / CO2 Heuristic design)
    heuristic_profile = {}
    for n in nodes:
        h_val = compute_heuristic(n, node_map[goal_id], heuristic_type)
        h_star = actual_costs[n.id]
        is_admissible = h_val <= h_star
        heuristic_profile[n.id] = {
            "h_val": round(h_val, 2),
            "h_star": round(h_star, 2) if h_star != float('inf') else "N/A",
            "admissible": bool(is_admissible)
        }
        
    return {
        "path": path,
        "cost": round(path_cost, 2),
        "explored": explored,
        "steps": steps,
        "profiling": {
            "node_expansions": len(explored),
            "execution_time_us": round(duration_us, 2),
            "peak_memory_bytes": peak_mem_estimate + 1024 # Buffer
        },
        "heuristic_profile": heuristic_profile
    }


# --- CO2/CO3: Implicit State Space Search (8-Puzzle Solver) ---
@dataclass(frozen=True)
class PuzzleState:
    grid: Tuple[Tuple[int, ...], ...]
    zero_pos: Tuple[int, int]
    path: Tuple[str, ...]
    
    def get_neighbors(self) -> List[Tuple['PuzzleState', str]]:
        """
        Calculates neighboring puzzle states (moving empty tile).
        Complexity: O(1)
        """
        neighbors = []
        r, c = self.zero_pos
        moves = [(-1, 0, "Up"), (1, 0, "Down"), (0, -1, "Left"), (0, 1, "Right")]
        
        for dr, dc, move_name in moves:
            nr, nc = r + dr, c + dc
            if 0 <= nr < 3 and 0 <= nc < 3:
                # Swap empty tile (0) with neighbor
                grid_list = [list(row) for row in self.grid]
                grid_list[r][c], grid_list[nr][nc] = grid_list[nr][nc], grid_list[r][c]
                new_grid = tuple(tuple(row) for row in grid_list)
                neighbors.append((PuzzleState(new_grid, (nr, nc), self.path + (move_name,)), move_name))
        return neighbors

def solve_8_puzzle(start_grid: List[List[int]], goal_grid: List[List[int]]) -> Dict[str, Any]:
    """
    Solves 8-puzzle using A* Search with Manhattan distance heuristic.
    Returns path of states and moves, along with performance statistics.
    Complexity: O(b^d) where b is branching factor and d is path depth
    """
    def manhattan(grid: Tuple[Tuple[int, ...], ...]) -> int:
        goal_pos = {}
        for r in range(3):
            for c in range(3):
                goal_pos[goal_grid[r][c]] = (r, c)
                
        dist = 0
        for r in range(3):
            for c in range(3):
                val = grid[r][c]
                if val != 0:
                    gr, gc = goal_pos[val]
                    dist += abs(r - gr) + abs(c - gc)
        return dist
        
    start_tup = tuple(tuple(row) for row in start_grid)
    goal_tup = tuple(tuple(row) for row in goal_grid)
    
    # Locate zero pos
    z_pos = (0, 0)
    for r in range(3):
        for c in range(3):
            if start_grid[r][c] == 0:
                z_pos = (r, c)
                
    start_state = PuzzleState(start_tup, z_pos, ())
    
    # PQ contains: (f_score, tie_breaker, state)
    counter = 0
    pq = [(manhattan(start_tup), counter, start_state)]
    visited = {start_tup: 0}
    
    steps = []
    found_state = None
    node_expansions = 0
    start_time = time.perf_counter_ns()
    
    while pq:
        f_score, _, curr = heapq.heappop(pq)
        node_expansions += 1
        
        # Log step
        steps.append({
            "grid": [list(row) for row in curr.grid],
            "h": manhattan(curr.grid),
            "g": len(curr.path),
            "f": f_score,
            "last_move": curr.path[-1] if curr.path else "Start"
        })
        
        if curr.grid == goal_tup:
            found_state = curr
            break
            
        for neighbor, move in curr.get_neighbors():
            g_score = len(neighbor.path)
            if neighbor.grid not in visited or g_score < visited[neighbor.grid]:
                visited[neighbor.grid] = g_score
                f_new = g_score + manhattan(neighbor.grid)
                counter += 1
                heapq.heappush(pq, (f_new, counter, neighbor))
                
    end_time = time.perf_counter_ns()
    exec_time_us = (end_time - start_time) / 1000.0
    
    if found_state:
        return {
            "success": True,
            "solution_path": list(found_state.path),
            "steps": steps,
            "profiling": {
                "node_expansions": node_expansions,
                "execution_time_us": round(exec_time_us, 2),
                "solution_length": len(found_state.path)
            }
        }
    return {"success": False, "msg": "Unsolvable configuration"}
