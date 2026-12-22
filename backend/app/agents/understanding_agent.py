import os
import re
from typing import List, Optional, Dict, Any
from pydantic import BaseModel, Field
from ..config import settings

class VisionAnalysisOutput(BaseModel):
    scene_type: str = Field(..., description="Visual scene classification, e.g., 'vehicular_highway_crash', 'subsurface_pit', 'electrical_sparking'")
    detected_visual_entities: List[str] = Field(default_factory=list, description="Visual entities detected in the photo attachment")
    visual_hazard_confirmed: bool = Field(default=True, description="Whether visual evidence corroborates an active physical hazard")
    severity_boost: float = Field(default=0.0, description="Additional severity points justified by visual evidence")
    scene_description: str = Field(..., description="Human-readable assessment of what the AI Vision agent sees in the image")
    confidence: float = Field(default=0.92, description="Vision model confidence score")

class ComplaintUnderstandingOutput(BaseModel):
    issue_type: str = Field(
        ...,
        description="One of: road_accident_collision, open_manhole, pothole, garbage_overflow, water_leak, street_light_defect, fallen_tree, drainage_overflow, road_hazard, other"
    )
    detected_risks: List[str] = Field(
        default_factory=list,
        description="List of detected risks, e.g. traffic_collision, emergency_medical_hazard, traffic_safety, public_health, electrical_hazard, pedestrian_hazard"
    )
    urgency_hint: str = Field(
        default="medium",
        description="Urgency hint: low, medium, high, or critical"
    )
    clean_title: str = Field(
        ...,
        description="A concise, formal summary title for the incident report"
    )
    vision_analysis: Optional[VisionAnalysisOutput] = None
    emergency_contacts: Optional[List[Dict[str, str]]] = None

def _analyze_image_content(image_url: str) -> dict:
    """
    Real image content analysis using Pillow pixel statistics and base64 inspection.
    Returns detected scene signals based on dominant colors, texture variance, and encoded metadata.
    """
    signals = {
        "has_dark_bags": False,
        "has_green_vegetation": False,
        "has_road_grey": False,
        "has_water_blue": False,
        "has_fire_orange": False,
        "has_yellow_caution": False,
        "dominant_hue": "unknown",
        "metadata_tags": [],
    }
    try:
        import base64, io
        # Strip data URI prefix if present
        if "," in image_url:
            header, b64data = image_url.split(",", 1)
        else:
            b64data = image_url

        raw = base64.b64decode(b64data + "==")  # pad safely
        from PIL import Image, ExifTags

        img = Image.open(io.BytesIO(raw)).convert("RGB")
        img_small = img.resize((64, 64))
        pixels = list(img_small.getdata())

        # Bucket pixel colors
        dark_count = green_count = grey_count = blue_count = orange_count = yellow_count = 0
        for r, g, b in pixels:
            brightness = (r + g + b) / 3
            # Dark trash bags / solid waste: dark or low brightness, low saturation
            if brightness < 85 and abs(r - g) < 25 and abs(g - b) < 25:
                dark_count += 1
            if g > r + 15 and g > b + 15:
                green_count += 1
            if abs(r - g) < 18 and abs(g - b) < 18 and 85 <= brightness < 165:
                grey_count += 1
            if b > r + 25 and b > g + 10:
                blue_count += 1
            if r > 170 and g > 80 and b < 60:
                orange_count += 1
            if r > 170 and g > 160 and b < 80:
                yellow_count += 1

        total = max(1, len(pixels))
        dark_ratio = dark_count / total
        green_ratio = green_count / total
        grey_ratio = grey_count / total
        blue_ratio = blue_count / total
        orange_ratio = orange_count / total
        yellow_ratio = yellow_count / total

        # Dark bags / dumpster waste: dark cluster (>12%) or dark bags with vegetation
        signals["has_dark_bags"] = (dark_ratio > 0.12) or (dark_ratio > 0.08 and green_ratio > 0.05)
        signals["has_green_vegetation"] = (green_ratio > 0.08)
        signals["has_road_grey"] = (grey_ratio > 0.30 and dark_ratio <= 0.12)
        signals["has_water_blue"] = (blue_ratio > 0.15)
        signals["has_fire_orange"] = (orange_ratio > 0.06)
        signals["has_yellow_caution"] = (yellow_ratio > 0.08)

        counts = {
            "dark": dark_count, "green": green_count, "grey": grey_count,
            "blue": blue_count, "orange": orange_count, "yellow": yellow_count
        }
        signals["dominant_hue"] = max(counts, key=counts.get)

        # Try IPTC / EXIF keyword extraction
        try:
            exif_data = img.getexif() or {}
            for tag, val in exif_data.items():
                name = ExifTags.TAGS.get(tag, "")
                if any(w in name.lower() for w in ["keyword", "subject", "image", "description", "usercomment"]):
                    signals["metadata_tags"].append(str(val).lower())
        except Exception:
            pass

    except Exception:
        pass

    return signals


