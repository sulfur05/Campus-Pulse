import { apiRequest, downloadFile } from "./client";

export function getStudyMaterials(params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== "" && value != null));
  return apiRequest(`/study-materials${query.size ? `?${query}` : ""}`, { auth: true });
}
export const getMyStudyMaterials = () => apiRequest("/study-materials/mine", { auth: true });
export const getSavedStudyMaterials = () => apiRequest("/study-materials/saved", { auth: true });
export const uploadStudyMaterial = (form) => apiRequest("/study-materials", { method: "POST", body: form, auth: true });
export const downloadStudyMaterial = (item) => downloadFile(`/study-materials/${item.id}/download`, item.original_filename);
export const markMaterialHelpful = (id) => apiRequest(`/study-materials/${id}/helpful`, { method: "POST", auth: true });
export const removeMaterialHelpful = (id) => apiRequest(`/study-materials/${id}/helpful`, { method: "DELETE", auth: true });
export const bookmarkMaterial = (id) => apiRequest(`/study-materials/${id}/bookmark`, { method: "POST", auth: true });
export const removeMaterialBookmark = (id) => apiRequest(`/study-materials/${id}/bookmark`, { method: "DELETE", auth: true });
export const deleteStudyMaterial = (id) => apiRequest(`/study-materials/${id}`, { method: "DELETE", auth: true });
export const reportStudyMaterial = (id, body) => apiRequest(`/study-materials/${id}/reports`, { method: "POST", body, auth: true });
export const getAdminStudyMaterials = (status = "active") => apiRequest(`/admin/study-materials?status=${status}`, { auth: true });
export const moderateStudyMaterial = (id, status) => apiRequest(`/admin/study-materials/${id}/status?status=${status}`, { method: "PATCH", auth: true });
export const getStudyMaterialReports = (status = "open") => apiRequest(`/admin/study-materials/reports?status=${status}`, { auth: true });
export const reviewStudyMaterialReport = (id, status) => apiRequest(`/admin/study-materials/reports/${id}?status=${status}`, { method: "PATCH", auth: true });
