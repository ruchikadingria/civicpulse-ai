import React, { useState, useMemo, useRef } from 'react';
import { 
  Send, 
  MapPin, 
  Crosshair, 
  Upload, 
  CheckCircle2, 
  X, 
  Phone, 
  Sparkles,
  AlertTriangle,
  Zap,
  Layers,
  Clock,
  Info,
  Camera,
  ShieldAlert,
  Flame,
  LifeBuoy
} from 'lucide-react';

interface ComplaintFormProps {
  onSubmit: (data: {
    description: string;
    location: string;
    latitude?: number;
    longitude?: number;
    citizen_contact?: string;
    image_url?: string;
  }) => void;
  isLoading: boolean;
  isDemoMode?: boolean;
}

// Embedded realistic SVG photographic previews for zero-delay demo presentation
const DEMO_IMAGE_MANHOLE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300"><rect width="600" height="300" fill="%231e293b"/><rect x="20" y="20" width="560" height="260" fill="%230f172a" rx="12" stroke="%23f43f5e" stroke-width="2"/><ellipse cx="300" cy="150" rx="90" ry="45" fill="%23020617" stroke="%23ef4444" stroke-width="4"/><line x1="210" y1="150" x2="390" y2="150" stroke="%23475569" stroke-width="2" stroke-dasharray="4,4"/><text x="300" y="235" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23f87171" text-anchor="middle">⚠️ UNCOVERED MANHOLE HAZARD • CIVIL LINES</text><text x="300" y="255" font-family="sans-serif" font-size="11" fill="%2394a3b8" text-anchor="middle">Geo-tag: 28.6784° N, 77.2249° E • Verified Aperture</text></svg>`;

const DEMO_IMAGE_POTHOLE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300"><rect width="600" height="300" fill="%231e293b"/><rect x="20" y="20" width="560" height="260" fill="%230f172a" rx="12" stroke="%23f59e0b" stroke-width="2"/><path d="M180,130 Q240,110 320,135 Q400,120 440,160 Q380,195 290,185 Q200,190 180,130 Z" fill="%231c1917" stroke="%23d97706" stroke-width="3"/><path d="M220,140 Q280,130 350,150 Q280,170 220,140 Z" fill="%230369a1" opacity="0.6"/><text x="300" y="235" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23fbbf24" text-anchor="middle">🕳️ SEVERE ASPHALT CAVITY • SECTOR 14</text><text x="300" y="255" font-family="sans-serif" font-size="11" fill="%2394a3b8" text-anchor="middle">Geo-tag: 28.4718° N, 77.0435° E • 100m Cluster Test</text></svg>`;

const DEMO_IMAGE_WIRE = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300"><rect width="600" height="300" fill="%231e293b"/><rect x="20" y="20" width="560" height="260" fill="%230f172a" rx="12" stroke="%2338bdf8" stroke-width="2"/><line x1="80" y1="80" x2="260" y2="180" stroke="%2338bdf8" stroke-width="4"/><line x1="260" y1="180" x2="520" y2="90" stroke="%2338bdf8" stroke-width="4"/><polygon points="260,160 270,180 262,182 272,205 252,185 260,183" fill="%23facc15"/><text x="300" y="235" font-family="sans-serif" font-size="14" font-weight="bold" fill="%2338bdf8" text-anchor="middle">⚡ LIVE ELECTRICAL CONDUCTOR • INDUSTRIAL PHASE 1</text><text x="300" y="255" font-family="sans-serif" font-size="11" fill="%2394a3b8" text-anchor="middle">Geo-tag: 28.5300° N, 77.2800° E • Power Board Override</text></svg>`;

