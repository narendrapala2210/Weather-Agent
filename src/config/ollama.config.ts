import { Ollama } from "ollama";
import config from "./app.config.js";

/**
 * Singleton instance of Ollama client
 */
export const ollama = new Ollama({
  host: config.ollama.host,
});

export default ollama;