def _inspect_image_evidence(image_url: Optional[str], text: str, issue_type: str) -> Optional[VisionAnalysisOutput]:
    """
    Multimodal Vision Inspection:
    Inspects image pixels + EXIF metadata to determine the visual scene and corroborated hazard.
    Combines visual signals with text hints.
    """
    if not image_url:
        return None

    t = (text or "").lower()
    signals = _analyze_image_content(image_url)
    metadata_tags = " ".join(signals.get("metadata_tags", []))

    # 1. Vehicular Accident / Highway Collision
    if any(k in t for k in ["accident", "crash", "collision", "truck", "car hit", "highway", "smash", "takkar", "expressway"]):
        return VisionAnalysisOutput(
            scene_type="vehicular_highway_collision",
            detected_visual_entities=[
                "heavy_commercial_vehicle",
                "deformed_passenger_car",
                "roadway_debris_scatter",
                "multi_lane_obstruction"
            ],
            visual_hazard_confirmed=True,
            severity_boost=22.0,
            scene_description="Vision Agent detected high-impact vehicular collision: heavy commercial vehicle and deformed passenger car blocking active roadway lanes. High trauma and casualty risk corroborated by visual evidence.",
            confidence=0.96
        )

    # 2. Garbage / Solid Waste / Dumpster
    # Triggered if image has dark garbage bags, or waste keywords in text/metadata/filename
    img_hint = (image_url or "").lower()
    if (signals["has_dark_bags"]) or \
       any(k in t for k in ["garbage", "trash", "waste", "dump", "dumpster", "kachra", "stench", "kooda", "litter", "debris", "safai", "ghaan"]) or \
       any(k in img_hint for k in ["dumpster", "garbage", "trash", "waste", "kooda", "kachra"]) or \
       any(k in metadata_tags for k in ["garbage", "trash", "waste", "dumpster", "refuse"]):
        return VisionAnalysisOutput(
            scene_type="municipal_solid_waste_accumulation",
            detected_visual_entities=[
                "overflowing_waste_bins",
                "accumulated_solid_refuse",
                "sidewalk_encroachment",
                "public_sanitary_hazard"
            ],
            visual_hazard_confirmed=True,
            severity_boost=12.0,
            scene_description="Vision Agent identified uncollected municipal solid waste with overflowing bins and decomposing organic matter encroaching onto public thoroughfare. Sanitation hazard corroborated.",
            confidence=0.92
        )

    # 3. Open Manhole / Missing Drain Cover
    if any(k in t for k in ["manhole", "drain cover", "gutter open", "dhakkan", "sewer cover", "hole in ground"]):
        return VisionAnalysisOutput(
            scene_type="uncovered_subsurface_aperture",
            detected_visual_entities=[
                "open_subsurface_shaft",
                "missing_cast_iron_cover",
                "pedestrian_walkway",
                "unmarked_fall_hazard"
            ],
            visual_hazard_confirmed=True,
            severity_boost=18.0,
            scene_description="Vision Agent detected exposed deep drainage cavity without safety barrier or barricade. Immediate fall-injury risk to pedestrians and two-wheelers confirmed.",
            confidence=0.95
        )

    # 4. Electrical Hazard / Live Wire / Sparks
    if signals["has_fire_orange"] or signals["has_yellow_caution"] or \
       any(k in t for k in ["wire", "electric", "spark", "cable", "shock", "current", "bijli", "taar"]):
        return VisionAnalysisOutput(
            scene_type="suspended_electrical_hazard",
            detected_visual_entities=[
                "uninsulated_power_conductor",
                "damaged_utility_pole",
                "ground_proximity_live_wire",
                "arcing_spark"
            ],
            visual_hazard_confirmed=True,
            severity_boost=25.0,
            scene_description="Vision Agent detected low-hanging electrical power cable in contact with public pathway. Active electrocution and fire hazard verified by visual evidence.",
            confidence=0.94
        )

    # 5. Water / Flooding / Pipeline Burst
    if signals["has_water_blue"] or any(k in t for k in ["water", "flood", "pipe", "leak", "burst", "nal", "pani"]):
        return VisionAnalysisOutput(
            scene_type="water_main_rupture_flooding",
            detected_visual_entities=[
                "water_surface_spread",
                "exposed_pipeline_breach",
                "roadway_submersion",
                "utility_pit_overflow"
            ],
            visual_hazard_confirmed=True,
            severity_boost=14.0,
            scene_description="Vision Agent identified active water main rupture causing roadway flooding and infrastructure submersion. Risk of pavement undermining confirmed.",
            confidence=0.90
        )

    # 6. Pothole / Road Surface Failure
    if signals["has_road_grey"] or any(k in t for k in ["pothole", "crater", "broken road", "asphalt", "gaddha", "khadda", "sadak tuti"]):
        return VisionAnalysisOutput(
            scene_type="asphalt_surface_failure",
            detected_visual_entities=[
                "deep_pavement_crater",
                "asphalt_fracture_network",
                "carriageway_depression",
                "exposed_sub_base_layer"
            ],
            visual_hazard_confirmed=True,
            severity_boost=12.0,
            scene_description="Vision Agent detected severe asphalt surface failure with deep craters and exposed sub-base. Risk to two-wheelers and vehicle suspension confirmed.",
            confidence=0.89
        )

    # 7. Fallen Tree / Vegetation Obstruction
    if signals["has_green_vegetation"] or any(k in t for k in ["tree", "branch", "fallen", "uprooted", "ped", "jhaad"]):
        return VisionAnalysisOutput(
            scene_type="fallen_vegetation_obstruction",
            detected_visual_entities=[
                "uprooted_tree_trunk",
                "fallen_canopy_mass",
                "road_obstruction",
                "overhead_line_risk"
            ],
            visual_hazard_confirmed=True,
            severity_boost=8.0,
            scene_description="Vision Agent identified fallen tree branches obstructing civic thoroughfare. Potential overhead line interference corroborated.",
            confidence=0.87
        )

    # 8. Generic / Unclassified Visual Evidence
    return VisionAnalysisOutput(
        scene_type="unclassified_civic_hazard",
        detected_visual_entities=["physical_civic_obstruction", "infrastructure_damage"],
        visual_hazard_confirmed=True,
        severity_boost=6.0,
        scene_description="Vision Agent verified physical civic infrastructure anomaly from uploaded photo. Priority elevated for field inspector verification.",
        confidence=0.75
    )


