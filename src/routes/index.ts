import { Router, Request, Response } from "express";
import agentRoutes from "./agent.routes.js";
import { OllamaService } from "../services/ollama.service.js";
import config from "../config/app.config.js";

const rootRouter = Router();

// Health Check Endpoint
rootRouter.get("/health", async (_req: Request, res: Response) => {
  const ollamaHealth = await OllamaService.checkHealth();

  res.status(200).json({
    status: "ok",
    service: "India Weather Agent API",
    region: config.weather.region,
    timezone: config.weather.timezone,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    ollama: ollamaHealth,
    weatherApi: {
      provider: "India Weather Engine (Open-Meteo & CPCB NAQI)",
      standard: "CPCB National Air Quality Index & WMO",
      status: "connected (active/zero-key)",
    },
  });
});

// Mount Agent routes
rootRouter.use("/agent", agentRoutes);

export default rootRouter;
