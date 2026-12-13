import redis from "../config/redis.config.js";

const DEFAULT_TTL = 60;
export const EVENTS_VERSION_KEY = "events:version";

const parseCachedValue = (cachedValue) => {
  try {
    return JSON.parse(cachedValue);
  } catch {
    return null;
  }
};

export const getOrSet = async (key, ttl, fn, client = redis) => {
  if (!client) {
    return fn();
  }
  try {
    const cached = await client.get(key);
    if (cached !== null) {
      const parsed = parseCachedValue(cached);
      if (parsed !== null) {
        return parsed;
      }
    }
  } catch {
    return fn();
  }

  const value = await fn();
  try {
    const effectiveTtl =
      Number.isInteger(ttl) && ttl > 0 ? ttl : DEFAULT_TTL;
    await client.set(
      key,
      JSON.stringify(value),
      "EX",
      effectiveTtl,
    );
  } catch {
    // Cached writes must never block application behavior.
  }
  return value;
};

export const getEventsVersion = async (client = redis) => {
  if (!client) {
    return 1;
  }
  try {
    const version = Number(await client.get(EVENTS_VERSION_KEY));
    return Number.isInteger(version) && version > 0 ? version : 1;
  } catch {
    return 1;
  }
};

export const invalidateEvents = async (client = redis) => {
  if (!client) {
    return;
  }
  try {
    const nextVersion = await client.eval(
      "local version = redis.call('INCR', KEYS[1]); return version",
      1,
      EVENTS_VERSION_KEY,
    );
    return Number(nextVersion);
  } catch {
    // Redis is optional and does not affect MongoDB writes.
    return null;
  }
};
