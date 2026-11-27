import { Request, Response, NextFunction } from "express";
import { WeatherAgent } from "../agent/weather.agent.js";
import { allTools } from "../tools/index.js";
import { OpenMeteoService } from "../services/open-meteo.service.js";

/**
 * Handles conversational agent queries with tool execution
 */
export const handleAgentChat = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { message, model, systemPrompt, units } = req.body;

    const result = await WeatherAgent.run({
      message,
      model,
      systemPrompt,
      units,
    });

    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Returns list of available tools and schemas
 */
export const handleListTools = (_req: Request, res: Response): void => {
  res.status(200).json({
    success: true,
    data: allTools.map((t) => ({
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    })),
  });
};

/**
 * Direct weather lookup convenience endpoint
 */
export const handleDirectWeather = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const location = (req.query.location as string) || "Tokyo";
    const units = (req.query.units as "metric" | "imperial") || "metric";

    const geo = await OpenMeteoService.searchLocation(location, 1);
    if (!geo || geo.length === 0) {
      res.status(404).json({
        success: false,
        error: { message: `Location '${location}' not found.` },
      });
      return;
    }

    const match = geo[0];
    const report = await OpenMeteoService.getCurrentWeather(
      match.latitude,
      match.longitude,
      `${match.name}, ${match.country || ""}`,
      units
    );

    res.status(200).json({
      success: true,
      data: report,
    });
  } catch (error) {
    next(error);
  }
};
