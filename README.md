# Weather Agent 🌤️🤖

An autonomous meteorological **Agentic AI** built with **Node.js, Express, TypeScript, Ollama**, and **Open-Meteo**.

---

## 🌟 Key Capabilities

- **Autonomous Agentic Loop**: Intelligently decomposes complex weather queries, executes tool calls, observes real-time meteorological data, and synthesizes human-readable insights.
- **Dual Tool Calling Pipeline**:
  - **Native Ollama Tool Calling**: Direct function calling support for models like `qwen2.5`, `llama3.1`, `llama3.2`, `mistral`.
  - **ReAct & Heuristic Fallback**: Zero-failure execution even with smaller models (e.g. `qwen2.5:1.5b`) or during offline LLM warm-ups.
- **100% Free Open-Source Meteorological Data**: Integrates directly with [Open-Meteo](https://open-meteo.com/) — **no API keys or signups required**.
- **Interactive Server-Served Web Dashboard**: Glassmorphic, dark-mode single-page interface served directly by Express (`/public`).
- **Tool Suite**:
  - `search_location`: Geocodes city names/landmarks into precise latitude/longitude and timezones.
  - `get_current_weather`: Real-time temperature, wind, humidity, weather codes, and precipitation.
  - `get_weather_forecast`: Multi-day outlooks (1-14 days), high/low temps, rain probability, sunrise/sunset.
  - `get_air_quality`: Real-time AQI, PM2.5, PM10, UV index, and actionable health guidance.

---

## 🏛️ Project Architecture

```
weather-agent/
├── public/                    # Server-served static frontend
│   ├── index.html             # Responsive Glassmorphic Dashboard
│   ├── css/style.css          # Dark UI, weather metric cards, tool badges
│   └── js/app.js              # Client chat logic, stream & thought trace
├── src/
│   ├── app.ts                 # Express app, static serving, middleware chain
│   ├── server.ts              # Server bootstrap & graceful shutdown
│   ├── config/
│   │   ├── app.config.ts      # Validated environment configuration
│   │   ├── ollama.config.ts   # Singleton Ollama SDK client
│   │   └── prompt.config.ts   # Meteorological Agent system instructions
│   ├── agent/
│   │   ├── weather.agent.ts   # Agentic execution engine (Loop, Tool Calling, Fallback)
│   │   └── agent.types.ts     # TypeScript interfaces for traces and widgets
│   ├── tools/
│   │   ├── index.ts           # Tool registry & schemas (Ollama / OpenAI format)
│   │   ├── geocode.tool.ts    # Open-Meteo Geocoding
│   │   ├── weather.tool.ts    # Current weather retrieval
│   │   ├── forecast.tool.ts   # Multi-day forecast retrieval
│   │   └── aqi.tool.ts        # Air Quality Index (AQI) retrieval
│   ├── services/
│   │   ├── open-meteo.service.ts # REST client for open-meteo.com endpoints
│   │   └── ollama.service.ts     # Ollama client health & model inspector
│   ├── controllers/
│   │   └── agent.controller.ts   # Chat, tools, and direct weather handlers
│   ├── routes/
│   │   ├── index.ts              # /health & root router
│   │   └── agent.routes.ts       # /api/agent/chat & /api/agent/tools
│   └── middlewares/
│       ├── error.middleware.ts    # Centralized 404 & error handlers
│       └── validate.middleware.ts # Chat payload validation
├── .env.example               # Environment variables template
├── package.json               # Dependencies and scripts
└── tsconfig.json              # Strict TypeScript configuration
```

---

## 🚀 Quick Start

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (v18+)
- *(Optional)* [Ollama](https://ollama.ai/) installed and running locally with your favorite model (e.g. `ollama run qwen2.5:1.5b` or `ollama run llama3.2`). Note: The agent features a resilient direct fallback if Ollama is starting up or offline.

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
    "uptime": 14.5,
    "ollama": { "reachable": true, "defaultModel": "qwen2.5:1.5b" },
    "weatherApi": { "provider": "Open-Meteo", "status": "connected (keyless/open-source)" }
  }
  ```

### 2. Agent Chat
- **Method:** `POST /api/agent/chat`
- **Request Body:**
  ```json
  {
    "message": "What is the weather in Tokyo right now and what should I wear?",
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
        { "step": 2, "type": "tool_call", "name": "get_current_weather", "input": { "location": "Tokyo" } },
        { "step": 3, "type": "tool_result", "name": "get_current_weather", "output": { ... } }
      ],
      "toolsUsed": ["get_current_weather"],
      "durationMs": 420
    }
  }
  ```

---

## 📄 License
MIT © narendrapala2210
