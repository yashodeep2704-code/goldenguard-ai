// ============================================================
// EcoGuard Golden Corridor — Demo / Simulated Environmental Data
// NOTE: All data is SIMULATED for educational/prototype purposes.
// This is NOT real government, sensor, or official environmental data.
// ============================================================

const DEMO_LOCATIONS = [
  {
    id: "vapi",
    name: "Vapi Industrial Area",
    lat: 20.3737,
    lng: 72.9090,
    district: "Valsad",
    state: "Gujarat"
  },
  {
    id: "sarigam",
    name: "Sarigam Industrial Area",
    lat: 20.5167,
    lng: 72.9833,
    district: "Valsad",
    state: "Gujarat"
  },
  {
    id: "panoli",
    name: "Panoli Industrial Area",
    lat: 21.6500,
    lng: 72.9500,
    district: "Bharuch",
    state: "Gujarat"
  },
  {
    id: "ankleshwar",
    name: "Ankleshwar Industrial Area",
    lat: 21.6270,
    lng: 73.0020,
    district: "Bharuch",
    state: "Gujarat"
  },
  {
    id: "bharuch",
    name: "Bharuch Region",
    lat: 21.7051,
    lng: 72.9959,
    district: "Bharuch",
    state: "Gujarat"
  }
];

// Current snapshot readings (simulated)
const CURRENT_READINGS = {
  vapi: {
    aqi: 158,
    pm25: 82,
    pm10: 134,
    so2: 48,
    no2: 62,
    co: 4.2,
    ph: 6.8,
    turbidity: 18,
    dissolvedOxygen: 5.1,
    waterTemp: 28.4,
    waterQualityIndex: 54,
    risk: "HIGH",
    lastUpdated: "2024-06-15T10:30:00"
  },
  sarigam: {
    aqi: 112,
    pm25: 55,
    pm10: 94,
    so2: 28,
    no2: 40,
    co: 2.8,
    ph: 7.1,
    turbidity: 12,
    dissolvedOxygen: 6.4,
    waterTemp: 27.1,
    waterQualityIndex: 68,
    risk: "MODERATE",
    lastUpdated: "2024-06-15T10:25:00"
  },
  panoli: {
    aqi: 135,
    pm25: 68,
    pm10: 110,
    so2: 35,
    no2: 50,
    co: 3.5,
    ph: 6.5,
    turbidity: 22,
    dissolvedOxygen: 4.8,
    waterTemp: 29.2,
    waterQualityIndex: 48,
    risk: "HIGH",
    lastUpdated: "2024-06-15T10:28:00"
  },
  ankleshwar: {
    aqi: 212,
    pm25: 110,
    pm10: 178,
    so2: 72,
    no2: 88,
    co: 6.1,
    ph: 6.2,
    turbidity: 35,
    dissolvedOxygen: 3.9,
    waterTemp: 31.0,
    waterQualityIndex: 35,
    risk: "CRITICAL",
    lastUpdated: "2024-06-15T10:32:00"
  },
  bharuch: {
    aqi: 88,
    pm25: 38,
    pm10: 72,
    so2: 18,
    no2: 30,
    co: 1.9,
    ph: 7.4,
    turbidity: 8,
    dissolvedOxygen: 7.2,
    waterTemp: 26.5,
    waterQualityIndex: 78,
    risk: "MODERATE",
    lastUpdated: "2024-06-15T10:20:00"
  }
};

// ---- RISK THRESHOLDS (demo, not official limits) ----
const RISK_THRESHOLDS = {
  aqi:  { safe: 100, moderate: 150, high: 200 },
  pm25: { safe: 40,  moderate: 65,  high: 90  },
  pm10: { safe: 80,  moderate: 120, high: 160 },
  so2:  { safe: 25,  moderate: 40,  high: 60  },
  no2:  { safe: 40,  moderate: 60,  high: 80  },
  co:   { safe: 2.0, moderate: 4.0, high: 6.0 },
  waterQualityIndex: { safe: 70, moderate: 50, high: 35, critical: 0 }
};

// ---- Generate historical time-series data ----
function generateHistoricalData(locationId, days = 30) {
  const base = CURRENT_READINGS[locationId];
  const series = [];
  const now = new Date("2024-06-15T10:00:00");
  for (let i = days * 24; i >= 0; i -= 6) {
    const ts = new Date(now.getTime() - i * 3600 * 1000);
    const jitter = (x, pct) => +(x * (1 + (Math.random() - 0.5) * pct)).toFixed(1);
    series.push({
      timestamp: ts.toISOString(),
      aqi:   Math.round(jitter(base.aqi,   0.4)),
      pm25:  Math.round(jitter(base.pm25,  0.35)),
      pm10:  Math.round(jitter(base.pm10,  0.35)),
      so2:   +jitter(base.so2,   0.4).toFixed(1),
      no2:   +jitter(base.no2,   0.35).toFixed(1),
      co:    +jitter(base.co,    0.3).toFixed(2),
      waterQualityIndex: Math.round(jitter(base.waterQualityIndex, 0.2))
    });
  }
  return series;
}

const HISTORICAL_DATA = {};
Object.keys(CURRENT_READINGS).forEach(id => {
  HISTORICAL_DATA[id] = generateHistoricalData(id, 30);
});

