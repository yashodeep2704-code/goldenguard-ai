"""
EcoGuard Golden Corridor — FastAPI Backend
Provides REST API for pollution data, risk analysis, and EcoAI integration.

NOTE: This is a prototype/demo backend. Data is SIMULATED.
IBM Granite integration uses watsonx.ai SDK (requires valid credentials).
"""

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
from typing import Optional, List
import json
import os
import math
import random
from datetime import datetime, timedelta

app = FastAPI(
    title="EcoGuard Golden Corridor API",
    description="Smart Industrial Pollution Monitoring — Vapi to Ankleshwar",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============================================================
# SIMULATED DEMO DATA
# ============================================================

LOCATIONS = [
    {"id": "vapi",        "name": "Vapi Industrial Area",       "lat": 20.3737, "lng": 72.9090, "district": "Valsad",  "state": "Gujarat"},
    {"id": "sarigam",     "name": "Sarigam Industrial Area",    "lat": 20.5167, "lng": 72.9833, "district": "Valsad",  "state": "Gujarat"},
    {"id": "panoli",      "name": "Panoli Industrial Area",     "lat": 21.6500, "lng": 72.9500, "district": "Bharuch", "state": "Gujarat"},
    {"id": "ankleshwar",  "name": "Ankleshwar Industrial Area", "lat": 21.6270, "lng": 73.0020, "district": "Bharuch", "state": "Gujarat"},
    {"id": "bharuch",     "name": "Bharuch Region",             "lat": 21.7051, "lng": 72.9959, "district": "Bharuch", "state": "Gujarat"},
]

BASE_READINGS = {
    "vapi":       {"aqi": 158, "pm25": 82,  "pm10": 134, "so2": 48, "no2": 62, "co": 4.2, "ph": 6.8, "turbidity": 18, "dissolvedOxygen": 5.1, "waterTemp": 28.4, "waterQualityIndex": 54,  "risk": "HIGH"},
    "sarigam":    {"aqi": 112, "pm25": 55,  "pm10": 94,  "so2": 28, "no2": 40, "co": 2.8, "ph": 7.1, "turbidity": 12, "dissolvedOxygen": 6.4, "waterTemp": 27.1, "waterQualityIndex": 68,  "risk": "MODERATE"},
    "panoli":     {"aqi": 135, "pm25": 68,  "pm10": 110, "so2": 35, "no2": 50, "co": 3.5, "ph": 6.5, "turbidity": 22, "dissolvedOxygen": 4.8, "waterTemp": 29.2, "waterQualityIndex": 48,  "risk": "HIGH"},
    "ankleshwar": {"aqi": 212, "pm25": 110, "pm10": 178, "so2": 72, "no2": 88, "co": 6.1, "ph": 6.2, "turbidity": 35, "dissolvedOxygen": 3.9, "waterTemp": 31.0, "waterQualityIndex": 35,  "risk": "CRITICAL"},
    "bharuch":    {"aqi": 88,  "pm25": 38,  "pm10": 72,  "so2": 18, "no2": 30, "co": 1.9, "ph": 7.4, "turbidity": 8,  "dissolvedOxygen": 7.2, "waterTemp": 26.5, "waterQualityIndex": 78,  "risk": "MODERATE"},
}

RISK_THRESHOLDS = {
    "aqi":  {"safe": 100, "moderate": 150, "high": 200},
    "pm25": {"safe": 40,  "moderate": 65,  "high": 90},
    "pm10": {"safe": 80,  "moderate": 120, "high": 160},
    "so2":  {"safe": 25,  "moderate": 40,  "high": 60},
    "no2":  {"safe": 40,  "moderate": 60,  "high": 80},
    "co":   {"safe": 2.0, "moderate": 4.0, "high": 6.0},
}

RAG_KNOWLEDGE = [
    {"topic": "AQI",         "content": "The Air Quality Index (AQI) is a numerical scale used to communicate how polluted the air currently is. An AQI below 100 is generally satisfactory; 100–150 indicates moderate concern; 150–200 is unhealthy for sensitive groups; above 200 is very unhealthy."},
    {"topic": "PM2.5",       "content": "PM2.5 refers to fine inhalable particles with diameters 2.5 micrometers or smaller. These can penetrate the lungs and enter the bloodstream. Industrial combustion and vehicle exhaust are major sources."},
    {"topic": "PM10",        "content": "PM10 includes inhalable particles with diameters 10 micrometers or smaller. Sources include dust from roads, construction sites, and industrial operations."},
    {"topic": "SO2",         "content": "Sulphur dioxide (SO₂) is produced by burning sulphur-containing fossil fuels. High concentrations can irritate the respiratory system and contribute to acid rain."},
    {"topic": "NO2",         "content": "Nitrogen dioxide (NO₂) is produced by combustion processes. It contributes to ground-level ozone and fine particle formation."},
    {"topic": "CO",          "content": "Carbon monoxide (CO) is a colorless gas produced by incomplete combustion. High concentrations reduce the blood's oxygen-carrying capacity."},
    {"topic": "Water Quality","content": "The Water Quality Index (WQI) is a composite score reflecting overall water body quality. Above 70 is good; 50–70 is moderate; below 50 signals poor quality."},
    {"topic": "Industrial Pollution","content": "Industrial corridors like Vapi–Ankleshwar can generate air and water pollution from chemical manufacturing, pharmaceuticals, textiles, and petrochemicals."},
    {"topic": "Dissolved Oxygen","content": "Dissolved oxygen (DO) is critical for aquatic health. DO above 5 mg/L is generally required. Low DO indicates possible industrial discharge."},
    {"topic": "Turbidity",   "content": "Turbidity measures water cloudiness from suspended particles. High turbidity can indicate erosion, runoff, or industrial discharge."},
]

# ============================================================
# RISK ENGINE
# ============================================================

def classify_param(value: float, param: str) -> str:
    if param not in RISK_THRESHOLDS:
        return "UNKNOWN"
    th = RISK_THRESHOLDS[param]
    if value <= th["safe"]:     return "SAFE"
    if value <= th["moderate"]: return "MODERATE"
    if value <= th["high"]:     return "HIGH"
    return "CRITICAL"

def score_level(level: str) -> int:
    return {"SAFE": 0, "MODERATE": 1, "HIGH": 2, "CRITICAL": 3}.get(level, 0)

def analyze_risk(reading: dict) -> dict:
    checks = {
        "aqi":  classify_param(reading["aqi"],  "aqi"),
        "pm25": classify_param(reading["pm25"], "pm25"),
        "pm10": classify_param(reading["pm10"], "pm10"),
        "so2":  classify_param(reading["so2"],  "so2"),
        "no2":  classify_param(reading["no2"],  "no2"),
        "co":   classify_param(reading["co"],   "co"),
    }
    max_score = max(score_level(v) for v in checks.values())
    overall = ["SAFE","MODERATE","HIGH","CRITICAL"][max_score]

    elevated = [k for k, v in checks.items() if score_level(v) >= 2]
    moderate = [k for k, v in checks.items() if score_level(v) == 1]

    if overall == "SAFE":
        explanation = "All monitored parameters are within configured safe thresholds."
    elif overall == "MODERATE":
        explanation = f"Risk is MODERATE. {', '.join(moderate or ['Some parameters'])} are above the safe threshold but within moderate range."
    elif overall == "HIGH":
        explanation = f"Risk is HIGH because {', '.join(elevated or ['multiple parameters'])} are elevated above the configured HIGH threshold."
    else:
        explanation = f"Risk is CRITICAL. {', '.join(elevated or ['Multiple parameters'])} have exceeded the CRITICAL configured threshold."

    return {"overall": overall, "checks": checks, "explanation": explanation}

# ============================================================
# SIMULATED HISTORY GENERATOR
# ============================================================

def generate_history(location_id: str, days: int = 30) -> List[dict]:
    base = BASE_READINGS.get(location_id, BASE_READINGS["bharuch"])
    result = []
    now = datetime(2024, 6, 15, 10, 0, 0)
    total_points = days * 4   # every 6 hours
    for i in range(total_points, -1, -1):
        ts = now - timedelta(hours=i * 6)
        jitter = lambda x, pct: round(x * (1 + (random.random() - 0.5) * pct), 1)
        result.append({
            "timestamp": ts.isoformat(),
            "aqi":   round(jitter(base["aqi"],  0.4)),
            "pm25":  round(jitter(base["pm25"], 0.35)),
            "pm10":  round(jitter(base["pm10"], 0.35)),
            "so2":   jitter(base["so2"], 0.4),
            "no2":   jitter(base["no2"], 0.35),
            "co":    round(jitter(base["co"], 0.3), 2),
            "waterQualityIndex": round(jitter(base["waterQualityIndex"], 0.2)),
        })
    return result

# ============================================================
# RAG RETRIEVAL (simple keyword-based for demo)
# ============================================================

def retrieve_rag(query: str, top_k: int = 3) -> List[dict]:
    query_lower = query.lower()
    scored = []
    for chunk in RAG_KNOWLEDGE:
        score = 0
        for word in query_lower.split():
            if word in chunk["topic"].lower() or word in chunk["content"].lower():
                score += 1
        scored.append((score, chunk))
    scored.sort(key=lambda x: x[0], reverse=True)
    return [c for _, c in scored[:top_k] if _ > 0] or RAG_KNOWLEDGE[:2]

# ============================================================
# IBM GRANITE INTEGRATION (watsonx.ai)
# ============================================================

def call_ibm_granite(prompt: str, rag_context: List[dict]) -> str:
    """
    Calls IBM Granite via watsonx.ai SDK.
    Falls back to local pattern-based generation if credentials unavailable.
    
    To enable real IBM Granite:
    1. Set environment variables: WATSONX_API_KEY, WATSONX_PROJECT_ID, WATSONX_URL
    2. pip install ibm-watsonx-ai
    3. Uncomment the integration block below.
    """
    
    watsonx_api_key  = os.getenv("WATSONX_API_KEY")
    watsonx_project  = os.getenv("WATSONX_PROJECT_ID")
    watsonx_url      = os.getenv("WATSONX_URL", "https://us-south.ml.cloud.ibm.com")
    
    context_text = "\n".join([f"[{c['topic']}]: {c['content']}" for c in rag_context])
    full_prompt = f"""You are EcoAI, an environmental monitoring assistant for the Vapi–Ankleshwar industrial corridor.
Use the following environmental knowledge context to answer:

{context_text}

Question: {prompt}

Provide a clear, concise environmental answer:"""

    if watsonx_api_key and watsonx_project:
        try:
            from ibm_watsonx_ai import Credentials
            from ibm_watsonx_ai.foundation_models import ModelInference
            
            credentials = Credentials(url=watsonx_url, api_key=watsonx_api_key)
            model = ModelInference(
                model_id="ibm/granite-13b-instruct-v2",
                credentials=credentials,
                project_id=watsonx_project,
                params={"max_new_tokens": 300, "temperature": 0.3}
            )
            response = model.generate_text(prompt=full_prompt)
            return response
        except Exception as e:
            print(f"IBM Granite call failed: {e}. Falling back to local generation.")
    
    # ---- Local fallback (demo mode) ----
    return generate_local_response(prompt, rag_context)

def generate_local_response(query: str, rag_context: List[dict]) -> str:
    q = query.lower()
    rag_text = " ".join(c["content"] for c in rag_context)

    worst = max(BASE_READINGS.items(), key=lambda x: x[1]["aqi"])
    worst_id, worst_r = worst

    if "highest" in q or "worst" in q:
        ra = analyze_risk(worst_r)
        return f"The location with the highest pollution is {worst_id.title()} with an AQI of {worst_r['aqi']} and PM2.5 of {worst_r['pm25']} µg/m³. Risk level: {ra['overall']}. {ra['explanation']}"

    if "ankleshwar" in q:
        r = BASE_READINGS["ankleshwar"]
        ra = analyze_risk(r)
        return f"Ankleshwar Industrial Area is currently classified as {ra['overall']} RISK. {ra['explanation']} AQI: {r['aqi']}, PM2.5: {r['pm25']} µg/m³, SO₂: {r['so2']} µg/m³."

    if "pm2" in q or "particulate" in q:
        return rag_context[0]["content"] if rag_context else "PM2.5 refers to fine inhalable particles that can penetrate the lungs."

    if "recommend" in q or "action" in q:
        return "Key recommendations: (1) Increase air quality monitoring at critical locations. (2) Investigate industrial emission sources. (3) Conduct water quality testing near identified discharge points. (4) Document parameter exceedances for environmental review."

    return f"Based on environmental monitoring data: {rag_text[:300]}..."

# ============================================================
# API ROUTES
# ============================================================

@app.get("/")
def root():
    return {"message": "EcoGuard Golden Corridor API", "version": "1.0.0", "status": "running", "note": "Demo/Simulated Data Only"}

@app.get("/api/locations")
def get_locations():
    return {"locations": LOCATIONS}

@app.get("/api/readings")
def get_current_readings():
    result = {}
    for loc_id, r in BASE_READINGS.items():
        ra = analyze_risk(r)
        result[loc_id] = {**r, "risk": ra["overall"], "riskExplanation": ra["explanation"]}
    return {"readings": result, "note": "Simulated demo data", "timestamp": datetime.now().isoformat()}

@app.get("/api/readings/{location_id}")
def get_location_reading(location_id: str):
    if location_id not in BASE_READINGS:
        raise HTTPException(status_code=404, detail=f"Location '{location_id}' not found")
    r = BASE_READINGS[location_id]
    ra = analyze_risk(r)
    loc = next((l for l in LOCATIONS if l["id"] == location_id), {})
    return {**r, "location": loc, "risk": ra["overall"], "riskExplanation": ra["explanation"], "checks": ra["checks"]}

@app.get("/api/history/{location_id}")
def get_history(location_id: str, days: int = 30):
    if location_id not in BASE_READINGS:
        raise HTTPException(status_code=404, detail=f"Location '{location_id}' not found")
    if days not in [1, 7, 30]:
        days = 30
    return {"location_id": location_id, "days": days, "data": generate_history(location_id, days), "note": "Simulated historical data"}

@app.get("/api/alerts")
def get_alerts():
    alerts = [
        {"id": "a1", "severity": "CRITICAL", "location": "Ankleshwar Industrial Area", "locationId": "ankleshwar", "parameter": "PM2.5", "value": 110, "unit": "µg/m³", "threshold": 90, "reason": "PM2.5 level has exceeded the configured critical threshold.", "time": "2024-06-15T10:32:00", "status": "ACTIVE"},
        {"id": "a2", "severity": "CRITICAL", "location": "Ankleshwar Industrial Area", "locationId": "ankleshwar", "parameter": "AQI",   "value": 212, "unit": "",      "threshold": 200,"reason": "AQI value has exceeded the configured critical threshold.", "time": "2024-06-15T10:32:00", "status": "ACTIVE"},
        {"id": "a3", "severity": "HIGH",     "location": "Vapi Industrial Area",        "locationId": "vapi",       "parameter": "SO₂",  "value": 48,  "unit": "µg/m³", "threshold": 40, "reason": "SO₂ concentration has exceeded the HIGH configured threshold.", "time": "2024-06-15T10:30:00", "status": "ACTIVE"},
        {"id": "a4", "severity": "HIGH",     "location": "Panoli Industrial Area",      "locationId": "panoli",     "parameter": "Water Quality Index","value": 48,"unit":"","threshold":50,"reason":"Water Quality Index has dropped below the MODERATE threshold.","time":"2024-06-15T10:28:00","status":"ACTIVE"},
        {"id": "a5", "severity": "MODERATE", "location": "Sarigam Industrial Area",     "locationId": "sarigam",    "parameter": "PM10", "value": 94,  "unit": "µg/m³", "threshold": 80, "reason": "PM10 level has exceeded the configured SAFE threshold.", "time": "2024-06-15T09:50:00", "status": "ACTIVE"},
    ]
    return {"alerts": alerts, "active_count": len([a for a in alerts if a["status"] == "ACTIVE"])}

@app.get("/api/risk/{location_id}")
def get_risk(location_id: str):
    if location_id not in BASE_READINGS:
        raise HTTPException(status_code=404, detail="Location not found")
    r = BASE_READINGS[location_id]
    ra = analyze_risk(r)
    recs = []
    if ra["overall"] in ["HIGH", "CRITICAL"]:
        recs.append("Increase monitoring frequency at this station.")
        recs.append("Investigate possible industrial emission sources.")
    if r["waterQualityIndex"] < 50:
        recs.append("Investigate possible industrial discharge or runoff sources near the water monitoring point.")
    if not recs:
        recs.append("Continue routine monitoring. Conditions are within acceptable ranges.")
    return {**ra, "recommendations": recs, "reading": r}

class ChatRequest(BaseModel):
    query: str
    location_id: Optional[str] = None

@app.post("/api/ecoai/chat")
def ecoai_chat(req: ChatRequest):
    """EcoAI chat endpoint — IBM Granite + RAG"""
    rag_chunks = retrieve_rag(req.query)
    response_text = call_ibm_granite(req.query, rag_chunks)
    return {
        "query": req.query,
        "response": response_text,
        "rag_sources": [c["topic"] for c in rag_chunks],
        "model": "ibm/granite-13b-instruct-v2",
        "powered_by": "IBM Granite via watsonx.ai",
        "note": "Uses simulated data unless IBM Granite credentials provided"
    }

@app.get("/api/summary")
def get_summary():
    readings = list(BASE_READINGS.values())
    avg_aqi = round(sum(r["aqi"] for r in readings) / len(readings))
    risks = [analyze_risk(r)["overall"] for r in readings]
    risk_counts = {r: risks.count(r) for r in set(risks)}
    return {
        "total_stations": len(LOCATIONS),
        "average_aqi": avg_aqi,
        "risk_distribution": risk_counts,
        "active_alerts": 5,
        "worst_location": "ankleshwar",
        "cleanest_location": "bharuch",
        "note": "Demo/Simulated Data"
    }

# ============================================================
# RUN
# ============================================================
if __name__ == "__main__":
    import uvicorn
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
