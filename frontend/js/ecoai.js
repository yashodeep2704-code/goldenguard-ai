// ============================================================
// EcoGuard Golden Corridor — EcoAI Assistant Engine
// Simulates IBM Granite + RAG-based environmental intelligence.
// Uses pattern matching + RAG knowledge retrieval + templated responses.
// Powered by IBM Granite (simulated for prototype demo).
// ============================================================

const EcoAI = (() => {

  // Simulated RAG retrieval: find relevant knowledge chunks
  function retrieveKnowledge(query) {
    const q = query.toLowerCase();
    const topicMap = {
      "aqi": ["AQI", "air quality index"],
      "pm2.5": ["PM2.5", "fine particle", "particulate"],
      "pm10": ["PM10", "coarse particle"],
      "so2": ["SO2", "sulphur", "sulfur"],
      "no2": ["NO2", "nitrogen"],
      "co": ["CO", "carbon monoxide"],
      "water": ["Water Quality Index", "dissolved oxygen", "turbidity", "wqi", "water quality"],
      "industrial": ["Industrial Pollution", "industrial"]
    };
    const relevant = [];
    for (const [topic, keywords] of Object.entries(topicMap)) {
      if (keywords.some(k => q.includes(k.toLowerCase()) || q.includes(topic))) {
        const chunk = RAG_KNOWLEDGE.find(r => r.topic.toLowerCase().includes(topic) ||
          keywords.some(k => r.topic.toLowerCase().includes(k.toLowerCase())));
        if (chunk) relevant.push(chunk);
      }
    }
    if (relevant.length === 0) {
      // Return general air quality and industrial chunks as default context
      relevant.push(RAG_KNOWLEDGE[0], RAG_KNOWLEDGE[7]);
    }
    return relevant.slice(0, 3);
  }

  // Build contextual summary from current readings
  function buildDataContext() {
    const locs = Object.entries(CURRENT_READINGS).map(([id, r]) => {
      const loc = DEMO_LOCATIONS.find(l => l.id === id);
      return { id, name: loc ? loc.name : id, ...r };
    });
    return locs;
  }

  // Find worst location
  function getWorstLocation() {
    const locs = buildDataContext();
    const order = { CRITICAL: 4, HIGH: 3, MODERATE: 2, SAFE: 1 };
    return locs.sort((a, b) => (order[b.risk] || 0) - (order[a.risk] || 0))[0];
  }

  // ---- Intent matching ----
  function detectIntent(query) {
    const q = query.toLowerCase();
    if (/highest.*(pollut|aqi|risk)|worst.*(location|area|place)/.test(q))       return "WORST_LOCATION";
    if (/why.*(high risk|critical|risk)|explain.*(risk|classif)/.test(q))          return "EXPLAIN_RISK";
    if (/compare.*(vapi|sarigam|panoli|ankleshwar|bharuch)/.test(q))              return "COMPARE_LOCATIONS";
    if (/compare.*(location|area|station)/.test(q))                                return "COMPARE_ALL";
    if (/what is.*(pm2\.5|pm10|so2|no2|aqi|co|turbidity|dissolved)/.test(q))     return "DEFINE_PARAM";
    if (/ankleshwar/.test(q))                                                      return "LOCATION_DETAIL";
    if (/vapi/.test(q))                                                            return "LOCATION_DETAIL";
    if (/sarigam/.test(q))                                                         return "LOCATION_DETAIL";
    if (/panoli/.test(q))                                                          return "LOCATION_DETAIL";
    if (/bharuch/.test(q))                                                         return "LOCATION_DETAIL";
    if (/increase|trend|worsen|rising|declin/.test(q))                            return "TREND";
    if (/recommend|action|what.*(should|can)|improve/.test(q))                    return "RECOMMENDATIONS";
    if (/current.*(situation|overview|status)|explain.*pollution/.test(q))        return "OVERVIEW";
    if (/alert/.test(q))                                                           return "ALERTS";
    if (/water/.test(q))                                                           return "WATER_QUALITY";
    if (/pm2\.5|pm10/.test(q))                                                    return "DEFINE_PARAM";
    if (/so2|sulph|sulfur/.test(q))                                               return "DEFINE_PARAM";
    return "GENERAL";
  }

  // ---- Extract location from query ----
  function extractLocation(query) {
    const q = query.toLowerCase();
    if (q.includes("ankleshwar")) return "ankleshwar";
    if (q.includes("vapi"))       return "vapi";
    if (q.includes("sarigam"))    return "sarigam";
    if (q.includes("panoli"))     return "panoli";
    if (q.includes("bharuch"))    return "bharuch";
    return null;
  }

  // ---- Response generators (IBM Granite–style templating) ----
  function respondWorstLocation() {
    const worst = getWorstLocation();
    const ra = RiskEngine.analyze(worst);
    return {
      title: "Highest Pollution Location",
      text: `📍 **${worst.name}** currently shows the highest pollution levels among all monitored stations.\n\n**AQI:** ${worst.aqi} | **PM2.5:** ${worst.pm25} µg/m³ | **Risk:** ${worst.risk}\n\n${ra.explanation}\n\n${RiskEngine.getRecommendations(ra, worst).map(r => `${r.icon} ${r.text}`).join("\n")}`,
      sources: retrieveKnowledge("AQI PM2.5 industrial pollution")
    };
  }

  function respondExplainRisk(locId) {
    const id = locId || "ankleshwar";
    const r = CURRENT_READINGS[id];
    const loc = DEMO_LOCATIONS.find(l => l.id === id);
    const ra = RiskEngine.analyze(r);
    const recs = RiskEngine.getRecommendations(ra, r);
    return {
      title: `Risk Explanation — ${loc ? loc.name : id}`,
      text: `🔎 **Risk Classification: ${ra.overallRisk}**\n\n${ra.explanation}\n\n**Current Readings:**\n• AQI: ${r.aqi}  • PM2.5: ${r.pm25} µg/m³  • PM10: ${r.pm10} µg/m³\n• SO₂: ${r.so2} µg/m³  • NO₂: ${r.no2} µg/m³  • WQI: ${r.waterQualityIndex}\n\n**Recommendations:**\n${recs.map(rc => `${rc.icon} ${rc.text}`).join("\n")}`,
      sources: retrieveKnowledge("industrial pollution AQI PM2.5 SO2")
    };
  }

  function respondCompare(query) {
    const locs = buildDataContext();
    const order = { CRITICAL: 4, HIGH: 3, MODERATE: 2, SAFE: 1 };
    const sorted = [...locs].sort((a, b) => (order[b.risk] || 0) - (order[a.risk] || 0));

    // Check if specific locations mentioned
    const mentioned = locs.filter(l => query.toLowerCase().includes(l.id) ||
      query.toLowerCase().includes(l.name.toLowerCase().split(" ")[0].toLowerCase()));
    const target = mentioned.length >= 2 ? mentioned : sorted.slice(0, 5);

    const rows = target.map(l =>
      `• **${l.name}** — AQI: ${l.aqi}, PM2.5: ${l.pm25}, SO₂: ${l.so2}, WQI: ${l.waterQualityIndex}, Risk: ${RiskEngine.getRiskEmoji(l.risk)} ${l.risk}`
    ).join("\n");
    return {
      title: "Location Comparison",
      text: `📊 **Pollution Comparison (${target.map(l => l.name.split(" ")[0]).join(" vs ")})**\n\n${rows}\n\n**Highest Risk:** ${sorted[0].name} (${sorted[0].risk})\n**Cleanest Location:** ${sorted[sorted.length-1].name} (${sorted[sorted.length-1].risk})`,
      sources: retrieveKnowledge("AQI industrial")
    };
  }

  function respondLocationDetail(locId) {
    const r = CURRENT_READINGS[locId];
    const loc = DEMO_LOCATIONS.find(l => l.id === locId);
    const ra = RiskEngine.analyze(r);
    const recs = RiskEngine.getRecommendations(ra, r);
    return {
      title: `Station Report — ${loc ? loc.name : locId}`,
      text: `📍 **${loc ? loc.name : locId}** | Risk: ${RiskEngine.getRiskEmoji(ra.overallRisk)} **${ra.overallRisk}**\n\n**Air Quality:**\n• AQI: ${r.aqi}  • PM2.5: ${r.pm25} µg/m³  • PM10: ${r.pm10} µg/m³\n• SO₂: ${r.so2} µg/m³  • NO₂: ${r.no2} µg/m³  • CO: ${r.co} mg/m³\n\n**Water Quality:**\n• pH: ${r.ph}  • Turbidity: ${r.turbidity} NTU  • DO: ${r.dissolvedOxygen} mg/L  • WQI: ${r.waterQualityIndex}\n\n**Assessment:** ${ra.explanation}\n\n**Recommendations:**\n${recs.map(rc => `${rc.icon} ${rc.text}`).join("\n")}`,
      sources: retrieveKnowledge("industrial pollution water")
    };
  }

  function respondDefineParam(query) {
    const q = query.toLowerCase();
    let topic = "AQI";
    if (q.includes("pm2.5") || q.includes("pm 2.5")) topic = "PM2.5";
    else if (q.includes("pm10")) topic = "PM10";
    else if (q.includes("so2") || q.includes("sulph")) topic = "SO2";
    else if (q.includes("no2") || q.includes("nitro")) topic = "NO2";
    else if (q.includes("co") || q.includes("carbon mono")) topic = "CO";
    else if (q.includes("turbid")) topic = "Turbidity";
    else if (q.includes("dissolved")) topic = "Dissolved Oxygen";
    else if (q.includes("water")) topic = "Water Quality Index";

    const chunk = RAG_KNOWLEDGE.find(k =>
      k.topic.toLowerCase().includes(topic.toLowerCase().replace("₂", "2").replace("₁₀","10"))
    ) || RAG_KNOWLEDGE[0];

    return {
      title: `What is ${chunk.topic}?`,
      text: `📚 **${chunk.topic}**\n\n${chunk.content}\n\n*This information is retrieved from the EcoGuard Environmental Knowledge Base using RAG.*`,
      sources: [chunk]
    };
  }

  function respondTrend() {
    const locs = buildDataContext();
    const increasing = locs.filter(l => l.aqi > 130 || l.pm25 > 60).map(l => l.name.split(" ")[0]);
    return {
      title: "Pollution Trends",
      text: `📈 **Current Pollution Trend Analysis**\n\nBased on the most recent simulated readings:\n\n• **Increasing concern:** ${increasing.join(", ")} show elevated air quality parameters.\n• Ankleshwar continues to record the highest AQI (${CURRENT_READINGS.ankleshwar.aqi}) and PM2.5 (${CURRENT_READINGS.ankleshwar.pm25} µg/m³).\n• Bharuch currently shows the most favorable air quality (AQI: ${CURRENT_READINGS.bharuch.aqi}).\n• Water quality indicators are showing concern at Ankleshwar and Panoli stations.\n\n*Note: Trends are based on simulated demo data.*`,
      sources: retrieveKnowledge("PM2.5 AQI industrial")
    };
  }

  function respondRecommendations() {
    const worst = getWorstLocation();
    const ra = RiskEngine.analyze(worst);
    const recs = RiskEngine.getRecommendations(ra, CURRENT_READINGS[worst.id]);
    return {
      title: "Environmental Recommendations",
      text: `💡 **EcoAI Environmental Recommendations**\n\nBased on current monitoring data, the following actions are recommended:\n\n${recs.map(r => `${r.icon} ${r.text}`).join("\n\n")}\n\n**General Guidance:**\n✅ Maintain regular monitoring schedules at all five stations.\n📋 Document and report parameter exceedances through appropriate environmental channels.\n🔄 Review and update configured thresholds periodically.\n\n*Recommendations are informational and not official regulatory instructions.*`,
      sources: retrieveKnowledge("industrial pollution")
    };
  }

  function respondOverview() {
    const locs = buildDataContext();
    const critical = locs.filter(l => l.risk === "CRITICAL");
    const high = locs.filter(l => l.risk === "HIGH");
    const moderate = locs.filter(l => l.risk === "MODERATE");
    const safe = locs.filter(l => l.risk === "SAFE");
    const avgAqi = Math.round(locs.reduce((s, l) => s + l.aqi, 0) / locs.length);

    return {
      title: "Current Pollution Overview",
      text: `🌍 **EcoGuard Golden Corridor — Current Status**\n\n**Summary:**\n• Average AQI across all stations: **${avgAqi}**\n• 🔴 Critical Risk Zones: ${critical.length > 0 ? critical.map(l=>l.name.split(" ")[0]).join(", ") : "None"}\n• 🟠 High Risk Zones: ${high.length > 0 ? high.map(l=>l.name.split(" ")[0]).join(", ") : "None"}\n• 🟡 Moderate Risk Zones: ${moderate.length > 0 ? moderate.map(l=>l.name.split(" ")[0]).join(", ") : "None"}\n• 🟢 Safe Zones: ${safe.length > 0 ? safe.map(l=>l.name.split(" ")[0]).join(", ") : "None"}\n\n**Most Concerning:** Ankleshwar Industrial Area with AQI ${CURRENT_READINGS.ankleshwar.aqi}, PM2.5 ${CURRENT_READINGS.ankleshwar.pm25} µg/m³, and SO₂ at ${CURRENT_READINGS.ankleshwar.so2} µg/m³.\n\n**Cleanest Location:** Bharuch Region (AQI: ${CURRENT_READINGS.bharuch.aqi}, Risk: MODERATE).\n\n*Data is simulated for educational/prototype purposes.*`,
      sources: retrieveKnowledge("AQI industrial pollution")
    };
  }

  function respondAlerts() {
    const active = DEMO_ALERTS.filter(a => a.status === "ACTIVE");
    const rows = active.map(a =>
      `${RiskEngine.getRiskEmoji(a.severity)} **[${a.severity}]** ${a.location} — ${a.parameter}: ${a.value}${a.unit}\n   _${a.reason}_`
    ).join("\n\n");
    return {
      title: "Active Alerts",
      text: `🚨 **Active Pollution Alerts (${active.length})**\n\n${rows}\n\n*Visit the Alerts section for full details.*`,
      sources: []
    };
  }

  function respondWaterQuality() {
    const locs = buildDataContext();
    const sorted = [...locs].sort((a, b) => a.waterQualityIndex - b.waterQualityIndex);
    const rows = sorted.map(l =>
      `• **${l.name.split(" ")[0]}** — WQI: ${l.waterQualityIndex}, pH: ${l.ph}, DO: ${l.dissolvedOxygen} mg/L, Turbidity: ${l.turbidity} NTU`
    ).join("\n");
    return {
      title: "Water Quality Summary",
      text: `💧 **Water Quality Across Monitored Locations**\n\n${rows}\n\n**Poorest Water Quality:** ${sorted[0].name.split(" ")[0]} (WQI: ${sorted[0].waterQualityIndex})\n**Best Water Quality:** ${sorted[sorted.length-1].name.split(" ")[0]} (WQI: ${sorted[sorted.length-1].waterQualityIndex})\n\n*A WQI above 70 is considered good; 50–70 moderate; below 50 requires attention.*`,
      sources: retrieveKnowledge("water quality dissolved oxygen turbidity")
    };
  }

  function respondGeneral(query) {
    const knowledge = retrieveKnowledge(query);
    return {
      title: "Environmental Information",
      text: `🤖 **EcoAI Response**\n\nBased on the EcoGuard Environmental Knowledge Base:\n\n${knowledge.map(k => `📚 **${k.topic}:** ${k.content}`).join("\n\n")}\n\nFor specific location data, try asking:\n• "Which location has the highest pollution?"\n• "Explain the risk at Ankleshwar"\n• "Compare Vapi and Ankleshwar"\n• "What is PM2.5?"`,
      sources: knowledge
    };
  }

  // ---- Main query handler ----
  function query(userQuery) {
    const intent = detectIntent(userQuery);
    const locId = extractLocation(userQuery);

    let response;
    switch (intent) {
      case "WORST_LOCATION":     response = respondWorstLocation(); break;
      case "EXPLAIN_RISK":       response = respondExplainRisk(locId); break;
      case "COMPARE_LOCATIONS":
      case "COMPARE_ALL":        response = respondCompare(userQuery); break;
      case "LOCATION_DETAIL":    response = respondLocationDetail(locId); break;
      case "DEFINE_PARAM":       response = respondDefineParam(userQuery); break;
      case "TREND":              response = respondTrend(); break;
      case "RECOMMENDATIONS":    response = respondRecommendations(); break;
      case "OVERVIEW":           response = respondOverview(); break;
      case "ALERTS":             response = respondAlerts(); break;
      case "WATER_QUALITY":      response = respondWaterQuality(); break;
      default:                   response = respondGeneral(userQuery); break;
    }

    return response;
  }

  // Generate dashboard insight
  function generateDashboardInsight() {
    const worst = getWorstLocation();
    const ra = RiskEngine.analyze(worst);
    const elevated = Object.entries(ra.checks)
      .filter(([, v]) => ["HIGH", "CRITICAL"].includes(v))
      .map(([k]) => RiskEngine.paramLabel(k));

    return `${worst.name} currently shows the highest pollution score among monitored locations.` +
      (elevated.length > 0 ? ` Elevated ${elevated.join(", ")} values are the primary contributors to its current ${ra.overallRisk} risk classification.` : "") +
      " Increased monitoring is recommended.";
  }

  // Format markdown-style response to HTML
  function formatResponse(text) {
    return text
      .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
      .replace(/_(.*?)_/g, "<em>$1</em>")
      .replace(/\n/g, "<br>");
  }

  return { query, generateDashboardInsight, formatResponse, buildDataContext };
})();
