import api from "./axios";

export const updateProfile = (data) =>
  api.put("/users/profile", data).then((r) => r.data);
export const changePassword = (data) =>
  api.put("/users/change-password", data).then((r) => r.data);

// admin
export const getUsers = () => api.get("/users").then((r) => r.data);
export const updateUserRole = (id, role) =>
  api.put(`/users/${id}/role`, { role }).then((r) => r.data);
export const deleteUser = (id) =>
  api.delete(`/users/${id}`).then((r) => r.data);
