import { apiRequest } from "./client";

export function getStudentComplaints(studentId) {
  return apiRequest(`/complaints/student/${studentId}`, { auth: true });
}

export async function submitComplaint(payload) {
  const result = await apiRequest("/complaints/", {
    method: "POST",
    body: payload,
    auth: true,
  });
  return result.complaint;
}

export function getComplaintHistory(id) {
  return apiRequest(`/complaints/${id}/history`, { auth: true });
}

export function getComplaintComments(id) {
  return apiRequest(`/complaints/${id}/comments`, { auth: true });
}

export function addComplaintComment(id, body) {
  return apiRequest(`/complaints/${id}/comments`, { method: "POST", body: { body }, auth: true });
}

export function getComplaintAttachments(id) {
  return apiRequest(`/complaints/${id}/attachments`, { auth: true });
}

export function uploadComplaintAttachments(id, files) {
  const form = new FormData();
  files.forEach((file) => form.append("files", file));
  return apiRequest(`/complaints/${id}/attachments`, { method: "POST", body: form, auth: true });
}

export function getStudentNotifications() {
  return apiRequest("/complaints/notifications", { auth: true });
}

export function markNotificationRead(id) {
  return apiRequest(`/complaints/notifications/${id}/read`, { method: "POST", auth: true });
}
