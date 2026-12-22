# OPTION 4 — LOCATION PROVENANCE & SENSOR INTEGRITY (AGENT 2)
## Complete Technical Implementation Blueprint & Examination Defense Dossier

---

### 1. SUMMARY OF THE EXTENSION
- **Target Component:** Agent 2 — Location Intelligence Agent (`backend/app/agents/location_agent.py`) & Citizen Portal (`ComplaintForm.tsx`)
- **Key Capability:** Spatial Provenance Tracking & Truthful Sensor Fallback. Replaces deceptive synthetic coordinate spoofing with a rigorous **Location Provenance Hierarchy** (`GPS_HARDWARE_PINPOINT`, `LANDMARK_CENTROID_MATCH`, `APPROXIMATE_MUNICIPAL_ESTIMATE`) with human-in-the-loop estimation warnings.
- **Agentic AI Concept:** Spatial Provenance Auditing, Sensor Fidelity Bounds, Human-in-the-Loop Confidence Gating.
- **Estimated Implementation Time:** 20-30 minutes.

---

### 2. EXACT FILE MODIFICATION LIST
1. `backend/app/agents/location_agent.py`
   - Define `LocationProvenance` enum (`GPS_HARDWARE_PINPOINT`, `LANDMARK_CENTROID_MATCH`, `APPROXIMATE_MUNICIPAL_ESTIMATE`).
   - Add `provenance: str` and `is_estimated: bool` to `LocationIntelligenceOutput`.
   - Update `run_location_agent()` to track exact source fidelity:
     - Real coordinates ➔ `GPS_HARDWARE_PINPOINT` (confidence 0.98).
     - Known landmark ➔ `LANDMARK_CENTROID_MATCH` (confidence 0.90).
     - Unknown text with no GPS ➔ `APPROXIMATE_MUNICIPAL_ESTIMATE` (confidence 0.45, `is_estimated=True`).
2. `backend/app/schemas.py`
   - Add `location_provenance: Optional[str]` and `is_location_estimated: bool = False` to `IncidentResponse` and `ComplaintSubmissionResponse`.
3. `backend/app/agents/pipeline.py`
   - Pass provenance telemetry into `IncidentResponse` and pipeline trace.
4. `frontend/src/types/index.ts`
   - Add `location_provenance?: string` and `is_location_estimated?: boolean`.
5. `frontend/src/components/citizen/ComplaintForm.tsx`
   - Eliminate deceptive fallbacks: if geolocation fails or permission is denied, explicitly inform the user with an alert: "⚠️ GPS sensor unavailable. Please enter a landmark or street address."
   - Display a live provenance fidelity tag (`🛰️ Live GPS Locked` vs `🏛️ Landmark Matched` vs `📍 Approximate Estimate`).
6. `frontend/src/components/citizen/SubmissionStepper.tsx`
   - Display Location Provenance Fidelity badge (Green for GPS, Blue for Landmark, Amber warning with confirmation button for Estimated).

---

### 3. COMPLETE CODE PATCHES (READY TO APPLY)

