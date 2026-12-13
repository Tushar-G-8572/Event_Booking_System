import {
  bookTickets,
  cancelBooking,
  getMyBookings,
} from "../services/booking.service.js";

export const bookEventController = async (req, res, next) => {
  try {
    const booking = await bookTickets(
      req.params.id,
      req.body.tickets,
      req.user.id,
    );
    return res.status(201).json({
      message: "Tickets booked successfully",
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyBookingsController = async (req, res, next) => {
  try {
    const bookings = await getMyBookings(req.user.id);
    const withEventFallback = bookings.map((booking) => {
      if (booking.event) {
        return booking;
      }
      return {
        ...booking.toObject(),
        event: booking.eventSnapshot || null,
      };
    });
    return res.status(200).json({
      message: "Your bookings retrieved successfully",
      count: withEventFallback.length,
      bookings: withEventFallback,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBookingController = async (req, res, next) => {
  try {
    const booking = await cancelBooking(req.params.id, req.user.id);
    return res.status(200).json({
      message: "Booking cancelled successfully",
      booking,
    });
  } catch (error) {
    next(error);
  }
};
