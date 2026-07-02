from typing import List, Dict, Any, Tuple, Optional
import copy

class Factor:
    """
    Represents a factor over a subset of variables in a Bayesian Network.
    Used for Variable Elimination.
    Complexity: O(2^k) where k is number of variables in factor
    """
    def __init__(self, vars: List[str], table: Dict[Tuple[bool, ...], float]):
        self.vars = list(vars)
        self.table = table # Key is tuple of bools matching order in self.vars, value is probability

    def __repr__(self):
        return f"Factor({self.vars}, size={len(self.table)})"

    def restrict(self, var: str, val: bool) -> 'Factor':
        """
        Sets a variable to a specific value (observation/evidence).
        Complexity: O(size of table)
        """
        if var not in self.vars:
            return self
            
        var_idx = self.vars.index(var)
        new_vars = [v for v in self.vars if v != var]
        new_table = {}
        
        for k, v in self.table.items():
            if k[var_idx] == val:
                new_key = tuple(k[i] for i in range(len(k)) if i != var_idx)
                new_table[new_key] = v
                
        return Factor(new_vars, new_table)

    def multiply(self, other: 'Factor') -> 'Factor':
        """
        Multiplies this factor with another factor.
        Complexity: O(2^(V1 U V2))
        """
        # Join variable lists
        union_vars = list(self.vars)
        for v in other.vars:
            if v not in union_vars:
                union_vars.append(v)
                
        new_table = {}
        
        for k1, v1 in self.table.items():
            for k2, v2 in other.table.items():
                # Check if assignments match on overlapping variables
                compatible = True
                assignment = {}
                
                # Fill from self
                for idx, v in enumerate(self.vars):
                    assignment[v] = k1[idx]
                    
                # Verify and fill from other
                for idx, v in enumerate(other.vars):
                    if v in assignment:
                        if assignment[v] != k2[idx]:
                            compatible = False
                            break
                    else:
                        assignment[v] = k2[idx]
                        
                if compatible:
                    new_key = tuple(assignment[v] for v in union_vars)
                    new_table[new_key] = v1 * v2
                    
        return Factor(union_vars, new_table)

    def sum_out(self, var: str) -> 'Factor':
        """
        Sums out a variable (marginalization).
        Complexity: O(size of table)
        """
        if var not in self.vars:
            return self
            
        var_idx = self.vars.index(var)
        new_vars = [v for v in self.vars if v != var]
        new_table = {}
        
        for k, v in self.table.items():
            new_key = tuple(k[i] for i in range(len(k)) if i != var_idx)
            new_table[new_key] = new_table.get(new_key, 0.0) + v
            
        return Factor(new_vars, new_table)

    def normalize(self) -> 'Factor':
        """
        Normalizes table so values sum to 1.0.
        Complexity: O(size of table)
        """
        total = sum(self.table.values())
        if total == 0.0:
            return self
        new_table = {k: v / total for k, v in self.table.items()}
        return Factor(self.vars, new_table)