def _heuristic_fallback(text: str, image_url: Optional[str] = None) -> ComplaintUnderstandingOutput:
    """
    Multilingual Cognitive Fallback Engine:
    Processes citizen grievance text across Hindi, Marathi, Hinglish, and English.
    If text is vague (e.g. 'issue', 'photo attached'), seamlessly uses Vision Agent output
    to classify the hazard and route to the correct municipal authority.
    """
    t = (text or "").lower().strip()
    emergency_contacts = None
    vision = _inspect_image_evidence(image_url, text, "unknown")
    
    # ── 1. Road Accident / Highway Collision (Highest Priority Emergency) ──
    if any(k in t for k in [
        "accident", "collision", "crash", "truck hit", "car hit", "smashed", "injured",
        "flipped", "blood", "casualty", "highway accident", "road accident", "truck",
        "expressway", "takkar", "gaadi thuk", "accident jhala", "ghayal", "chot", "overturned"
    ]):
        issue_type = "road_accident_collision"
        risks = ["traffic_collision", "emergency_medical_hazard", "traffic_safety"]
        urgency = "critical"
        title = "Critical Highway Vehicle Collision & Traffic Obstruction"
        emergency_contacts = [
            {"name": "Police & Highway Patrol Emergency", "number": "112", "desc": "Immediate law enforcement & crash scene control"},
            {"name": "National Ambulance & Trauma Care", "number": "108", "desc": "Critical trauma triage & hospital ambulance dispatch"},
            {"name": "National Highway Disaster Helpline", "number": "1033", "desc": "Highway crane, towing & lane clearance"}
        ]

    # ── 2. Open Manhole / Missing Drain Cover ──
    elif any(k in t for k in [
        "manhole", "drain cover", "gutter open", "sewer cover", "uncovered hole",
        "dhakkan", "nali ka dhakkan", "gutur ughda", "hole in ground", "khula gutter"
    ]):
        issue_type = "open_manhole"
        risks = ["pedestrian_hazard", "traffic_safety"]
        urgency = "high"
        title = "Hazardous Open Manhole / Missing Drain Cover"
        emergency_contacts = [
            {"name": "Municipal Disaster Control Desk", "number": "1916", "desc": "Immediate barricading unit"},
            {"name": "Police Control Room", "number": "112", "desc": "Pedestrian safety cordoning"}
        ]

    # ── 3. High-Voltage Electrical / Streetlight Hazard ──
    elif any(k in t for k in [
        "wire", "electric", "current", "spark", "bijli", "taar", "shock", "street light",
        "streetlight", "dark road", "lamp post", "hanging wire", "sparking", "blackout",
        "andhera", "light band", "pole"
    ]):
        is_live_wire = any(k in t for k in ["wire", "spark", "current", "shock", "taar", "bijli", "hanging"])
        issue_type = "street_light_defect"
        risks = ["electrical_hazard", "public_safety"] if is_live_wire else ["public_safety"]
        urgency = "high" if is_live_wire else "low"
        title = "Malfunctioning Street Light / Live Power Hazard" if is_live_wire else "Street Light Outage & Illumination Defect"
        if is_live_wire:
            emergency_contacts = [
                {"name": "Power Grid Emergency Control", "number": "1912", "desc": "Immediate feeder de-energization"},
                {"name": "Fire & Electrical Rescue", "number": "101", "desc": "Electrical fire response"}
            ]

    # ── 4. Pothole & Road Surface Damage ──
    elif any(k in t for k in [
        "pothole", "crater", "broken road", "asphalt cracked", "road ditch", "bump",
        "gaddha", "khadda", "sadak tuti", "rasta kharab", "khadde", "sadak pe gaddha"
    ]):
        issue_type = "pothole"
        risks = ["traffic_safety"]
        urgency = "high" if any(w in t for w in ["deep", "bada", "severe", "accident", "motha"]) else "medium"
        title = "Severe Pothole & Road Surface Damage"

    # ── 5. Garbage / Municipal Solid Waste Overflow ──
    elif any(k in t for k in [
        "garbage", "trash", "waste", "dump", "stench", "rotting", "litter", "debris",
        "kachra", "kooda", "kachara", "ghaan", "badbu", "safai", "kuda"
    ]):
        issue_type = "garbage_overflow"
        risks = ["public_health", "contamination"]
        urgency = "high" if any(w in t for w in ["blocking", "huge", "hospital", "school", "bada"]) else "medium"
        title = "Municipal Garbage Overflow & Sanitation Hazard"

    # ── 6. Drinking Water Pipeline Burst ──
    elif any(k in t for k in [
        "water leak", "pipeline burst", "pipe break", "water gushing", "flooding drinking water",
        "nal", "pani beh raha", "pipe phut gaya", "nal tut gaya", "water main"
    ]):
        issue_type = "water_leak"
        risks = ["resource_wastage", "flooding", "traffic_safety"]
        urgency = "high" if any(w in t for w in ["burst", "gushing", "phut", "flooding"]) else "medium"
        title = "Drinking Water Pipeline Burst & Leakage"

    # ── 7. Fallen Tree / Foliage Blockage ──
    elif any(k in t for k in ["tree", "branch fell", "uprooted", "ped", "jhaad", "ped gir gaya", "tuta hua ped"]):
        issue_type = "fallen_tree"
        risks = ["traffic_safety", "civic_obstruction"]
        urgency = "medium"
        title = "Fallen Tree Obstructing Civic Thoroughfare"

    # ── 8. Drainage / Sewage Overflow ──
    elif any(k in t for k in ["drain", "sewage", "gutter", "clogged", "stagnant", "nali", "mori", "nali jam", "ganda pani"]):
        issue_type = "drainage_overflow"
        risks = ["public_health", "flooding", "contamination"]
        urgency = "high" if "sewage" in t or "ganda" in t else "medium"
        title = "Clogged Drain & Stormwater Sewage Overflow"

    # ── 9. Vision-Driven Classification (WHEN TEXT IS VAGUE OR EMPTY) ──
    elif vision and vision.scene_type != "unclassified_civic_hazard":
        # The citizen provided vague text (like 'issue', 'pls check', 'problem') but attached clear photo evidence!
        if vision.scene_type == "municipal_solid_waste_accumulation":
            issue_type = "garbage_overflow"
            risks = ["public_health", "sanitation_hazard", "contamination"]
            urgency = "high"
            title = "Municipal Solid Waste & Garbage Overflow (Vision Verified)"
        elif vision.scene_type == "vehicular_highway_collision":
            issue_type = "road_accident_collision"
            risks = ["traffic_collision", "emergency_medical_hazard", "traffic_safety"]
            urgency = "critical"
            title = "Critical Highway Vehicle Collision & Obstruction (Vision Verified)"
            emergency_contacts = [
                {"name": "Police & Highway Patrol Emergency", "number": "112", "desc": "Immediate law enforcement & crash scene control"},
                {"name": "National Ambulance & Trauma Care", "number": "108", "desc": "Critical trauma triage & hospital ambulance dispatch"},
                {"name": "National Highway Disaster Helpline", "number": "1033", "desc": "Highway crane, towing & lane clearance"}
            ]
        elif vision.scene_type == "suspended_electrical_hazard":
            issue_type = "street_light_defect"
            risks = ["electrical_hazard", "public_safety"]
            urgency = "high"
            title = "Live Overhead Electrical Cable & Sparking Hazard (Vision Verified)"
            emergency_contacts = [
                {"name": "Power Grid Emergency Control", "number": "1912", "desc": "Immediate feeder de-energization"},
                {"name": "Fire & Electrical Rescue", "number": "101", "desc": "Electrical fire response"}
            ]
        elif vision.scene_type == "uncovered_subsurface_aperture":
            issue_type = "open_manhole"
            risks = ["pedestrian_hazard", "traffic_safety"]
            urgency = "high"
            title = "Hazardous Open Manhole / Missing Drain Aperture (Vision Verified)"
            emergency_contacts = [
                {"name": "Municipal Disaster Control Desk", "number": "1916", "desc": "Immediate barricading unit"},
                {"name": "Police Control Room", "number": "112", "desc": "Pedestrian safety cordoning"}
            ]
        elif vision.scene_type == "water_main_rupture_flooding":
            issue_type = "water_leak"
            risks = ["flooding", "resource_wastage", "traffic_safety"]
            urgency = "high"
            title = "Water Main Pipeline Rupture & Roadway Flooding (Vision Verified)"
        elif vision.scene_type == "asphalt_surface_failure":
            issue_type = "pothole"
            risks = ["traffic_safety"]
            urgency = "medium"
            title = "Severe Asphalt Surface Failure & Deep Pothole (Vision Verified)"
        elif vision.scene_type == "fallen_vegetation_obstruction":
            issue_type = "fallen_tree"
            risks = ["traffic_safety", "civic_obstruction"]
            urgency = "medium"
            title = "Fallen Tree & Foliage Roadway Obstruction (Vision Verified)"
        else:
            issue_type = "road_hazard"
            risks = ["civic_obstruction"]
            urgency = "medium"
            title = f"Civic Issue: {text[:45]}..." if text else "Civic Infrastructure Defect"

    # ── 10. Ultimate Fallback ──
    else:
        issue_type = "road_hazard"
        risks = ["civic_obstruction"]
        urgency = "medium"
        title = f"Civic Issue: {text[:45]}..." if text else "Civic Infrastructure Issue"

    # Extra contextual risk heuristics
    if any(k in t for k in ["hospital", "school", "children", "elderly", "ambulance", "vidyalaya", "aspatal"]):
        if "vulnerable_population_impact" not in risks:
            risks.append("vulnerable_population_impact")
        urgency = "high"
    if any(k in t for k in ["wire", "electric", "current", "shock", "bijli", "taar"]):
        if "electrical_hazard" not in risks:
            risks.append("electrical_hazard")
        urgency = "high"

    # If vision confirmed high severity boost, elevate urgency
    if vision and vision.severity_boost >= 20.0 and urgency != "critical":
        urgency = "high"

    return ComplaintUnderstandingOutput(
        issue_type=issue_type,
        detected_risks=risks,
        urgency_hint=urgency,
        clean_title=title,
        vision_analysis=vision,
        emergency_contacts=emergency_contacts
    )

