const API_BASE_URL = "http://localhost:8000";
export const USE_MOCK = true; // Flip to false when Riya's FastAPI is running

let MOCK_COMPLAINTS = [
  {
    id: 1042,
    student_id: 18,
    title: "Wi-Fi dropping repeatedly in Block A",
    description: "No internet connectivity near the Block A reading hall since 10 AM.",
    category: "IT & Network",
    location: "Block A - Reading Hall",
    department: "IT Support",
    priority: "High",
    status: "Assigned",
    confidence: 0.94,
    incident_id: 12,
    created_at: "2026-12-08T09:30:00Z",
    updated_at: "2026-12-08T10:00:00Z",
  },
  {
    id: 1039,
    student_id: 18,
    title: "Water cooler not cooling on 2nd floor",
    description: "The drinking water dispenser next to Room 204 is dispensing warm water.",
    category: "Facilities & Maintenance",
    location: "Academic Block B",
    department: "Estate & Maintenance",
    priority: "Medium",
    status: "Resolved",
    confidence: 0.89,
    incident_id: null,
    created_at: "2026-12-06T14:15:00Z",
    updated_at: "2026-12-07T11:20:00Z",
  },
];

export async function getStudentComplaints() {
  if (USE_MOCK) {
    await new Promise((res) => setTimeout(res, 400));
    return [...MOCK_COMPLAINTS];
  }

  const token = localStorage.getItem("campuspulse_token");
  const response = await fetch(`${API_BASE_URL}/student/complaints`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!response.ok) throw new Error("Could not load complaints.");
  return response.json();
}

export async function submitComplaint(payload) {
  const requestBody = {
    title: payload.title,
    description: payload.description,
    location: payload.location,
  };

  if (USE_MOCK) {
    await new Promise((res) => setTimeout(res, 800));
    const isWifi =
      requestBody.title.toLowerCase().includes("wi-fi") ||
      requestBody.title.toLowerCase().includes("wifi") ||
      requestBody.description.toLowerCase().includes("internet");

    const newComplaint = {
      id: Math.floor(1043 + Math.random() * 900),
      student_id: 18,
      title: requestBody.title,
      description: requestBody.description,
      category: isWifi ? "IT & Network" : "Campus Facilities",
      location: requestBody.location,
      department: isWifi ? "IT Support" : "Admin & Facilities",
      priority: isWifi ? "High" : "Medium",
      status: "Received",
      confidence: isWifi ? 0.91 : 0.85,
      incident_id: isWifi ? 12 : null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    MOCK_COMPLAINTS = [newComplaint, ...MOCK_COMPLAINTS];
    return newComplaint;
  }

  const token = localStorage.getItem("campuspulse_token");
  const response = await fetch(`${API_BASE_URL}/complaints`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) throw new Error("Failed to submit complaint.");
  return response.json();
}
