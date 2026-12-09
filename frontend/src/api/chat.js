import { apiRequest } from "./client";

export async function askCampusAssistant(message) {
  const requestBody = { message };

  return apiRequest("/chat", { method: "POST", body: requestBody });
}