class BayesianNetwork:
    """
    Variables:
      - Storm (S)
      - Landslide (L) [depends on S]
      - RoadBlock (R) [depends on L]
      - PowerOutage (P) [depends on S]
    """
    def __init__(self):
        # Setup prior and conditional tables
        self.factors = [
            # P(S)
            Factor(["Storm"], {
                (True,): 0.20,
                (False,): 0.80
            }),
            # P(L | S)
            Factor(["Landslide", "Storm"], {
                # Order: Landslide, Storm
                (True, True): 0.80,
                (False, True): 0.20,
                (True, False): 0.10,
                (False, False): 0.90
            }),
            # P(R | L)
            Factor(["RoadBlock", "Landslide"], {
                (True, True): 0.95,
                (False, True): 0.05,
                (True, False): 0.15,
                (False, False): 0.85
            }),
            # P(P | S)
            Factor(["PowerOutage", "Storm"], {
                (True, True): 0.90,
                (False, True): 0.10,
                (True, False): 0.05,
                (False, False): 0.95
            })
        ]

    def variable_elimination(self, query_var: str, evidence: Dict[str, bool]) -> Dict[str, Any]:
        """
        Performs Variable Elimination to calculate P(query_var | evidence).
        Logs exact step-by-step factors, products, and sum-outs.
        """
        steps = []
        
        # 1. Initialize factors list
        current_factors = copy.deepcopy(self.factors)
        steps.append({
            "action": "Initialize factors",
            "details": f"Initial factors: {[str(f) for f in current_factors]}",
            "factors": [self._format_factor(f) for f in current_factors]
        })
        
        # 2. Apply evidence restrictions
        restricted_factors = []
        for f in current_factors:
            temp_f = f
            for ev_var, ev_val in evidence.items():
                if ev_var in temp_f.vars:
                    temp_f = temp_f.restrict(ev_var, ev_val)
            restricted_factors.append(temp_f)
            
        # Clean empty/trivial factors (e.g. size 1 with no vars)
        current_factors = [f for f in restricted_factors if len(f.vars) > 0]
        
        steps.append({
            "action": "Apply evidence",
            "details": f"Restricting variables matching evidence: {evidence}. Active factors: {[str(f) for f in current_factors]}",
            "factors": [self._format_factor(f) for f in current_factors]
        })
        
        # 3. Determine elimination order (all variables except query_var and evidence keys)
        all_vars = {"Storm", "Landslide", "RoadBlock", "PowerOutage"}
        elim_vars = all_vars - {query_var} - set(evidence.keys())
        # Sort elimination variables statically to ensure deterministic steps
        elim_order = sorted(list(elim_vars))
        
        steps.append({
            "action": "Determine elimination order",
            "details": f"Variables to sum out: {elim_order} (Query variable: {query_var})"
        })
        
        # 4. Eliminate variables one by one
        for var in elim_order:
            # Separate factors containing var
            factors_with_var = [f for f in current_factors if var in f.vars]
            factors_without_var = [f for f in current_factors if var not in f.vars]
            
            if not factors_with_var:
                continue
                
            steps.append({
                "action": f"Summing out '{var}'",
                "details": f"Factors containing '{var}': {[str(f) for f in factors_with_var]}"
            })
            
            # Multiply all factors containing var
            product = factors_with_var[0]
            for f in factors_with_var[1:]:
                product = product.multiply(f)
                
            # Sum out var
            summed = product.sum_out(var)
            
            current_factors = factors_without_var + [summed]
            
            steps.append({
                "action": f"Sum out '{var}' complete",
                "details": f"Multiplied factors and summed out '{var}'. Resulting factor: {str(summed)}",
                "factors": [self._format_factor(f) for f in current_factors]
            })
            
        # 5. Multiply remaining factors
        if len(current_factors) > 1:
            final_product = current_factors[0]
            for f in current_factors[1:]:
                final_product = final_product.multiply(f)
        else:
            final_product = current_factors[0]
            
        # 6. Normalize
        normalized_product = final_product.normalize()
        
        steps.append({
            "action": "Normalization",
            "details": f"Multiply final factors and normalize. Raw result: {final_product.table}. Normalized: {normalized_product.table}",
            "factors": [self._format_factor(normalized_product)]
        })
        
        # Parse final table
        result = {}
        for k, v in normalized_product.table.items():
            # If factor has multiple variables (should only have query_var now)
            # Find the state of query_var
            var_state = k[0] if k else True
            result[str(var_state)] = round(v, 4)
            
        return {
            "query": query_var,
            "evidence": evidence,
            "result": result,
            "steps": steps
        }

    def _format_factor(self, f: Factor) -> Dict[str, Any]:
        return {
            "vars": f.vars,
            "table": [
                {"assignment": {f.vars[i]: key[i] for i in range(len(f.vars))}, "prob": round(val, 4)}
                for key, val in f.table.items()
            ]
        }


