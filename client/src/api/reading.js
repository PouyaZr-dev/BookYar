import api from "./axios";

// params: { bookId, type }
export const getContinueReading = () => api.get("/reading").then((r) => r.data);
export const getProgress = (bookId) =>
  api.get(`/reading/${bookId}`).then((r) => r.data);
// data: { lastPage, totalPages? }
export const saveProgress = (bookId, data) =>
  api.put(`/reading/${bookId}`, data).then((r) => r.data);
