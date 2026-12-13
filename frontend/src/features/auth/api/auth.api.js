import http from "../../../shared/api/http.js";

export async function registerUser(payload) {
  const response = await http.post("/auth/register", payload);
  return response.data;
}

export async function loginUser(payload) {
  const response = await http.post("/auth/login", payload);
  return response.data;
}

export async function fetchCurrentUser() {
  const response = await http.get("/auth/me");
  return response.data;
}

export async function logoutUser() {
  const response = await http.post("/auth/logout");
  return response.data;
}
