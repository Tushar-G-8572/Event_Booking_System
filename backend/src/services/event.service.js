import mongoose from "mongoose";
import Event from "../models/event.model.js";
import ApiError from "../utils/ApiError.js";
import { escapeRegex } from "../utils/escapeRegex.js";
import { ERROR_CODES, CATEGORIES } from "../constants/index.js";
import { getOrSet, getEventsVersion, invalidateEvents as invalidateEventCache } from "./cache.service.js";

const invalidateEvents = async () => {
  await invalidateEventCache();
};

const duplicateError = () =>
  new ApiError(
    409,
    ERROR_CODES.DUPLICATE_EVENT_CODE,
    "Event code already exists",
  );

/**
 * Create an event.
 * @param {Object} input
 * @param {string} userId
 * @returns {Promise<Object>}
 * @throws {ApiError} 409 DUPLICATE_EVENT_CODE
 */
export const createEvent = async (input, userId) => {
  const eventCode = input.eventCode.trim().toUpperCase();
  try {
    const event = await Event.create({
      ...input,
      eventCode,
      createdBy: userId,
    });
    await invalidateEvents();
    return event;
  } catch (error) {
    if (error.code === 11000) throw duplicateError();
    throw error;
  }
};

/**
 * List upcoming events.
 * @param {{page?:number,limit?:number}} query
 * @returns {Promise<{events:Object[],pagination:Object}>}
 */
export const listUpcomingEvents = async (query = {}) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  const version = await getEventsVersion();
  return getOrSet(`events:v${version}:upcoming:p${page}:l${limit}`, 60, async () => {
    const filter = { dateTime: { $gt: new Date() } };
    const [events, total] = await Promise.all([
      Event.find(filter).sort({ dateTime: 1 }).skip((page - 1) * limit).limit(limit),
      Event.countDocuments(filter),
    ]);
    return {
      events,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  });
};

/**
 * Search upcoming events.
 * @param {Object} query
 * @returns {Promise<{events:Object[],pagination:Object}>}
 * @throws {ApiError} 400 for invalid ranges
 */
export const searchEvents = async (query = {}) => {
  if (typeof query.name === "string" && query.name.trim().length > 100) {
    throw new ApiError(400, "INVALID_SEARCH", "Search name is too long");
  }
  if (typeof query.venue === "string" && query.venue.trim().length > 100) {
    throw new ApiError(400, "INVALID_SEARCH", "Search venue is too long");
  }
  const filter = { dateTime: { $gt: new Date() } };
  if (query.name) {
    const name = query.name.trim();
    if (name) filter.name = { $regex: escapeRegex(name), $options: "i" };
  }
  if (query.venue) {
    const venue = query.venue.trim();
    if (venue) filter.venue = { $regex: escapeRegex(venue), $options: "i" };
  }
  if (query.category) {
    const category = query.category.toLowerCase();
    if (!CATEGORIES.includes(category)) {
      throw new ApiError(400, "INVALID_CATEGORY", "Invalid event category");
    }
    filter.category = category;
  }
  const from = query.from || query.dateFrom;
  const to = query.to || query.dateTo;
  if (from || to) {
    filter.dateTime = { $gt: new Date() };
    if (from) {
      const fromDate = new Date(from);
      if (Number.isNaN(fromDate.getTime())) throw new ApiError(400, "INVALID_DATE", "Invalid from date");
      filter.dateTime.$gte = fromDate;
    }
    if (to) {
      const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(to);
      const toDate = dateOnly ? new Date(`${to}T23:59:59.999Z`) : new Date(to);
      if (Number.isNaN(toDate.getTime())) throw new ApiError(400, "INVALID_DATE", "Invalid to date");
      filter.dateTime.$lte = toDate;
    }
    if (filter.dateTime.$gte && filter.dateTime.$lte && filter.dateTime.$gte > filter.dateTime.$lte) {
      throw new ApiError(400, "INVALID_DATE_RANGE", "From date cannot be after to date");
    }
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const minPrice = query.minPrice !== undefined ? Number(query.minPrice) : undefined;
    const maxPrice = query.maxPrice !== undefined ? Number(query.maxPrice) : undefined;
    if ((minPrice !== undefined && (!Number.isFinite(minPrice) || minPrice < 0)) ||
        (maxPrice !== undefined && (!Number.isFinite(maxPrice) || maxPrice < 0))) {
      throw new ApiError(400, "INVALID_PRICE_RANGE", "Invalid price range");
    }
    if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
      throw new ApiError(400, "INVALID_PRICE_RANGE", "Minimum price cannot exceed maximum price");
    }
    filter.ticketPrice = {};
    if (minPrice !== undefined) filter.ticketPrice.$gte = minPrice;
    if (maxPrice !== undefined) filter.ticketPrice.$lte = maxPrice;
  }

  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));
  const allowedKeys = ["name", "venue", "category", "from", "to", "dateFrom", "dateTo", "minPrice", "maxPrice", "page", "limit"];
  const normalizedQuery = allowedKeys
    .filter((key) => query[key] !== undefined && String(query[key]).trim() !== "")
    .map((key) => `${key}=${String(query[key]).trim().toLowerCase()}`)
    .sort()
    .join("&");
  const version = await getEventsVersion();
  return getOrSet(`events:v${version}:search:${normalizedQuery || "all"}`, 60, async () => {
    const [events, total] = await Promise.all([
      Event.find(filter).sort({ dateTime: 1 }).skip((page - 1) * limit).limit(limit),
      Event.countDocuments(filter),
    ]);
    return {
      events,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  });
};

