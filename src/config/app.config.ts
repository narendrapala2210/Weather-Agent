import dotenv from "dotenv";

dotenv.config();

export interface AppConfig {
  env: string;
  port: number;
  ollama: {
    host: string;
    defaultModel: string;
  };
  weather: {
    defaultUnits: "metric" | "imperial";
    maxAgentIterations: number;
  };
}

const config: AppConfig = Object.freeze({
  env: process.env.NODE_ENV || "development",
  port: parseInt(process.env.PORT || "5000", 10),
  ollama: {
    host: process.env.OLLAMA_HOST || "http://localhost:11434",
    defaultModel: (process.env.OLLAMA_MODEL || "qwen2.5:1.5b").trim(),
  },
  weather: {
    defaultUnits: (process.env.WEATHER_DEFAULT_UNITS === "imperial" ? "imperial" : "metric") as "metric" | "imperial",
    maxAgentIterations: parseInt(process.env.AGENT_MAX_ITERATIONS || "5", 10),
  },
});

export const validateConfig = (): void => {
  if (isNaN(config.port) || config.port <= 0 || config.port > 65535) {
    throw new Error(`[Config Error] Invalid PORT configuration: ${process.env.PORT}`);
  }

  console.info(`[Config] Running in '${config.env}' mode.`);
  console.info(`[Config] Target Ollama endpoint: ${config.ollama.host} (Default Model: ${config.ollama.defaultModel})`);
  console.info(`[Config] Default Weather Units: ${config.weather.defaultUnits}`);
};

export default config;
