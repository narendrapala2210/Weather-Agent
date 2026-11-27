import { Router } from "express";
import {
  handleAgentChat,
  handleListTools,
  handleDirectWeather,
} from "../controllers/agent.controller.js";
import { validateChatPayload } from "../middlewares/validate.middleware.js";

const router = Router();

router.post("/chat", validateChatPayload, handleAgentChat);
router.get("/tools", handleListTools);
router.get("/weather", handleDirectWeather);

export default router;
