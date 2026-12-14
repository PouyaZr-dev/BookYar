import api from "./axios";

// params: { keyword, category, available, page, limit }
export const getBooks = (params) =>
  api.get("/books", { params }).then((r) => r.data);
export const getCategories = () =>
  api.get("/books/categories").then((r) => r.data);
export const getBook = (id) => api.get(`/books/${id}`).then((r) => r.data);

// data باید FormData باشد (برای آپلود عکس جلد)؛ axios خودش multipart می‌گذارد
export const createBook = (data) =>
  api.post("/books", data).then((r) => r.data);
export const updateBook = (id, data) =>
  api.put(`/books/${id}`, data).then((r) => r.data);
export const deleteBook = (id) =>
  api.delete(`/books/${id}`).then((r) => r.data);
