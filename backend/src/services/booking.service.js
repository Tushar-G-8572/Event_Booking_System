import mongoose from "mongoose";
import Event from "../models/event.model.js";
import Booking from "../models/booking.model.js";
import ApiError from "../utils/ApiError.js";
import { calculateTotal } from "../utils/money.js";
import { ERROR_CODES, BOOKING_STATUS } from "../constants/index.js";
import { invalidateEvents as invalidateEventCache } from "./cache.service.js";

const invalidateEvents = async () => {
  await invalidateEventCache();
};

/**
 * Create a booking and atomically reserve seats.
 * @param {string} eventId
 * @param {number} tickets
 * @param {string} userId
 * @returns {Promise<Object>}
 * @throws {ApiError} 404 EVENT_NOT_FOUND, 409 EVENT_ALREADY_STARTED or INSUFFICIENT_SEATS
 */
export const bookTickets = async (eventId, tickets, userId) => {
  if (!mongoose.isValidObjectId(eventId)) {
    throw new ApiError(400, ERROR_CODES.INVALID_EVENT_ID, "Invalid event ID");
  }
  if (!Number.isInteger(tickets) || tickets < 1) {
    throw new ApiError(400, "INVALID_TICKET_COUNT", "Tickets must be a whole number");
  }
  const now = new Date();
  const event = await Event.findOneAndUpdate(
    {
      _id: eventId,
      dateTime: { $gt: now },
      seatsAvailable: { $gte: tickets },
    },
    { $inc: { seatsAvailable: -tickets } },
    { new: true },
  );

  if (!event) {
    const existingEvent = await Event.findById(eventId);
    if (!existingEvent) {
      throw new ApiError(404, ERROR_CODES.EVENT_NOT_FOUND, "Event not found");
    }
    if (existingEvent.dateTime <= now) {
      throw new ApiError(
        409,
        ERROR_CODES.EVENT_ALREADY_STARTED,
        "Event has already started",
      );
    }
    throw new ApiError(
      409,
      ERROR_CODES.INSUFFICIENT_SEATS,
      "Not enough seats available",
    );
  }

  let booking;
  try {
    booking = await Booking.create({
      user: userId,
      event: event._id,
      eventSnapshot: {
        eventCode: event.eventCode,
        name: event.name,
        venue: event.venue,
        dateTime: event.dateTime,
      },
      tickets,
      unitPrice: event.ticketPrice,
      totalPrice: calculateTotal(event.ticketPrice, tickets),
      status: BOOKING_STATUS.CONFIRMED,
      bookedAt: now,
    });
  } catch (error) {
    await Event.updateOne(
      { _id: event._id },
      { $inc: { seatsAvailable: tickets } },
    );
    throw error;
  }

  await invalidateEvents();
  return booking;
};

/**
 * Get all bookings for a user.
 * @param {string} userId
 * @returns {Promise<Object[]>}
 */
export const getMyBookings = async (userId) =>
  Booking.find({ user: userId })
    .populate("event", "eventCode name venue category dateTime ticketPrice")
    .sort({ bookedAt: -1 });

/**
 * Cancel a booking and restore its seats exactly once.
 * @param {string} bookingId
 * @param {string} userId
 * @returns {Promise<Object>}
 * @throws {ApiError} 404,403 or 409 booking rule violations
 */
export const cancelBooking = async (bookingId, userId) => {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new ApiError(
      400,
      ERROR_CODES.INVALID_BOOKING_ID,
      "Invalid booking ID",
    );
  }
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(
      404,
      ERROR_CODES.BOOKING_NOT_FOUND,
      "Booking not found",
    );
  }
  if (booking.user.toString() !== userId.toString()) {
    throw new ApiError(
      403,
      ERROR_CODES.NOT_BOOKING_OWNER,
      "You cannot cancel another user's booking",
    );
  }
  if (booking.status === BOOKING_STATUS.CANCELLED) {
    throw new ApiError(
      409,
      ERROR_CODES.BOOKING_ALREADY_CANCELLED,
      "Booking is already cancelled",
    );
  }

  const event = await Event.findById(booking.event);
  const eventDate = event?.dateTime || booking.eventSnapshot?.dateTime;
  if (eventDate && eventDate <= new Date()) {
    throw new ApiError(
      409,
      ERROR_CODES.EVENT_ALREADY_STARTED,
      "Event has already started",
    );
  }

  const cancelledBooking = await Booking.findOneAndUpdate(
    { _id: bookingId, status: BOOKING_STATUS.CONFIRMED },
    { $set: { status: BOOKING_STATUS.CANCELLED, cancelledAt: new Date() } },
    { new: true },
  );
  if (!cancelledBooking) {
    throw new ApiError(
      409,
      ERROR_CODES.BOOKING_ALREADY_CANCELLED,
      "Booking is already cancelled",
    );
  }

  if (event) {
    await Event.updateOne(
      { _id: event._id },
      { $inc: { seatsAvailable: booking.tickets } },
    );
  }
  await invalidateEvents();
  return cancelledBooking;
};