# --- CO5: Sensor Fusion using Bayes Rule ---
def run_sensor_fusion(satellite_reading: str, ground_reading: str) -> Dict[str, Any]:
    """
    Combines noisy sensor outputs to estimate the probability that a road is blocked.
    Hypotheses: Blocked (B), Open (O)
    P(Blocked) prior = 0.15
    Sensors:
      - Satellite (S): P(S=Blocked | B) = 0.85, P(S=Blocked | O) = 0.10
      - Ground (G):    P(G=Blocked | B) = 0.90, P(G=Blocked | O) = 0.05
    Complexity: O(1)
    """
    prior_blocked = 0.15
    prior_open = 0.85
    
    # Satellite Likelihoods
    if satellite_reading == "Blocked":
        l_sat_blocked = 0.85
        l_sat_open = 0.10
    else:
        l_sat_blocked = 0.15
        l_sat_open = 0.90
        
    # Ground Likelihoods
    if ground_reading == "Blocked":
        l_gr_blocked = 0.90
        l_gr_open = 0.05
    else:
        l_gr_blocked = 0.10
        l_gr_open = 0.95
        
    # Joint Probabilities
    joint_blocked = prior_blocked * l_sat_blocked * l_gr_blocked
    joint_open = prior_open * l_sat_open * l_gr_open
    
    # Evidence (Total Probability)
    evidence = joint_blocked + joint_open
    
    # Posterior
    post_blocked = joint_blocked / evidence
    post_open = joint_open / evidence
    
    math_steps = [
        f"Prior Probabilities: P(Blocked) = {prior_blocked}, P(Open) = {prior_open}",
        f"Satellite Sensor Reading: '{satellite_reading}' => Likelihoods: P(Sat={satellite_reading} | Blocked) = {l_sat_blocked}, P(Sat={satellite_reading} | Open) = {l_sat_open}",
        f"Ground Sensor Reading: '{ground_reading}' => Likelihoods: P(Gr={ground_reading} | Blocked) = {l_gr_blocked}, P(Gr={ground_reading} | Open) = {l_gr_open}",
        f"Numerator (Blocked): Prior * Sat_L * Gr_L = {prior_blocked} * {l_sat_blocked} * {l_gr_blocked} = {round(joint_blocked, 6)}",
        f"Numerator (Open): Prior * Sat_L * Gr_L = {prior_open} * {l_sat_open} * {l_gr_open} = {round(joint_open, 6)}",
        f"Total Evidence (P_total): Numerator(Blocked) + Numerator(Open) = {round(evidence, 6)}",
        f"Posterior Probability P(Blocked | Sat, Gr) = {round(joint_blocked, 6)} / {round(evidence, 6)} = {round(post_blocked * 100, 2)}%"
    ]
    
    return {
        "posterior_blocked": round(post_blocked, 4),
        "posterior_open": round(post_open, 4),
        "math_steps": math_steps
    }


# --- CO5: Expected Utility Evaluation ---
def run_expected_utility(p_landslide: float) -> Dict[str, Any]:
    """
    Evaluates routing choice under risk:
    Route A (Risk Path): Base Cost = 2 hours. If landslide occurs (prob p), cost increases to 8 hours.
    Route B (Safe Path): Base Cost = 4 hours. No landslide risk.
    Utility Function: U(t) = -t (minimizing travel time is equivalent to maximizing utility)
    Complexity: O(1)
    """
    # Route A utility
    cost_a_clean = 2.0
    cost_a_blocked = 8.0
    u_a_clean = -cost_a_clean
    u_a_blocked = -cost_a_blocked
    
    eu_a = p_landslide * u_a_blocked + (1 - p_landslide) * u_a_clean
    
    # Route B utility
    cost_b = 4.0
    u_b = -cost_b
    eu_b = u_b # Since prob landslide on B is 0
    
    best_route = "Route A (Risky)" if eu_a > eu_b else "Route B (Safe)"
    
    math_steps = [
        f"Route A Utility under Landslide: U(Blocked) = {u_a_blocked} (Takes 8 hrs)",
        f"Route A Utility clear: U(Clear) = {u_a_clean} (Takes 2 hrs)",
        f"Expected Utility of Route A = P(Landslide) * U(Blocked) + (1 - P(Landslide)) * U(Clear)",
        f"EU(Route A) = {p_landslide} * ({u_a_blocked}) + {round(1 - p_landslide, 2)} * ({u_a_clean}) = {round(eu_a, 2)}",
        f"EU(Route B) = U(4 hrs) = {eu_b} (Landslide probability is 0%)",
        f"Comparison: EU(Route A) = {round(eu_a, 2)} vs EU(Route B) = {round(eu_b, 2)}",
        f"Decision: Select {best_route}."
    ]
    
    return {
        "eu_a": round(eu_a, 2),
        "eu_b": round(eu_b, 2),
        "best_route": best_route,
        "math_steps": math_steps
    }
