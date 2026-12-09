import { apiRequest } from "./client";

export async function requestStudentOTP(email, rollNumber) {
  return apiRequest("/auth/login", { method: "POST", body: { email, roll_number: rollNumber } });
}

export async function verifyStudentOTP(email, rollNumber, otp) {
  return apiRequest("/auth/verify", { method: "POST", body: { email, roll_number: rollNumber, otp } });
}

export async function loginAdmin(email, password) {
  return apiRequest("/auth/admin/login", { method: "POST", body: { email, password } });
}

export function getCurrentUser() {
  return apiRequest("/auth/me");
}

export function logoutSession() {
  return apiRequest("/auth/logout", { method: "POST" });
}
