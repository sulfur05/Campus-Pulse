
const API_BASE_URL = "http://localhost:8000";

// Keep mock mode enabled until we are ready for API integration.
const USE_MOCK = true;

let MOCK_COMPLAINTS = [
  {
    id: 1042,
    student_id: 18,
    title: "Wi-Fi dropping repeatedly in Block A",
    description: "No internet connectivity near the Block A reading hall since 10 AM.",
    category: "Connectivity & Internet",
    location: "Block A - Reading Hall",
    department: "IT Department",
    priority: "Critical",
    status: "Received",
    confidence: 0.94,
    incident_id: 12,
    created_at: "2026-12-08T09:30:00Z",
    updated_at: "2026-12-08T09:30:00Z",
  },
  {
    id: 1041,
    student_id: 24,
    title: "Water leakage in hostel bathroom",
    description: "Continuous water leakage from the bathroom ceiling.",
    category: "Water & Plumbing",
    location: "Hostel B - Room 204",
    department: "Plumbing / Maintenance",
    priority: "High",
    status: "In Progress",
    confidence: 0.91,
    incident_id: null,
    created_at: "2026-12-07T14:15:00Z",
    updated_at: "2026-12-08T10:20:00Z",
  },
  {
    id: 1040,
    student_id: 31,
    title: "Classroom projector not working",
    description: "Projector in Room 301 does not turn on.",
    category: "Classroom Infrastructure",
    location: "Academic Block A - Room 301",
    department: "Academic Infrastructure / Maintenance",
    priority: "Medium",
    status: "Under Review",
    confidence: 0.88,
    incident_id: null,
    created_at: "2026-12-07T11:00:00Z",
    updated_at: "2026-12-07T11:00:00Z",
  },
  {
    id: 1039,
    student_id: 18,
    title: "Garbage not cleared near hostel entrance",
    description: "Garbage has been accumulating near the hostel entrance.",
    category: "Sanitation & Cleanliness",
    location: "Hostel A - Main Entrance",
    department: "Housekeeping / Sanitation",
    priority: "High",
    status: "Resolved",
    confidence: 0.89,
    incident_id: null,
    created_at: "2026-12-05T08:30:00Z",
    updated_at: "2026-12-06T12:00:00Z",
  },
  {
    id: 1038,
    student_id: 42,
    title: "Street light not working",
    description: "Street light near the library entrance is not functioning.",
    category: "Electrical Issues",
    location: "Library Entrance",
    department: "Electrical Maintenance",
    priority: "Medium",
    status: "Received",
    confidence: 0.86,
    incident_id: null,
    created_at: "2026-12-05T18:00:00Z",
    updated_at: "2026-12-05T18:00:00Z",
  },
  {
    id: 1037,
    student_id: 29,
    title: "Incorrect fee receipt generated",
    description: "The fee receipt displays an incorrect transaction amount.",
    category: "Fees & Finance",
    location: "Online Student Portal",
    department: "Accounts / Finance",
    priority: "Low",
    status: "Rejected",
    confidence: 0.92,
    incident_id: null,
    created_at: "2026-12-04T09:00:00Z",
    updated_at: "2026-12-05T15:00:00Z",
  },
  {
    id: 1036,
    student_id: 35,
    title: "Security concern near parking area",
    description: "Insufficient lighting and security presence near the parking area.",
    category: "Safety & Security",
    location: "Campus Parking Area",
    department: "Campus Security",
    priority: "Critical",
    status: "Under Review",
    confidence: 0.95,
    incident_id: 15,
    created_at: "2026-12-03T20:00:00Z",
    updated_at: "2026-12-04T09:00:00Z",
  },
];

const delay = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// Fetch all college complaints
export async function getAllComplaints() {
  if (USE_MOCK) {
    await delay(400);
    return [...MOCK_COMPLAINTS];
  }

  const response = await fetch(`${API_BASE_URL}/admin/complaints`);

  if (!response.ok) {
    throw new Error("Could not fetch complaints.");
  }

  return response.json();
}

// Fetch an individual complaint
export async function getComplaintById(id) {
  if (USE_MOCK) {
    await delay(300);
    const complaint = MOCK_COMPLAINTS.find(
      (c) => String(c.id) === String(id)
    );

    if (!complaint) throw new Error("Complaint not found.");

    return { ...complaint };
  }

  const response = await fetch(
    `${API_BASE_URL}/admin/complaints/${id}`
  );

  if (!response.ok) {
    throw new Error("Could not fetch complaint details.");
  }

  return response.json();
}

// Update complaint status
export async function updateComplaintStatus(id, newStatus, remarks = "") {
  if (USE_MOCK) {
    await delay(300);

    const index = MOCK_COMPLAINTS.findIndex(
      (c) => String(c.id) === String(id)
    );

    if (index === -1) throw new Error("Complaint not found.");

    MOCK_COMPLAINTS[index] = {
      ...MOCK_COMPLAINTS[index],
      status: newStatus,
      updated_at: new Date().toISOString(),
    };

    return { ...MOCK_COMPLAINTS[index] };
  }

  const response = await fetch(
    `${API_BASE_URL}/admin/complaints/${id}/status`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        new_status: newStatus,
        remarks,
      }),
    }
  );

  if (!response.ok) {
    throw new Error("Could not update complaint status.");
  }

  return response.json();
}
