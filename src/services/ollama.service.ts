import ollama from "../config/ollama.config.js";
import config from "../config/app.config.js";

export interface OllamaHealthStatus {
  reachable: boolean;
  host: string;
  defaultModel: string;
  installedModels: string[];
  error?: string;
}

export class OllamaService {
  /**
   * Check connection to the local Ollama instance and list installed models
   */
  public static async checkHealth(): Promise<OllamaHealthStatus> {
    try {
      const list = await ollama.list();
      const models = list.models.map((m) => m.name);

      return {
        reachable: true,
        host: config.ollama.host,
        defaultModel: config.ollama.defaultModel,
        installedModels: models,
      };
    } catch (err: unknown) {
      const errorMsg = err instanceof Error ? err.message : String(err);
      return {
        reachable: false,
        host: config.ollama.host,
        defaultModel: config.ollama.defaultModel,
        installedModels: [],
        error: errorMsg,
      };
    }
  }
}
