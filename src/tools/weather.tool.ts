import { AgentTool } from "./tool.types.js";
import { OpenMeteoService } from "../services/open-meteo.service.js";

export const currentWeatherTool: AgentTool = {
  name: "get_current_weather",
  description: "Get real-time weather conditions including temperature, apparent temperature, precipitation, wind speed, and humidity for a specified location.",
  parameters: {
    type: "object",
    properties: {
      location: {
        type: "string",
        description: "City name or location (e.g. 'New Delhi', 'Mumbai', 'Bengaluru', 'Hyderabad', 'Chennai', 'Kolkata', 'Pune', 'Jaipur')",
      },
      latitude: {
        type: "number",
        description: "Optional explicit latitude. If omitted, will be geocoded automatically from 'location'.",
      },
      longitude: {
        type: "number",
        description: "Optional explicit longitude. If omitted, will be geocoded automatically from 'location'.",
      },
      units: {
        type: "string",
        description: "Temperature units: 'metric' (°C, km/h) or 'imperial' (°F, mph). Default is metric.",
        enum: ["metric", "imperial"],
      },
    },
    required: ["location"],
  },
  execute: async (args: {
    location: string;
    latitude?: number;
    longitude?: number;
    units?: "metric" | "imperial";
  }) => {
    let lat = args.latitude;
    let lon = args.longitude;
    let label = args.location;

    // Auto-geocode if coordinates were not supplied
    if (lat === undefined || lon === undefined) {
      const geoResults = await OpenMeteoService.searchLocation(args.location, 1);
      if (!geoResults || geoResults.length === 0) {
        return {
          success: false,
          error: `Could not geocode location '${args.location}'. Please verify the spelling.`,
        };
      }
      const match = geoResults[0];
      lat = match.latitude;
      lon = match.longitude;
      label = `${match.name}${match.country ? `, ${match.country}` : ""}`;
    }

    const report = await OpenMeteoService.getCurrentWeather(lat, lon, label, args.units || "metric");
    return {
      success: true,
      report,
    };
  },
};
