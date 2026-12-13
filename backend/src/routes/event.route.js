import express from "express";

import {
  createEventController,
  getEventsController,
  searchEventsController,
  updateEventController,
  deleteEventController,
  addSeatsController,
} from "../controllers/event.controller.js";

import { bookEventController } from "../controllers/booking.controller.js";

import { authMiddleware } from "../middlewares/auth.middleware.js";
import { requireRole } from "../middlewares/role.middleware.js";
import { validate } from "../middlewares/validate.middleware.js";
import {
  addSeatsSchema,
  createEventSchema,
  eventIdSchema,
  listEventsSchema,
  searchEventsSchema,
  updateEventSchema,
} from "../validators/event.validator.js";
import { bookingSchema } from "../validators/booking.validator.js";
import { createSearchLimiter } from "../middlewares/rate-limit.middleware.js";

const router = express.Router();

// Read operations.
router.get("/", authMiddleware, validate(listEventsSchema), getEventsController);
router.get("/search", createSearchLimiter(), authMiddleware, validate(searchEventsSchema), searchEventsController);

// Admin-only event management.
router.post("/", authMiddleware, requireRole("admin"), validate(createEventSchema), createEventController);

router.put("/:id", authMiddleware, requireRole("admin"), validate(updateEventSchema), updateEventController);

router.delete("/:id", authMiddleware, requireRole("admin"), validate(eventIdSchema), deleteEventController);

// Booking operations.
router.post("/:id/book", authMiddleware, validate(bookingSchema), bookEventController);

// Admin-only inventory management.
router.post("/:id/add-seats", authMiddleware, requireRole("admin"), validate(addSeatsSchema), addSeatsController);

export default router;
