from typing import List, Dict, Any, Tuple, Optional, Set
import copy
import random

class DisasterResourceCSP:
    """
    Models the Disaster Relief Resource Assignment CSP:
    Variables: Locations (e.g. Area_A, Area_B, Area_C, Area_D, Area_E)
    Domains: Resources (e.g. Medical_Team, Supply_Truck, Shelter_Kit, Power_Generator)
    Constraints:
      1. Adjacency: Neighboring locations cannot have the exact same resource (to enforce distributed resources).
      2. Risk Priority: High-risk locations MUST receive 'Medical_Team'.
      3. Supply Limit: At most 1 'Medical_Team' can be assigned, and at most 2 of other resources.
    Complexity: O(d^n) worst case for backtracking, O(n) for Min-Conflicts evaluation
    """
    def __init__(self):
        # Variables & Risk Levels
        self.variables = ["Area_A", "Area_B", "Area_C", "Area_D", "Area_E"]
        self.risks = {
            "Area_A": "High",
            "Area_B": "Medium",
            "Area_C": "Low",
            "Area_D": "High",
            "Area_E": "Low"
        }
        
        # Adjacency Map (edges)
        self.adj = {
            "Area_A": ["Area_B", "Area_C"],
            "Area_B": ["Area_A", "Area_D"],
            "Area_C": ["Area_A", "Area_D", "Area_E"],
            "Area_D": ["Area_B", "Area_C", "Area_E"],
            "Area_E": ["Area_C", "Area_D"]
        }
        
        # Initial domains
        self.resources = ["Medical_Team", "Supply_Truck", "Shelter_Kit", "Power_Generator"]
        self.domains = {var: list(self.resources) for var in self.variables}
        
        # Resource capacity limits
        self.limits = {
            "Medical_Team": 2,
            "Supply_Truck": 2,
            "Shelter_Kit": 2,
            "Power_Generator": 2
        }

    def check_constraints(self, var: str, val: str, assignment: Dict[str, str]) -> Tuple[bool, str]:
        """
        Validates if assigning 'val' to 'var' satisfies all constraints, given current 'assignment'.
        Returns (is_valid, explainability_reason)
        Complexity: O(k) where k is degree of variable
        """
        # Constraint 1: Risk Priority (High risk must get Medical_Team)
        if self.risks[var] == "High" and val != "Medical_Team":
            return False, f"Risk Constraint Failed: {var} has HIGH risk and must receive 'Medical_Team', but was assigned '{val}'."
            
        # Constraint 2: Adjacency (Neighbors cannot share the same resource team to distribute help)
        for neighbor in self.adj[var]:
            if neighbor in assignment and assignment[neighbor] == val:
                return False, f"Adjacency Constraint Failed: {var} is adjacent to {neighbor}, which already has '{val}'."
                
        # Constraint 3: Capacity Limit
        allocated_count = sum(1 for v, resource in assignment.items() if resource == val)
        if val == "Medical_Team" and allocated_count >= 2:
            return False, f"Capacity Constraint Failed: All 2 'Medical_Team' units are already allocated elsewhere."
        elif allocated_count >= 2:
            return False, f"Capacity Constraint Failed: All {self.limits.get(val, 2)} '{val}' units are already allocated."
            
        return True, "Valid Assignment"


