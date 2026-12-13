import express from "express";

import {
  getMyBookingsController,
  cancelBookingController,
} from "../controllers/booking.controller.js";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import { bookingIdSchema } from "../validators/booking.validator.js";

const router = express.Router();

router.get("/me", authMiddleware, getMyBookingsController);

router.post("/:id/cancel", authMiddleware, validate(bookingIdSchema), cancelBookingController);

export default router;
