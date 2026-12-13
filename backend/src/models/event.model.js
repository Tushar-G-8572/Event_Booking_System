
import mongoose from "mongoose";
import { CATEGORIES } from "../constants/index.js";

export const EVENT_CATEGORIES = CATEGORIES;

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: true,
      uppercase: true,
      trim: true,
    },

    name: {
      type: String,
      required: true,
      trim: true,
    },

    venue: {
      type: String,
      required: true,
      trim: true,
    },

    category: {
      type: String,
      required: true,
      enum: CATEGORIES,
      lowercase: true,
    },

    dateTime: {
      type: Date,
      required: true,
    },

    ticketPrice: {
      type: Number,
      required: true,
      min: 0,
    },

    seatsAvailable: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "Seats available must be a whole number",
      },
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

eventSchema.index({ eventCode: 1 }, { unique: true });
eventSchema.index({ dateTime: 1 });
eventSchema.index({ category: 1 });

const Event = mongoose.model("Event", eventSchema);

export default Event;
