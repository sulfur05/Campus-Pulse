const API_BASE_URL = "http://localhost:8000";
export const USE_MOCK = true; // Flip to false when Riya's FastAPI is ready

export async function requestStudentOTP(email, rollNumber) {
  if (USE_MOCK) {
    await new Promise((res) => setTimeout(res, 500));
    if (!email.includes("@") || !rollNumber.trim()) {
      throw new Error("Please enter a valid institutional email and roll number.");
    }
    return {
      success: true,
      message: `Verification code sent to ${email}`,
      mockHint: "Use OTP 123456",
    };
  }

  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, roll_number: rollNumber, role: "student" }),
  });
  if (!response.ok) throw new Error("Failed to initiate verification.");
  return response.json();
}

export async function verifyStudentOTP(email, rollNumber, otp) {
  if (USE_MOCK) {
    await new Promise((res) => setTimeout(res, 600));
    if (otp !== "123456") {
      throw new Error("Invalid verification code. Try 123456.");
    }
    return {
      token: "mock-student-jwt-token",
      user: {
        id: "stu_018",
        name: "Anushka",
        email,
        roll_number: rollNumber.toUpperCase(),
        role: "student",
        verified: true,
      },
    };
  }

  const response = await fetch(`${API_BASE_URL}/auth/verify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, roll_number: rollNumber, otp }),
  });
  if (!response.ok) throw new Error("OTP verification failed.");
  return response.json();
}
