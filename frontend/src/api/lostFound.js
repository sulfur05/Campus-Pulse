import { apiRequest } from "./client";

export function getLostFoundPosts(params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null));
  return apiRequest(`/lost-found${query.size ? `?${query}` : ""}`, { auth: true });
}
export const getMyLostFoundPosts = () => apiRequest("/lost-found/mine", { auth: true });
export const createLostFoundPost = (body) => apiRequest("/lost-found", { method: "POST", body, auth: true });
export const updateLostFoundPost = (id, body) => apiRequest(`/lost-found/${id}`, { method: "PUT", body, auth: true });
export const uploadLostFoundImages = (id, files) => {
  const body = new FormData(); files.forEach((file) => body.append("files", file));
  return apiRequest(`/lost-found/${id}/images`, { method: "POST", body, auth: true });
};
export const deleteLostFoundImage = (postId, imageId) => apiRequest(`/lost-found/${postId}/images/${imageId}`, { method: "DELETE", auth: true });
export const submitLostFoundClaim = (id, message) => apiRequest(`/lost-found/${id}/claims`, { method: "POST", body: { message }, auth: true });
export const getLostFoundClaims = (box) => apiRequest(`/lost-found/claims/${box}`, { auth: true });
export const decideLostFoundClaim = (id, status) => apiRequest(`/lost-found/claims/${id}`, { method: "PATCH", body: { status }, auth: true });
export const reportLostFoundPost = (id, body) => apiRequest(`/lost-found/${id}/reports`, { method: "POST", body, auth: true });
export const getAdminLostFoundPosts = (status = "open") => apiRequest(`/admin/lost-found/posts?status=${status}`, { auth: true });
export const moderateLostFoundPost = (id, status) => apiRequest(`/admin/lost-found/posts/${id}/status?status=${status}`, { method: "PATCH", auth: true });
export const getLostFoundReports = (status = "open") => apiRequest(`/admin/lost-found/reports?status=${status}`, { auth: true });
export const reviewLostFoundReport = (id, status) => apiRequest(`/admin/lost-found/reports/${id}?status=${status}`, { method: "PATCH", auth: true });
