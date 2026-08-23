# 🌿 EcoGuard Golden Corridor
## Smart Industrial Pollution Monitoring for Golden Corridor (Vapi–Ankleshwar)

> ⚠️ **Demo Disclaimer:** This project uses **simulated/demo environmental data** for educational and prototype purposes. It does **not** represent real government, sensor, or official environmental data.

---

## 📋 Project Overview

| Attribute | Details |
|-----------|---------|
| **Project** | EcoGuard Golden Corridor |
| **Domain** | Environmental Sustainability |
| **Region** | Vapi–Ankleshwar Industrial Corridor, Gujarat, India |
| **Type** | AI-Powered Environmental Monitoring Prototype |
| **AI** | IBM Granite + LangFlow + RAG |

---

## 🚨 Problem Statement

The Vapi–Ankleshwar industrial corridor in Gujarat hosts one of India's most dense industrial zones, comprising chemical, pharmaceutical, textile, and petrochemical industries. Industrial activities in this corridor can contribute to both air and water pollution, potentially affecting surrounding communities and ecosystems.

Users and environmental monitors currently lack:
- A centralized view of pollution conditions across multiple locations
- Easy-to-understand risk classifications
- AI-generated insights explaining pollution conditions
- Location comparison capabilities
- Automated alerting when thresholds are exceeded

---

## 💡 Proposed Solution

**EcoGuard Golden Corridor** is an AI-powered environmental monitoring prototype that:

1. **Monitors** pollution data from 5 industrial stations across the Vapi–Ankleshwar corridor
2. **Classifies Risk** using a rule-based engine (SAFE / MODERATE / HIGH / CRITICAL)
3. **Visualizes** data through an interactive dashboard, map, and historical charts
4. **Alerts** when configured pollution thresholds are exceeded
5. **Generates Insights** using IBM Granite + RAG-based environmental knowledge
6. **Recommends** environmental actions based on pollution conditions

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🏠 Home Dashboard | Summary statistics and platform overview |
| 📊 Environmental Dashboard | 6 KPI cards + AI insight + location table + charts |
| 📡 Live Monitoring | 5 station cards with full air and water parameter readings |
| 🗺️ Pollution Map | Leaflet + OpenStreetMap interactive map with risk markers |
| 📈 Historical Analysis | 4 Chart.js charts with location/period filters (24h/7d/30d) |
| 🚨 Alert System | Threshold-based alerts with severity levels and explanations |
| 🤖 EcoAI Assistant | IBM Granite + RAG-powered environmental chatbot |
| ⚡ Risk Detection | Rule-based SAFE/MODERATE/HIGH/CRITICAL classifier |
| 💡 Recommendations | Context-aware environmental action recommendations |
| 📚 RAG Knowledge Base | 4 environmental knowledge documents, keyword + FAISS retrieval |
| 🔄 LangFlow Workflow | Visual AI pipeline configuration |

---

## 🏗️ System Architecture

```
User
  ↓
EcoGuard Web Application (HTML/CSS/JavaScript)
  ↓
EcoGuard Environmental Agent
  ↓
LangFlow Workflow Orchestration
  ↓
RAG Knowledge Base (FAISS / Keyword Retrieval)
  ↓
IBM Granite (ibm/granite-13b-instruct-v2 via watsonx.ai)
  ↓
Pollution Data Analysis
  ↓
Risk Assessment Engine
  ↓
Environmental Insight + Recommendation
```

---

## 🛠️ Technology Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | HTML5, CSS3, JavaScript (ES6+) |
| **Charts** | Chart.js 4.x |
| **Map** | Leaflet.js + OpenStreetMap |
| **Backend** | Python FastAPI |
| **AI Model** | IBM Granite (ibm/granite-13b-instruct-v2) |
| **AI Platform** | IBM watsonx.ai |
| **AI Workflow** | LangFlow |
| **RAG** | FAISS (vector store) + sentence-transformers |
| **Data** | Simulated JSON (demo) |

---

## 📡 Monitoring Stations

| Station | Location | Demo AQI | Demo Risk |
|---------|----------|----------|-----------|
| Vapi Industrial Area | Valsad | 158 | HIGH |
| Sarigam Industrial Area | Valsad | 112 | MODERATE |
| Panoli Industrial Area | Bharuch | 135 | HIGH |
| Ankleshwar Industrial Area | Bharuch | 212 | CRITICAL |
| Bharuch Region | Bharuch | 88 | MODERATE |

---

## 📁 Project Structure

