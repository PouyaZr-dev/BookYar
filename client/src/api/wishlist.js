import api from "./axios";

export const getWishlist = () => api.get("/wishlist").then((r) => r.data);
export const getWishlistIds = () =>
  api.get("/wishlist/ids").then((r) => r.data);
export const addToWishlist = (bookId) =>
  api.post(`/wishlist/${bookId}`).then((r) => r.data);
export const removeFromWishlist = (bookId) =>
  api.delete(`/wishlist/${bookId}`).then((r) => r.data);