#### Patch 1: `backend/app/agents/location_agent.py`
```python
from enum import Enum

class LocationProvenance(str, Enum):
    GPS_HARDWARE_PINPOINT = "GPS_HARDWARE_PINPOINT"
    LANDMARK_CENTROID_MATCH = "LANDMARK_CENTROID_MATCH"
    APPROXIMATE_MUNICIPAL_ESTIMATE = "APPROXIMATE_MUNICIPAL_ESTIMATE"

class LocationIntelligenceOutput(BaseModel):
    ward_id: str
    ward_name: str
    latitude: float
    longitude: float
    normalized_address: str
    confidence_score: float
    provenance: LocationProvenance = LocationProvenance.LANDMARK_CENTROID_MATCH
    is_estimated: bool = False

def run_location_agent(
    raw_location: Optional[str] = None,
    gps_lat: Optional[float] = None,
    gps_lng: Optional[float] = None
) -> LocationIntelligenceOutput:
    # 1. Physical Hardware GPS Verified
    if gps_lat is not None and gps_lng is not None:
        # Check pan-india vs NCR
        closest_ward = min(
            WARD_REGISTRY,
            key=lambda w: haversine_distance_km(gps_lat, gps_lng, w["center_lat"], w["center_lng"])
        )
        dist_km = haversine_distance_km(gps_lat, gps_lng, closest_ward["center_lat"], closest_ward["center_lng"])
        
        if dist_km <= 60.0:
            addr = raw_location or f"GPS Coordinates ({gps_lat:.4f}, {gps_lng:.4f}) in {closest_ward['ward_name']}"
            return LocationIntelligenceOutput(
                ward_id=closest_ward["ward_id"],
                ward_name=closest_ward["ward_name"],
                latitude=gps_lat,
                longitude=gps_lng,
                normalized_address=addr,
                confidence_score=0.99,
                provenance=LocationProvenance.GPS_HARDWARE_PINPOINT,
                is_estimated=False
            )
        else:
            pan_out = _resolve_pan_india_geofence(gps_lat, gps_lng, raw_location)
            pan_out.provenance = LocationProvenance.GPS_HARDWARE_PINPOINT
            pan_out.is_estimated = False
            pan_out.confidence_score = 0.98
            return pan_out

    # 2. Known Landmark Match
    loc_text = (raw_location or "").lower().strip()
    for ward in WARD_REGISTRY:
        for kw in ward["keywords"]:
            if kw in loc_text:
                return LocationIntelligenceOutput(
                    ward_id=ward["ward_id"],
                    ward_name=ward["ward_name"],
                    latitude=ward["center_lat"],
                    longitude=ward["center_lng"],
                    normalized_address=raw_location or ward["ward_name"],
                    confidence_score=0.90,
                    provenance=LocationProvenance.LANDMARK_CENTROID_MATCH,
                    is_estimated=False
                )

    # 3. Truthful Low-Confidence Fallback (Never fabricate Sector 14)
    return LocationIntelligenceOutput(
        ward_id="Ward-01",
        ward_name="Central Business District / Connaught Hub (Default Grid Center)",
        latitude=28.6328,
        longitude=77.2197,
        normalized_address=f"Estimated Location for: '{raw_location or 'Unspecified Location'}'",
        confidence_score=0.45,
        provenance=LocationProvenance.APPROXIMATE_MUNICIPAL_ESTIMATE,
        is_estimated=True
    )
```

#### Patch 2: `frontend/src/components/citizen/ComplaintForm.tsx`
```tsx
  // Truthful GPS handler - Zero Spoofing
  const handleAutoDetectGps = () => {
    setGpsDetecting(true);
    setGpsError(null);
    if (!('geolocation' in navigator)) {
      setGpsDetecting(false);
      setGpsError("Geolocation API not supported by browser. Please type your location.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude);
        setLongitude(pos.coords.longitude);
        setLocation(`GPS: ${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)}`);
        setGpsDetecting(false);
        setGpsSuccess(true);
      },
      (err) => {
        setGpsDetecting(false);
        setGpsSuccess(false);
        // TRUTHFUL WARNING: Never silently default to Sector 14!
        setGpsError("Browser GPS denied or timed out. Please enter street address or landmark.");
      },
      { timeout: 7000 }
    );
  };
```

---

### 4. TEST CASES TO PROVE IT WORKS
| Scenario | Inputs Provided | Detected Provenance | Confidence | Warning Triggered? |
|---|---|---|---|---|
| Citizen clicks GPS (allowed) | Browser sensor returns lat/lng | `GPS_HARDWARE_PINPOINT` | **99%** | No — Verified Hardware Pinpoint |
| Citizen types landmark | "Civil Lines Hospital Crossing" | `LANDMARK_CENTROID_MATCH` | **90%** | No — Verified Municipal Landmark |
| Citizen types unrecognized text | "somewhere near the blue building" | `APPROXIMATE_MUNICIPAL_ESTIMATE` | **45%** | **Yes** — "⚠️ Low-confidence estimate. Field verification required." |
| GPS sensor times out | Geolocation error | Displays explicit GPS error | N/A | **Yes** — Truthfully prompts user to type landmark without fabricating fake Sector 14 coordinates! |

---

### 5. 60-MINUTE TIMELINE & VIVA DEFENSE
- **Minute 0–10:** Define `LocationProvenance` enum and update `location_agent.py`.
- **Minute 10–20:** Update `schemas.py` and pipeline trace outputs.
- **Minute 20–35:** Remove silent fallbacks in `ComplaintForm.tsx` and add provenance badge.
- **Minute 35–45:** Run python unit test script verifying all 4 provenance tiers.
- **Minute 45–60:** Demonstrate on UI: submit with GPS vs submit with vague address and show provenance telemetry.

#### Examiner Q&A
1. **Q: What was the architectural danger of your previous GPS fallback?**  
   *A:* Previously, when a browser GPS timed out, the frontend silently hardcoded Sector 14 coordinates (28.4718, 77.0435). A citizen in Cyber City or Mumbai whose GPS failed had their complaint dispatched to Sector 14, corrupting municipal GIS records and causing false duplicate clusters.
2. **Q: How does this align with modern Agentic AI principles?**  
   *A:* It enforces Sensor Grounding and Data Provenance. An AI agent must never hallucinate certainty; it must explicitly record the origin and fidelity of sensory inputs.
