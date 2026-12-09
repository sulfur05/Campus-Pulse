import { apiRequest } from "./client";

export function getAllComplaints(filters = {}) {
  const query = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
  return apiRequest(`/admin/complaints${query.size ? `?${query}` : ""}`, { auth: true });
}

export function getComplaintById(id) {
  return apiRequest(`/admin/complaints/${id}`, { auth: true });
}

export function updateComplaintStatus(id, newStatus, remarks = "") {
  return apiRequest(`/admin/complaints/${id}/status`, {
    method: "PATCH",
    body: { new_status: newStatus, remarks },
    auth: true,
  });
}

export function assignComplaint(id, payload) {
  return apiRequest(`/admin/complaints/${id}/assignment`, { method: "PATCH", body: payload, auth: true });
}

export function getComplaintAssignments(id) {
  return apiRequest(`/admin/complaints/${id}/assignments`, { auth: true });
}

export function getAdminStats() {
  return apiRequest("/admin/stats", { auth: true });
}

export function getDuplicateReviews(decision = "pending") {
  return apiRequest(`/admin/duplicate-reviews?decision=${encodeURIComponent(decision)}`, { auth: true });
}

export function decideDuplicateReview(id, decision, review_note = "") {
  return apiRequest(`/admin/duplicate-reviews/${id}`, {
    method: "PATCH",
    body: { decision, review_note },
    auth: true,
  });
}
