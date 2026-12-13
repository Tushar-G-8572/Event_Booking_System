import { ipKeyGenerator, rateLimit } from "express-rate-limit";
import { RedisStore } from "rate-limit-redis";
import redis from "../config/redis.config.js";
import { config } from "../config/env.config.js";

const handler = (req, res) =>
  res.status(429).json({
    success: false,
    error: {
      code: "RATE_LIMITED",
      message: "Too many requests, please try again later",
    },
  });

const createStore = (prefix) => {
  if (!redis) return undefined;
  return new RedisStore({
    prefix,
    sendCommand: (command, ...args) => redis.call(command, ...args),
  });
};

const commonOptions = (prefix) => ({
  standardHeaders: "draft-8",
  legacyHeaders: false,
  passOnStoreError: true,
  handler,
  keyGenerator: (req) => ipKeyGenerator(req.ip),
  store: createStore(prefix),
});

export const createLoginLimiter = () =>
  rateLimit({
    ...commonOptions("rl:login:"),
    windowMs: 15 * 60 * 1000,
    limit: config.RATE_LIMIT_LOGIN,
    skipSuccessfulRequests: true,
  });

export const createRegisterLimiter = () =>
  rateLimit({
    ...commonOptions("rl:register:"),
    windowMs: 60 * 60 * 1000,
    limit: config.RATE_LIMIT_REGISTER,
  });

export const createSearchLimiter = () =>
  rateLimit({
    ...commonOptions("rl:search:"),
    windowMs: 60 * 1000,
    limit: config.RATE_LIMIT_SEARCH,
  });

export const createGeneralLimiter = () =>
  rateLimit({
    ...commonOptions("rl:general:"),
    windowMs: 60 * 1000,
    limit: config.RATE_LIMIT_GENERAL,
  });
