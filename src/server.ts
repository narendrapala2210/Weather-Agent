import app from "./app.js";
import config, { validateConfig } from "./config/app.config.js";

// Validate environment configuration
validateConfig();

// Start HTTP server
const server = app.listen(config.port, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Weather Agent running on http://localhost:${config.port}`);
  console.log(`🌍 Web Dashboard: http://localhost:${config.port}`);
  console.log(`📡 API Health:    http://localhost:${config.port}/api/health`);
  console.log(`🤖 Ollama Host:   ${config.ollama.host} (${config.ollama.defaultModel})`);
  console.log(`======================================================\n`);
});

// Graceful shutdown handling
const handleShutdown = (signal: string) => {
  console.log(`\n[Server] Received ${signal}. Closing HTTP server gracefully...`);
  server.close(() => {
    console.log("[Server] HTTP server closed cleanly. Goodbye!");
    process.exit(0);
  });

  setTimeout(() => {
    console.error("[Server] Forceful shutdown initiated after timeout.");
    process.exit(1);
  }, 10000).unref();
};

process.on("SIGINT", () => handleShutdown("SIGINT"));
process.on("SIGTERM", () => handleShutdown("SIGTERM"));

process.on("unhandledRejection", (reason: unknown) => {
  console.error("[Fatal] Unhandled Rejection at Promise:", reason);
});

process.on("uncaughtException", (error: Error) => {
  console.error("[Fatal] Uncaught Exception thrown:", error);
  process.exit(1);
});
