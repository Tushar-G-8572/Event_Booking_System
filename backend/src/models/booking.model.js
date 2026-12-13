import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    eventSnapshot: {
      _id: false,
      eventCode: { type: String, required: true },
      name: { type: String, required: true },
      venue: { type: String, required: true },
      dateTime: { type: Date, required: true },
    },

    tickets: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "Tickets must be a whole number",
      },
    },

    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    totalPrice: {
      type: Number,
      required: true,
      min: 0,
      set: (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100,
    },

    bookedAt: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

bookingSchema.index({ user: 1, bookedAt: -1 });
bookingSchema.index({ event: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
