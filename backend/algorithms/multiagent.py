from typing import List, Dict, Any, Tuple, Optional
import math

class TacticalDecisionTree:
    """
    Constructs a decision tree for a disaster dispatch scenario:
    Level 0 (MAX): Relief Agent chooses Route Alpha vs Route Beta.
    Level 1 (MIN): Fire/Flood Hazard spreads to Zone 1 vs Zone 2.
    Level 2 (Chance/MAX): Weather condition (Storm vs Calm) or Tactical sub-choice.
    Leaves: Utility values representing final safety/efficiency score.
    """
    def __init__(self):
        # We will build a structured dictionary representing the tree
        # Format: node_id -> { "label": str, "type": "max"|"min"|"chance", "children": [node_ids], "value": float, "prob": [floats] }
        # Leaves have utility values
        self.nodes = {
            "root": {"label": "Root: Dispatch Relief", "type": "max", "children": ["alpha", "beta"], "depth": 0},
            
            # Level 1 (MIN choices)
            "alpha": {"label": "Route Alpha (MIN Hazard)", "type": "min", "children": ["alpha_z1", "alpha_z2"], "depth": 1},
            "beta": {"label": "Route Beta (MIN Hazard)", "type": "min", "children": ["beta_z3", "beta_z4"], "depth": 1},
            
            # Level 2 (Chance nodes or sub-choices)
            # For Expectimax: these will behave as Chance nodes with probabilities
            # For Minimax/Alpha-Beta: these will behave as MAX nodes (sub-choices)
            "alpha_z1": {"label": "Zone 1 Choice", "type": "chance", "children": ["leaf_1", "leaf_2"], "probs": [0.7, 0.3], "depth": 2},
            "alpha_z2": {"label": "Zone 2 Choice", "type": "chance", "children": ["leaf_3", "leaf_4"], "probs": [0.4, 0.6], "depth": 2},
            "beta_z3": {"label": "Zone 3 Choice", "type": "chance", "children": ["leaf_5", "leaf_6"], "probs": [0.8, 0.2], "depth": 2},
            "beta_z4": {"label": "Zone 4 Choice", "type": "chance", "children": ["leaf_7", "leaf_8"], "probs": [0.1, 0.9], "depth": 2},
            
            # Leaves (utility scores: range from -10 to 10)
            "leaf_1": {"label": "Depot A Safe (+8)", "type": "leaf", "value": 8.0, "depth": 3},
            "leaf_2": {"label": "Depot A Flooded (-4)", "type": "leaf", "value": -4.0, "depth": 3},
            "leaf_3": {"label": "Depot B Clear (+6)", "type": "leaf", "value": 6.0, "depth": 3},
            "leaf_4": {"label": "Depot B Blocked (+2)", "type": "leaf", "value": 2.0, "depth": 3},
            "leaf_5": {"label": "Depot C Safe (+10)", "type": "leaf", "value": 10.0, "depth": 3},
            "leaf_6": {"label": "Depot C Hazard (-8)", "type": "leaf", "value": -8.0, "depth": 3},
            "leaf_7": {"label": "Depot D Blocked (+1)", "type": "leaf", "value": 1.0, "depth": 3},
            "leaf_8": {"label": "Depot D Clear (+5)", "type": "leaf", "value": 5.0, "depth": 3},
        }

