# CIVICPULSE AI — VIVA EXTENSION QUICK REFERENCE GUIDE
## Emergency 60-Minute Execution Protocol

This directory contains the ready-to-execute implementation blueprints for all FOUR genuine limitations identified in CivicPulse AI.

---

### Four Ready-to-Execute Options

| Option | Extension Feature | Target Agent & Main Files | Difficulty | Estimated Time | Demo Impact & Academic Strength |
|:---:|---|---|:---:|:---:|---|
| **1** | **Multilingual Complaint Understanding** | Agent 1 (`understanding_agent.py`, `ComplaintForm.tsx`) | **Low** | **25–35 min** | **High Visual Impact**: Live input in Hindi/Marathi/Hinglish directly resolves to standard PWD/Sanitation/Power taxonomies with live UI language pill. |
| **2** | **Semantic Duplicate Verification** | Agent 3 (`clustering_agent.py`, `pipeline.py`) | **Medium** | **20–30 min** | **High Algorithmic Depth**: Combines Haversine distance with textual Jaccard + Levenshtein similarity to prevent false merges of distinct nearby hazards. |
| **3** | **Multi-Department Cooperative Routing** | Agent 5 (`routing_agent.py`, `models.py`, `pipeline.py`) | **Medium-High** | **30–40 min** | **Strongest System Concept**: Multi-Agent Task Allocation (CMATA) allocating compound emergencies (e.g. tree on live wire) to Lead + Cooperating agencies. |
| **4** | **Location Provenance & Removing GPS Spoofing** | Agent 2 (`location_agent.py`, `ComplaintForm.tsx`) | **Low-Medium** | **20–30 min** | **Strong Data Ethics / Provenance**: Replaces silent Sector 14 fallback with explicit provenance fidelity (`GPS_HARDWARE`, `LANDMARK`, `ESTIMATED`). |

---

### Strategic Evaluation & Recommendations

#### 1. Which option is EASIEST to implement?
👉 **Option 1 (Multilingual Understanding)** or **Option 2 (Semantic Duplicate Verification)**.
- Both operate primarily inside a single Python agent file without requiring database schema adjustments.
- Both produce clear, instant before-and-after demonstration contrast.

#### 2. Which option is STRONGEST technically?
👉 **Option 3 (Multi-Department Cooperative Routing)** followed closely by **Option 2 (Semantic Duplicate Verification)**.
- Option 3 addresses the multi-agent systems concept of *Joint Responsibility and Distributed Task Allocation*. It proves that the student understands multi-agent coordination rather than isolated single-agent routing.
- Option 2 showcases algorithmic rigor in multi-criteria record linkage (Spatial $\times$ Semantic clustering).

#### 3. Which option has the HIGHEST implementation risk?
👉 **Option 3 (Multi-Department Cooperative Routing)**.
- Risk: In a rushed laboratory environment, extending the database model with new columns can cause SQLite schema migration friction if not handled carefully.
- *Mitigation already prepared:* Our blueprint stores cooperating departments as backward-compatible JSON properties, keeping `assigned_department` intact so no existing tables, views, or filters ever break!

#### 4. Which one is RECOMMENDED overall?
👉 **Option 1 (Multilingual Understanding)** if the examiner values Indian civic reality and real-world citizen accessibility.  
👉 **Option 2 (Semantic Duplicate Verification)** if the examiner focuses strictly on algorithms, NLP similarity metrics, and clustering precision.  
👉 **Option 3 (Cooperative Routing)** if the examiner specifically asks about Multi-Agent Systems (AAI).

---

### Examination Day Execution Protocol

When you enter `1`, `2`, `3`, or `4`:
1. The agent loads the corresponding blueprint (`OPTION_X.md`).
2. Applies the pre-written patches to the target backend and frontend files.
3. Runs the automated verification script.
4. Confirms that Vite and FastAPI hot-reload the changes with 0 errors.
5. Provides the exact demonstration steps and viva defense script.
