# India Weather Agent 🇮🇳🌤️🤖

An autonomous meteorological **Agentic AI** tailored for **India and global weather intelligence**, built with **Node.js, Express, TypeScript, Ollama**, and the **India Weather Engine (Open-Meteo & CPCB NAQI)**.

---

## 🌟 Key Capabilities

- **Autonomous Agentic Loop**: Intelligently decomposes complex weather queries, executes tool calls, observes real-time meteorological data, and synthesizes actionable insights.
- **India-First Meteorological Engine**:
  - **Indian Cities & Districts Directory**: Built-in instant geocoding for Indian state capitals, metros, and tier-1/tier-2 hubs (New Delhi, Mumbai, Bengaluru, Hyderabad, Chennai, Kolkata, Pune, Jaipur, Lucknow, Ahmedabad, Kochi, Goa, etc.) with India-first search bias.
  - **CPCB National Air Quality Index (NAQI)**: Indian Central Pollution Control Board standard sub-index calculations (Good, Satisfactory, Moderate, Poor, Very Poor, Severe) with localized health advisories, PM2.5, and PM10 metrics.
  - **Indian Standard Time (IST)**: Synchronized with `Asia/Kolkata` (UTC+5:30).
  - **Monsoon & Seasonal Telemetry**: Captures Southwest/Northeast monsoon downpours, precipitation probabilities, tropical heat indices, and winter fog/smog.
- **Dual Tool Calling Pipeline**:
  - **Native Ollama Tool Calling**: Direct function calling support for models like `qwen2.5`, `llama3.1`, `llama3.2`, `mistral`.
  - **ReAct & Heuristic Fallback**: Zero-failure execution even with smaller models (e.g. `qwen2.5:1.5b`) or during offline LLM warm-ups.
- **100% Free & Zero-Key Access**: Real-time telemetry requiring **no API keys, subscriptions, or credit cards**.
- **Interactive Web Dashboard**: Glassmorphic dark-mode single-page interface served directly by Express (`/public`).
- **Tool Suite**:
  - `search_location`: Geocodes Indian cities, districts, and landmarks into precise coordinates.
  - `get_current_weather`: Real-time temperature (°C), apparent temperature, humidity, wind, and monsoon conditions.
  - `get_weather_forecast`: Multi-day outlooks (1-14 days), high/low temps, rain probability, sunrise/sunset.
  - `get_air_quality`: Real-time CPCB NAQI, US AQI, PM2.5, PM10, UV index, and health guidance.

---

## 🏛️ Project Architecture

```
weather-agent/
├── public/                    # Server-served static frontend
│   ├── index.html             # Responsive Glassmorphic Dashboard (India-Focused)
│   ├── css/style.css          # Dark UI, weather metric cards, tool badges
│   └── js/app.js              # Client chat logic, stream & thought trace
├── src/
│   ├── app.ts                 # Express app, static serving, middleware chain
│   ├── server.ts              # Server bootstrap & graceful shutdown
│   ├── config/
│   │   ├── app.config.ts      # Validated environment configuration (India defaults)
│   │   ├── ollama.config.ts   # Singleton Ollama SDK client
│   │   └── prompt.config.ts   # India Meteorological Agent system instructions
│   ├── agent/
│   │   ├── weather.agent.ts   # Agentic execution engine (Loop, Tool Calling, Fallback)
│   │   └── agent.types.ts     # TypeScript interfaces for traces and widgets
│   ├── tools/
│   │   ├── index.ts           # Tool registry & schemas (Ollama / OpenAI format)
│   │   ├── geocode.tool.ts    # Indian & Global Geocoding Tool
│   │   ├── weather.tool.ts    # Current weather retrieval tool
│   │   ├── forecast.tool.ts   # Multi-day forecast retrieval tool
│   │   └── aqi.tool.ts        # CPCB National Air Quality Index (NAQI) tool
│   ├── services/
│   │   ├── open-meteo.service.ts # India Weather Service & CPCB NAQI engine
│   │   └── ollama.service.ts     # Ollama client health & model inspector
│   ├── controllers/
│   │   └── agent.controller.ts   # Chat, tools, and direct weather handlers
│   ├── routes/
│   │   ├── index.ts              # /health & root router
│   │   └── agent.routes.ts       # /api/agent/chat & /api/agent/tools
│   ├── middlewares/
│   │   ├── error.middleware.ts    # Centralized 404 & error handlers
│   │   └── validate.middleware.ts # Chat payload validation
├── .env.example               # Environment variables template (India settings)
├── test.http                  # VS Code REST Client test queries for India
├── package.json               # Dependencies and scripts
└── tsconfig.json              # Strict TypeScript configuration
```

---

## 🚀 Quick Start

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- *(Optional)* [Ollama](https://ollama.ai/) running locally (e.g. `ollama run qwen2.5:1.5b` or `ollama run llama3.2`). The agent includes an autonomous heuristic fallback if Ollama is offline or starting up.

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment
```bash
cp .env.example .env
```
*(On Windows PowerShell: `Copy-Item .env.example .env`)*

### 4. Run Development Server
```bash
npm run dev
```

The application will start at:
- **Web UI:** [http://localhost:5000](http://localhost:5000)
- **Health Check:** [http://localhost:5000/api/health](http://localhost:5000/api/health)

### 5. Build for Production
```bash
npm run build
npm start
```

---

## 📡 API Endpoints

### 1. Health Status
- **Method:** `GET /api/health`
- **Response:**
  ```json
  {
    "status": "ok",
    "service": "India Weather Agent API",
    "region": "IN",
    "timezone": "Asia/Kolkata",
    "uptime": 14.5,
    "ollama": { "reachable": true, "defaultModel": "qwen2.5:1.5b" },
    "weatherApi": {
      "provider": "India Weather Engine (Open-Meteo & CPCB NAQI)",
      "standard": "CPCB National Air Quality Index & WMO",
      "status": "connected (active/zero-key)"
    }
  }
  ```

### 2. Agent Chat
- **Method:** `POST /api/agent/chat`
- **Request Body:**
  ```json
  {
    "message": "What is the weather and CPCB AQI in Delhi NCR right now?",
    "units": "metric"
  }
  ```
- **Response:**
  ```json
  {
    "success": true,
    "data": {
      "message": "...",
      "trace": [
        { "step": 1, "type": "thought", "message": "Analyzing user intent..." },
        { "step": 2, "type": "tool_call", "name": "get_current_weather", "input": { "location": "Delhi NCR" } },
        { "step": 3, "type": "tool_result", "name": "get_current_weather", "output": { ... } },
        { "step": 4, "type": "tool_call", "name": "get_air_quality", "input": { "location": "Delhi NCR" } },
        { "step": 5, "type": "tool_result", "name": "get_air_quality", "output": { ... } }
      ],
      "toolsUsed": ["get_current_weather", "get_air_quality"],
      "durationMs": 350
    }
  }
  ```

---

## 📄 License
MIT © narendrapala2210
