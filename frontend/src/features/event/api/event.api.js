import http from "../../../shared/api/http.js";

export async function getEvents(params = { limit: 100 }) {
  const response = await http.get("/events", { params });
  return response.data;
}

export async function searchEvents(params) {
  const response = await http.get("/events/search", {
    params: { limit: 100, ...params },
  });
  return response.data;
}

export async function createEvent(payload) {
  const response = await http.post("/events", payload);
  return response.data;
}

export async function updateEvent(id, payload) {
  const response = await http.put(`/events/${id}`, payload);
  return response.data;
}

export async function deleteEvent(id) {
  const response = await http.delete(`/events/${id}`);
  return response.data;
}

export async function addSeatsToEvent(id, seats) {
  const response = await http.post(`/events/${id}/add-seats`, { seats });
  return response.data;
}