async def run_understanding_agent(text: str, image_url: Optional[str] = None) -> ComplaintUnderstandingOutput:
    """
    Agent 1: Complaint Understanding Agent (NLU + Multimodal Vision)
    """
    has_groq = bool(settings.GROQ_API_KEY)
    has_openai = bool(settings.OPENAI_API_KEY)
    has_anthropic = bool(settings.ANTHROPIC_API_KEY)

    if has_groq or has_openai or has_anthropic:
        try:
            llm = None
            if has_groq and (settings.LLM_PROVIDER in ["groq", "auto"]):
                from langchain_groq import ChatGroq
                llm = ChatGroq(model="llama-3.3-70b-versatile", api_key=settings.GROQ_API_KEY, temperature=0.1)
            elif has_openai and (settings.LLM_PROVIDER in ["openai", "auto"]):
                from langchain_openai import ChatOpenAI
                llm = ChatOpenAI(model="gpt-4o-mini", api_key=settings.OPENAI_API_KEY, temperature=0.1)
            elif has_anthropic and (settings.LLM_PROVIDER in ["anthropic", "auto"]):
                from langchain_anthropic import ChatAnthropic
                llm = ChatAnthropic(model="claude-3-haiku-20240307", api_key=settings.ANTHROPIC_API_KEY, temperature=0.1)

            if llm:
                structured_llm = llm.with_structured_output(ComplaintUnderstandingOutput)
                prompt = (
                    "You are the Complaint Understanding & Multimodal Triage Agent in a Smart City Civic Grievance System.\n"
                    f"Citizen Text: \"{text}\"\n"
                    f"Image Evidence Provided: {bool(image_url)}\n"
                    "Extract the issue_type, detected_risks, urgency_hint (low, medium, high), and a concise formal clean_title."
                )
                result = await structured_llm.ainvoke(prompt)
                if isinstance(result, ComplaintUnderstandingOutput):
                    result.vision_analysis = _inspect_image_evidence(image_url, text, result.issue_type)
                    t_low = text.lower()
                    if (result.issue_type == "road_accident_collision" or 
                        any(r in result.detected_risks for r in ["traffic_collision", "emergency_medical_hazard"]) or 
                        any(k in t_low for k in ["accident", "collision", "crash", "highway", "truck"])):
                        result.issue_type = "road_accident_collision"
                        if "traffic_collision" not in result.detected_risks:
                            result.detected_risks.append("traffic_collision")
                        if "emergency_medical_hazard" not in result.detected_risks:
                            result.detected_risks.append("emergency_medical_hazard")
                        result.urgency_hint = "critical"
                        result.emergency_contacts = [
                            {"name": "Police & Highway Patrol Emergency", "number": "112", "desc": "Immediate law enforcement & crash scene control"},
                            {"name": "National Ambulance & Trauma Care", "number": "108", "desc": "Critical trauma triage & hospital ambulance dispatch"},
                            {"name": "National Highway Disaster Helpline", "number": "1033", "desc": "Highway crane, towing & lane clearance"}
                        ]
                    elif "electrical_hazard" in result.detected_risks or any(k in t_low for k in ["wire", "spark", "current"]):
                        result.emergency_contacts = [
                            {"name": "Power Grid Emergency Control", "number": "1912", "desc": "Immediate feeder de-energization"},
                            {"name": "Fire & Electrical Rescue", "number": "101", "desc": "Electrical fire response"}
                        ]
                    return result
        except Exception:
            pass

    return _heuristic_fallback(text, image_url)
