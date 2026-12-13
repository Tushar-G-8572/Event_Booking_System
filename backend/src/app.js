import express from "express";
import morgan from "morgan";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import cors from "cors";
import { notFound, errorHandler } from "./middlewares/error.middleware.js";
import apiRouter from "./routes/index.js";
import { config } from "./config/env.config.js";
import { createGeneralLimiter } from "./middlewares/rate-limit.middleware.js";

const app = express();

const trustProxy = config.TRUST_PROXY.toLowerCase() === "off"
  ? false
  : Number.parseInt(config.TRUST_PROXY, 10);
app.set("trust proxy", Number.isInteger(trustProxy) && trustProxy > 0 ? trustProxy : false);

app.use(helmet());
app.use(cors({
  origin: [config.CLIENT_URL || "http://localhost:5173",],
  credentials: true,
}));
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true, limit: "10kb" }));
app.use(cookieParser());

if (config.NODE_ENV !== "test") {
  app.use(morgan("dev"));
}

app.get("/health", (req, res) => {
  res.send("hello from health");
});

app.get("/api/health", (req, res) => {
  res.status(200).json({ success: true });
});

app.use("/api", createGeneralLimiter(), apiRouter);

app.use(notFound);
app.use(errorHandler);

export default app;