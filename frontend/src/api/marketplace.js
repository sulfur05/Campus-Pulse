import { apiRequest } from "./client";

export function getListings(params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null));
  return apiRequest(`/marketplace${query.size ? `?${query}` : ""}`, { auth: true });
}
export const getMyListings = () => apiRequest("/marketplace/mine", { auth: true });
export const createListing = (body) => apiRequest("/marketplace", { method: "POST", body, auth: true });
export const updateListing = (id, body) => apiRequest(`/marketplace/${id}`, { method: "PUT", body, auth: true });
export const uploadListingImages = (id, files) => {
  const body = new FormData();
  files.forEach((file) => body.append("files", file));
  return apiRequest(`/marketplace/${id}/images`, { method: "POST", body, auth: true });
};
export const deleteListingImage = (listingId, imageId) => apiRequest(`/marketplace/${listingId}/images/${imageId}`, { method: "DELETE", auth: true });
export const sendContactRequest = (id, message) => apiRequest(`/marketplace/${id}/contact`, { method: "POST", body: { message }, auth: true });
export const getContactInbox = () => apiRequest("/marketplace/contact-requests/inbox", { auth: true });
export const getSentContactRequests = () => apiRequest("/marketplace/contact-requests/sent", { auth: true });
export const decideContactRequest = (id, status) => apiRequest(`/marketplace/contact-requests/${id}`, { method: "PATCH", body: { status }, auth: true });
export const reportListing = (id, body) => apiRequest(`/marketplace/${id}/reports`, { method: "POST", body, auth: true });
export const getModerationListings = (status = "active") => apiRequest(`/admin/marketplace/listings?status=${status}`, { auth: true });
export const moderateListing = (id, status) => apiRequest(`/admin/marketplace/listings/${id}/status?status=${status}`, { method: "PATCH", auth: true });
export const getMarketplaceReports = (status = "open") => apiRequest(`/admin/marketplace/reports?status=${status}`, { auth: true });
export const reviewMarketplaceReport = (id, status) => apiRequest(`/admin/marketplace/reports/${id}?status=${status}`, { method: "PATCH", auth: true });
