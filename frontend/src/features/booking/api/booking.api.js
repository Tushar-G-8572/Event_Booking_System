import http from "../../../shared/api/http.js";

export async function bookEventTickets(eventId, tickets) {
  const response = await http.post(`/events/${eventId}/book`, { tickets });
  return response.data;
}

export async function getMyBookings() {
  const response = await http.get("/bookings/me");
  return response.data;
}

export async function cancelBooking(id) {
  const response = await http.post(`/bookings/${id}/cancel`);
  return response.data;
}
