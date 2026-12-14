import api from "./axios";

// dashboard stats
export const getDashboardStats = () =>
  api.get("/stats/dashboard").then((r) => r.data);
