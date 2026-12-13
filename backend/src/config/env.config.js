import "dotenv/config";

export const config = {
  NODE_ENV: process.env.NODE_ENV || "development",
  PORT: Number(process.env.PORT) || 5000,
  MONGO_URI: process.env.MONGO_URI || process.env.MONGODB_URI,
  JWT_SECRET: process.env.JWT_SECRET,
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || "1d",
  CLIENT_URL: process.env.CLIENT_URL,
  REDIS_URL: process.env.REDIS_URL,
  REDIS_HOST: process.env.REDIS_HOST,
  REDIS_PORT: process.env.REDIS_PORT,
  REDIS_PASSWORD: process.env.REDIS_PASSWORD,
  RATE_LIMIT_LOGIN: Number(process.env.RATE_LIMIT_LOGIN) || 10,
  RATE_LIMIT_REGISTER: Number(process.env.RATE_LIMIT_REGISTER) || 10,
  RATE_LIMIT_SEARCH: Number(process.env.RATE_LIMIT_SEARCH) || 30,
  RATE_LIMIT_GENERAL: Number(process.env.RATE_LIMIT_GENERAL) || 100,
  TRUST_PROXY: process.env.TRUST_PROXY || "off",
  ADMIN_NAME: process.env.ADMIN_NAME,
  ADMIN_EMAIL: process.env.ADMIN_EMAIL,
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
};
