import { afterEach, describe, expect, it } from "@jest/globals";
import mongoose from "mongoose";
import request from "supertest";

import app from "../app.js";
import User from "../models/user.model.js";
import Event from "../models/event.model.js";
import Booking from "../models/booking.model.js";
import { generateToken } from "../utils/token.js";

afterEach(async () => {
  await Promise.all(
    Object.values(mongoose.connection.collections).map((collection) =>
      collection.deleteMany({}),
    ),
  );
});

const futureDate = (days = 30) =>
  new Date(Date.now() + days * 24 * 60 * 60 * 1000);

const createUser = async (role = "user", suffix = "user") => {
  const user = await User.create({
    name: `Test ${suffix}`,
    email: `${suffix}@example.com`,
    password: "password123",
    role,
  });
  return { user, token: generateToken(user) };
};

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const createEvent = async (admin, overrides = {}) => {
  const values = {
    eventCode: "EVT-001",
    name: "Test Concert",
    venue: "Main Hall",
    category: "concert",
    dateTime: futureDate(),
    ticketPrice: 250,
    seatsAvailable: 10,
  };

  const response = await request(app)
    .post("/api/events")
    .set(auth(admin.token))
    .send({ ...values, ...overrides });

  expect(response.status).toBe(201);
  return response.body.event;
};