def run_minimax(tree_nodes: Dict[str, Any], use_pruning: bool = False) -> Dict[str, Any]:
    """
    Executes minimax or alpha-beta pruning on the decision tree.
    Returns step-by-step evaluation order, alpha/beta changes, and pruning details.
    Complexity: O(b^d) where b is branching factor and d is tree depth
    """
    steps = []
    pruned_nodes = set()
    node_values = {}
    
    def fmt(val: float) -> Any:
        if val == float('inf'):
            return "Infinity"
        if val == -float('inf'):
            return "-Infinity"
        return val
    
    def evaluate(node_id: str, alpha: float, beta: float, is_max: bool) -> float:
        node = tree_nodes[node_id]
        
        if node["type"] == "leaf":
            val = node["value"]
            node_values[node_id] = val
            steps.append({
                "node": node_id,
                "label": node["label"],
                "value": val,
                "alpha": fmt(alpha),
                "beta": fmt(beta),
                "action": f"Leaf evaluated to {val}",
                "pruned": False
            })
            return val
            
        children = node["children"]
        
        steps.append({
            "node": node_id,
            "label": node["label"],
            "alpha": fmt(alpha),
            "beta": fmt(beta),
            "action": f"Entering node '{node_id}'",
            "pruned": False
        })
        
        if is_max or node["type"] == "chance": # Treat Level 2 chance nodes as MAX in normal Minimax
            best_val = -float('inf')
            for child in children:
                if use_pruning and alpha >= beta:
                    pruned_nodes.add(child)
                    steps.append({
                        "node": child,
                        "label": tree_nodes[child]["label"],
                        "alpha": fmt(alpha),
                        "beta": fmt(beta),
                        "action": f"Pruned child '{child}' because alpha ({fmt(alpha)}) >= beta ({fmt(beta)})",
                        "pruned": True
                    })
                    continue
                    
                val = evaluate(child, alpha, beta, False)
                best_val = max(best_val, val)
                if use_pruning:
                    alpha = max(alpha, best_val)
                    
            node_values[node_id] = best_val
            steps.append({
                "node": node_id,
                "label": node["label"],
                "value": best_val,
                "alpha": fmt(alpha),
                "beta": fmt(beta),
                "action": f"MAX node '{node_id}' evaluated to {best_val}",
                "pruned": False
            })
            return best_val
            
        else: # MIN node
            best_val = float('inf')
            for child in children:
                if use_pruning and alpha >= beta:
                    pruned_nodes.add(child)
                    steps.append({
                        "node": child,
                        "label": tree_nodes[child]["label"],
                        "alpha": fmt(alpha),
                        "beta": fmt(beta),
                        "action": f"Pruned child '{child}' because alpha ({fmt(alpha)}) >= beta ({fmt(beta)})",
                        "pruned": True
                    })
                    continue
                    
                val = evaluate(child, alpha, beta, True)
                best_val = min(best_val, val)
                if use_pruning:
                    beta = min(beta, best_val)
                    
            node_values[node_id] = best_val
            steps.append({
                "node": node_id,
                "label": node["label"],
                "value": best_val,
                "alpha": fmt(alpha),
                "beta": fmt(beta),
                "action": f"MIN node '{node_id}' evaluated to {best_val}",
                "pruned": False
            })
            return best_val

    # Run from root (which is MAX)
    final_val = evaluate("root", -float('inf'), float('inf'), True)
    
    return {
        "final_value": final_val,
        "steps": steps,
        "pruned": list(pruned_nodes),
        "node_values": node_values
    }

def run_expectimax(tree_nodes: Dict[str, Any]) -> Dict[str, Any]:
    """
    Executes Expectimax search where Level 2 nodes act as Chance nodes
    using their specific probabilities.
    Returns step-by-step tracing data.
    Complexity: O(b^d)
    """
    steps = []
    node_values = {}
    
    def evaluate(node_id: str, is_max: bool) -> float:
        node = tree_nodes[node_id]
        
        if node["type"] == "leaf":
            val = node["value"]
            node_values[node_id] = val
            steps.append({
                "node": node_id,
                "label": node["label"],
                "value": val,
                "type": "leaf",
                "action": f"Leaf evaluated to {val}"
            })
            return val
            
        children = node["children"]
        
        steps.append({
            "node": node_id,
            "label": node["label"],
            "type": node["type"],
            "action": f"Entering node '{node_id}' (Type: {node['type'].upper()})"
        })
        
        if node["type"] == "max":
            best_val = -float('inf')
            for child in children:
                val = evaluate(child, False)
                best_val = max(best_val, val)
            node_values[node_id] = best_val
            steps.append({
                "node": node_id,
                "label": node["label"],
                "value": best_val,
                "type": "max",
                "action": f"MAX node '{node_id}' selected best choice value {best_val}"
            })
            return best_val
            
        elif node["type"] == "min":
            best_val = float('inf')
            for child in children:
                val = evaluate(child, True)
                best_val = min(best_val, val)
            node_values[node_id] = best_val
            steps.append({
                "node": node_id,
                "label": node["label"],
                "value": best_val,
                "type": "min",
                "action": f"MIN node '{node_id}' selected worst hazard value {best_val}"
            })
            return best_val
            
        else: # chance node
            expected_val = 0.0
            probs = node.get("probs", [0.5, 0.5])
            
            sub_computations = []
            for idx, child in enumerate(children):
                val = evaluate(child, True)
                p = probs[idx]
                expected_val += p * val
                sub_computations.append(f"({p} * {val})")
                
            node_values[node_id] = expected_val
            formula_str = " + ".join(sub_computations)
            steps.append({
                "node": node_id,
                "label": node["label"],
                "value": round(expected_val, 2),
                "type": "chance",
                "action": f"Chance node '{node_id}' computed expected value: {formula_str} = {round(expected_val, 2)}"
            })
            return expected_val

    final_val = evaluate("root", True)
    
    return {
        "final_value": round(final_val, 2),
        "steps": steps,
        "node_values": {k: round(v, 2) for k, v in node_values.items()}
    }
