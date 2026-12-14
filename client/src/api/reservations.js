import api from "./axios";

// Reservation API functions
export const createReservation = (bookId) =>
  api.post("/reservations", { bookId }).then((r) => r.data);
// Get all reservations for the current user
export const getMyReservations = () =>
  api.get("/reservations").then((r) => r.data);
// Get all reservations for a specific book
export const getBookReservation = (bookId) =>
  api.get(`/reservations/book/${bookId}`).then((r) => r.data);
// Get a specific reservation by ID
export const cancelReservation = (id) =>
  api.delete(`/reservations/${id}`).then((r) => r.data);
