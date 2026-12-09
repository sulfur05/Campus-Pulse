const API_BASE_URL = "http://localhost:8000";
export const USE_MOCK = true; // Flip to false when Riya's FastAPI is running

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

  const token = localStorage.getItem("campuspulse_token");
  const response = await fetch(`${API_BASE_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) throw new Error("Failed to get answer from Campus Assistant.");
  return response.json();
}
