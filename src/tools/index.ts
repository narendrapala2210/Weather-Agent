import { AgentTool, OllamaToolFormat } from "./tool.types.js";
import { geocodeTool } from "./geocode.tool.js";
import { currentWeatherTool } from "./weather.tool.js";
import { forecastTool } from "./forecast.tool.js";
import { airQualityTool } from "./aqi.tool.js";

export const allTools: AgentTool[] = [
  geocodeTool,
  currentWeatherTool,
  forecastTool,
  airQualityTool,
];

/**
 * Returns tools formatted for Ollama / OpenAI native tool calling
 */
export const getOllamaToolsSchema = (): OllamaToolFormat[] => {
  return allTools.map((tool) => ({
    type: "function",
    function: {
      name: tool.name,
      description: tool.description,
      parameters: tool.parameters,
    },
  }));
};

/**
 * Returns plain text summary of tools for ReAct prompt fallback
 */
export const getToolsDescriptionForPrompt = (): string => {
  return allTools
    .map((t) => {
      const props = Object.entries(t.parameters.properties)
        .map(([k, v]) => `    - ${k} (${v.type}): ${v.description}`)
        .join("\n");
      return `Tool: ${t.name}\nDescription: ${t.description}\nArguments:\n${props}`;
    })
    .join("\n\n");
};

/**
 * Finds and executes a tool by name
 */
export const executeTool = async (
  name: string,
  args: Record<string, any>
): Promise<{ success: boolean; data?: any; error?: string }> => {
  const tool = allTools.find((t) => t.name === name);
  if (!tool) {
    return {
      success: false,
      error: `Unknown tool '${name}'. Available tools are: ${allTools.map((t) => t.name).join(", ")}`,
    };
  }

  try {
    const result = await tool.execute(args);
    return {
      success: true,
      data: result,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      error: `Execution of tool '${name}' failed: ${msg}`,
    };
  }
};
