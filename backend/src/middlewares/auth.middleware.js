import User from "../models/user.model.js";
import { verifyToken } from "../utils/jwt.js";
import redis from "../config/redis.config.js";
import mongoose from "mongoose";

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    const token =
      req.cookies?.token ||
      (authHeader?.startsWith("Bearer ") ? authHeader.split(" ")[1] : null);

    if (!token) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required",
        },
      });
    }

    const decoded = verifyToken(token);

    const decodedUserId = decoded?.sub || decoded?.id;
    if (!decoded || typeof decoded !== "object" || !decodedUserId) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Invalid or expired token",
        },
      });
    }
    if (!mongoose.isValidObjectId(decodedUserId)) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Invalid or expired token",
        },
      });
    }

    const userCacheKey = `user:${decodedUserId}`;
    const missingUserCacheKey = `auth:user:missing:${decodedUserId}`;
    if (redis) {
      try {
        const missing = await redis.get(missingUserCacheKey);
        if (missing === "1") {
          return res.status(401).json({
            success: false,
            error: {
              code: "UNAUTHORIZED",
              message: "User no longer exists",
            },
          });
        }
        const cached = await redis.get(userCacheKey);
        if (cached) {
          const userInfo = JSON.parse(cached);
          if (
            userInfo &&
            userInfo.id &&
            userInfo.name &&
            userInfo.email &&
            userInfo.role
          ) {
            req.user = userInfo;
            req.userRole = userInfo.role;
            return next();
          }
        }
      } catch {
        // Redis failures fall back to MongoDB.
      }
    }

    const user = await User.findById(decodedUserId).select("_id name email role");

    if (!user) {
      if (redis) {
        try {
          await redis.set(missingUserCacheKey, "1", "EX", 60);
        } catch {
          // Redis failures must not block authentication.
        }
      }
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "User no longer exists",
        },
      });
    }

    const userInfo = {
      id: user._id.toString(),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    if (redis) {
      try {
        await redis.set(
          `user:${decodedUserId}`,
          JSON.stringify(userInfo),
          "EX",
          60,
        );
      } catch {
        // Redis cache failures must not invalidate authentication.
      }
    }

    req.user = userInfo;
    req.userRole = user.role;

    return next();
  } catch (error) {
    return next(error);
  }
};

export const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required",
        },
      });
    }

    if (!roles.includes(req.userRole)) {
      return res.status(403).json({
        success: false,
        error: {
          code: "FORBIDDEN",
          message: "You are not authorized to perform this action",
        },
      });
    }

    next();
  };
};