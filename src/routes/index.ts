import { Router, Request, Response } from "express";
import agentRoutes from "./agent.routes.js";
import { OllamaService } from "../services/ollama.service.js";

const rootRouter = Router();

// Health Check Endpoint
rootRouter.get("/health", async (_req: Request, res: Response) => {
  const ollamaHealth = await OllamaService.checkHealth();

  res.status(200).json({
    status: "ok",
    service: "Weather Agent API",
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    ollama: ollamaHealth,
    weatherApi: {
      provider: "Open-Meteo",
      status: "connected (keyless/open-source)",
    },
  });
});

// Mount Agent routes
rootRouter.use("/agent", agentRoutes);

export default rootRouter;
