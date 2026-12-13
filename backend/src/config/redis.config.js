import Redis from "ioredis";
import { config } from "./env.config.js";

const redisClient =
  config.REDIS_URL || config.REDIS_HOST
    ? new Redis(
        config.REDIS_URL || {
          host: config.REDIS_HOST,
          port: config.REDIS_PORT ? parseInt(config.REDIS_PORT, 10) : 6379,
          password: config.REDIS_PASSWORD || undefined,
        }
      )
    : null;

if (redisClient) {
  redisClient.on("connect", () => {
    console.log("Connected to Redis");
  });
  redisClient.on("error", () => {});
}

export default redisClient;