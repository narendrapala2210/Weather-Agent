import express, { Express } from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import cors from "cors";
import rootRouter from "./routes/index.js";
import { notFoundHandler, errorHandler } from "./middlewares/error.middleware.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app: Express = express();

// Security and utility middlewares
app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true }));

// Serve frontend static files from the public folder
const publicPath = path.resolve(__dirname, "../public");
app.use(express.static(publicPath));

// API router
app.use("/api", rootRouter);

// Fallback for root to serve index.html
app.get("/", (_req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

// Centralized error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
