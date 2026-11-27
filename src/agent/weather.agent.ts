import ollama from "../config/ollama.config.js";
import config from "../config/app.config.js";
import { AERO_SYSTEM_PROMPT } from "../config/prompt.config.js";
import { getOllamaToolsSchema, getToolsDescriptionForPrompt, executeTool, allTools } from "../tools/index.js";
import { AgentExecutionResult, AgentTraceStep, WeatherWidgetData } from "./agent.types.js";
import { OpenMeteoService } from "../services/open-meteo.service.js";

export interface AgentOptions {
  message: string;
  model?: string;
  systemPrompt?: string;
  units?: "metric" | "imperial";
}

export class WeatherAgent {
  /**
   * Main entrypoint: runs the agentic loop to satisfy the user's weather request
   */
  public static async run(options: AgentOptions): Promise<AgentExecutionResult> {
    const startTime = Date.now();
    const selectedModel = options.model || config.ollama.defaultModel;
    const systemPrompt = options.systemPrompt || AERO_SYSTEM_PROMPT;
    const trace: AgentTraceStep[] = [];
    const toolsUsed: Set<string> = new Set();
    const widgetData: WeatherWidgetData = {
      currentWeather: [],
      forecasts: [],
      airQuality: [],
    };

    trace.push({
      step: 1,
      type: "thought",
      message: `Analyzing user intent: "${options.message}" using model ${selectedModel}`,
      timestamp: new Date().toISOString(),
    });

    try {
      // 1. Check if Ollama is accessible
      await ollama.list();

      // 2. Run with Native Tool Calling or ReAct Loop
      const result = await this.runOllamaAgentLoop({
        userMessage: options.message,
        model: selectedModel,
        systemPrompt,
        trace,
        toolsUsed,
        widgetData,
      });

      return {
        message: result,
        trace,
        toolsUsed: Array.from(toolsUsed),
        widgetData,
        durationMs: Date.now() - startTime,
        model: selectedModel,
        provider: "ollama",
      };
    } catch (ollamaErr: unknown) {
      console.warn("[WeatherAgent] Ollama chat unavailable or timed out, executing intelligent agentic fallback:", ollamaErr);

      // Resilient fallback: Direct intent extraction + real-time tool execution
      const fallbackResult = await this.runDirectExecutionFallback({
        userMessage: options.message,
        units: options.units || config.weather.defaultUnits,
        trace,
        toolsUsed,
        widgetData,
      });

      return {
        message: fallbackResult,
        trace,
        toolsUsed: Array.from(toolsUsed),
        widgetData,
        durationMs: Date.now() - startTime,
        model: `${selectedModel} (Heuristic/Fallback Engine)`,
        provider: "local_heuristic",
      };
    }
  }

  /**
   * Orchestrates the multi-turn tool calling loop with Ollama
   */
  private static async runOllamaAgentLoop(params: {
    userMessage: string;
    model: string;
    systemPrompt: string;
    trace: AgentTraceStep[];
    toolsUsed: Set<string>;
    widgetData: WeatherWidgetData;
  }): Promise<string> {
    const { userMessage, model, systemPrompt, trace, toolsUsed, widgetData } = params;
    const toolsSchema = getOllamaToolsSchema();

    const messages: Array<{ role: string; content: string; tool_calls?: any[] }> = [
      {
        role: "system",
        content: `${systemPrompt}\n\nAvailable tools:\n${getToolsDescriptionForPrompt()}`,
      },
      {
        role: "user",
        content: userMessage,
      },
    ];

    let currentIteration = 0;
    const maxIterations = config.weather.maxAgentIterations;

    while (currentIteration < maxIterations) {
      currentIteration++;

      const response = await ollama.chat({
        model,
        messages: messages as any,
        tools: toolsSchema as any,
        options: {
          temperature: 0.3,
        },
      });

      const assistantMsg = response.message;
      const toolCalls = (assistantMsg as any).tool_calls;

      if (!toolCalls || toolCalls.length === 0) {
        // If no native tool_calls, check if the model output a text-based ReAct action
        const textContent = assistantMsg.content || "";
        const parsedAction = this.extractReActAction(textContent);

        if (parsedAction) {
          trace.push({
            step: trace.length + 1,
            type: "thought",
            message: `Identified action from model reasoning: ${parsedAction.toolName}`,
            timestamp: new Date().toISOString(),
          });

          toolsUsed.add(parsedAction.toolName);
          const toolResult = await executeTool(parsedAction.toolName, parsedAction.args);
          this.collectWidgetData(parsedAction.toolName, toolResult.data, widgetData);

          trace.push({
            step: trace.length + 1,
            type: "tool_result",
            name: parsedAction.toolName,
            output: toolResult,
            timestamp: new Date().toISOString(),
          });

          messages.push({
            role: "assistant",
            content: textContent,
          });
          messages.push({
            role: "user",
            content: `Tool Result for ${parsedAction.toolName}: ${JSON.stringify(toolResult.data || toolResult.error)}\nNow give your final comprehensive answer.`,
          });
          continue;
        }

        // Final answer reached
        trace.push({
          step: trace.length + 1,
          type: "final_answer",
          message: "Final answer generated successfully.",
          timestamp: new Date().toISOString(),
        });
        return assistantMsg.content || "Weather report synthesized.";
      }

      // Process native tool calls
      messages.push(assistantMsg as any);

      for (const call of toolCalls) {
        const functionName = call.function.name;
        const functionArgs = call.function.arguments || {};

        trace.push({
          step: trace.length + 1,
          type: "tool_call",
          name: functionName,
          input: functionArgs,
          timestamp: new Date().toISOString(),
        });

        toolsUsed.add(functionName);
        const executionResult = await executeTool(functionName, functionArgs);
        this.collectWidgetData(functionName, executionResult.data, widgetData);

        trace.push({
          step: trace.length + 1,
          type: "tool_result",
          name: functionName,
          output: executionResult,
          timestamp: new Date().toISOString(),
        });

        // Push observation back into chat history for the next iteration
        messages.push({
          role: "tool",
          content: JSON.stringify(executionResult.data || executionResult.error),
        });
      }
    }

    return "Agent reached maximum tool iterations. Final weather insights compiled.";
  }

