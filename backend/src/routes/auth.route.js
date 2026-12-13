import { Router } from "express";
import { registerController, loginController, getMeController, logoutController } from "../controllers/auth.controller.js";
import { authMiddleware } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { loginSchema, registerSchema } from "../validators/auth.validator.js";
import {
  createLoginLimiter,
  createRegisterLimiter,
} from "../middlewares/rate-limit.middleware.js";

const router = Router();

router.post('/register', createRegisterLimiter(), validate(registerSchema), registerController);

router.post('/login', createLoginLimiter(), validate(loginSchema), loginController);

router.post('/logout', logoutController);

router.get('/me',authMiddleware,getMeController);

export default router; 
