import api from "./axios";

// register, login, fetchMe
export const registerUser = (data) =>
  api.post("/auth/register", data).then((r) => r.data);
export const loginUser = (data) =>
  api.post("/auth/login", data).then((r) => r.data);
export const fetchMe = () => api.get("/auth/me").then((r) => r.data);
