import { apiRequest } from "./client";

export const getEvents = (params = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null));
  return apiRequest(`/events${query.size ? `?${query}` : ""}`, { auth: true });
};
export const getMyEventRsvps = () => apiRequest("/events/mine/rsvps", { auth: true });
export const rsvpToEvent = (id) => apiRequest(`/events/${id}/rsvp`, { method: "POST", auth: true });
export const cancelEventRsvp = (id) => apiRequest(`/events/${id}/rsvp`, { method: "DELETE", auth: true });
export const getEventNotifications = () => apiRequest("/events/notifications", { auth: true });
export const markEventNotificationRead = (id) => apiRequest(`/events/notifications/${id}/read`, { method: "POST", auth: true });
export const getAdminEvents = (status = "") => apiRequest(`/admin/events${status ? `?status=${status}` : ""}`, { auth: true });
export const createEvent = (body) => apiRequest("/admin/events", { method: "POST", body, auth: true });
export const updateEvent = (id, body) => apiRequest(`/admin/events/${id}`, { method: "PUT", body, auth: true });
export const getEventAttendees = (id) => apiRequest(`/admin/events/${id}/attendees`, { auth: true });