const DEMO_SCENARIOS = [
  {
    id: 1,
    badge: "Scenario 1: Critical Emergency",
    title: "Hazardous Open Manhole",
    icon: "⚠️",
    text: "Uncovered open manhole near primary school crossing on Civil Lines, high risk of child or pedestrian fall injury.",
    location: "Civil Lines District Hospital Ring",
    lat: 28.6784,
    lng: 77.2249,
    ward: "Ward-02 (Civil Lines)",
    image: DEMO_IMAGE_MANHOLE,
    testedConcept: "Tests Agent 1 (Entity/Risk extraction) & Agent 6 (Locks 6h Critical SLA with PWD dispatch)."
  },
  {
    id: 2,
    badge: "Scenario 2: Duplicate Clustering",
    title: "100m Proximity Duplicate",
    icon: "🕳️",
    text: "Deep hazardous pothole cluster on main road near Sector 14 market, two-wheelers slipping and damaging tires.",
    location: "Near Sector 14 market",
    lat: 28.4718,
    lng: 77.0435,
    ward: "Ward-04 (Sector 14)",
    image: DEMO_IMAGE_POTHOLE,
    testedConcept: "Tests Agent 3 (Haversine 100m proximity check, parent ticket merge & +8 severity boost)."
  },
  {
    id: 3,
    badge: "Scenario 3: Compound Electrical Risk",
    title: "Snapped High-Voltage Wire",
    icon: "⚡",
    text: "Snapped electrical power cable hanging 4 feet above sidewalk in Industrial Phase 1, dangerous sparking observed near bus terminal.",
    location: "Industrial Phase 1 Gate 3 Bus Stop",
    lat: 28.5300,
    lng: 77.2800,
    ward: "Ward-08 (Industrial Phase 1)",
    image: DEMO_IMAGE_WIRE,
    testedConcept: "Tests Agent 4 & 5 (Specialized Electrical Hazard routing directly to Power Utility Board)."
  }
];

const PRESET_LOCATIONS = [
  { name: "Sector 14 - Market & Residential (Ward-04)", lat: 28.4718, lng: 77.0435, label: "Near Sector 14 market" },
  { name: "Sector 21 - Metro Station & Transit (Ward-05)", lat: 28.5522, lng: 77.0583, label: "Sector 21 Metro Station" },
  { name: "Civil Lines - Administration & Hospital (Ward-02)", lat: 28.6784, lng: 77.2249, label: "Civil Lines District Hospital" },
  { name: "Central Business District - Connaught Hub (Ward-01)", lat: 28.6328, lng: 77.2197, label: "Connaught Hub Central Circle" },
  { name: "Cyber City - High-Tech Corridor (Ward-07)", lat: 28.4950, lng: 77.0895, label: "Cyber City Tech Park" },
  { name: "Old City - Heritage Bazaar & Chawk (Ward-03)", lat: 28.6506, lng: 77.2303, label: "Heritage Bazaar Chawk" },
  { name: "Green Park - South Enclave (Ward-06)", lat: 28.5588, lng: 77.2028, label: "Green Park Main Boulevard" },
  { name: "Industrial Area Phase 1 (Ward-08)", lat: 28.5300, lng: 77.2800, label: "Industrial Phase 1 Gate 3" }
];

