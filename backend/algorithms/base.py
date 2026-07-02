from dataclasses import dataclass, field
from typing import List, Dict, Any, Tuple, Optional

# --- CO1: PEAS (Performance, Environment, Actuators, Sensors) Model ---
@dataclass
class PEASDescription:
    performance_measure: str
    environment: str
    actuators: str
    sensors: str

def get_peas_description() -> PEASDescription:
    """
    Returns the PEAS specification of the Disaster Relief Resource Planner Agent.
    Complexity: O(1)
    """
    return PEASDescription(
        performance_measure="Total path cost minimized, resource supply match optimization, speed of allocation, zero constraint violations",
        environment="Grid network of disaster-affected regions, hazard warnings, route blockages, and resource warehouses",
        actuators="Dispatch trucks, deploy medical/rescue personnel, clear blocked roads, plan alternative routes",
        sensors="Satellite weather imagery, road status sensors, local emergency alerts, resource inventory counts"
    )

# --- CO1: State-Action-Transition-Cost Problem Formulation ---
@dataclass(frozen=True)
class State:
    """
    Represents the state of our agent in the disaster graph.
    """
    current_node: str

@dataclass(frozen=True)
class Action:
    """
    Represents an action: moving from one node to another.
    """
    target_node: str
    cost: float

@dataclass
class ProblemFormulation:
    """
    Details state-space representation, actions, transition models, and step costs.
    """
    initial_state: State
    goal_state: State
    
    def transition(self, state: State, action: Action) -> State:
        """
        Transition model: state + action -> new state.
        Complexity: O(1)
        """
        return State(current_node=action.target_node)
        
    def step_cost(self, state: State, action: Action) -> float:
        """
        Returns the step cost.
        Complexity: O(1)
        """
        return action.cost


# --- CO1: Graph Knowledge Representation Dataclasses ---
@dataclass
class Node:
    id: str
    label: str
    x: int
    y: int
    risk_level: str  # 'Low', 'Medium', 'High'

@dataclass
class Edge:
    source: str
    target: str
    cost: float
    blocked: bool = False

@dataclass
class GraphData:
    nodes: List[Node]
    edges: List[Edge]