/**
 * Update an event.
 * @param {string} id
 * @param {Object} updates
 * @returns {Promise<Object>}
 * @throws {ApiError} 404 EVENT_NOT_FOUND or 409 DUPLICATE_EVENT_CODE
 */
export const updateEvent = async (id, updates) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, ERROR_CODES.INVALID_EVENT_ID, "Invalid event ID");
  }
  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, "NO_UPDATE_FIELDS", "No valid fields provided for update");
  }
  if (Object.prototype.hasOwnProperty.call(updates, "seatsAvailable")) {
    throw new ApiError(400, "SEATS_AVAILABLE_IMMUTABLE", "seatsAvailable cannot be changed by update");
  }
  if (updates.eventCode) updates.eventCode = updates.eventCode.trim().toUpperCase();
  if (updates.category) updates.category = updates.category.toLowerCase();
  if (updates.eventCode) {
    const duplicate = await Event.findOne({
      eventCode: updates.eventCode,
      _id: { $ne: id },
    });
    if (duplicate) throw duplicateError();
  }
  try {
    const event = await Event.findByIdAndUpdate(id, updates, { new: true, runValidators: true });
    if (!event) throw new ApiError(404, ERROR_CODES.EVENT_NOT_FOUND, "Event not found");
    await invalidateEvents();
    return event;
  } catch (error) {
    if (error.code === 11000) throw duplicateError();
    throw error;
  }
};

/**
 * Delete an event.
 * @param {string} id
 * @returns {Promise<{id:string}>}
 * @throws {ApiError} 404 EVENT_NOT_FOUND
 */
export const deleteEvent = async (id) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, ERROR_CODES.INVALID_EVENT_ID, "Invalid event ID");
  }
  const event = await Event.findByIdAndDelete(id);
  if (!event) throw new ApiError(404, ERROR_CODES.EVENT_NOT_FOUND, "Event not found");
  await invalidateEvents();
  return { id };
};

/**
 * Add seats to an event.
 * @param {string} id
 * @param {number} seats
 * @returns {Promise<Object>}
 * @throws {ApiError} 404 EVENT_NOT_FOUND
 */
export const addSeats = async (id, seats) => {
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, ERROR_CODES.INVALID_EVENT_ID, "Invalid event ID");
  }
  const event = await Event.findByIdAndUpdate(
    id,
    { $inc: { seatsAvailable: seats } },
    { new: true, runValidators: true },
  );
  if (!event) throw new ApiError(404, ERROR_CODES.EVENT_NOT_FOUND, "Event not found");
  await invalidateEvents();
  return event;
};
