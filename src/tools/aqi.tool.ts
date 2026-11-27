import { AgentTool } from "./tool.types.js";
import { OpenMeteoService } from "../services/open-meteo.service.js";

export const airQualityTool: AgentTool = {
  name: "get_air_quality",
  description: "Get real-time Air Quality Index (AQI), PM2.5, PM10, UV index, and actionable health recommendations for a location.",
  parameters: {
    type: "object",
    properties: {
      location: {
        type: "string",
        description: "City name or location (e.g. 'Delhi', 'Beijing', 'Los Angeles')",
      },
      latitude: {
        type: "number",
        description: "Optional latitude. Auto-geocoded if omitted.",
      },
      longitude: {
        type: "number",
        description: "Optional longitude. Auto-geocoded if omitted.",
      },
    },
    required: ["location"],
  },
  execute: async (args: { location: string; latitude?: number; longitude?: number }) => {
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

    const report = await OpenMeteoService.getAirQuality(lat, lon, label);
    return {
      success: true,
      report,
    };
  },
};