# --- CO3 Solver: Backtracking Search with MRV, Degree, and LCV ---
class BacktrackingCSPSolver:
    def __init__(self, csp: DisasterResourceCSP):
        self.csp = csp
        self.steps: List[Dict[str, Any]] = []
        
    def solve(self) -> Tuple[Optional[Dict[str, str]], List[Dict[str, Any]]]:
        """
        Starts backtracking search and returns the final assignment and the tracing steps.
        """
        self.steps = []
        # Copy initial domains for forward checking state tracking
        initial_domains = {var: list(dom) for var, dom in self.csp.domains.items()}
        assignment = {}
        success = self._backtrack(assignment, initial_domains)
        return assignment if success else None, self.steps
        
    def _backtrack(self, assignment: Dict[str, str], domains: Dict[str, List[str]]) -> bool:
        if len(assignment) == len(self.csp.variables):
            return True
            
        # Choose variable using MRV and Degree Heuristic
        var = self._select_unassigned_variable(assignment, domains)
        
        # Order values using LCV Heuristic
        ordered_values = self._order_domain_values(var, assignment, domains)
        
        log_step = {
            "assignment": dict(assignment),
            "variable": var,
            "ordered_values": ordered_values,
            "domains": {v: list(d) for v, d in domains.items()},
            "action": f"Selecting variable '{var}' (MRV Heuristic)"
        }
        self.steps.append(log_step)
        
        for val in ordered_values:
            is_valid, reason = self.csp.check_constraints(var, val, assignment)
            
            check_step = {
                "assignment": {**assignment, var: val},
                "variable": var,
                "current_val": val,
                "domains": {v: list(d) for v, d in domains.items()},
                "action": f"Evaluating '{val}' for '{var}'",
                "valid": is_valid,
                "reason": reason
            }
            self.steps.append(check_step)
            
            if is_valid:
                # Apply assignment
                assignment[var] = val
                
                # Apply Forward Checking (Propagate constraints to neighbors)
                new_domains = copy.deepcopy(domains)
                fc_success = self._forward_checking(var, val, assignment, new_domains)
                
                fc_step = {
                    "assignment": dict(assignment),
                    "variable": var,
                    "domains": {v: list(d) for v, d in new_domains.items()},
                    "action": f"Forward checking after assigning '{val}' to '{var}'",
                    "valid": fc_success,
                    "reason": "Forward checking reduced domains" if fc_success else "Forward checking caused domain wipeout!"
                }
                self.steps.append(fc_step)
                
                if fc_success:
                    result = self._backtrack(assignment, new_domains)
                    if result:
                        return True
                        
                # Backtrack
                del assignment[var]
                backtrack_step = {
                    "assignment": dict(assignment),
                    "variable": var,
                    "domains": {v: list(d) for v, d in domains.items()},
                    "action": f"Backtracking from '{var}' (removing '{val}')",
                    "valid": False,
                    "reason": f"Unsuccessful path after assigning '{val}' to '{var}'"
                }
                self.steps.append(backtrack_step)
                
        return False
        
    def _select_unassigned_variable(self, assignment: Dict[str, str], domains: Dict[str, List[str]]) -> str:
        """
        MRV (Minimum Remaining Values) + Degree Heuristic to break ties.
        Complexity: O(V)
        """
        unassigned = [v for v in self.csp.variables if v not in assignment]
        
        # Sort by domain size first (MRV)
        # Sort by degree of constraints with other unassigned variables second (Degree)
        def score(v):
            domain_size = len(domains[v])
            # Count how many unassigned neighbors it has (higher is better, so negate to sort ascending)
            unassigned_neighbors = sum(1 for neighbor in self.csp.adj[v] if neighbor not in assignment)
            return (domain_size, -unassigned_neighbors)
            
        return min(unassigned, key=score)

    def _order_domain_values(self, var: str, assignment: Dict[str, str], domains: Dict[str, List[str]]) -> List[str]:
        """
        LCV (Least Constraining Value) Heuristic. Sorts values by how many domain values they rule out for neighbors.
        Complexity: O(D * V)
        """
        values = domains[var]
        
        def lcv_score(val):
            # Count how many total values are ruled out in neighbors' domains
            ruled_out = 0
            for neighbor in self.csp.adj[var]:
                if neighbor not in assignment:
                    # If neighbor already has this value in its domain, assigning it here removes it
                    if val in domains[neighbor]:
                        ruled_out += 1
            return ruled_out
            
        return sorted(values, key=lcv_score)
        
    def _forward_checking(self, var: str, val: str, assignment: Dict[str, str], domains: Dict[str, List[str]]) -> bool:
        """
        Reduces domains of unassigned adjacent neighbors. Returns False if a domain wipeout occurs.
        Complexity: O(k * D) where k is number of neighbors and D is domain size
        """
        for neighbor in self.csp.adj[var]:
            if neighbor not in assignment:
                # Neighbors cannot share the same resource value
                if val in domains[neighbor]:
                    domains[neighbor].remove(val)
                    if len(domains[neighbor]) == 0:
                        return False # Domain wipeout!
        return True


