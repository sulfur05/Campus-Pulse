const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";
const USE_MOCK = import.meta.env.VITE_CHAT_USE_MOCK === "true";

export async function askCampusAssistant(message) {
  const requestBody = { message };

  if (USE_MOCK) {
    await new Promise((res) => setTimeout(res, 600));
    const lower = message.toLowerCase();

    if (lower.includes("library")) {
      return {
        answer: "The library is open from 8 AM to 10 PM.",
        sources: ["Library_Rules.pdf"],
      };
    }

    return {
      answer:
        "Based on the latest institutional circulars, End-Semester Examinations begin on December 15, and the Annual Tech Hackathon registration closes this Friday at 5:00 PM.",
      sources: ["Academic_Calendar_2026.pdf", "TechClub_Circular_Nov.pdf"],
    };
  }

  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(
      error?.detail || "Failed to get answer from Campus Assistant."
    );
  }

  return response.json();
}
