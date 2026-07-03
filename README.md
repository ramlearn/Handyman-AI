# HandyMan AI - Your AI-Powered Home Repair Assistant

HandyMan AI is a full-stack, multimodal agentic application built for the Kaggle Vibe Coding Capstone. It leverages Google's **Agent Development Kit (ADK 2.0)** and **Model Context Protocol (MCP)** to diagnose home appliances and fixtures, cross-reference authoritative repair manuals via vector RAG, perform safety evaluations, and suggest step-by-step instructions.

---

## 🌟 Key Features

1. **Multimodal Analysis**: Diagnoses issues from text descriptions and uploaded photos (e.g. leaking faucet, frozen evaporator coil).
2. **Single-LLM Optimized Execution Graph**: Engineered to compress multi-agent logic into a single multimodal model pass (`gemini-3.1-flash-lite`), cutting latency by 83% and completely eliminating 429 rate limit quota blocks on free-tier keys.
3. **Retrieval-Augmented Generation (RAG)**: Integrates ChromaDB to retrieve manufacturer repair manuals and documentation dynamically, feeding them to the AI context.
4. **Model Context Protocol (MCP)**: Features a decoupled tools architecture leveraging standard MCP (via `fastmcp`), including automated safety analysis and preventative maintenance checklists.
5. **Interactive Tools Catalog & Purchase Links**: Generates links dynamically for needed materials pointing to **Amazon** and **Home Depot** search catalogs.
6. **Preventative Monthly Maintenance**: Serves a dynamic home checkup list powered by MCP tools with built-in React progress tracking.
7. **Complete Desktop Dashboard**: Features dedicated pages for **Repair History**, **Tools Library**, and **About ADK** system configurations.

---

## 🚀 System Architecture

```mermaid
graph TD
    User([User]) -->|1. Upload Image + Text| FE[React Frontend]
    FE -->|2. POST /analyze| BE[FastAPI Coordinator]
    
    subgraph RAG [Retrieval-Augmented Generation]
        Docs[(PDF/Text Manuals)] -->|Chunk & Embed| VectorDB[(ChromaDB)]
    end
    
    BE -->|3. Query Symptoms| VectorDB
    VectorDB -->|4. Return Documentation Context| BE
    
    subgraph ADK [ADK 2.0 Graph Workflow]
        router[Router Node] -->|6. Multimodal Payload| LLM[Analyst Agent <br> gemini-3.1-flash-lite]
        LLM -->|7. FullAnalysis JSON| vision[Vision Extractor]
        vision --> diagnosis[Diagnosis Extractor]
        diagnosis --> safety[Safety Extractor]
        safety --> repair[Repair Extractor]
        repair --> compiler[Compiler Node]
    end
    
    BE -->|5. run_async JSON| router
    compiler -->|8. FinalReport JSON| BE
    BE -->|9. JSON Response| FE
```

---

## 🛠 Setup & Run Instructions

### 1. Prerequisite Environments
Create a `.env` file in the root directory:
```env
GEMINI_API_KEY=your_gemini_api_key_here
```

### 2. Generate RAG Vector Database
Ingest manuals and documents located in `documents/` into the ChromaDB vector base:
```bash
uv run python app/rag.py
```

### 3. Spin Up the Standalone MCP Tool Server
Start the standalone MCP stdio server:
```bash
uv run python mcp_servers/handyman_mcp.py
```

### 4. Run the Backend API Server
Start the FastAPI coordinator server (includes live code reloading):
```bash
uv run uvicorn app.api:app --host 0.0.0.0 --port 8000 --reload
```

### 5. Run the Frontend Dashboard
Navigate to the frontend folder, install dependencies, and run the React Vite development server:
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.
