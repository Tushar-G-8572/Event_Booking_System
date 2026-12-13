// import User from "../models/user.model.js";
// import ApiError from "../utils/ApiError.js";
// import { generateToken as signToken } from "../utils/token.js";
// import redis from "../config/redis.config.js";
// import { ERROR_CODES, ROLES } from "../constants/index.js";
// import crypto from "crypto";
// import bcrypt from "bcrypt";

// const missingEmailKey = (email) =>
//   `auth:missing:${crypto.createHash("sha256").update(email).digest("hex")}`;

// const dummyPasswordHash =
//   "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

// const dummyCompare = async (password) => bcrypt.compare(password, dummyPasswordHash);

// const cacheUser = async (user) => {
//   if (!redis) return;
//   try {
//     await redis.set(
//       `user:${user._id}`,
//       JSON.stringify({
//         id: user._id.toString(),
//         name: user.name,
//         email: user.email,
//         role: user.role,
//       }),
//       "EX",
//       60,
//     );
//   } catch {
//     // Redis failures must not block authentication.
//   }
// };

// /**
//  * Register a new user.
//  * @param {{name:string,email:string,password:string,role?:string}} input
//  * @returns {{user:Object,token:string}}
//  * @throws {ApiError} 409 EMAIL_TAKEN
//  */
// export const registerUser = async ({ name, email, password }) => {
//   const normalizedEmail = email.trim().toLowerCase();
//   if (redis) {
//     try {
//       await redis.del(missingEmailKey(normalizedEmail));
//     } catch {
//       // Registration must continue if Redis is unavailable.
//     }
//   }
//   const existingUser = await User.findOne({ email: normalizedEmail });
//   if (existingUser) {
//     throw new ApiError(409, ERROR_CODES.EMAIL_TAKEN, "Email is already taken");
//   }

//   let user;
//   try {
//     user = await User.create({
//       name,
//       email: normalizedEmail,
//       password,
//       role: ROLES.USER,
//     });
//   } catch (error) {
//     if (error.code === 11000) {
//       throw new ApiError(409, ERROR_CODES.EMAIL_TAKEN, "Email is already taken");
//     }
//     throw error;
//   }

//   await cacheUser(user);
//   return { user, token: signToken(user) };
// };

// /**
//  * Authenticate a user.
//  * @param {{email:string,password:string}} input
//  * @returns {{user:Object,token:string}}
//  * @throws {ApiError} 401 INVALID_CREDENTIALS
//  */
// export const loginUser = async ({ email, password }) => {
//   const normalizedEmail = email.trim().toLowerCase();
//   if(redis) {
//     try {
//       const missingEmail = await redis.get(missingEmailKey(normalizedEmail));
//       if (missingEmail) {
//         await dummyCompare(password);
//         throw new ApiError(
//           401,
//           ERROR_CODES.INVALID_CREDENTIALS,
//           "Invalid email or password",
//         );
//       }
//     } catch {
//       // Redis failures must not block authentication.
//     }
//   }
//   const user = await User.findOne({ email: normalizedEmail }).select("+password");
//   const passwordMatches = user ? await user.comparePassword(password) : false;

//   if (!user || !passwordMatches) {
//     if (!user) await dummyCompare(password);
//     if (redis && !user) {
//       try {
//         await redis.set(
//           missingEmailKey(normalizedEmail),
//           "1",
//           "EX",
//           60,
//         );
//       } catch {
//         // Redis failures must not block authentication.
//       }
//     }
//     if (user) await dummyCompare(password);
//     throw new ApiError(
//       401,
//       ERROR_CODES.INVALID_CREDENTIALS,
//       "Invalid email or password",
//     );
//   }

//   await cacheUser(user);
//   return { user, token: signToken(user) };
// };

import User from "../models/user.model.js";
import ApiError from "../utils/ApiError.js";
import { signToken } from "../utils/jwt.js";
import redis from "../config/redis.config.js";
import { ERROR_CODES, ROLES } from "../constants/index.js";
import crypto from "crypto";
import bcrypt from "bcrypt";

const NEGATIVE_CACHE_TTL = 60;

const missingEmailKey = (email) =>
  `auth:missing:${crypto.createHash("sha256").update(email).digest("hex")}`;

const dummyPasswordHash =
  "$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy";

const dummyCompare = async (password) =>
  bcrypt.compare(password, dummyPasswordHash);

/**
 * Checks whether an email is negatively cached in Redis.
 */
const isEmailMissingCached = async (email) => {
  if (!redis) return false;

  try {
    const cached = await redis.get(missingEmailKey(email));
    return cached === "1";
  } catch {
    return false;
  }
};

/**
 * Stores a non-existing email in Redis.
 */
const cacheMissingEmail = async (email) => {
  if (!redis) return;

  try {
    await redis.set(missingEmailKey(email), "1", "EX", NEGATIVE_CACHE_TTL);
  } catch {
    // Authentication must continue if Redis fails.
  }
};

/**
 * Removes a negative cache entry.
 */
const clearMissingEmailCache = async (email) => {
  if (!redis) return;

  try {
    await redis.del(missingEmailKey(email));
  } catch {
    // Registration must continue if Redis fails.
  }
};

/**
 * Caches safe user information for authentication middleware.
 */
const cacheUser = async (user) => {
  if (!redis) return;

  try {
    await redis.set(
      `user:${user._id}`,
      JSON.stringify({
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
      }),
      "EX",
      60,
    );
  } catch {
    // Redis failures must not block authentication.
  }
};

/**
 * Creates a generic invalid credentials error.
 */
const invalidCredentials = () =>
  new ApiError(
    401,
    ERROR_CODES.INVALID_CREDENTIALS,
    "Invalid email or password",
  );

/**
 * Register a new user.
 */
export const registerUser = async ({ name, email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  // Remove any previous negative cache entry.
  await clearMissingEmailCache(normalizedEmail);

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    throw new ApiError(409, ERROR_CODES.EMAIL_TAKEN, "Email is already taken");
  }

  let user;

  try {
    user = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: ROLES.USER,
    });
  } catch (error) {
    if (error.code === 11000) {
      throw new ApiError(
        409,
        ERROR_CODES.EMAIL_TAKEN,
        "Email is already taken",
      );
    }

    throw error;
  }

  // Invalidate again after successful creation.
  await clearMissingEmailCache(normalizedEmail);

  await cacheUser(user);

  return {
    user,
    token: signToken(user),
  };
};

/**
 * Authenticate an existing user.
 */
export const loginUser = async ({ email, password }) => {
  const normalizedEmail = email.trim().toLowerCase();

  // STEP 1: Check negative cache before MongoDB.
  const isMissing = await isEmailMissingCached(normalizedEmail);

  if (isMissing) {
    // Maintain password-comparison work for unknown users.
    await dummyCompare(password);

    // IMPORTANT: This error is outside the Redis try/catch.
    throw invalidCredentials();
  }

  // STEP 2: Query MongoDB only when Redis has no negative entry.
  const user = await User.findOne({
    email: normalizedEmail,
  }).select("+password");

  // STEP 3: Cache non-existing users.
  if (!user) {
    await dummyCompare(password);

    await cacheMissingEmail(normalizedEmail);

    throw invalidCredentials();
  }

  // STEP 4: Verify password for existing users.
  const passwordMatches = await user.comparePassword(password);

  if (!passwordMatches) {
    throw invalidCredentials();
  }

  // STEP 5: Successful authentication.
  await cacheUser(user);

  return {
    user,
    token: signToken(user),
  };
};
