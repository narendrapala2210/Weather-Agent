import { AgentTool } from "./tool.types.js";
import { OpenMeteoService } from "../services/open-meteo.service.js";

export const geocodeTool: AgentTool = {
  name: "search_location",
  description: "Find latitude, longitude, country, and timezone for any city, region, or landmark.",
  parameters: {
    type: "object",
    properties: {
      query: {
        type: "string",
        description: "The city or location name to search for (e.g. 'Tokyo', 'London', 'New York', 'Paris, France')",
      },
      count: {
        type: "number",
        description: "Number of matching locations to return (default 3)",
      },
    },
    required: ["query"],
  },
  execute: async (args: { query: string; count?: number }) => {
    const results = await OpenMeteoService.searchLocation(args.query, args.count || 3);
    if (!results || results.length === 0) {
      return {
        success: false,
        message: `No geographical match found for query: '${args.query}'.`,
      };
    }

    return {
      success: true,
      query: args.query,
      matches: results.map((r) => ({
        name: r.name,
        country: r.country,
        admin1: r.admin1,
        latitude: r.latitude,
        longitude: r.longitude,
        timezone: r.timezone,
        elevation: r.elevation,
      })),
    };
  },
};