// ---- ALERTS ----
const DEMO_ALERTS = [
  {
    id: "a1",
    severity: "CRITICAL",
    location: "Ankleshwar Industrial Area",
    locationId: "ankleshwar",
    parameter: "PM2.5",
    value: 110,
    unit: "µg/m³",
    threshold: 90,
    reason: "PM2.5 level (110 µg/m³) has exceeded the configured critical threshold (90 µg/m³).",
    time: "2024-06-15T10:32:00",
    status: "ACTIVE"
  },
  {
    id: "a2",
    severity: "CRITICAL",
    location: "Ankleshwar Industrial Area",
    locationId: "ankleshwar",
    parameter: "AQI",
    value: 212,
    unit: "",
    threshold: 200,
    reason: "AQI value (212) has exceeded the configured critical threshold (200).",
    time: "2024-06-15T10:32:00",
    status: "ACTIVE"
  },
  {
    id: "a3",
    severity: "HIGH",
    location: "Vapi Industrial Area",
    locationId: "vapi",
    parameter: "SO₂",
    value: 48,
    unit: "µg/m³",
    threshold: 40,
    reason: "SO₂ concentration (48 µg/m³) has exceeded the HIGH configured threshold (40 µg/m³).",
    time: "2024-06-15T10:30:00",
    status: "ACTIVE"
  },
  {
    id: "a4",
    severity: "HIGH",
    location: "Panoli Industrial Area",
    locationId: "panoli",
    parameter: "Water Quality Index",
    value: 48,
    unit: "",
    threshold: 50,
    reason: "Water Quality Index (48) has dropped below the MODERATE threshold (50). Possible discharge source activity near the Panoli station.",
    time: "2024-06-15T10:28:00",
    status: "ACTIVE"
  },
  {
    id: "a5",
    severity: "MODERATE",
    location: "Sarigam Industrial Area",
    locationId: "sarigam",
    parameter: "PM10",
    value: 94,
    unit: "µg/m³",
    threshold: 80,
    reason: "PM10 level (94 µg/m³) has exceeded the configured SAFE threshold (80 µg/m³).",
    time: "2024-06-15T09:50:00",
    status: "ACTIVE"
  },
  {
    id: "a6",
    severity: "MODERATE",
    location: "Ankleshwar Industrial Area",
    locationId: "ankleshwar",
    parameter: "Dissolved Oxygen",
    value: 3.9,
    unit: "mg/L",
    threshold: 5.0,
    reason: "Dissolved Oxygen (3.9 mg/L) is below healthy aquatic levels — possible industrial discharge impact.",
    time: "2024-06-15T08:00:00",
    status: "ACKNOWLEDGED"
  }
];

// ---- RAG knowledge snippets (used by EcoAI) ----
const RAG_KNOWLEDGE = [
  {
    id: "k1",
    topic: "AQI",
    content: "The Air Quality Index (AQI) is a numerical scale used to communicate how polluted the air currently is or how polluted it is forecast to become. An AQI below 100 is generally considered satisfactory; 100–150 indicates moderate concern; 150–200 is unhealthy for sensitive groups; above 200 is considered very unhealthy."
  },
  {
    id: "k2",
    topic: "PM2.5",
    content: "PM2.5 refers to fine inhalable particles with diameters that are 2.5 micrometers or smaller. These particles can penetrate the lungs and enter the bloodstream. High PM2.5 concentrations are linked to respiratory and cardiovascular effects. Industrial combustion and vehicle exhaust are major sources."
  },
  {
    id: "k3",
    topic: "PM10",
    content: "PM10 includes inhalable particles with diameters 10 micrometers or smaller. Sources include dust from roads, construction sites, and industrial operations. PM10 can irritate the eyes, nose, and throat and aggravate existing respiratory conditions."
  },
  {
    id: "k4",
    topic: "SO2",
    content: "Sulphur dioxide (SO₂) is a gaseous pollutant produced by burning fossil fuels containing sulphur, especially in power plants and industrial facilities. High SO₂ concentrations can irritate the respiratory system and contribute to the formation of acid rain."
  },
  {
    id: "k5",
    topic: "NO2",
    content: "Nitrogen dioxide (NO₂) is produced by combustion processes in industries and motor vehicles. It contributes to the formation of ground-level ozone and fine particles. Prolonged exposure is associated with respiratory inflammation."
  },
  {
    id: "k6",
    topic: "CO",
    content: "Carbon monoxide (CO) is a colorless, odorless gas produced by incomplete combustion. At high concentrations it reduces the oxygen-carrying capacity of blood. Industrial furnaces, vehicles, and chemical plants are common sources."
  },
  {
    id: "k7",
    topic: "Water Quality Index",
    content: "The Water Quality Index (WQI) is a composite score that reflects the overall quality of a water body. A score above 70 is generally considered good; 50–70 is moderate; below 50 signals poor water quality that may require investigation and intervention."
  },
  {
    id: "k8",
    topic: "Industrial Pollution",
    content: "Industrial pollution in corridors like Vapi–Ankleshwar can arise from chemical manufacturing, pharmaceuticals, textiles, and petrochemicals. Both air and water quality can be affected. Monitoring, regulation, and cleaner production practices are key mitigation strategies."
  },
  {
    id: "k9",
    topic: "Dissolved Oxygen",
    content: "Dissolved oxygen (DO) is a critical indicator of aquatic ecosystem health. Healthy aquatic habitats typically require DO above 5 mg/L. Low DO can indicate organic pollution or industrial discharge and threatens aquatic life."
  },
  {
    id: "k10",
    topic: "Turbidity",
    content: "Turbidity measures the cloudiness or haziness of water due to suspended particles. High turbidity can indicate erosion, runoff, or industrial discharge. It reduces light penetration in water bodies, affecting aquatic ecosystems."
  }
];

// Export for use in other modules
if (typeof module !== "undefined") {
  module.exports = { DEMO_LOCATIONS, CURRENT_READINGS, RISK_THRESHOLDS, HISTORICAL_DATA, DEMO_ALERTS, RAG_KNOWLEDGE };
}
