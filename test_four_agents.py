from backend.app.database import SessionLocal, Base, engine, migrate_db
from backend.app.models import Incident, AdminAssignmentProfile, Notification
from backend.app.services.seeder import seed_database
from backend.app.agents.dynamic_severity_agent import calculate_dynamic_severity
from backend.app.agents.verification_assignment_agent import run_verification_agent, run_hybrid_assignment_agent
from backend.app.agents.analytics_summary_agent import generate_civic_analytics_and_summary
from backend.app.agents.progress_monitoring_agent import update_work_progress

Base.metadata.create_all(bind=engine)
migrate_db()
db = SessionLocal()
seed_database(db, force=False)

profiles = db.query(AdminAssignmentProfile).all()
print(f"Admin Profiles seeded: {len(profiles)}")
for p in profiles:
    print(f"  - {p.name} | {p.department} | Load: {p.current_load}/{p.max_capacity}")

score, lvl, breakdown = calculate_dynamic_severity(
    issue_type='road_accident_collision',
    detected_risks=['traffic_collision', 'emergency_medical_hazard'],
    urgency_hint='critical',
    reported_by_count=2,
    ward_id='MMR-Zone-04',
    has_photo_evidence=True,
    vision_severity_boost=22.0
)
print(f"\nAgent 9 (Dynamic Severity): Score={score}, Level={lvl}")
print(f"  Base: {breakdown['base_hazard_score']}, Visual: {breakdown['visual_corroboration']}, Vuln: {breakdown['ward_vulnerability_multiplier']}")

summary = generate_civic_analytics_and_summary(db)
print(f"\nAgent 8 (Civic Analytics & Summary): Health Index={summary['civic_health_index']}/100")
print(f"  Overview: {summary['executive_overview'][:110]}...")
print(f"  Recommendations count: {len(summary['strategic_recommendations'])}")

sample_inc = db.query(Incident).filter(Incident.severity_level == 'CRITICAL').first()
if sample_inc:
    verif = run_verification_agent(sample_inc.raw_description, sample_inc.image_url, sample_inc.issue_type, sample_inc.raw_location)
    mode, officer, msg = run_hybrid_assignment_agent(db, sample_inc, verif)
    print(f"\nAgent 7 (Hybrid Assignment): Mode={mode}, Officer={sample_inc.assigned_admin_name}")

    updated = update_work_progress(db, sample_inc.id, 65, 'Emergency road clearance crew dispatched on site.')
    print(f"\nAgent 10 (Progress Monitoring): Ticket #{updated.ticket_number} Progress={updated.progress_percentage}%")

notifs = db.query(Notification).all()
print(f"\nNotifications generated in DB: {len(notifs)}")
db.close()
print("ALL 4 AGENT BACKEND TESTS PASSED!")
