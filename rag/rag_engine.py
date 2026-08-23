"""
EcoGuard Golden Corridor — RAG Knowledge Base
Uses FAISS vector store for retrieval-augmented generation.

Implements the RAG pipeline:
Documents → Text Extraction → Chunking → Embeddings → Vector Store → Retrieval → IBM Granite → Answer

NOTE: This is a prototype implementation.
For production use, replace with real environmental regulatory documents.
"""

import os
import json
from typing import List, Dict, Optional

# ============================================================
# ENVIRONMENTAL KNOWLEDGE DOCUMENTS
# ============================================================

ENVIRONMENTAL_DOCUMENTS = [
    {
        "source": "air_quality_reference.txt",
        "content": """
Air Quality Index (AQI) Reference

The Air Quality Index (AQI) is a standardized numerical scale used to communicate how polluted the air currently is.

AQI Categories (Demo Thresholds — Not Official Limits):
- 0–100: SAFE — Air quality is considered satisfactory for most individuals
- 101–150: MODERATE — Some pollutants may affect sensitive groups
- 151–200: HIGH — Members of sensitive groups may experience health effects
- 200+: CRITICAL — Health effects likely; most individuals may be affected

Key Air Pollutants Monitored:
1. PM2.5 (Fine Particulate Matter)
   - Particles ≤ 2.5 micrometers in diameter
   - Can penetrate deep into the lungs and enter the bloodstream
   - Sources: Industrial combustion, vehicle exhaust, biomass burning
   - Demo thresholds: Safe ≤40, Moderate ≤65, High ≤90 µg/m³

2. PM10 (Coarse Particulate Matter)
   - Particles ≤ 10 micrometers in diameter
   - Causes respiratory irritation
   - Sources: Dust, construction, industrial operations
   - Demo thresholds: Safe ≤80, Moderate ≤120, High ≤160 µg/m³

3. SO₂ (Sulphur Dioxide)
   - Produced by burning sulphur-containing fuels
   - Causes respiratory irritation and acid rain
   - Sources: Power plants, metal smelting, chemical industries
   - Demo thresholds: Safe ≤25, Moderate ≤40, High ≤60 µg/m³

4. NO₂ (Nitrogen Dioxide)
   - Produced by combustion at high temperatures
   - Contributes to ozone and PM2.5 formation
   - Sources: Industrial boilers, vehicles, power generation
   - Demo thresholds: Safe ≤40, Moderate ≤60, High ≤80 µg/m³

5. CO (Carbon Monoxide)
   - Odourless gas from incomplete combustion
   - Affects oxygen-carrying capacity of blood
   - Sources: Industrial furnaces, vehicles, chemical plants
   - Demo thresholds: Safe ≤2.0, Moderate ≤4.0, High ≤6.0 mg/m³
"""
    },
    {
        "source": "water_quality_reference.txt",
        "content": """
Water Quality Monitoring Reference

Water Quality Index (WQI) — Composite Score:
- 70–100: GOOD — Suitable for most uses
- 50–69:  MODERATE — Acceptable with some concern
- 35–49:  POOR — Requires investigation and intervention
- <35:    CRITICAL — Serious water quality degradation

Key Water Quality Parameters:

1. pH
   - Measure of acidity/alkalinity (scale 0–14)
   - Healthy range: 6.5–8.5 for most aquatic ecosystems
   - Low pH indicates acidic conditions (possible industrial discharge)
   - High pH indicates alkaline conditions

2. Turbidity (NTU — Nephelometric Turbidity Units)
   - Measures cloudiness/haziness from suspended particles
   - Low turbidity (<10 NTU): Clear water
   - Moderate (10–25 NTU): Some concern
   - High (>25 NTU): Significant particle load, possible pollution

3. Dissolved Oxygen (DO) — mg/L
   - Critical for aquatic life
   - Healthy: >5 mg/L
   - Stressed: 3–5 mg/L
   - Critical: <3 mg/L
   - Low DO indicates organic pollution or industrial discharge

4. Water Temperature (°C)
   - Affects oxygen solubility and aquatic metabolism
   - Elevated temperature can reduce DO and stress aquatic organisms

Industrial Water Pollution:
Industrial effluents may contain heavy metals, chemicals, and organic pollutants.
Regular monitoring and comparison against baseline values is essential.
"""
    },
    {
        "source": "industrial_pollution_golden_corridor.txt",
        "content": """
Industrial Pollution in the Golden Corridor (Vapi–Ankleshwar)

The Vapi–Ankleshwar industrial corridor in Gujarat, India is one of the most industrially active zones in the country.

Industries Present:
- Chemical and agrochemical manufacturing
- Pharmaceutical production
- Textile dyeing and processing
- Petrochemical complexes
- Engineering industries

Environmental Concerns:
1. Air Pollution: Combustion processes, chemical reactions, and fugitive emissions can contribute to elevated PM2.5, PM10, SO₂, and NO₂ levels.
2. Water Pollution: Industrial effluents may affect nearby water bodies. Parameters like pH, turbidity, and dissolved oxygen can be impacted.
3. Land Pollution: Improper storage of industrial waste can lead to soil contamination.

Monitoring Strategy:
- Real-time air quality monitoring at strategic industrial zones
- Water quality monitoring at key industrial discharge and receiving water body points
- Regular analysis and reporting of parameter trends
- Threshold-based automated alerting systems

Risk Classification:
Environmental risk is assessed by comparing current readings against configured monitoring thresholds:
- SAFE: All parameters within acceptable ranges
- MODERATE: Some parameters approaching concern levels
- HIGH: Multiple parameters exceeding moderate thresholds
- CRITICAL: Parameters significantly exceeding thresholds, immediate action recommended

Disclaimer: This document is for educational/prototype purposes. Thresholds used are demo values and do not represent official regulatory limits.
"""
    },
    {
        "source": "environmental_recommendations.txt",
        "content": """
Environmental Monitoring Recommendations

Air Quality Recommendations:

For HIGH or CRITICAL AQI:
1. Increase monitoring frequency at affected stations
2. Investigate nearby industrial emission sources
3. Evaluate combustion processes and chimney emission controls
4. Document and report parameter exceedances through appropriate environmental channels

For Elevated PM2.5:
1. Monitor particulate pollution trends closely
2. Evaluate nearby industrial emission sources and processes
3. Consider stack emission sampling at industrial units
4. Sensitive individuals in the area should reduce outdoor activities

For High SO₂ levels:
1. Investigate sulphur-bearing fuel combustion processes
2. Evaluate industrial process emission controls
3. Check for sulphur recovery systems in nearby industrial units

Water Quality Recommendations:

For Low WQI (<50):
1. Collect water samples for detailed laboratory analysis
2. Investigate possible industrial discharge sources upstream
3. Compare with baseline water quality data
4. Increase water quality sampling frequency

For Low Dissolved Oxygen (<5 mg/L):
1. Identify possible sources of organic loading
2. Investigate industrial effluent discharge points
3. Monitor aquatic ecosystem health indicators

General Recommendations:
1. Maintain regular monitoring schedules
2. Keep records of all parameter readings and exceedances
3. Establish baseline readings for trend comparison
4. Use monitoring data to inform industrial environmental management
5. Review and update configured thresholds periodically

Note: These recommendations are informational and do not constitute official regulatory instructions.
"""
    }
]

