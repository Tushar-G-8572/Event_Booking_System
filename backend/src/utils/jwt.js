import jwt from "jsonwebtoken";
import { config } from "../config/env.config.js";

export const signToken = (user) =>
  jwt.sign(
    { sub: user._id.toString(), role: user.role },
    config.JWT_SECRET,
    { expiresIn: config.JWT_EXPIRES_IN || "1d" },
  );

export const verifyToken = (token) => {
  try {
    return jwt.verify(token, config.JWT_SECRET);
  } catch {
    return null;
  }
};