```
EcoGuard-Golden-Corridor/
│
├── frontend/
│   ├── index.html              # Main application (all pages SPA)
│   ├── css/
│   │   └── style.css           # Complete application stylesheet
│   └── js/
│       ├── app.js              # Main application controller
│       ├── risk-engine.js      # Rule-based risk detection engine
│       └── ecoai.js            # EcoAI assistant + RAG simulation
│
├── backend/
│   ├── main.py                 # FastAPI REST API + IBM Granite integration
│   └── requirements.txt        # Python dependencies
│
├── langflow/
│   └── ecoguard_workflow.json  # LangFlow workflow configuration
│
├── rag/
│   └── rag_engine.py           # RAG knowledge base + FAISS implementation
│
├── data/
│   └── demo-data.js            # Simulated demo environmental data
│
├── README.md                   # This file
└── app.json                    # Application configuration
```

---

## 🚀 How to Run

### Option A: Frontend Only (Simplest — No Backend Required)

The frontend is a complete standalone SPA. Simply open the file in a browser:

```bash
# Open directly in browser
open frontend/index.html

# Or use a simple HTTP server
cd frontend
python -m http.server 8080
# Then visit: http://localhost:8080
```

> **All major features work in frontend-only mode** using simulated JavaScript data.

---

### Option B: With FastAPI Backend

```bash
# 1. Create virtual environment
cd backend
python -m venv venv
source venv/bin/activate        # Linux/Mac
venv\Scripts\activate           # Windows

# 2. Install dependencies
pip install -r requirements.txt

# 3. (Optional) Set IBM Granite credentials
export WATSONX_API_KEY="your-api-key"
export WATSONX_PROJECT_ID="your-project-id"
export WATSONX_URL="https://us-south.ml.cloud.ibm.com"

# 4. Start the backend
python main.py
# API available at: http://localhost:8000
# API docs: http://localhost:8000/docs

# 5. Open frontend
cd ../frontend
python -m http.server 8080
# Visit: http://localhost:8080
```

---

### Option C: With RAG Engine

```bash
# Install RAG dependencies
pip install faiss-cpu sentence-transformers

# Build knowledge base
cd rag
python rag_engine.py
```

---

### Option D: With LangFlow

```bash
# Install LangFlow
pip install langflow

# Start LangFlow UI
langflow run

# Import workflow
# Open http://localhost:7860
# Import: langflow/ecoguard_workflow.json
# Configure IBM Granite credentials in the WatsonxLLM node
```

---

## 🔌 API Endpoints (Backend)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/locations` | List all monitoring stations |
| GET | `/api/readings` | Current readings from all stations |
| GET | `/api/readings/{id}` | Reading for specific station |
| GET | `/api/history/{id}?days=30` | Historical data (1/7/30 days) |
| GET | `/api/alerts` | Active pollution alerts |
| GET | `/api/risk/{id}` | Risk analysis for a station |
| POST | `/api/ecoai/chat` | EcoAI chat (IBM Granite + RAG) |
| GET | `/api/summary` | Overall corridor summary |

---

## 🤖 AI Architecture

```
EcoAI Query Flow:
─────────────────
1. User submits query via chat interface
2. EcoGuard Environmental Agent processes the intent
3. LangFlow orchestrates the workflow
4. RAG Retriever searches the FAISS knowledge base
5. Relevant environmental knowledge chunks retrieved (top-k=3)
6. IBM Granite generates response with:
   - User query context
   - Retrieved RAG knowledge
   - Current pollution data
7. Environmental insight + recommendations returned
8. Response displayed with RAG source attribution
```

---

## ⚠️ IBM Granite Integration

The application is designed for IBM Granite via watsonx.ai. Two modes:

**Demo Mode (No credentials):**
- Pattern-based response generation
- RAG knowledge retrieval still works
- Clearly marked as demo mode

**Live Mode (With credentials):**
- Set `WATSONX_API_KEY`, `WATSONX_PROJECT_ID`, `WATSONX_URL`
- Uses `ibm/granite-13b-instruct-v2`
- Full generative AI responses

---

## 🔮 Future Scope

- 🛰️ Real IoT pollution sensors and live data feeds
- 📡 Integration with government environmental APIs
- 🗂️ Real environmental regulatory documents in RAG
- 🧠 Advanced ML pollution prediction models
- 🌍 Satellite imagery data integration
- 🏭 Automated industrial emission source detection
- 📱 React Native mobile application
- 🎙️ Multilingual voice assistant support
- 📊 Advanced predictive analytics and forecasting
- ⚙️ Real-time regulatory compliance monitoring

---

## 📝 Demo Data Disclaimer

> All environmental data displayed in this application is **simulated** for **educational and prototype purposes only**.
>
> - Data does **not** come from real sensors, government databases, or official environmental monitoring systems
> - Risk thresholds used are **demo configurations** and do **not** represent official regulatory standards
> - Station readings, historical data, and alerts are **generated algorithmically**
> - This application is intended solely for **learning, demonstration, and prototype evaluation**

---

## 👥 Team

EcoGuard Golden Corridor — Built for IBM Project Demonstration

**Domain:** Environmental Sustainability  
**AI Technology:** IBM Granite + LangFlow + RAG
