# OPTION 3 — MULTI-DEPARTMENT COOPERATIVE ROUTING (AGENT 5)
## Complete Technical Implementation Blueprint & Examination Defense Dossier

---

### 1. SUMMARY OF THE EXTENSION
- **Target Component:** Agent 5 — Department Routing Agent (`backend/app/agents/routing_agent.py`)
- **Key Capability:** Cooperative Multi-Agent Task Allocation (CMATA). Resolves cross-disciplinary civic emergencies by assigning a **Lead / Primary Department** and **Cooperating Departments** with allocated sub-tasks, breaking the single-department bottleneck.
- **Agentic AI Concept:** Multi-Agent Joint Responsibility, Hierarchical Task Decomposition, Distributed Civic Jurisdictions.
- **Estimated Implementation Time:** 30-40 minutes.

---

### 2. EXACT FILE MODIFICATION LIST
1. `backend/app/agents/routing_agent.py`
   - Define `CooperativeRoutingOutput(BaseModel)` with:
     - `primary_department: str`
     - `cooperating_departments: List[str]`
     - `department_tasks: Dict[str, str]`
     - `coordination_protocol: str`
   - Implement `route_cooperative_departments(issue_type: str, detected_risks: List[str], text: str) -> CooperativeRoutingOutput`.
2. `backend/app/models.py`
   - Add property helpers on `Incident`:
     - `cooperating_departments_json = Column(Text, default="[]")`
     - `department_tasks_json = Column(Text, default="{}")`
     - Existing `assigned_department` remains the Lead/Primary department string for 100% database & frontend backward compatibility!
3. `backend/app/schemas.py`
   - Add `cooperating_departments: List[str] = []` and `department_tasks: Dict[str, str] = {}` to `IncidentResponse` and `ComplaintSubmissionResponse`.
4. `backend/app/agents/pipeline.py`
   - Call `route_cooperative_departments()`. Store lead agency in `assigned_department`, and auxiliary agencies in `cooperating_departments_json`.
   - Pass cooperative structure to `IncidentResponse` and trace output.
5. `frontend/src/types/index.ts`
   - Add `cooperating_departments?: string[]` and `department_tasks?: Record<string, string>`.
6. `frontend/src/components/citizen/SubmissionStepper.tsx`
   - Render multi-department badges with dedicated sub-task callouts.
7. `frontend/src/components/dashboard/ResolutionModal.tsx`
   - Display inter-departmental cooperation matrix and assigned sub-tasks.

---

### 3. COMPLETE CODE PATCHES (READY TO APPLY)

#### Patch 1: `backend/app/agents/routing_agent.py`
```python
from typing import Dict, List, Optional
from pydantic import BaseModel, Field

class CooperativeRoutingOutput(BaseModel):
    primary_department: str = Field(..., description="Lead municipal authority with primary dispatch jurisdiction")
    cooperating_departments: List[str] = Field(default_factory=list, description="Auxiliary departments assigned sub-tasks")
    department_tasks: Dict[str, str] = Field(default_factory=dict, description="Specific action items per department")
    coordination_protocol: str = Field(default="STANDARD", description="PARALLEL_DISPATCH or SEQUENTIAL_HANDOFF")

def route_cooperative_departments(
    issue_type: str, 
    detected_risks: List[str] = None, 
    text: str = ""
) -> CooperativeRoutingOutput:
    """
    Agent 5: Cooperative Multi-Department Routing Node
    Allocates joint responsibility across municipal jurisdictions.
    """
    detected_risks = detected_risks or []
    t = text.lower()
    
    cooperating = []
    tasks = {}
    
    # CASE 1: Compound Electrical + Tree Fall / Road Hazard
    if ("electrical_hazard" in detected_risks or "wire" in t or "electric" in t) and ("tree" in t or "branch" in t or "road" in t or "fallen_tree" == issue_type):
        primary = "Power Utility Board"
        cooperating = ["Horticulture & Parks Wing", "Public Works Department (PWD)"]
        tasks = {
            "Power Utility Board": "Lead: Immediate 11kV feeder isolation and ground cable de-energization.",
            "Horticulture & Parks Wing": "Cooperating: Chainsaw clearing of branches tangled with electrical infrastructure.",
            "Public Works Department (PWD)": "Support: Removal of wood debris and road surface restoration."
        }
        return CooperativeRoutingOutput(
            primary_department=primary,
            cooperating_departments=cooperating,
            department_tasks=tasks,
            coordination_protocol="SEQUENTIAL_HANDOFF"
        )

    # CASE 2: High-Speed Vehicular Collision / Highway Emergency
    if issue_type == "road_accident_collision" or "traffic_collision" in detected_risks:
        primary = "Emergency Traffic & Highway Patrol"
        cooperating = ["Public Works Department (PWD)", "National Trauma Care Service"]
        tasks = {
            "Emergency Traffic & Highway Patrol": "Lead: Crash scene cordoning, traffic redirection, and perimeter safety.",
            "National Trauma Care Service": "Cooperating: Rapid ambulance triage and emergency medical extraction.",
            "Public Works Department (PWD)": "Support: Hydraulic crane vehicle towing and glass/fluid spill scrubbing."
        }
        return CooperativeRoutingOutput(
            primary_department=primary,
            cooperating_departments=cooperating,
            department_tasks=tasks,
            coordination_protocol="PARALLEL_DISPATCH"
        )

    # CASE 3: Sewage Main Burst Flooding Roadway
    if issue_type in ["water_leak", "drainage_overflow"] and ("road" in t or "traffic" in t or "pothole" in t):
        primary = "Water Supply & Sewerage Board"
        cooperating = ["Public Works Department (PWD)", "Municipal Sanitation Unit"]
        tasks = {
            "Water Supply & Sewerage Board": "Lead: Valve closure and pressurized pipeline welding.",
            "Municipal Sanitation Unit": "Cooperating: Sucking machine extraction of contaminated stagnant sewage.",
            "Public Works Department (PWD)": "Support: Temporary barricading of eroded road sub-base."
        }
        return CooperativeRoutingOutput(
            primary_department=primary,
            cooperating_departments=cooperating,
            department_tasks=tasks,
            coordination_protocol="PARALLEL_DISPATCH"
        )

    # DEFAULT SINGLE-AGENCY ROUTE
    primary = DEPARTMENT_ROUTING_MAP.get(issue_type.lower(), "Public Works Department (PWD)")
    tasks = {primary: f"Standard municipal resolution protocol for {issue_type}."}
    return CooperativeRoutingOutput(
        primary_department=primary,
        cooperating_departments=[],
        department_tasks=tasks,
        coordination_protocol="STANDARD"
    )
```

