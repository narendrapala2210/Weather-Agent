export interface AgentTraceStep {
  step: number;
  type: "thought" | "tool_call" | "tool_result" | "final_answer" | "fallback" | "guardrail";
  name?: string;
  input?: Record<string, any>;
  output?: any;
  message?: string;
  timestamp: string;
}

export interface WeatherWidgetData {
  currentWeather?: any[];
  forecasts?: any[];
  airQuality?: any[];
}

export interface AgentExecutionResult {
  message: string;
  trace: AgentTraceStep[];
  toolsUsed: string[];
  widgetData: WeatherWidgetData;
  durationMs: number;
  model: string;
  provider: "ollama" | "local_heuristic" | "guardrail" | "greeting";
}