# --- CO3 Local Search Solver: Min-Conflicts Optimizer ---
class MinConflictsSolver:
    def __init__(self, csp: DisasterResourceCSP, max_steps: int = 100):
        self.csp = csp
        self.max_steps = max_steps
        
    def solve(self) -> Tuple[Optional[Dict[str, str]], List[Dict[str, Any]]]:
        """
        Min-Conflicts Local Search. Starts with a complete assignment (even if conflicting)
        and iteratively repairs variables that violate constraints.
        Complexity: O(max_steps * V * D)
        """
        steps = []
        
        # 1. Generate an initial complete assignment (may have conflicts)
        assignment = {}
        for var in self.csp.variables:
            # Randomly pick from initial domains
            assignment[var] = random.choice(self.csp.domains[var])
            
        steps.append({
            "step": 0,
            "assignment": dict(assignment),
            "conflicts": self._get_total_conflicts(assignment),
            "action": "Generated initial random assignment"
        })
        
        for i in range(1, self.max_steps + 1):
            conflicted_vars = self._get_conflicted_variables(assignment)
            if not conflicted_vars:
                return assignment, steps # Solved!
                
            # Pick a conflicted variable at random
            var = random.choice(conflicted_vars)
            
            # Find the value that minimizes conflicts
            old_val = assignment[var]
            best_val, min_conf_count, reasons = self._find_min_conflict_value(var, assignment)
            
            assignment[var] = best_val
            
            steps.append({
                "step": i,
                "variable": var,
                "old_value": old_val,
                "new_value": best_val,
                "assignment": dict(assignment),
                "conflicts": self._get_total_conflicts(assignment),
                "action": f"Reassigned '{var}' from '{old_val}' to '{best_val}' (reduced conflicts to {min_conf_count})",
                "explainability": reasons
            })
            
            if min_conf_count == 0 and not self._get_conflicted_variables(assignment):
                return assignment, steps
                
        return None, steps
        
    def _get_total_conflicts(self, assignment: Dict[str, str]) -> int:
        """
        Calculates total constraint violations in the current assignment.
        Complexity: O(V * k)
        """
        conflicts = 0
        for var in self.csp.variables:
            val = assignment[var]
            # Adjacency conflicts
            for neighbor in self.csp.adj[var]:
                if assignment[neighbor] == val:
                    conflicts += 1
            # Risk level conflicts
            if self.csp.risks[var] == "High" and val != "Medical_Team":
                conflicts += 1
            # Capacity checks (count excess allocations)
            val_count = sum(1 for v, res in assignment.items() if res == val)
            limit = self.csp.limits.get(val, 2)
            if val_count > limit:
                conflicts += (val_count - limit)
        return conflicts // 2 # Double counted adjacent nodes

    def _get_conflicted_variables(self, assignment: Dict[str, str]) -> List[str]:
        """
        Returns list of variables that are currently in conflict.
        Complexity: O(V * k)
        """
        conflicted = []
        for var in self.csp.variables:
            val = assignment[var]
            has_conflict = False
            # Check adjacency
            for neighbor in self.csp.adj[var]:
                if assignment[neighbor] == val:
                    has_conflict = True
                    break
            # Check risk
            if self.csp.risks[var] == "High" and val != "Medical_Team":
                has_conflict = True
            # Check capacity
            val_count = sum(1 for v, res in assignment.items() if res == val)
            if val_count > self.csp.limits.get(val, 2):
                has_conflict = True
                
            if has_conflict:
                conflicted.append(var)
        return conflicted

    def _find_min_conflict_value(self, var: str, assignment: Dict[str, str]) -> Tuple[str, int, List[str]]:
        """
        Finds domain value for 'var' that minimizes the total conflicts.
        Complexity: O(D * V)
        """
        best_val = assignment[var]
        min_conflicts = 9999
        reasons = []
        
        temp_assignment = dict(assignment)
        
        for val in self.csp.domains[var]:
            temp_assignment[var] = val
            conf = self._get_total_conflicts(temp_assignment)
            
            reasons.append(f"Value '{val}' results in {conf} conflicts.")
            
            if conf < min_conflicts:
                min_conflicts = conf
                best_val = val
                
        return best_val, min_conflicts, reasons