#### Patch 2: `backend/app/models.py`
```python
    # Add backward-compatible JSON column
    cooperating_departments_json = Column(Text, default="[]")
    department_tasks_json = Column(Text, default="{}")
    
    @property
    def cooperating_departments(self):
        try:
            return json.loads(self.cooperating_departments_json) if self.cooperating_departments_json else []
        except Exception:
            return []

    @property
    def department_tasks(self):
        try:
            return json.loads(self.department_tasks_json) if self.department_tasks_json else {}
        except Exception:
            return {}
```

---

### 4. TEST CASES TO PROVE IT WORKS
| Complaint Description | Primary Lead | Cooperating Agencies | Protocol | Sub-Tasks Assigned |
|---|---|---|---|---|
| "Fallen banyan tree snapped live electric wire blocking road" | **Power Utility Board** | Horticulture Wing, PWD | `SEQUENTIAL_HANDOFF` | Feeder isolation ➔ Tree cutting ➔ Asphalt clearance |
| "High-speed truck crash on expressway multiple injured" | **Emergency Traffic & Highway Patrol** | Trauma Care, PWD | `PARALLEL_DISPATCH` | Lane control + Trauma extraction + Towing/Scrubbing |
| "Broken water main pipe flooding road and eroding tarmac" | **Water Supply & Sewerage Board** | PWD, Sanitation Unit | `PARALLEL_DISPATCH` | Valve cut ➔ Sucking machine ➔ Sub-base patch |

---

### 5. 60-MINUTE TIMELINE & VIVA DEFENSE
- **Minute 0–15:** Implement `route_cooperative_departments()` and output schema in `routing_agent.py`.
- **Minute 15–25:** Update `Incident` model and `schemas.py` with backward-compatible properties.
- **Minute 25–40:** Integrate into `pipeline.py` and add multi-department badges to frontend stepper.
- **Minute 40–50:** Run automated test verifying compound incident allocations.
- **Minute 50–60:** Demonstrate on UI: submit "Fallen banyan tree snapped wire" and show multi-department breakdown.

#### Examiner Q&A
1. **Q: Why was single-department assignment a limitation?**  
   *A:* In real municipalities, hazardous incidents do not respect administrative boundaries. An electrical wire on a fallen tree requires both power de-energization and tree cutting. Routing only to one meant the second department never received a ticket.
2. **Q: Did extending this break your existing database or queue?**  
   *A:* No. We maintained `assigned_department` as the Lead Primary agency for 100% backward compatibility, while adding auxiliary `cooperating_departments` and sub-task contracts.
