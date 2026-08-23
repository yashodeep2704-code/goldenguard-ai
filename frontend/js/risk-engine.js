// ============================================================
// EcoGuard Golden Corridor — Risk Detection Engine
// Rule-based pollution risk classifier using demo thresholds.
// These thresholds are NOT official regulatory limits.
// ============================================================

const RiskEngine = (() => {
  const T = {
    aqi:  { safe: 100, moderate: 150, high: 200 },
    pm25: { safe: 40,  moderate: 65,  high: 90  },
    pm10: { safe: 80,  moderate: 120, high: 160 },
    so2:  { safe: 25,  moderate: 40,  high: 60  },
    no2:  { safe: 40,  moderate: 60,  high: 80  },
    co:   { safe: 2.0, moderate: 4.0, high: 6.0 },
    wqi:  { safe: 70,  moderate: 50,  high: 35  }   // WQI lower = worse
  };

  function classifyParam(value, param) {
    if (param === "wqi") {
      if (value >= T.wqi.safe)     return "SAFE";
      if (value >= T.wqi.moderate) return "MODERATE";
      if (value >= T.wqi.high)     return "HIGH";
      return "CRITICAL";
    }
    const th = T[param];
    if (!th) return "UNKNOWN";
    if (value <= th.safe)     return "SAFE";
    if (value <= th.moderate) return "MODERATE";
    if (value <= th.high)     return "HIGH";
    return "CRITICAL";
  }

  function scoreLevel(level) {
    return { SAFE: 0, MODERATE: 1, HIGH: 2, CRITICAL: 3, UNKNOWN: 0 }[level] || 0;
  }

  function levelFromScore(score) {
    if (score === 0) return "SAFE";
    if (score === 1) return "MODERATE";
    if (score === 2) return "HIGH";
    return "CRITICAL";
  }

  function analyze(reading) {
    const checks = {
      aqi:  classifyParam(reading.aqi,               "aqi"),
      pm25: classifyParam(reading.pm25,              "pm25"),
      pm10: classifyParam(reading.pm10,              "pm10"),
      so2:  classifyParam(reading.so2,               "so2"),
      no2:  classifyParam(reading.no2,               "no2"),
      co:   classifyParam(reading.co,                "co"),
      wqi:  classifyParam(reading.waterQualityIndex, "wqi")
    };

    const maxScore = Math.max(...Object.values(checks).map(scoreLevel));
    const overallRisk = levelFromScore(maxScore);

    // Build human-readable explanation
    const elevated = Object.entries(checks)
      .filter(([, v]) => scoreLevel(v) >= 2)
      .map(([k]) => paramLabel(k));

    const moderate = Object.entries(checks)
      .filter(([, v]) => scoreLevel(v) === 1)
      .map(([k]) => paramLabel(k));

    let explanation = "";
    if (overallRisk === "SAFE") {
      explanation = "All monitored parameters are within the configured safe thresholds. No immediate concern detected.";
    } else if (overallRisk === "MODERATE") {
      explanation = `Risk is MODERATE. ${moderate.join(", ")} ${moderate.length === 1 ? "is" : "are"} above the safe threshold but within the moderate range.`;
    } else if (overallRisk === "HIGH") {
      explanation = `Risk is HIGH because ${elevated.join(", ")} ${elevated.length === 1 ? "is" : "are"} elevated above the configured HIGH threshold.`;
    } else {
      explanation = `Risk is CRITICAL. ${elevated.join(", ")} ${elevated.length === 1 ? "has" : "have"} exceeded the CRITICAL configured threshold — immediate attention recommended.`;
    }

    return { overallRisk, checks, explanation };
  }

  function paramLabel(key) {
    const labels = {
      aqi: "AQI", pm25: "PM2.5", pm10: "PM10",
      so2: "SO₂", no2: "NO₂", co: "CO",
      wqi: "Water Quality Index"
    };
    return labels[key] || key.toUpperCase();
  }

  function getRecommendations(riskResult, reading) {
    const recs = [];
    const { checks, overallRisk } = riskResult;

    if (overallRisk === "SAFE") {
      recs.push({ icon: "✅", text: "Continue routine monitoring. Current conditions are within acceptable ranges." });
      return recs;
    }

    if (scoreLevel(checks.aqi) >= 2 || scoreLevel(checks.pm25) >= 2) {
      recs.push({ icon: "🌬️", text: "Increase air quality monitoring frequency. Evaluate nearby industrial emission sources for elevated particulate output." });
    }
    if (scoreLevel(checks.pm25) >= 1) {
      recs.push({ icon: "😷", text: "Elevated PM2.5 detected. Sensitive individuals in the vicinity should reduce outdoor exposure." });
    }
    if (scoreLevel(checks.so2) >= 2) {
      recs.push({ icon: "🏭", text: "High SO₂ levels detected. Investigate combustion and sulphur-bearing process emissions at nearby industrial units." });
    }
    if (scoreLevel(checks.no2) >= 2) {
      recs.push({ icon: "🚗", text: "Elevated NO₂ noted. Consider traffic and combustion sources near the monitoring station." });
    }
    if (scoreLevel(checks.wqi) >= 2 || reading.dissolvedOxygen < 5) {
      recs.push({ icon: "💧", text: "Water quality requires attention. Investigate possible industrial discharge or runoff sources. Increase water sampling frequency." });
    }
    if (overallRisk === "CRITICAL") {
      recs.push({ icon: "🚨", text: "CRITICAL conditions detected. Escalate to environmental management team and consider increasing monitoring station inspections." });
    }
    if (recs.length === 0) {
      recs.push({ icon: "📊", text: "Some parameters are above safe thresholds. Maintain increased monitoring and document trend changes." });
    }
    return recs;
  }

  function getRiskColor(risk) {
    return { SAFE: "#22c55e", MODERATE: "#f59e0b", HIGH: "#f97316", CRITICAL: "#ef4444" }[risk] || "#6b7280";
  }

  function getRiskBadgeClass(risk) {
    return { SAFE: "badge-safe", MODERATE: "badge-moderate", HIGH: "badge-high", CRITICAL: "badge-critical" }[risk] || "badge-safe";
  }

  function getRiskEmoji(risk) {
    return { SAFE: "🟢", MODERATE: "🟡", HIGH: "🟠", CRITICAL: "🔴" }[risk] || "⚪";
  }

  return { analyze, getRecommendations, getRiskColor, getRiskBadgeClass, getRiskEmoji, classifyParam, paramLabel };
})();
