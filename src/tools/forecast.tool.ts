import { AgentTool } from "./tool.types.js";
import { OpenMeteoService } from "../services/open-meteo.service.js";

export const forecastTool: AgentTool = {
  name: "get_weather_forecast",
  description: "Get multi-day weather forecast (up to 14 days) including maximum/minimum temperatures, rain probability, wind speeds, UV index, and sunrise/sunset times.",
  parameters: {
    type: "object",
    properties: {
      location: {
        type: "string",
        description: "City name or region to forecast (e.g. 'London', 'Sydney', 'Cairo')",
      },
      days: {
        type: "number",
        description: "Number of forecast days (from 1 to 14, default is 7).",
      },
      latitude: {
        type: "number",
        description: "Optional latitude. If omitted, auto-geocoded from location.",
      },
      longitude: {
        type: "number",
        description: "Optional longitude. If omitted, auto-geocoded from location.",
      },
      units: {
        type: "string",
        description: "Units: 'metric' or 'imperial'. Default metric.",
        enum: ["metric", "imperial"],
      },
    },
    required: ["location"],
  },
  execute: async (args: {
    location: string;
    days?: number;
    latitude?: number;
    longitude?: number;
    units?: "metric" | "imperial";
  }) => {
    let lat = args.latitude;
    let lon = args.longitude;
    let label = args.location;

    if (lat === undefined || lon === undefined) {
      const geoResults = await OpenMeteoService.searchLocation(args.location, 1);
      if (!geoResults || geoResults.length === 0) {
        return {
          success: false,
          error: `Could not geocode location '${args.location}'.`,
        };
      }
      const match = geoResults[0];
      lat = match.latitude;
      lon = match.longitude;
      label = `${match.name}${match.country ? `, ${match.country}` : ""}`;
    }

    const report = await OpenMeteoService.getForecast(
      lat,
      lon,
      label,
      args.days || 7,
      args.units || "metric"
    );

    return {
      success: true,
      report,
    };
  },
};