  /**
   * Extracts ReAct Action and JSON parameters from raw LLM output if model outputs textual actions
   */
  private static extractReActAction(content: string): { toolName: string; args: Record<string, any> } | null {
    const actionMatch = content.match(/Action:\s*([a-zA-Z0-9_]+)/i);
    const inputMatch = content.match(/Action\s*Input:\s*(\{[\s\S]*?\})/i);

    if (actionMatch && actionMatch[1]) {
      const toolName = actionMatch[1].trim();
      let args: Record<string, any> = {};
      if (inputMatch && inputMatch[1]) {
        try {
          args = JSON.parse(inputMatch[1]);
        } catch {
          // ignore parsing error, pass empty args
        }
      }
      if (allTools.some((t) => t.name === toolName)) {
        return { toolName, args };
      }
    }
    return null;
  }

  /**
   * Gathers structured widget data for UI rendering
   */
  private static collectWidgetData(toolName: string, data: any, widgets: WeatherWidgetData): void {
    if (!data || !data.report) return;

    if (toolName === "get_current_weather" && data.report) {
      widgets.currentWeather?.push(data.report);
    } else if (toolName === "get_weather_forecast" && data.report) {
      widgets.forecasts?.push(data.report);
    } else if (toolName === "get_air_quality" && data.report) {
      widgets.airQuality?.push(data.report);
    }
  }