# ============================================================
# RAG IMPLEMENTATION
# ============================================================

class EcoGuardRAG:
    """
    Simple RAG implementation for EcoGuard.
    
    Production upgrade path:
    1. Replace SimpleTextSplitter with LangChain RecursiveCharacterTextSplitter
    2. Replace keyword matching with FAISS + sentence-transformers embeddings
    3. Add more comprehensive environmental documents
    """
    
    def __init__(self):
        self.chunks: List[Dict] = []
        self.indexed = False
    
    def _split_document(self, doc: Dict, chunk_size: int = 500, overlap: int = 50) -> List[Dict]:
        """Split document into overlapping chunks."""
        content = doc["content"].strip()
        chunks = []
        start = 0
        chunk_id = 0
        while start < len(content):
            end = start + chunk_size
            chunk_text = content[start:end]
            
            # Try to break at paragraph boundary
            last_newline = chunk_text.rfind('\n\n')
            if last_newline > chunk_size // 2:
                chunk_text = chunk_text[:last_newline]
            
            if chunk_text.strip():
                chunks.append({
                    "id": f"{doc['source']}_chunk_{chunk_id}",
                    "source": doc["source"],
                    "content": chunk_text.strip(),
                    "start_char": start
                })
                chunk_id += 1
            
            start = start + len(chunk_text) - overlap
        
        return chunks
    
    def build_index(self):
        """Build the knowledge base index."""
        print("Building EcoGuard RAG Knowledge Base...")
        
        all_chunks = []
        for doc in ENVIRONMENTAL_DOCUMENTS:
            chunks = self._split_document(doc)
            all_chunks.extend(chunks)
            print(f"  Processed: {doc['source']} → {len(chunks)} chunks")
        
        self.chunks = all_chunks
        self.indexed = True
        print(f"  Total chunks indexed: {len(self.chunks)}")
        
        # Try to build FAISS index if available
        try:
            self._build_faiss_index()
        except ImportError:
            print("  FAISS/sentence-transformers not available. Using keyword retrieval fallback.")
    
    def _build_faiss_index(self):
        """Build FAISS vector index using sentence-transformers embeddings."""
        from sentence_transformers import SentenceTransformer
        import faiss
        import numpy as np
        
        print("  Building FAISS vector index...")
        model = SentenceTransformer('all-MiniLM-L6-v2')
        texts = [c["content"] for c in self.chunks]
        embeddings = model.encode(texts, show_progress_bar=True)
        
        dimension = embeddings.shape[1]
        self.faiss_index = faiss.IndexFlatL2(dimension)
        self.faiss_index.add(np.array(embeddings, dtype='float32'))
        self.embedding_model = model
        self.use_faiss = True
        print(f"  FAISS index built: {self.faiss_index.ntotal} vectors, dim={dimension}")
    
    def retrieve(self, query: str, top_k: int = 3) -> List[Dict]:
        """Retrieve relevant chunks for a query."""
        if not self.indexed:
            self.build_index()
        
        # Try FAISS retrieval first
        if hasattr(self, 'use_faiss') and self.use_faiss:
            return self._retrieve_faiss(query, top_k)
        
        # Fallback: keyword-based retrieval
        return self._retrieve_keyword(query, top_k)
    
    def _retrieve_keyword(self, query: str, top_k: int = 3) -> List[Dict]:
        """Simple keyword-based retrieval (fallback)."""
        query_lower = query.lower()
        scored = []
        
        for chunk in self.chunks:
            score = 0
            content_lower = chunk["content"].lower()
            for word in query_lower.split():
                if len(word) > 3:  # skip short words
                    score += content_lower.count(word)
            scored.append((score, chunk))
        
        scored.sort(key=lambda x: x[0], reverse=True)
        return [c for _, c in scored[:top_k] if _ > 0]
    
    def _retrieve_faiss(self, query: str, top_k: int = 3) -> List[Dict]:
        """FAISS-based semantic retrieval."""
        import numpy as np
        query_embedding = self.embedding_model.encode([query])
        distances, indices = self.faiss_index.search(np.array(query_embedding, dtype='float32'), top_k)
        return [self.chunks[i] for i in indices[0] if i < len(self.chunks)]
    
    def get_context(self, query: str, top_k: int = 3) -> str:
        """Get formatted context string for LLM prompt."""
        chunks = self.retrieve(query, top_k)
        if not chunks:
            return "No relevant environmental knowledge found."
        return "\n\n---\n\n".join([f"[Source: {c['source']}]\n{c['content']}" for c in chunks])
    
    def get_info(self) -> Dict:
        return {
            "total_documents": len(ENVIRONMENTAL_DOCUMENTS),
            "total_chunks": len(self.chunks),
            "indexed": self.indexed,
            "sources": [d["source"] for d in ENVIRONMENTAL_DOCUMENTS],
            "retrieval_method": "FAISS (semantic)" if hasattr(self, 'use_faiss') and self.use_faiss else "Keyword (fallback)"
        }


# ============================================================
# SINGLETON INSTANCE
# ============================================================
rag_engine = EcoGuardRAG()

def get_rag_engine() -> EcoGuardRAG:
    if not rag_engine.indexed:
        rag_engine.build_index()
    return rag_engine


if __name__ == "__main__":
    print("EcoGuard RAG Knowledge Base Demo")
    print("="*50)
    rag = get_rag_engine()
    
    test_queries = [
        "What is PM2.5?",
        "What are the recommendations for high SO₂ levels?",
        "Explain water quality monitoring",
        "How is AQI classified?",
    ]
    
    for q in test_queries:
        print(f"\nQuery: {q}")
        chunks = rag.retrieve(q, top_k=2)
        for i, chunk in enumerate(chunks, 1):
            print(f"  Chunk {i} [{chunk['source']}]: {chunk['content'][:150]}...")
    
    print(f"\nRAG Info: {rag.get_info()}")
