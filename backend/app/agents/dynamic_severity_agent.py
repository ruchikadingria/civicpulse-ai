from typing import List, Dict, Any, Tuple
from datetime import datetime, timezone

BASE_DANGER_SCORES = {
    "road_accident_collision": 78.0,
    "highway_emergency": 78.0,
    "open_manhole": 68.0,
    "drainage_overflow": 52.0,
    "fallen_tree": 48.0,
    "pothole": 42.0,
    "water_leak": 38.0,
    "garbage_overflow": 34.0,
    "street_light_defect": 30.0,
    "road_hazard": 40.0,
    "other": 25.0
}

RISK_WEIGHTS = {
    "emergency_medical_hazard": 30.0,
    "traffic_collision": 25.0,
    "electrical_hazard": 25.0,
    "vulnerable_population_impact": 20.0,
    "pedestrian_hazard": 16.0,
    "traffic_safety": 15.0,
    "public_health": 15.0,
    "sanitation_hazard": 14.0,
    "flooding": 14.0,
    "contamination": 12.0,
    "civic_obstruction": 10.0,
    "resource_wastage": 8.0,
    "public_safety": 8.0
}

WARD_VULNERABILITY_MULTIPLIERS = {
    "Ward-01": 1.15,  # Central CBD / High pedestrian density
    "Ward-02": 1.10,  # Civil Lines / Hospital zone
    "Ward-04": 1.12,  # Dense residential & school zone
    "Ward-05": 1.18,  # Major Metro Transit interchange
    "Ward-07": 1.10,  # Cyber City high-traffic corridor
    "MMR-Zone-04": 1.20,  # High-speed highway corridor (high fatality risk)
}

def calculate_dynamic_severity(
    issue_type: str,
    detected_risks: List[str],
    urgency_hint: str = "medium",
    reported_by_count: int = 1,
    ward_id: str = "Ward-01",
    has_photo_evidence: bool = False,
    vision_severity_boost: float = 0.0,
    escalation_level: int = 0
) -> Tuple[float, str, Dict[str, Any]]:
    """
    Agent 9: Dynamic Severity and Prioritization Agent
    Evaluates multi-criteria risk vectors:
    1. Base hazard danger score (25-78)
    2. Specific health/safety risk penalties (up to +35)
    3. Ward demographic & transit vulnerability multiplier (1.0x to 1.2x)
    4. Crowd duplicate reinforcement (+8 per unique report)
    5. Multimodal visual corroboration boost (0 to +25)
    6. Temporal night safety factor (e.g. unlit electrical hazard at night +10)
    7. Overdue escalation accelerator (+10 to +20)
    
    Returns:
    (clamped_score 0-100, severity_level, explainable_factor_breakdown)
    """
    # 1. Base Score
    base = BASE_DANGER_SCORES.get(issue_type.lower(), 35.0)

    # 2. Risk Factors
    risk_sum = 0.0
    for r in (detected_risks or []):
        risk_sum += RISK_WEIGHTS.get(r.lower(), 8.0)
    risk_points = min(35.0, risk_sum)

    # 3. Urgency Hint
    urgency_points = 0.0
    u_low = (urgency_hint or "medium").lower()
    if u_low == "critical":
        urgency_points = 20.0
    elif u_low == "high":
        urgency_points = 14.0
    elif u_low == "medium":
        urgency_points = 6.0

    # 4. Crowd Duplicate Reinforcement
    crowd_points = min(32.0, max(0, reported_by_count - 1) * 8.0)

    # 5. Multimodal Visual Evidence Corroboration
    visual_points = min(25.0, vision_severity_boost) if has_photo_evidence else 0.0

    # 6. Ward Vulnerability Multiplier
    vulnerability_factor = WARD_VULNERABILITY_MULTIPLIERS.get(ward_id, 1.0)

    # 7. Escalation Accelerator
    escalation_points = 12.0 * escalation_level

    # 8. Night / Temporal Urgency Factor
    now_hour = datetime.now(timezone.utc).hour
    # Night hours UTC+5:30 (around 8pm to 6am local time -> 14:30 to 00:30 UTC)
    is_night = (now_hour >= 14 or now_hour <= 1)
    temporal_night_points = 0.0
    if is_night and issue_type in ["open_manhole", "street_light_defect", "pothole", "road_accident_collision"]:
        temporal_night_points = 8.0

    raw_composite = (base + risk_points + urgency_points + crowd_points + visual_points + temporal_night_points + escalation_points) * vulnerability_factor
    final_score = round(max(5.0, min(100.0, raw_composite)), 1)

    if final_score >= 81.0:
        level = "CRITICAL"
    elif final_score >= 61.0:
        level = "HIGH"
    elif final_score >= 36.0:
        level = "MEDIUM"
    else:
        level = "LOW"

    breakdown = {
        "base_hazard_score": base,
        "risk_points": round(risk_points, 1),
        "urgency_bonus": urgency_points,
        "crowd_reinforcement": crowd_points,
        "visual_corroboration": round(visual_points, 1),
        "temporal_night_risk": temporal_night_points,
        "escalation_boost": escalation_points,
        "ward_vulnerability_multiplier": vulnerability_factor,
        "final_composite_score": final_score,
        "classification_level": level,
        "explainability": (
            f"Evaluated base hazard ({base}pts) + semantic risks (+{risk_points}pts) "
            f"+ crowd reinforcement (+{crowd_points}pts) + visual proof (+{visual_points}pts)"
            f" with {vulnerability_factor}x spatial vulnerability factor."
        )
    }

    return final_score, level, breakdown
