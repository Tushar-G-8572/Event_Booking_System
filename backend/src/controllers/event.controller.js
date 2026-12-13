import {
  addSeats,
  createEvent,
  deleteEvent,
  listUpcomingEvents,
  searchEvents,
  updateEvent,
} from "../services/event.service.js";

export const createEventController = async (req, res, next) => {
  try {
    const event = await createEvent(req.body, req.user.id);

    return res.status(201).json({
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events
export const getEventsController = async (req, res, next) => {
  try {
    const result = await listUpcomingEvents(req.query);

    return res.status(200).json({
      message: "Upcoming events retrieved successfully",
      events: result.events,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/search
export const searchEventsController = async (req, res, next) => {
  try {
    const result = await searchEvents({
      ...req.query,
      from: req.query.from ?? req.query.dateFrom,
      to: req.query.to ?? req.query.dateTo,
    });

    return res.status(200).json({
      message: "Events searched successfully",
      events: result.events,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/events/:id
export const updateEventController = async (req, res, next) => {
  try {
    const event = await updateEvent(req.params.id, req.body);
    return res.status(200).json({
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/events/:id
export const deleteEventController = async (req, res, next) => {
  try {
    const result = await deleteEvent(req.params.id);
    return res.status(200).json({
      message: "Event deleted successfully",
      id: result.id,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/events/:id/add-seats
export const addSeatsController = async (req, res, next) => {
  try {
    const event = await addSeats(req.params.id, req.body.seats);
    return res.status(200).json({
      message: "Seats added successfully",
      event,
    });
  } catch (error) {
    next(error);
  }
};
