import api from "./axios";

// type فقط برای کتاب‌هایی که format = both دارن لازمه ("physical" | "digital")
export const borrowBook = (bookId, type) =>
  api.post("/loans", { bookId, type }).then((r) => r.data);

// params: { status: "borrowed,overdue", type }
export const getMyLoans = (params) =>
  api.get("/loans/my-loans", { params }).then((r) => r.data);
export const requestReturn = (id) =>
  api.put(`/loans/${id}/request-return`).then((r) => r.data);
export const renewLoan = (id) =>
  api.put(`/loans/${id}/renew`).then((r) => r.data);

// ادمین. params: { status, type, search, page, limit }
export const getAllLoans = (params) =>
  api.get("/loans", { params }).then((r) => r.data);
export const approveReturn = (id) =>
  api.put(`/loans/${id}/return`).then((r) => r.data);