  /**
   * Resilient fallback engine: Executes real-time weather tools when Ollama is offline/starting up
   */
  private static async runDirectExecutionFallback(params: {
    userMessage: string;
    units: "metric" | "imperial";
    trace: AgentTraceStep[];
    toolsUsed: Set<string>;
    widgetData: WeatherWidgetData;
  }): Promise<string> {
    const { userMessage, units, trace, toolsUsed, widgetData } = params;
    const lower = userMessage.toLowerCase();

    // 1. Detect location in user prompt
    const locationMatch = this.extractLocationFromText(userMessage);
    const location = locationMatch || "New Delhi";

    trace.push({
      step: trace.length + 1,
      type: "fallback",
      message: `Direct Intent Resolution: Location resolved as '${location}' (India Weather Engine)`,
      timestamp: new Date().toISOString(),
    });

    const isForecast = lower.includes("forecast") || lower.includes("week") || lower.includes("tomorrow") || lower.includes("days");
    const isAqi = lower.includes("aqi") || lower.includes("air") || lower.includes("pollution") || lower.includes("quality");

    let summaryText = "";

    // 2. Fetch current weather
    trace.push({
      step: trace.length + 1,
      type: "tool_call",
      name: "get_current_weather",
      input: { location, units },
      timestamp: new Date().toISOString(),
    });
    toolsUsed.add("get_current_weather");

    const weatherResult = await executeTool("get_current_weather", { location, units });
    this.collectWidgetData("get_current_weather", weatherResult.data, widgetData);

    trace.push({
      step: trace.length + 1,
      type: "tool_result",
      name: "get_current_weather",
      output: weatherResult,
      timestamp: new Date().toISOString(),
    });

    if (weatherResult.data?.report) {
      const rep = weatherResult.data.report;
      summaryText += `### 🌤️ Weather Report for **${rep.location}**\n\n`;
      summaryText += `* **Condition:** ${rep.current.weatherEmoji} ${rep.current.conditionText}\n`;
      summaryText += `* **Temperature:** **${rep.current.temperature}${rep.units.temperature}** (Feels like: ${rep.current.apparentTemperature}${rep.units.temperature})\n`;
      summaryText += `* **Humidity:** ${rep.current.relativeHumidity}%\n`;
      summaryText += `* **Wind Speed:** ${rep.current.windSpeed} ${rep.units.windSpeed}\n`;
      summaryText += `* **Precipitation:** ${rep.current.precipitation} ${rep.units.precipitation}\n\n`;
    } else {
      summaryText += `Unable to retrieve live conditions for '${location}': ${weatherResult.error || "Service currently busy"}.\n\n`;
    }

    // 3. If forecast requested or helpful, execute forecast tool
    if (isForecast || lower.includes("weather")) {
      trace.push({
        step: trace.length + 1,
        type: "tool_call",
        name: "get_weather_forecast",
        input: { location, days: 5, units },
        timestamp: new Date().toISOString(),
      });
      toolsUsed.add("get_weather_forecast");

      const forecastResult = await executeTool("get_weather_forecast", { location, days: 5, units });
      this.collectWidgetData("get_weather_forecast", forecastResult.data, widgetData);

      trace.push({
        step: trace.length + 1,
        type: "tool_result",
        name: "get_weather_forecast",
        output: forecastResult,
        timestamp: new Date().toISOString(),
      });

      if (forecastResult.data?.report?.daily) {
        summaryText += `#### 📅 5-Day Outlook\n`;
        for (const day of forecastResult.data.report.daily.slice(0, 5)) {
          summaryText += `- **${day.date}:** ${day.weatherEmoji} ${day.conditionText} | Max: ${day.temperatureMax}${units === "imperial" ? "°F" : "°C"} / Min: ${day.temperatureMin}${units === "imperial" ? "°F" : "°C"} (Rain: ${day.precipitationProbabilityMax}%)\n`;
        }
        summaryText += "\n";
      }
    }

    // 4. If AQI requested, execute AQI tool
    if (isAqi) {
      trace.push({
        step: trace.length + 1,
        type: "tool_call",
        name: "get_air_quality",
        input: { location },
        timestamp: new Date().toISOString(),
      });
      toolsUsed.add("get_air_quality");

      const aqiResult = await executeTool("get_air_quality", { location });
      this.collectWidgetData("get_air_quality", aqiResult.data, widgetData);

      trace.push({
        step: trace.length + 1,
        type: "tool_result",
        name: "get_air_quality",
        output: aqiResult,
        timestamp: new Date().toISOString(),
      });

      if (aqiResult.data?.report) {
        const aqi = aqiResult.data.report.current;
        summaryText += `#### 💨 Air Quality Index (CPCB NAQI)\n`;
        summaryText += `* **Indian CPCB NAQI:** **${aqi.cpcbAqi}** (${aqi.cpcbCategory})\n`;
        summaryText += `* **PM2.5:** ${aqi.pm2_5} µg/m³ | **PM10:** ${aqi.pm10} µg/m³\n`;
        summaryText += `* **Global US AQI:** ${aqi.usAqi}\n`;
        summaryText += `* **Health Advisory:** ${aqi.healthRecommendation}\n\n`;
      }
    }

    // Add smart clothing / outdoor advice
    summaryText += `> 💡 **Indian Meteorological Advisory:** Live observations synchronized with IST (Asia/Kolkata). Always check local IMD updates during active monsoon and severe convective events.`;

    return summaryText;
  }

  /**
   * Helper to identify location names from typical query patterns
   */
  private static extractLocationFromText(text: string): string | null {
    // Patterns like "in Tokyo", "for New York", "at Paris, France", "weather Tokyo"
    const patterns = [
      /(?:in|for|at|around)\s+([A-Za-z\s,.-]+?)(?:\s+(?:today|tomorrow|this|now|\?|$))/i,
      /(?:weather|forecast|temperature|aqi|air quality)\s+(?:in|for|of)?\s*([A-Za-z\s,.-]+?)(?:\s+(?:today|tomorrow|now|\?|$))/i,
      /(?:how is the weather in|what is the weather in)\s+([A-Za-z\s,.-]+)/i,
    ];

    for (const pat of patterns) {
      const match = text.match(pat);
      if (match && match[1]) {
        const clean = match[1].replace(/[?,!.]/g, "").trim();
        if (clean.length > 1 && !["today", "tomorrow", "now", "weather", "forecast"].includes(clean.toLowerCase())) {
          return clean;
        }
      }
    }

    // If query is just a single or two words like "Tokyo", "San Francisco"
    const words = text.trim().split(/\s+/);
    if (words.length <= 3 && !words.some(w => ["hello", "hi", "help", "who"].includes(w.toLowerCase()))) {
      return text.trim().replace(/[?,!.]/g, "");
    }

    return null;
  }
}