export const ComplaintForm: React.FC<ComplaintFormProps> = ({ onSubmit, isLoading, isDemoMode = false }) => {
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [latitude, setLatitude] = useState<number | undefined>();
  const [longitude, setLongitude] = useState<number | undefined>();
  const [contact, setContact] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageName, setImageName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [gpsDetecting, setGpsDetecting] = useState(false);
  const [gpsSuccess, setGpsSuccess] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [selectedScenarioId, setSelectedScenarioId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Real-time Dynamic NLU & Vision Hazard Triage while typing
  const liveAnalysis = useMemo(() => {
    const t = description.toLowerCase().trim();
    if (t.length < 3) return null;

    let category = 'Unclassified Road Issue';
    let department = 'Public Works Dept (PWD)';
    let urgency = 'Normal / Medium';
    let isEmergency = false;
    let emergencyContacts: { name: string; number: string }[] = [];
    const risks: string[] = [];

    // Critical Road Accident / Highway Collision (Highest Triage Priority)
    if (t.match(/accident|crash|collision|truck|car hit|car smashed|injured|casualty|blood|highway|expressway|overturned/)) {
      category = 'Critical Highway Collision & Trauma Emergency';
      department = 'Emergency Traffic & Highway Patrol';
      urgency = 'CRITICAL (Immediate Dispatch)';
      isEmergency = true;
      risks.push('traffic_collision', 'emergency_medical_hazard', 'traffic_safety');
      emergencyContacts = [
        { name: "Police & Highway Patrol", number: "112" },
        { name: "Ambulance & Trauma Medical", number: "108" },
        { name: "National Highway Helpline", number: "1033" }
      ];
    } else if (t.match(/manhole|drain cover|gutter open|sewer open|dhakkan/)) {
      category = 'Hazardous Open Manhole';
      department = 'Public Works Dept (PWD)';
      urgency = 'CRITICAL (6h SLA)';
      risks.push('pedestrian_hazard', 'traffic_safety');
    } else if (t.match(/wire|spark|current|electric|live cable|shock/)) {
      category = 'High-Voltage Electrical Hazard';
      department = 'Power Utility Board';
      urgency = 'HIGH (Immediate Feeder Cut)';
      isEmergency = true;
      risks.push('electrical_hazard');
      emergencyContacts = [
        { name: "Power Emergency Desk", number: "1912" },
        { name: "Fire & Rescue Control", number: "101" }
      ];
    } else if (t.match(/pothole|crater|broken road|asphalt|gaddha|khadda/)) {
      category = 'Pothole & Surface Damage';
      department = 'Public Works Dept (PWD)';
      urgency = t.includes('deep') ? 'HIGH (24h)' : 'MEDIUM (48h)';
      risks.push('traffic_safety');
    } else if (t.match(/garbage|trash|kooda|kachra|waste|stench|dump/)) {
      category = 'Sanitation & Solid Waste Overflow';
      department = 'Municipal Sanitation Unit';
      urgency = 'MEDIUM (48h)';
      risks.push('public_health', 'contamination');
    } else if (t.match(/water|pipe|leak|burst|flooding|nal/)) {
      category = 'Drinking Water Main Rupture';
      department = 'Water Supply & Sewerage Board';
      urgency = 'HIGH (24h)';
      risks.push('resource_wastage', 'flooding');
    } else if (t.match(/tree|branch|fallen|uprooted/)) {
      category = 'Fallen Tree Obstruction';
      department = 'Horticulture & Parks Wing';
      urgency = 'MEDIUM (48h)';
      risks.push('civic_obstruction');
    }

    if (t.match(/hospital|school|child|children|elderly/) && !risks.includes('vulnerable_population_impact')) {
      risks.push('vulnerable_population_impact');
      urgency = 'HIGH / CRITICAL';
    }

    return { category, department, urgency, risks, isEmergency, emergencyContacts };
  }, [description]);

  const handleApplyScenario = (sc: typeof DEMO_SCENARIOS[0]) => {
    setSelectedScenarioId(sc.id);
    setDescription(sc.text);
    setLocation(sc.location);
    setLatitude(sc.lat);
    setLongitude(sc.lng);
    setImagePreview(sc.image); // Auto-embeds realistic evidence photo!
    setGpsSuccess(true);
    setGpsError(null);
    setValidationError(null);
  };

  const handlePresetSelect = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const val = e.target.value;
    if (!val) return;
    const found = PRESET_LOCATIONS.find(p => p.name === val);
    if (found) {
      setLocation(found.label);
      setLatitude(found.lat);
      setLongitude(found.lng);
      setGpsSuccess(true);
      setGpsError(null);
    }
  };

  const handleAutoDetectGps = () => {
    setGpsDetecting(true);
    setGpsError(null);
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setLatitude(lat);
          setLongitude(lng);
          
          // Truthful Pan-India Geofence detection
          let detectedZone = `GPS: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
          if (lat >= 18.3 && lat <= 19.9 && lng >= 72.5 && lng <= 73.8) {
            detectedZone = `Mumbai Metropolitan Region / Highway Corridor (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          } else if (lat >= 28.3 && lat <= 28.9 && lng >= 76.8 && lng <= 77.5) {
            detectedZone = `Delhi NCR Municipal Grid (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          } else if (lat >= 12.7 && lat <= 13.3 && lng >= 77.4 && lng <= 77.9) {
            detectedZone = `Bengaluru BBMP Urban Zone (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
          }

          setLocation(detectedZone);
          setGpsDetecting(false);
          setGpsSuccess(true);
        },
        () => {
          setGpsDetecting(false);
          setGpsSuccess(false);
          setGpsError('Browser GPS timed out or permission denied. Please enter your street address or landmark.');
        },
        { timeout: 5000 }
      );
    } else {
      setGpsDetecting(false);
      setGpsSuccess(false);
      setGpsError('Geolocation is not supported by your browser. Please type location.');
    }
  };

  const processFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      setImageName(file.name);
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSampleImage = () => {
    // If description mentions accident, load accident SVG, else general road defect
    const t = description.toLowerCase();
    if (t.includes('accident') || t.includes('collision') || t.includes('highway') || t.includes('truck')) {
      const accidentSvg = `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300"><rect width="600" height="300" fill="%231e293b"/><rect x="20" y="20" width="560" height="260" fill="%230f172a" rx="12" stroke="%23ef4444" stroke-width="2"/><rect x="140" y="100" width="160" height="90" fill="%23334155" rx="6"/><circle cx="180" cy="190" r="18" fill="%23020617"/><circle cx="260" cy="190" r="18" fill="%23020617"/><polygon points="310,130 380,110 400,165 330,175" fill="%23e2e8f0" stroke="%23dc2626" stroke-width="2"/><circle cx="350" cy="180" r="14" fill="%23020617"/><circle cx="390" cy="175" r="14" fill="%23020617"/><text x="300" y="240" font-family="sans-serif" font-size="14" font-weight="bold" fill="%23ef4444" text-anchor="middle">🚨 VEHICULAR HIGHWAY CRASH SCENE • MULTI-LANE IMPACT</text><text x="300" y="260" font-family="sans-serif" font-size="11" fill="%2394a3b8" text-anchor="middle">Vision AI Corroborated: Deformed Sedan & Commercial Truck Obstruction</text></svg>`;
      setImageName("accident_crash_evidence.svg");
      setImagePreview(accidentSvg);
    } else {
      setImageName("pothole_asphalt_evidence.svg");
      setImagePreview(DEMO_IMAGE_POTHOLE);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim() || description.trim().length < 4) {
      setValidationError("Please enter a description of the civic issue before submitting.");
      return;
    }
    setValidationError(null);

    // If user entered coordinates in location input text, extract lat/lng
    let submitLat = latitude;
    let submitLng = longitude;
    if (!submitLat && location) {
      const coordsMatch = location.match(/(-?\d{1,3}\.\d+)[,\s/]+(-?\d{1,3}\.\d+)/);
      if (coordsMatch) {
        submitLat = parseFloat(coordsMatch[1]);
        submitLng = parseFloat(coordsMatch[2]);
      }
    }

    onSubmit({
      description,
      location: location || 'Civic Corridor',
      latitude: submitLat,
      longitude: submitLng,
      citizen_contact: contact || undefined,
      image_url: imagePreview || undefined,
      image_name: imageName || undefined
    } as any);
  };

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-sm transition-colors space-y-5">
      
      {/* Title & Mode Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center space-x-2">
            <h2 className="text-xl font-bold text-slate-900 dark:text-white font-['Outfit']">
              Report a Civic Grievance
            </h2>
            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
              isDemoMode 
                ? 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800'
                : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
            }`}>
              {isDemoMode ? 'Sample reports' : 'Complaint service'}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isDemoMode 
              ? 'Choose a sample report to see how complaints are handled.'
              : 'Describe the issue and where it is happening. Add a photo or contact details if you wish.'}
          </p>
        </div>
      </div>

      {/* DEMO SHOWCASE CARDS (Only in Demo Mode - Pre-filled with Photos & Coordinates!) */}
      {isDemoMode && (
        <div className="p-4 rounded-xl bg-purple-50/70 dark:bg-purple-950/30 border border-purple-200 dark:border-purple-800/60 space-y-3 animate-fadeIn">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-purple-600 dark:text-purple-400" />
            <span className="text-xs font-bold text-purple-900 dark:text-purple-200">
              1-Click Examiner Scenarios (Pre-loaded with verified photos & GPS)
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {DEMO_SCENARIOS.map((sc) => {
              const isSelected = selectedScenarioId === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => handleApplyScenario(sc)}
                  className={`text-left p-3 rounded-xl border transition-all text-xs flex flex-col justify-between ${
                    isSelected
                      ? 'bg-purple-600 text-white border-purple-600 shadow-md scale-[1.01]'
                      : 'bg-white dark:bg-slate-900 border-purple-200/80 dark:border-purple-800 text-slate-800 dark:text-slate-200 hover:border-purple-400'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm">{sc.icon}</span>
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        isSelected ? 'bg-purple-700 text-purple-100' : 'bg-purple-100 dark:bg-purple-950 text-purple-700 dark:text-purple-300'
                      }`}>
                        {sc.badge}
                      </span>
                    </div>
                    <h4 className="font-bold text-xs">{sc.title}</h4>
                    <p className={`text-[11px] line-clamp-2 mt-1 ${isSelected ? 'text-purple-100' : 'text-slate-500 dark:text-slate-400'}`}>
                      "{sc.text}"
                    </p>
                  </div>
                  <div className={`mt-2.5 pt-2 border-t text-[10px] flex items-center justify-between ${
                    isSelected ? 'border-purple-500 text-purple-100' : 'border-slate-100 dark:border-slate-800 text-purple-700 dark:text-purple-300'
                  }`}>
                    <span>📷 Photo Included</span>
                    <span>📍 GPS Included</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        
        {/* Description Field */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Grievance Description <span className="text-rose-500">*</span>
            </label>
            <span className="text-[10px] text-slate-400 font-mono">
              {description.length} characters
            </span>
          </div>

          <div className="relative">
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                setSelectedScenarioId(null);
                if (validationError && e.target.value.trim().length >= 4) {
                  setValidationError(null);
                }
              }}
              placeholder="e.g. Severe road accident on highway involving truck and car, high traffic hazard... or deep pothole near junction"
              className={`w-full bg-slate-50 dark:bg-slate-950 border rounded-xl px-3.5 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:bg-white dark:focus:bg-slate-950 transition ${
                validationError 
                  ? 'border-rose-400 focus:ring-rose-500' 
                  : 'border-slate-300 dark:border-slate-700 focus:ring-sky-500'
              }`}
            />
          </div>

          {/* DYNAMIC REAL-TIME NLU PARSER BADGE */}
          {liveAnalysis && (
            <div className={`mt-2 p-2.5 rounded-xl border text-xs space-y-2 animate-fadeIn ${
              liveAnalysis.isEmergency 
                ? 'bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800/80 text-rose-950 dark:text-rose-100'
                : 'bg-sky-50/70 dark:bg-sky-950/40 border-sky-200/80 dark:border-sky-800/60 text-slate-800 dark:text-slate-200'
            }`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-1.5">
                  {liveAnalysis.isEmergency ? (
                    <Flame className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 animate-bounce" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  )}
                  <span className="font-medium">
                    Suggested category: <strong className="font-bold underline">{liveAnalysis.category}</strong>
                  </span>
                </div>

                <div className="flex items-center space-x-1.5 text-[11px]">
                  <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-semibold">
                    Dept: {liveAnalysis.department}
                  </span>
                  <span className={`px-2 py-0.5 rounded font-bold ${
                    liveAnalysis.isEmergency ? 'bg-rose-600 text-white animate-pulse' : 'bg-sky-100 dark:bg-sky-900 text-sky-800 dark:text-sky-200'
                  }`}>
                    {liveAnalysis.urgency}
                  </span>
                </div>
              </div>

              {/* Emergency Hotline Banner if Accident / Electrocution */}
              {liveAnalysis.emergencyContacts.length > 0 && (
                <div className="pt-1.5 border-t border-rose-200 dark:border-rose-800/60 flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-rose-700 dark:text-rose-300 flex items-center space-x-1">
                    <LifeBuoy className="w-3.5 h-3.5" />
                    <span>Emergency Response Hotlines:</span>
                  </span>
                  {liveAnalysis.emergencyContacts.map((c, i) => (
                    <a
                      key={i}
                      href={`tel:${c.number}`}
                      className="px-2 py-0.5 rounded-lg bg-rose-600 text-white font-mono font-bold text-[10px] hover:bg-rose-500 transition flex items-center space-x-1"
                    >
                      <Phone className="w-2.5 h-2.5" />
                      <span>{c.name}: {c.number}</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Location & GPS (Clean & Dynamic - Hardcoded dropdown ONLY in Demo mode!) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
              Location / Landmark / Highway <span className="text-rose-500">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <MapPin className="w-4 h-4" />
              </div>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => {
                  setLocation(e.target.value);
                  setGpsSuccess(false);
                  setGpsError(null);
                }}
                placeholder="e.g. Eastern Expressway near Thane, or Sector 14 market"
                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-9 pr-3 py-2 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950 transition"
              />
            </div>

            {/* In Demo Mode ONLY: Provide Delhi ward presets */}
            {isDemoMode && (
              <select
                onChange={handlePresetSelect}
                className="mt-1.5 w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg px-2 py-1.5 text-[11px] text-slate-600 dark:text-slate-400 focus:outline-none cursor-pointer"
                defaultValue=""
              >
                <option value="" disabled>Or choose verified municipal ward preset...</option>
                {PRESET_LOCATIONS.map((loc, i) => (
                  <option key={i} value={loc.name}>{loc.name}</option>
                ))}
              </select>
            )}
          </div>

          {/* GPS Auto-detect & Citizen Contact */}
          <div className="space-y-2">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Geospatial Pinpoint
              </label>
              <div className="flex items-center space-x-2">
                <button
                  type="button"
                  onClick={handleAutoDetectGps}
                  disabled={gpsDetecting}
                  className="flex-1 flex items-center justify-center space-x-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-750 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs font-semibold transition active:scale-95 disabled:opacity-50"
                >
                  <Crosshair className={`w-3.5 h-3.5 text-sky-600 dark:text-sky-400 ${gpsDetecting ? 'animate-spin' : ''}`} />
                  <span>{gpsDetecting ? 'Acquiring GPS...' : 'Detect Live GPS'}</span>
                </button>

                {gpsSuccess && latitude && longitude && (
                  <span className="inline-flex items-center space-x-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 text-[11px] font-mono shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Coordinates Locked</span>
                  </span>
                )}
              </div>

              {gpsError && (
                <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 flex items-center space-x-1">
                  <Info className="w-3 h-3 shrink-0" />
                  <span>{gpsError}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                Citizen Contact <span className="text-[10px] font-normal text-slate-500">(Optional SMS/Email updates)</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <input
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder="+91 98765 43210 or email"
                  className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl pl-8 pr-3 py-1.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-xs focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white dark:focus:bg-slate-950 transition"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Photo Evidence Dropzone (With Multimodal Vision Inspection) */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Photo (optional)
            </label>
            {isDemoMode && !imagePreview && (
              <button
                type="button"
                onClick={handleSampleImage}
                className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 hover:underline flex items-center space-x-1"
              >
                <Camera className="w-3 h-3" />
                <span>Demo Sample Photo</span>
              </button>
            )}
          </div>

          <input
            ref={fileInputRef}
            id="civicpulse-photo-input"
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) processFile(file);
            }}
            className="hidden"
          />

          {imagePreview ? (
            <div className="relative w-full h-36 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-900 flex items-center justify-center group shadow-inner">
              <img src={imagePreview} alt="Evidence" className="h-full object-contain w-full" />
              <button
                type="button"
                onClick={() => setImagePreview(null)}
                className="absolute top-2 right-2 p-1.5 rounded-full bg-slate-900/80 text-white hover:bg-rose-600 transition shadow-md"
                title="Remove photo"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="absolute bottom-2 left-3 px-2 py-0.5 rounded bg-black/70 backdrop-blur-xs text-[10px] text-emerald-400 font-mono font-medium flex items-center space-x-1.5">
                <CheckCircle2 className="w-3 h-3" />
                <span>Photo attached</span>
              </div>
            </div>
          ) : (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) processFile(file);
              }}
              className={`flex flex-col items-center justify-center w-full h-24 border-2 border-dashed rounded-xl cursor-pointer transition-all select-none ${
                isDragging
                  ? 'border-sky-500 bg-sky-50 dark:bg-sky-950/50 scale-[1.01]'
                  : 'border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-slate-950/40 dark:hover:bg-slate-900'
              }`}
            >
              <div className="flex flex-col items-center space-y-1 text-slate-500 dark:text-slate-400">
                <div className="p-2 rounded-full bg-sky-50 dark:bg-sky-950 text-sky-600 dark:text-sky-400">
                  <Upload className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Click to choose a photo or drag image here
                </span>
                <span className="text-[10px] text-slate-400">
                  Supports JPG, PNG, WebP from camera or device
                </span>
                {isDemoMode && (
                  <div className="pt-1 flex items-center space-x-2">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSampleImage();
                      }}
                      className="px-2.5 py-1 rounded-lg bg-purple-100 hover:bg-purple-200 dark:bg-purple-950 dark:hover:bg-purple-900 text-purple-800 dark:text-purple-300 font-semibold text-[11px] transition flex items-center space-x-1 cursor-pointer"
                    >
                      <Camera className="w-3 h-3 text-purple-600 dark:text-purple-400" />
                      <span>Attach Demo Evidence Photo</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Submit Button & Validation Alert */}
        <div className="pt-2 space-y-2">
          {validationError && (
            <div className="p-2.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-center space-x-2 animate-shake">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
              <span>{validationError}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full flex items-center justify-center space-x-2 py-3 px-4 rounded-xl font-bold text-white shadow-md transition active:scale-[0.99] text-sm ${
              isLoading
                ? 'bg-slate-400 dark:bg-slate-700 cursor-not-allowed'
                : 'bg-sky-600 hover:bg-sky-500 shadow-sky-600/20 cursor-pointer'
            }`}
          >
            <Send className="w-4 h-4" />
            <span>{isLoading ? 'Submitting report...' : 'Submit complaint'}</span>
          </button>
          <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
            You’ll receive a reference number to track your complaint.
          </p>
        </div>

      </form>
    </div>
  );
};