describe("T7.1 API business-rule acceptance", () => {
  it("rejects missing tokens and prevents normal users from using admin endpoints", async () => {
    const { token: userToken } = await createUser("user", "access");
    const eventBody = {
      eventCode: "ACCESS-001",
      name: "Access Event",
      venue: "Hall",
      category: "concert",
      dateTime: futureDate(),
      ticketPrice: 100,
      seatsAvailable: 5,
    };

    const missing = await request(app).post("/api/events").send(eventBody);
    expect(missing.status).toBe(401);

    const forbidden = await request(app)
      .post("/api/events")
      .set(auth(userToken))
      .send(eventBody);
    expect(forbidden.status).toBe(403);
  });

  it("rejects duplicate event codes on create and update, regardless of case", async () => {
    const { token: adminToken } = await createUser("admin", "admin");
    const first = await createEvent({ token: adminToken }, { eventCode: "Case-Code" });
    const secondBody = {
      eventCode: "case-code",
      name: "Second Event",
      venue: "Other Hall",
      category: "conference",
      dateTime: futureDate(),
      ticketPrice: 100,
      seatsAvailable: 5,
    };

    const duplicateCreate = await request(app)
      .post("/api/events")
      .set(auth(adminToken))
      .send(secondBody);
    expect(duplicateCreate.status).toBe(409);
    expect(duplicateCreate.body.error?.code).toBe("DUPLICATE_EVENT_CODE");

    const other = await createEvent(
      { token: adminToken },
      { eventCode: "OTHER-CODE", name: "Other Event" },
    );
    const duplicateUpdate = await request(app)
      .put(`/api/events/${other._id}`)
      .set(auth(adminToken))
      .send({ eventCode: first.eventCode.toLowerCase() });
    expect(duplicateUpdate.status).toBe(409);
  });

  it("lists only upcoming events in ascending date order", async () => {
    const { token: userToken } = await createUser("user", "list");
    await Event.collection.insertMany([
      {
        eventCode: "PAST-001",
        name: "Past",
        venue: "Hall",
        category: "concert",
        dateTime: new Date(Date.now() - 86400000),
        ticketPrice: 100,
        seatsAvailable: 5,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        eventCode: "UPCOMING-002",
        name: "Later",
        venue: "Hall",
        category: "concert",
        dateTime: futureDate(20),
        ticketPrice: 100,
        seatsAvailable: 5,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        eventCode: "UPCOMING-001",
        name: "Soon",
        venue: "Hall",
        category: "concert",
        dateTime: futureDate(5),
        ticketPrice: 100,
        seatsAvailable: 5,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);

    const response = await request(app)
      .get("/api/events")
      .set(auth(userToken));
    expect(response.status).toBe(200);
    expect(response.body.events).toHaveLength(2);
    expect(response.body.events.map((event) => event.eventCode)).toEqual([
      "UPCOMING-001",
      "UPCOMING-002",
    ]);
  });

  it("supports search filters alone and together and treats regex text safely", async () => {
    const { token: adminToken } = await createUser("admin", "search-admin");
    await createEvent({ token: adminToken }, {
      eventCode: "SEARCH-001",
      name: "Rock & Roll.*",
      venue: "Central Arena",
      category: "concert",
      ticketPrice: 250,
      dateTime: futureDate(10),
    });
    await createEvent({ token: adminToken }, {
      eventCode: "SEARCH-002",
      name: "Tech Summit",
      venue: "Convention Centre",
      category: "conference",
      ticketPrice: 500,
      dateTime: futureDate(20),
    });

    for (const query of [
      "name=rock",
      "venue=arena",
      "category=concert",
      "minPrice=200",
      "maxPrice=300",
    ]) {
      const response = await request(app)
        .get(`/api/events/search?${query}`)
        .set(auth(adminToken));
      expect(response.status).toBe(200);
      expect(response.body.events.length).toBeGreaterThan(0);
    }

    const combined = await request(app)
      .get("/api/events/search?name=rock&venue=central&category=concert&minPrice=200&maxPrice=300")
      .set(auth(adminToken));
    expect(combined.status).toBe(200);
    expect(combined.body.events).toHaveLength(1);

    const toDate = futureDate(10).toISOString().slice(0, 10);
    const dateTo = await request(app)
      .get(`/api/events/search?to=${toDate}`)
      .set(auth(adminToken));
    expect(dateTo.status).toBe(200);
    expect(dateTo.body.events.some((event) => event.eventCode === "SEARCH-001")).toBe(true);

    const regexSafe = await request(app)
      .get("/api/events/search?name=.%5B%5D%28%29%5E%24%2A%2B%3F")
      .set(auth(adminToken));
    expect(regexSafe.status).toBe(200);
  });

  it("rejects invalid ticket counts and insufficient seats without changing inventory", async () => {
    const { user: owner, token: adminToken } = await createUser("admin", "ticket-admin");
    const { token: userToken } = await createUser("user", "ticket-user");
    const event = await createEvent({ token: adminToken }, { seatsAvailable: 3 });

    for (const tickets of [0, -1, 1.5, "2", true, undefined]) {
      const body = tickets === undefined ? {} : { tickets };
      const response = await request(app)
        .post(`/api/events/${event._id}/book`)
        .set(auth(userToken))
        .send(body);
      expect(response.status).toBe(400);
      const unchanged = await Event.findById(event._id);
      expect(unchanged.seatsAvailable).toBe(3);
    }

    const tooMany = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set(auth(userToken))
      .send({ tickets: 4 });
    expect(tooMany.status).toBe(409);
    expect(tooMany.body.error?.code).toBe("INSUFFICIENT_SEATS");
    const unchanged = await Event.findById(event._id);
    expect(unchanged.seatsAvailable).toBe(3);
  });

  it("stores a booking snapshot and preserves the price after an event price changes", async () => {
    const { token: adminToken } = await createUser("admin", "record-admin");
    const { user, token: userToken } = await createUser("user", "record-user");
    const event = await createEvent({ token: adminToken }, { ticketPrice: 125, seatsAvailable: 5 });

    const bookingResponse = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set(auth(userToken))
      .send({ tickets: 2 });
    expect(bookingResponse.status).toBe(201);
    expect(bookingResponse.body.booking.tickets).toBe(2);
    expect(bookingResponse.body.booking.unitPrice).toBe(125);
    expect(bookingResponse.body.booking.totalPrice).toBe(250);
    expect(bookingResponse.body.booking.status).toBe("confirmed");
    expect(bookingResponse.body.booking.bookedAt).toBeDefined();
    expect(bookingResponse.body.booking.eventSnapshot.name).toBe("Test Concert");

    await Event.findByIdAndUpdate(event._id, { ticketPrice: 400 });
    const stored = await Booking.findById(bookingResponse.body.booking._id);
    expect(stored.user.toString()).toBe(user._id.toString());
    expect(stored.event.toString()).toBe(event._id);
    expect(stored.totalPrice).toBe(250);
  });

  it("rejects past events inserted directly and leaves seats unchanged", async () => {
    const { token: adminToken } = await createUser("admin", "past-admin");
    const { token: userToken } = await createUser("user", "past-user");
    const past = await Event.collection.insertOne({
      eventCode: "PAST-BOOK",
      name: "Past Event",
      venue: "Old Hall",
      category: "concert",
      dateTime: new Date(Date.now() - 86400000),
      ticketPrice: 100,
      seatsAvailable: 4,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const response = await request(app)
      .post(`/api/events/${past.insertedId}/book`)
      .set(auth(userToken))
      .send({ tickets: 1 });
    expect(response.status).toBe(409);
    expect(response.body.error?.code).toBe("EVENT_ALREADY_STARTED");
    const unchanged = await Event.collection.findOne({ _id: past.insertedId });
    expect(unchanged.seatsAvailable).toBe(4);
  });

  it("allows exactly five of ten concurrent one-ticket requests on five seats", async () => {
    const { token: adminToken } = await createUser("admin", "race-admin");
    const { token: userToken } = await createUser("user", "race-user");
    const event = await createEvent({ token: adminToken }, { seatsAvailable: 5 });

    const responses = await Promise.all(
      Array.from({ length: 10 }, () =>
        request(app)
          .post(`/api/events/${event._id}/book`)
          .set(auth(userToken))
          .send({ tickets: 1 }),
      ),
    );
    const successes = responses.filter((response) => response.status === 201);
    const conflicts = responses.filter((response) => response.status === 409);
    expect(successes).toHaveLength(5);
    expect(conflicts).toHaveLength(5);
    const stored = await Event.findById(event._id);
    expect(stored.seatsAvailable).toBe(0);
  });

  it("cancels only for the owner and returns seats exactly once", async () => {
    const { token: adminToken } = await createUser("admin", "cancel-admin");
    const { user: owner, token: ownerToken } = await createUser("user", "cancel-owner");
    const { token: otherToken } = await createUser("user", "cancel-other");
    const event = await createEvent({ token: adminToken }, { seatsAvailable: 5 });
    const booked = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set(auth(ownerToken))
      .send({ tickets: 2 });
    const bookingId = booked.body.booking._id;

    const forbidden = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set(auth(otherToken));
    expect(forbidden.status).toBe(403);

    const [firstCancel, secondCancel] = await Promise.all([
      request(app).post(`/api/bookings/${bookingId}/cancel`).set(auth(ownerToken)),
      request(app).post(`/api/bookings/${bookingId}/cancel`).set(auth(ownerToken)),
    ]);
    expect([firstCancel.status, secondCancel.status].sort()).toEqual([200, 409]);
    const stored = await Event.findById(event._id);
    expect(stored.seatsAvailable).toBe(5);
  });

  it("rejects cancelling a booking after the event starts", async () => {
    const { token: adminToken } = await createUser("admin", "started-admin");
    const { token: userToken } = await createUser("user", "started-user");
    const event = await createEvent({ token: adminToken }, { seatsAvailable: 2 });
    const booked = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set(auth(userToken))
      .send({ tickets: 1 });
    await Event.findByIdAndUpdate(event._id, {
      dateTime: new Date(Date.now() - 60000),
    });

    const response = await request(app)
      .post(`/api/bookings/${booked.body.booking._id}/cancel`)
      .set(auth(userToken));
    expect(response.status).toBe(409);
    expect(response.body.error?.code).toBe("EVENT_ALREADY_STARTED");
    const unchanged = await Event.findById(event._id);
    expect(unchanged.seatsAvailable).toBe(1);
  });

  it("cancels a booking for a deleted event without returning an internal error", async () => {
    const { token: adminToken } = await createUser("admin", "deleted-admin");
    const { token: userToken } = await createUser("user", "deleted-user");
    const event = await createEvent({ token: adminToken }, { seatsAvailable: 2 });
    const booked = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set(auth(userToken))
      .send({ tickets: 1 });
    await Event.findByIdAndDelete(event._id);

    const response = await request(app)
      .post(`/api/bookings/${booked.body.booking._id}/cancel`)
      .set(auth(userToken));
    expect(response.status).toBe(200);
  });

  it("rejects invalid add-seat values without changing inventory", async () => {
    const { token: adminToken } = await createUser("admin", "seats-admin");
    const event = await createEvent({ token: adminToken }, { seatsAvailable: 4 });

    for (const seats of [0, -2, 1.5]) {
      const response = await request(app)
        .post(`/api/events/${event._id}/add-seats`)
        .set(auth(adminToken))
        .send({ seats });
      expect(response.status).toBe(400);
      const unchanged = await Event.findById(event._id);
      expect(unchanged.seatsAvailable).toBe(4);
    }
  });

  it("booking and cancellation invalidate the event list cache", async () => {
    const { token: adminToken } = await createUser("admin", "cache-admin");
    const { token: userToken } = await createUser("user", "cache-user");
    const event = await createEvent({ token: adminToken }, { seatsAvailable: 2 });

    const before = await request(app).get("/api/events").set(auth(userToken));
    expect(before.body.events.find((item) => item._id === event._id).seatsAvailable).toBe(2);

    const booked = await request(app)
      .post(`/api/events/${event._id}/book`)
      .set(auth(userToken))
      .send({ tickets: 1 });
    expect(booked.status).toBe(201);

    const afterBooking = await request(app).get("/api/events").set(auth(userToken));
    expect(afterBooking.body.events.find((item) => item._id === event._id).seatsAvailable).toBe(1);

    const cancelled = await request(app)
      .post(`/api/bookings/${booked.body.booking._id}/cancel`)
      .set(auth(userToken));
    expect(cancelled.status).toBe(200);

    const afterCancellation = await request(app).get("/api/events").set(auth(userToken));
    expect(afterCancellation.body.events.find((item) => item._id === event._id).seatsAvailable).toBe(2);
  });
});
